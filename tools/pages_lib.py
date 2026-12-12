# -*- coding: utf-8 -*-
"""مكتبة صفحات الأحاديث الثابتة — المصدر الوحيد لقالب الصفحة وبياناتها.

تُستخدم من:
  tools/regen_h.py      — توليد صفحات كاملة (نسخة مطابقة للصفحات الحالية + نسخة بعناوين المتن)
  tools/fix_page_meta.py — إصلاح عناوين وأوصاف الصفحات الموجودة في مكانها
  tools/counts.py       — حساب الأعداد من المصدر نفسه

البيانات: نسخ fawazahmed0/hadith-api للكتب السبعة، وملفات الموقع المضغوطة
d-ahmad1..3.gz و d-darimi.gz لمسند أحمد وسنن الدارمي، والفصول من d-chapters.gz،
وفواصل السند/المتن من d-splitmap.gz. لا يُخترع أي نص ولا أي حكم.
"""
import gzip
import html
import json
import os
import re
import sys
import urllib.request
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import sitecfg  # noqa: E402

SITE = sitecfg.SITE_URL
NAME = sitecfg.NAME
SHARE = sitecfg.SHARE_IMAGE or "og-riwaq-2026.jpg"
FAWAZ = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-%s.min.json"

# (المعرّف، الاسم، نوع المصدر)
BOOKS = [
    ("bukhari", "صحيح البخاري", "fawaz"),
    ("muslim", "صحيح مسلم", "fawaz"),
    ("abudawud", "سنن أبي داود", "fawaz"),
    ("tirmidhi", "سنن الترمذي", "fawaz"),
    ("nasai", "سنن النسائي", "fawaz"),
    ("ibnmajah", "سنن ابن ماجه", "fawaz"),
    ("malik", "موطأ مالك", "fawaz"),
    ("ahmed", "مسند أحمد", "ahmad"),
    ("darimi", "سنن الدارمي", "darimi"),
]
BOOK_NAME = {b[0]: b[1] for b in BOOKS}
BOOK_ORDER = [b[0] for b in BOOKS]

AR_DIGITS = "٠١٢٣٤٥٦٧٨٩"


def ar_num(n):
    return re.sub(r"\d", lambda m: AR_DIGITS[int(m.group(0))], str(n))


def esc(s):
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
             .replace('"', "&quot;").replace("'", "&#39;"))


# ==================== ترجمة الأحكام والمحدثين (مطابقة لـ next-app.js) ====================
SCHOLARS_AR = {
    "Al-Albani": "الألباني", "Ahmad Muhammad Shakir": "أحمد محمد شاكر",
    "Zubair Ali Zai": "زبير علي زائي", "Shuaib Al Arnaut": "شعيب الأرناؤوط",
    "Muhammad Muhyi Al-Din Abdul Hamid": "محمد محيي الدين عبد الحميد",
    "Muhammad Fouad Abd al-Baqi": "محمد فؤاد عبد الباقي", "Abu Ghuddah": "عبد الفتاح أبو غدة",
    "Salim al-Hilali": "سليم الهلالي", "Bashar Awad Maarouf": "بشار عواد معروف",
    "Darussalam": "دار السلام",
}
GRADE_TOKENS = [
    (r"\bVery Daif\b", "شديد الضعف"), (r"\bSahih\b", "صحيح"), (r"\bHasan\b", "حسن"),
    (r"\bDaif\b|\bDaeef\b", "ضعيف"), (r"\bIsnaad\b|\bSanad\b", "الإسناد"),
    (r"\bLighairihi\b", "لغيره"), (r"\bMunkar\b", "منكر"), (r"\bMaudu\b|\bMawdu\b", "موضوع"),
    (r"\bBatil\b", "باطل"), (r"\bShadh\b", "شاذ"), (r"\bMalool\b", "معلول"),
    (r"\bMaqtu\b", "مقطوع"), (r"\bMauquf\b|\bMuquf\b", "موقوف"), (r"\bMursal\b", "مرسل"),
    (r"\bVery\b", "شديد"), (r"\bAgreed Upon\b", "متفق عليه"), (r"\bBukhari\b", "البخاري"),
    (r"\bMuslim\b", "مسلم"), (r"\bMukhtasar\b", "مختصر"), (r"\bAfter\b", "بعد"),
    (r"\bAnd\b", "و"), (r"\bMutawatir\b", "متواتر"), (r"\bMatn\b", "المتن"),
    (r"\bHadith\b", "الحديث"), (r"\bWitness\b", "شاهد"), (r"\bThrough Last\b", "حتى"),
]


def grade_ar(g):
    if not g or g == "-":
        return ""
    out = g
    for pat, ar in GRADE_TOKENS:
        out = re.sub(pat, ar, out)
    return out


def scholar_ar(n):
    return SCHOLARS_AR.get(n, n)


# ==================== نصوص ====================
def clean(t):
    """نص الصفحة: مسافات موحّدة مع إبقاء علامات الاتجاه."""
    return re.sub(r"\s+", " ", t or "").strip()


def plain(t):
    """النص المعدّ للعناوين والأوصاف: بلا علامات اتجاه."""
    return re.sub(r"\s+", " ", (t or "").replace("\u200f", "").replace("\u200e", "")).strip()


def cut(t, n):
    if len(t) <= n:
        return t
    return t[:n].rsplit(" ", 1)[0] + "…"


def page_key(n):
    """اسم ملف الصفحة: 1132.2 ← 1132-2 ، «ملحق 10» ← mulhaq-10."""
    s = str(n)
    if s.startswith("ملحق"):
        return "mulhaq-" + s.replace("ملحق", "").strip()
    return s.replace(".", "-")


# ==================== تحميل البيانات ====================
def _fetch(url, cache_dir, name):
    path = os.path.join(cache_dir, name)
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        return open(path, "rb").read()
    req = urllib.request.Request(url, headers={"User-Agent": "riwaq-regen"})
    data = urllib.request.urlopen(req, timeout=180).read()
    os.makedirs(cache_dir, exist_ok=True)
    with open(path, "wb") as f:
        f.write(data)
    return data


def load_book(bid, cache_dir=None, root=ROOT):
    """يرجع قائمة صفوف: [{"n": رقم المصدر, "t": النص, "g": [[حكم, راوٍ]]}]."""
    kind = dict((b[0], b[2]) for b in BOOKS)[bid]
    cache_dir = cache_dir or os.path.join(root, ".cache")
    if kind == "fawaz":
        raw = _fetch(FAWAZ % bid, cache_dir, "%s.json" % bid)
        j = json.loads(raw)
        rows = []
        for h in j["hadiths"]:
            g = []
            for gr in (h.get("grades") or []):
                ga = grade_ar(gr.get("grade"))
                if ga:
                    g.append([ga, scholar_ar(gr.get("name"))])
            rows.append({"n": h["hadithnumber"], "t": h.get("text") or "", "g": g})
        return rows
    if kind == "ahmad":
        raw = b"".join(open(os.path.join(root, "d-ahmad%d.gz" % i), "rb").read() for i in (1, 2, 3))
        j = json.loads(zlib.decompress(raw, 31))
        return [{"n": h[0], "t": h[2] or "", "g": [[h[3], None]] if h[3] else []} for h in j["h"]]
    raw = gzip.decompress(open(os.path.join(root, "d-darimi.gz"), "rb").read())
    j = json.loads(raw)
    return [{"n": h[0], "t": h[1] or "", "g": [[h[2], None]] if h[2] else []} for h in j]


def load_chapters(root=ROOT):
    return json.loads(gzip.decompress(open(os.path.join(root, "d-chapters.gz"), "rb").read()))


def load_splitmap(root=ROOT):
    return json.loads(gzip.decompress(open(os.path.join(root, "d-splitmap.gz"), "rb").read()))


def chapter_of(chapters, bid, idx):
    """اسم الباب الذي يقع فيه الصف رقم idx (0-based) أو ""."""
    for name, start, end in (chapters.get(bid) or []):
        if start <= idx <= end:
            return name
    return ""


def matn_of(splitmap, bid, idx, text):
    """المتن كما يعرضه التطبيق: من موضع الفصل (بفهرس الصف) ثم قصّ السند الباقي.

    خريطة d-splitmap مفتاحها فهرس الصف في الكتاب لا رقم الحديث (نفس ما يفعله
    applySplits في next-app.js)، وموضع الفصل قد يقع داخل السند قبل كلام النبي ﷺ،
    فنكمّل بنفس قاعدة التطبيق: بعد الموضع نبحث عن أول علامة تنصيص قريبة.
    """
    sp = (splitmap.get(bid) or {}).get(str(idx))
    if sp is None:
        return ""
    try:
        sp = int(sp)
    except (TypeError, ValueError):
        return ""
    if not (0 <= sp < len(text)):
        return ""
    m = text[sp:]
    # إن كان الباقي سندًا يسبق كلام النبي ﷺ، نقصّ إلى ما بعد أول تنصيص قريب
    q = m.find('"')
    if 0 <= q < 220:
        after = m[q + 1:]
        if len(after.strip()) >= 20:
            m = after
    m = re.sub(r'^[\s\u200f"«]+', '', m)
    m = re.sub(r'[»"]+\s*$', '', m).strip()
    return m if len(m) >= 10 else ""


# ==================== القالب ====================
def _j(s):
    """تهريب نص لسياق JSON (لا HTML)."""
    return json.dumps(s, ensure_ascii=False)[1:-1]


def _jsonld(bid, book, n_ar, url, desc):
    base = SITE
    head = ('{"@context":"https://schema.org","@graph":['
            '{"@type":"BreadcrumbList","itemListElement":['
            '{"@type":"ListItem","position":1,"name":"الرئيسية","item":"%s"},'
            '{"@type":"ListItem","position":2,"name":"%s","item":"%sbook-%s.html"},'
            '{"@type":"ListItem","position":3,"name":"حديث %s","item":"%s"}]},'
            % (base, _j(book), base, bid, _j(n_ar), url))
    art = ('{"@type":"Article","headline":"%s","inLanguage":"ar","url":"%s",'
           '"mainEntityOfPage":"%s","isPartOf":{"@type":"Book","name":"%s"},'
           '"publisher":{"@type":"Organization","name":"%s","url":"%s"},'
           '"description":"%s"}]}'
           % (_j("%s — حديث %s" % (book, n_ar)), url, url, _j(book), _j(NAME), base, _j(desc)))
    return head + art


def render_hadith(bid, row, idx, chapters, prev_key, next_key, meta="matn", site=SITE, name=NAME,
                  share=SHARE):
    """صفحة حديث واحدة.

    meta="legacy" يعيد إنتاج الصفحات الحالية حرفيًا (لاختبار المطابقة).
    meta="matn"   يجعل العنوان والوصف يبدآن بالمتن (الإصلاح المطلوب).
    """
    book = BOOK_NAME[bid]
    n = row["n"]
    n_ar = ar_num(n) if isinstance(n, int) else str(n)
    key = page_key(n)
    url = "%sh/%s/%s.html" % (site, bid, key)
    text = clean(row["t"])
    t = plain(row["t"])
    chap = chapter_of(chapters, bid, idx)

    if meta == "legacy":
        title = "%s — حديث %s: %s | %s" % (book, n_ar, t[:70].rstrip(), name)
        desc = (t[:155] + "…") if len(t) > 155 else t
    else:
        matn = ""
        if SPLITMAP_CACHE.get(bid):
            matn = plain(matn_of(SPLITMAP_CACHE, bid, idx, text))
        if not matn:
            matn = t
        if matn:
            head = cut(matn, 70) if len(matn) > 70 else matn
            title = "%s — %s · حديث %s | %s" % (head, book, n_ar, name)
            desc = (matn[:155] + "…") if len(matn) > 155 else matn
        else:
            title = "%s · حديث %s | %s" % (book, n_ar, name)
            desc = ""

    robots = "" if text else '<meta name="robots" content="noindex,follow">\n'
    notice = "" if text else ('    <p class="note-empty">لا يوجد متن لهذا الرقم في المصدر المتاح. '
                              'قد يكون الرقم محجوزًا أو إحالة إلى حديث آخر.</p>\n')

    grades = "    "
    if row["g"]:
        chips = []
        for g, sc in row["g"]:
            if not g:
                continue
            if sc:
                chips.append('<span class="chip"><b>%s</b> — %s</span>' % (esc(g), esc(sc)))
            else:
                chips.append('<span class="chip"><b>%s</b></span>' % esc(g))
        if chips:
            grades = '    <div class="grade">%s</div>' % "".join(chips)

    if chap:
        crumb = ('  <a href="../../index.html">الرئيسية</a><span class="sep">›</span>\n'
                 '  <a href="../../book-%s.html">%s</a><span class="sep">›</span>'
                 '<span>%s</span><span class="sep">›</span>\n  <span>حديث %s</span>\n'
                 % (bid, esc(book), esc(chap), n_ar))
        src = "      المصدر: %s — حديث رقم %s · %s · <a href=\"../../index.html\">%s</a>\n" % (
            esc(book), n_ar, esc(chap), esc(name))
    else:
        crumb = ('  <a href="../../index.html">الرئيسية</a><span class="sep">›</span>\n'
                 '  <a href="../../book-%s.html">%s</a><span class="sep">›</span>\n'
                 '  <span>حديث %s</span>\n' % (bid, esc(book), n_ar))
        src = "      المصدر: %s — حديث رقم %s · <a href=\"../../index.html\">%s</a>\n" % (
            esc(book), n_ar, esc(name))

    prev_html = ('<a href="%s.html" >→ السابق</a>' % prev_key) if prev_key else '<a href="#" aria-disabled="true">→ السابق</a>'
    next_html = ('<a href="%s.html" >التالي ←</a>' % next_key) if next_key else '<a href="#" aria-disabled="true">التالي ←</a>'

    issue = ("https://github.com/%s/%s/issues/new?title=%s" % (
        sitecfg.OWNER, sitecfg.REPO,
        urllib.parse.quote("خطأ في %s حديث %s" % (book, n))))

    return (
        '<!doctype html>\n'
        '<html lang="ar" dir="rtl" data-theme="light">\n'
        '<head>\n'
        '<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        '<title>%s</title>\n'
        '<meta name="description" content="%s">\n'
        '%s'
        '<link rel="canonical" href="%s">\n'
        '<meta property="og:type" content="article">\n'
        '<meta property="og:site_name" content="%s">\n'
        '<meta property="og:locale" content="ar_AR">\n'
        '<meta property="og:title" content="%s">\n'
        '<meta property="og:description" content="%s">\n'
        '<meta property="og:url" content="%s">\n'
        '<meta property="og:image" content="%s%s">\n'
        '<meta name="twitter:card" content="summary_large_image">\n'
        '<meta name="theme-color" content="#193D32">\n'
        '<link rel="icon" href="../../favicon-192.png">\n'
        '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Amiri:wght@400;700&display=swap">\n'
        '<link rel="stylesheet" href="../../reader.css">\n'
        '<script type="application/ld+json">%s</script>\n'
        '</head>\n'
        '<body>\n'
        '<header class="topbar">\n'
        '  <a class="brand" href="../../index.html">%s</a>\n'
        '  <span class="spacer"></span>\n'
        '  <button class="icon-btn" id="themeBtn" aria-label="تبديل الوضع الليلي">◐</button>\n'
        '  <a class="icon-btn" href="../../index.html" aria-label="البحث في الموقع">⌕</a>\n'
        '</header>\n'
        '\n'
        '<nav class="crumbs" aria-label="مسار التنقل">\n'
        '%s'
        '</nav>\n'
        '\n'
        '<main>\n'
        '  <article class="card">\n'
        '    <span class="badge">%s · حديث رقم %s</span>\n'
        '    <h1>%s — حديث %s</h1>\n'
        '    <p class="matn">%s</p>\n'
        '%s'
        '%s\n'
        '    <div class="src">\n'
        '%s'
        '    </div>\n'
        '  </article>\n'
        '\n'
        '  <div class="actions" id="acts" data-id="%s:%s" data-book="%s" data-num="%s" data-issue="%s"></div>\n'
        '\n'
        '  <nav class="pager">\n'
        '    %s\n'
        '    %s\n'
        '  </nav>\n'
        '</main>\n'
        '<div id="ctrlHost"></div>\n'
        '<script src="../../reader.js" defer></script>\n'
        '</body>\n'
        '</html>\n'
    ) % (
        esc(title), esc(desc), robots, url, esc(name), esc(title), esc(desc), url, site, share,
        _jsonld(bid, book, n_ar, url, desc), esc(name), crumb, esc(book), n_ar, esc(book), n_ar,
        esc(text), notice, grades, src, bid, esc(str(n)), esc(book), n_ar, esc(issue), prev_html, next_html)


def render_chapter(bid, name_ch, start, end, rows, prev_key, next_key, site=SITE, name=NAME, ci=0):
    """صفحة باب: فهرس أحاديث الباب."""
    book = BOOK_NAME[bid]
    items = rows[start:end + 1]
    nums = [r["n"] for r in items]
    url = "%sh/%s/b%d.html" % (site, bid, ci)
    title = "%s — %s | %s" % (name_ch, book, name)
    desc = "%s من %s: %d حديثًا مع النصوص والروابط." % (name_ch, book, len(items))
    lis = []
    for r in items:
        ex = plain(r["t"])
        ex = (ex[:120] + "…") if len(ex) > 120 else ex
        lis.append('      <li><a href="%s.html">حديث %s</a><div class="ex">%s</div></li>'
                   % (page_key(r["n"]), ar_num(page_key(r["n"])), esc(ex)))
    first, last = ar_num(page_key(nums[0])), ar_num(page_key(nums[-1]))
    prev_html = ('<a href="%s.html" >→ الباب السابق</a>' % prev_key) if prev_key else '<a href="#" aria-disabled="true">→ الباب السابق</a>'
    next_html = ('<a href="%s.html" >الباب التالي ←</a>' % next_key) if next_key else '<a href="#" aria-disabled="true">الباب التالي ←</a>'
    return (
        '<!doctype html>\n<html lang="ar" dir="rtl" data-theme="light">\n<head>\n'
        '<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        '<title>%s</title>\n<meta name="description" content="%s">\n'
        '<link rel="canonical" href="%s">\n'
        '<meta property="og:type" content="article">\n'
        '<meta property="og:site_name" content="%s">\n'
        '<meta property="og:locale" content="ar_AR">\n'
        '<meta property="og:title" content="%s">\n'
        '<meta property="og:url" content="%s">\n'
        '<meta name="theme-color" content="#193D32">\n'
        '<link rel="icon" href="../../favicon-192.png">\n'
        '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Amiri:wght@400;700&display=swap">\n'
        '<link rel="stylesheet" href="../../reader.css">\n'
        '<script type="application/ld+json">%s</script>\n'
        '<style>.toc{list-style:none;padding:0;margin:10px 0}.toc li{border-bottom:1px solid var(--line);padding:10px 0}.toc a{font-weight:600}.ex{color:var(--soft);font-size:14px;font-family:var(--matn);margin-top:4px}</style>\n'
        '</head>\n<body>\n'
        '<header class="topbar">\n'
        '  <a class="brand" href="../../index.html">%s</a>\n'
        '  <span class="spacer"></span>\n'
        '  <a class="icon-btn" href="../../book-%s.html" aria-label="صفحة الكتاب">⌂</a>\n'
        '</header>\n'
        '<nav class="crumbs" aria-label="مسار التنقل">\n'
        '  <a href="../../index.html">الرئيسية</a><span class="sep">›</span>\n'
        '  <a href="../../book-%s.html">%s</a><span class="sep">›</span>\n'
        '  <span>%s</span>\n'
        '</nav>\n'
        '<main>\n'
        '  <article class="card">\n'
        '    <span class="badge">%s</span>\n'
        '    <h1>%s</h1>\n'
        '    <p class="src">أحاديث هذا الباب: %s حديثًا — الأرقام من %s إلى %s. الأرقام كما في المصدر.</p>\n'
        '    <ol class="toc">\n'
        '%s\n'
        '    </ol>\n'
        '  </article>\n'
        '  <nav class="pager">\n'
        '    %s\n'
        '    %s\n'
        '  </nav>\n'
        '</main>\n'
        '</body>\n</html>\n'
    ) % (
        esc(title), esc(desc), url, esc(name), esc(title), url,
        json.dumps({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "الرئيسية", "item": site},
            {"@type": "ListItem", "position": 2, "name": book, "item": "%sbook-%s.html" % (site, bid)},
            {"@type": "ListItem", "position": 3, "name": name_ch, "item": url},
        ]}, ensure_ascii=False, separators=(",", ":")),
        esc(name), bid, bid, esc(book), esc(name_ch), esc(book), esc(name_ch),
        ar_num(len(items)), first, last, "\n".join(lis), prev_html, next_html)


SPLITMAP_CACHE = {}
