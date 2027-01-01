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
    # فصل التخريج عن الدرجة: «Sahih Bukhari (142)» إحالة لا درجة
    out = re.sub(r"Sahih\s*-?\s*Bukhari\s+And\s+Muslim", "أخرجه البخاري ومسلم", out, flags=re.I)
    out = re.sub(r"Isnaad\s+Sahih\s+Bukhari\s+And\s+Muslim", "إسناده صحيح، أخرجه البخاري ومسلم", out, flags=re.I)
    out = re.sub(r"Sahih\s+Bukhari\s*\((\d+)\)", r"في صحيح البخاري (\1)", out, flags=re.I)
    out = re.sub(r"Sahih\s+Muslim\s*\((\d+)\)", r"في صحيح مسلم (\1)", out, flags=re.I)
    out = re.sub(r"^Sahih\s+Bukhari$", "أخرجه البخاري", out, flags=re.I)
    out = re.sub(r"^Sahih\s+Muslim$", "أخرجه مسلم", out, flags=re.I)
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


# ==================== الشروح (OpenITI) ====================
# النص من نفس خريطة sharh-patch.js ونفس المصادر، ويُخزَّن في d-sharhtext.json.gz
# المولَّد بـ_tools/gen_sharhtext.py. الصفحة تحمل الشرح كاملًا مطويًّا (details)
# فيقرأه محرك البحث بلا جافاسكربت، ولا يحتاج الزائر جلبًا عند الفتح.
SHARH_FILE = os.path.join(ROOT, "d-sharhtext.json.gz")
SHARH_DATA = None
SHARH_SRC = None


def _sharh_sources():
    """عنوان الشرح ومصدره ورابطه من sharh-patch.js — مصدر واحد للحقيقة."""
    global SHARH_SRC
    if SHARH_SRC is not None:
        return SHARH_SRC
    SHARH_SRC = {}
    path = os.path.join(ROOT, "sharh-patch.js")
    if not os.path.exists(path):
        return SHARH_SRC
    src = open(path, encoding="utf-8").read()
    for m in re.finditer(r"^    ([a-z]+): \{\n(.*?)^    \}", src, re.S | re.M):
        bid, body = m.group(1), m.group(2)
        def grab(key):
            mm = re.search(key + r': "([^"]*)"', body)
            return mm.group(1) if mm else ""
        SHARH_SRC[bid] = {"title": grab("title"), "btn": grab("btn"), "src": grab("src"), "url": grab("url")}
    return SHARH_SRC


def load_sharh():
    global SHARH_DATA
    if SHARH_DATA is None:
        SHARH_DATA = {}
        if os.path.exists(SHARH_FILE):
            with gzip.open(SHARH_FILE, "rt", encoding="utf-8") as f:
                SHARH_DATA = json.load(f)
    return SHARH_DATA


def sharh_of(bid, n):
    """فقرات شرح الحديث أو [] إن لم يكن له شرح متحقق."""
    data = load_sharh()
    book = data.get(bid) or {}
    key = str(int(n)) if isinstance(n, float) and n.is_integer() else str(n)
    return book.get(key) or []


def render_sharh(bid, n):
    """قسم الشرح المطويّ داخل صفحة الحديث (محتوى حقيقي، بلا جافاسكربت)."""
    paras = sharh_of(bid, n)
    if not paras:
        return ""
    meta = _sharh_sources().get(bid) or {}
    title = meta.get("title") or "شرح الحديث"
    btn = meta.get("btn") or "الشرح"
    src = meta.get("src") or ""
    url = meta.get("url") or ""
    body = "".join("<p>%s</p>" % esc(p) for p in paras)
    link = (' <a href="%s" target="_blank" rel="noopener">النص الكامل في OpenITI</a>' % esc(url)) if url else ""
    return (
        '\n  <section class="sharh-sec">\n'
        '    <details class="sharh">\n'
        '      <summary>%s</summary>\n'
        '      <div class="sharh-box">\n'
        '        <h4>%s</h4>\n'
        '        <div class="fb-text">%s</div>\n'
        '        <div class="fb-note">%s%s</div>\n'
        '      </div>\n'
        '    </details>\n'
        '  </section>\n'
    ) % (esc(btn), esc(title), body, esc(src), link)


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
        return [{"n": h[0], "t": h[2] or "", "g": [[h[3], "محققو طبعة الرسالة بإشراف شعيب الأرنؤوط"]] if h[3] else []} for h in j["h"]]
    raw = gzip.decompress(open(os.path.join(root, "d-darimi.gz"), "rb").read())
    j = json.loads(raw)
    return [{"n": h[0], "t": h[1] or "", "g": [[h[2], "حسين سلامة أسد"]] if h[2] else []} for h in j]


def load_chapters(root=ROOT):
    return json.loads(gzip.decompress(open(os.path.join(root, "d-chapters.gz"), "rb").read()))


def load_splitmap(root=ROOT):
    return json.loads(gzip.decompress(open(os.path.join(root, "d-splitmap.gz"), "rb").read()))


def load_matnmap(root=ROOT):
    """خريطة فصل السند/المتن الحقيقية التي يستخدمها التطبيق (d-matn-*.js).

    تغطي 64,642 صفًا من 67,284 بنص؛ والباقي يعالجه heuristic_matn.
    (d-splitmap.gz خريطة أقدم وأصغر — لا تُستخدم للعناوين.)
    """
    out = {}
    for i in range(1, 5):
        p = os.path.join(root, "d-matn-%d.js" % i)
        if not os.path.exists(p):
            continue
        s = open(p, encoding="utf-8").read()
        for k, v in re.findall(r'MATN\["([^"]+)"\]="([^"]*)"', s):
            key = "ahmed" if k.split("#")[0] == "ahmad" else k.split("#")[0]
            d = out.setdefault(key, {})
            for pair in v.split(","):
                if pair:
                    a, b = pair.split(":")
                    d[a] = int(b)
    return out


_DIAC = re.compile(r"[\u064b-\u0652\u0640\u200f\u200e]")


def _strip_map(t):
    out, mp = [], []
    for i, ch in enumerate(t):
        if _DIAC.match(ch):
            continue
        out.append(ch)
        mp.append(i)
    return "".join(out), mp


def isnad_start(t):
    """هل يبدأ النص بسند (حدثنا فلان...) لا بمتن؟"""
    s = _DIAC.sub("", t or "").strip()
    return bool(re.match(
        r"^(و)?(حدثنا|حدثني|أخبرنا|أخبرني|أنبأنا|قال حدثنا|قال حدثني|قال أخبرنا|"
        r"قال أخبرني|وحدثنا|وحدثني|وعن|عن\s+(?!النبي|رسول))", s))


_MATN_MARKERS = [
    "قال رسول الله", "أن رسول الله", "ان رسول الله", "أن النبي", "ان النبي",
    "كان رسول الله", "كان النبي", "نهى رسول الله", "نهى النبي", "قال النبي",
    "سئل رسول الله", "سئل النبي", "جاء رجل", "رأيت رسول الله", "سألت رسول الله",
    "قلت يا رسول الله", "قال يا رسول الله", "يا رسول الله", "أن نبي الله",
    "قال لي رسول الله", "سمعت رسول الله", "سمعت النبي", "عن النبي", "عن رسول الله",
    "بينما النبي", "بينما رسول الله", "خرج رسول الله", "دخل رسول الله",
    "أمر رسول الله", "أمر النبي", "رخص رسول الله", "لعن رسول الله",
]


def heuristic_matn(text):
    """استخراج المتن لمن لا تغطيه خريطة d-matn: أول علامة متن، أو كلام مقتبس بعد قال."""
    t = plain(text)
    if not t:
        return ""
    s, mp = _strip_map(t)
    best = None
    for m in _MATN_MARKERS:
        i = s.find(m)
        if i >= 0 and (best is None or i < best):
            best = i
    for q in ("«", '"'):
        i = s.find(q)
        if i > 0 and any(w in s[max(0, i - 40):i] for w in ("قال", "يقول", "قالت", "تقول")):
            cand = i + 1
            if best is None or cand <= best + 60:
                best = cand
            break
    if best is not None:
        if best == 0:
            return t
        if best < len(mp):
            m = t[mp[best]:].strip(' "«»')
            if len(m) >= 10:
                return m
    if not isnad_start(t):
        return t
    cand = [m.end() for m in re.finditer(r"(قال|يقول|قالت|تقول)\s*[:：]", s)]
    cand = [c for c in cand if c < len(s) * 0.75]
    if cand and cand[-1] < len(mp):
        m = t[mp[cand[-1]]:].strip(' "«»')
        if len(m) >= 10 and not isnad_start(m):
            return m
    return ""


def is_reference(matn):
    """حديث إحالة قصير (بمثله/نحوه/بهذا...) لا متن مستقل له."""
    s = _DIAC.sub("", matn or "").strip(" .\"«»")
    return bool(re.match(r"^(بمثله|نحوه|مثله|بمعناه|بنحو|بهذا|بذلك|بمثل|مثل حديث|نحو حديث|بإسناده|باسناده)\b", s)) and len(s) < 90


def chapter_of(chapters, bid, idx):
    """اسم الباب الذي يقع فيه الصف رقم idx (0-based) أو ""."""
    for name, start, end in (chapters.get(bid) or []):
        if start <= idx <= end:
            return name
    return ""


def chapter_index(chapters, bid, idx):
    """فهرس الباب (لرابط b<ci>.html) أو None."""
    for ci, (name, start, end) in enumerate(chapters.get(bid) or []):
        if start <= idx <= end:
            return ci
    return None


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


def parts_of(bid, idx, text):
    """(السند، المتن) بنفس قاعدة التطبيق: خريطة d-matn ثم قصّ السند الباقي.

    أي شك أو نقص في التغطية => ("", text) أي النص الكامل كما هو، فلا يُفقد نص
    ولا يُنسب كلام إلى غير موضعه.
    """
    if not text:
        return "", ""
    start = None
    sp = (SPLITMAP_CACHE.get(bid) or {}).get(str(idx)) if idx >= 0 else None
    if sp is not None:
        try:
            sp = int(sp)
        except (TypeError, ValueError):
            sp = None
        if sp is not None and 0 <= sp < len(text):
            start = sp
            m = text[sp:]
            q = m.find('"')
            if 0 <= q < 220:
                after = m[q + 1:]
                if len(after.strip()) >= 20:
                    start = sp + q + 1
    if start is None:
        hm = heuristic_matn(text)
        if hm and len(hm) < len(text):
            i = text.find(hm[:40])
            if i > 0:
                start = i
    if not start:
        return "", text
    isnad = re.sub(r'[\s\u200f"\u00ab]+$', '', text[:start]).strip()
    matn = re.sub(r'^[\s\u200f"\u00ab]+', '', text[start:])
    matn = re.sub(r'[\u00bb"]+\s*$', '', matn).strip()
    if len(plain(matn)) < 10 or not isnad or isnad_start(plain(matn)):
        return "", text
    # حارس علمي: الجزء الأول يجب أن يحمل علامة سند صريحة، وإلا فالفصل خاطئ
    # وقد يُعرض متن الحديث على أنه سند. عند الشك: النص كامل كما هو.
    flat = _DIAC.sub("", isnad)
    if not re.search(r"(حدثنا|حدثني|أخبرنا|أخبرني|أنبأنا|سمعت|روى|عن\s|قال|قالت|يعني)", flat):
        return "", text
    if len(plain(isnad)) + len(plain(matn)) < int(len(plain(text)) * 0.9):
        return "", text
    return isnad, matn


# ==================== القالب ====================
def _j(s):
    """تهريب نص لسياق JSON (لا HTML)."""
    return json.dumps(s, ensure_ascii=False)[1:-1]


def _jsonld(bid, book, n_ar, url, desc, headline=None):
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
           % (_j(headline or "%s — حديث %s" % (book, n_ar)), url, url, _j(book), _j(NAME), base, _j(desc)))
    return head + art


def render_hadith(bid, row, idx, chapters, prev_key, next_key, meta="matn", site=SITE, name=NAME,
                  share=SHARE, prev_info=None, next_info=None, near_items=None):
    """صفحة حديث واحدة.

    meta="legacy" يعيد إنتاج الصفحات الحالية حرفيًا (لاختبار المطابقة).
    meta="matn"   يجعل العنوان والوصف يبدآن بالمتن (الإصلاح المطلوب).
    """
    book = BOOK_NAME[bid]
    n = row["n"]
    n_ar = ar_num(n) if isinstance(n, int) else str(n)
    key = page_key(n)
    url = "%sh/%s/%s.html" % (site, bid, key)
    # نسخ الأرقام المكررة (1132-2) canonicalها للرقم الأساسي حتى لا تنافسه
    canon = re.sub(r"-\d+\.html$", ".html", url) if re.search(r"^\d+-\d+$", key) else url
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
        if not matn or isnad_start(matn):
            matn = heuristic_matn(t) or matn
        if not text:
            title = "%s · حديث %s | %s" % (book, n_ar, name)
            desc = ("لا يوجد متن لحديث رقم %s في %s في المصدر المتاح؛ الرقم محجوز في ترقيم المصدر "
                    "أو إحالة إلى حديث آخر. تصفح أقرب الأحاديث نصًا في %s." % (n_ar, book, name))
        elif matn and not isnad_start(matn) and not is_reference(matn):
            head = cut(matn, 70) if len(matn) > 70 else matn
            title = "%s — %s · حديث %s | %s" % (head, book, n_ar, name)
            # وصف فريد: المتن ثم الكتاب ورقم الحديث، فلا يتكرر وصف بين صفحتين (P3-5)
            tail = " — %s، حديث %s" % (book, n_ar)
            room = max(60, 152 - len(tail))
            d0 = matn[:room].rstrip()
            desc = (d0 + "…" if len(matn) > len(d0) else d0) + tail
        elif is_reference(matn) or is_reference(t):
            # إحالة إلى حديث سابق: عنوان صادق من الباب، لا سند ولا اختراع متن
            head = chap or "حديث محال إلى ما قبله"
            title = "%s — %s · حديث %s | %s" % (head, book, n_ar, name)
            desc = ("حديث رقم %s في %s إحالة في المصدر إلى حديث قبله (%s)، "
                    "ونص الإحالة كما في المصدر: %s" % (n_ar, book, head, cut(matn or t, 110)))
        else:
            head = chap or book
            title = "%s — %s · حديث %s | %s" % (head, book, n_ar, name)
            desc = ("حديث رقم %s في %s%s، نصه الكامل بسنده ومتنه كما في المصدر، "
                    "مع درجته ونسبته إلى مصدره في %s."
                    % (n_ar, book, (" — " + chap) if chap else "", name))

    robots = "" if text else '<meta name="robots" content="noindex,follow">\n'
    if text:
        notice = ""
    else:
        near = []
        if prev_info:
            near.append('<a href="%s.html">الحديث السابق بنص: رقم %s</a>' % (prev_info[0], prev_info[1]))
        if next_info:
            near.append('<a href="%s.html">الحديث التالي بنص: رقم %s</a>' % (next_info[0], next_info[1]))
        near_html = ('<p class="note-near">أقرب الأحاديث بنص: %s</p>\n' % " · ".join(near)) if near else ""
        intro_note = ""
        if chap and "مقدمة" in chap:
            intro_note = (" وهذا الرقم يقع في «%s» في ترقيم المصدر، وهي مقدمة الكتاب "
                          "لا حديث مرفوع؛ فليس لها متن حديث." % chap)
        notice = ('    <p class="note-empty">لا يوجد متن لهذا الرقم في المصدر المتاح. '
                  'قد يكون الرقم محجوزًا في ترقيم المصدر أو إحالة إلى حديث آخر، '
                  'ولم نضع له نصًا من عندنا.' + intro_note + '</p>\n    ' + near_html)

    # متن أولًا، والسند مطويًا (P1-1): لا يرى القارئ سلسلة رواة قبل كلام النبي ﷺ
    isnad, matn_body = parts_of(bid, idx, text)
    if isnad and matn_body:
        body_html = ('    <p class="matn">%s</p>\n'
                     '    <details class="isnad"><summary>السند</summary>'
                     '<p class="isnad-t">%s</p></details>\n' % (esc(matn_body), esc(isnad)))
    else:
        body_html = '    <p class="matn">%s</p>\n' % esc(text)

    # غياب الحكم في الصحيحين يُشرح ولا يُترك فراغًا (P1-4)
    grade_note = ""
    if text and not row["g"] and bid in ("bukhari", "muslim"):
        grade_note = ('    <p class="note-grade">%s من الصحيحين المتفق على صحتهما، ولم يسجّل المصدر '
                      'حكمًا فرديًا لهذا الحديث؛ فلا نضع حكمًا من عندنا.</p>\n' % esc(book))

    near_html = ""
    if near_items:
        items = "".join('<a href="%s.html">حديث %s</a>' % (k, na) for k, na in near_items)
        near_html = ('  <section class="near" aria-label="أحاديث قريبة">\n'
                     '    <h2>أحاديث قريبة</h2>\n'
                     '    <div class="near-list">%s</div>\n  </section>\n' % items)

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
        ci = chapter_index(chapters, bid, idx)
        ch_inner = ('<a href="b%d.html">%s</a>' % (ci, esc(chap))) if ci is not None else ('<span>%s</span>' % esc(chap))
        crumb = ('  <a href="../../index.html">الرئيسية</a><span class="sep">›</span>\n'
                 '  <a href="../../book-%s.html">%s</a><span class="sep">›</span>'
                 '%s<span class="sep">›</span>\n  <span>حديث %s</span>\n'
                 % (bid, esc(book), ch_inner, n_ar))
        src = "      المصدر: %s — حديث رقم %s · %s · <a href=\"../../index.html\">%s</a>\n" % (
            esc(book), n_ar, esc(chap), esc(name))
    else:
        crumb = ('  <a href="../../index.html">الرئيسية</a><span class="sep">›</span>\n'
                 '  <a href="../../book-%s.html">%s</a><span class="sep">›</span>\n'
                 '  <span>حديث %s</span>\n' % (bid, esc(book), n_ar))
        src = "      المصدر: %s — حديث رقم %s · <a href=\"../../index.html\">%s</a>\n" % (
            esc(book), n_ar, esc(name))

    prev_html = ('<a href="%s.html" aria-label="الحديث السابق">→ السابق</a>' % prev_key) if prev_key else '<a href="#" aria-disabled="true" aria-label="لا يوجد حديث سابق">→ السابق</a>'
    next_html = ('<a href="%s.html" aria-label="الحديث التالي">التالي ←</a>' % next_key) if next_key else '<a href="#" aria-disabled="true" aria-label="لا يوجد حديث تالٍ">التالي ←</a>'

    issue = ("https://github.com/%s/%s/issues/new?title=%s" % (
        sitecfg.OWNER, sitecfg.REPO,
        urllib.parse.quote("خطأ في %s حديث %s" % (book, n))))

    return (
        '<!doctype html>\n'
        '<html lang="ar" dir="rtl" data-theme="light">\n'
        '<head>\n'
        '<meta charset="utf-8">\n'
        '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; base-uri \'self\'; object-src \'none\'; img-src \'self\' data:; style-src \'self\' \'unsafe-inline\'; font-src \'self\' data:; script-src \'self\'; connect-src \'self\' https://hdith.com">\n'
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
        '<meta name="theme-color" content="#F8F5EE">\n'
        '<link rel="icon" href="../../favicon-192.png">\n'
        '<link rel="stylesheet" href="../../fonts.css">\n'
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
        '%s'
        '%s'
        '%s\n'
        '%s'
        '    <div class="src">\n'
        '%s'
        '    </div>\n'
        '  </article>\n'
        '%s'
        '%s\n'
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
        esc(title), esc(desc), robots, canon, esc(name), esc(title), esc(desc), canon, site, share,
        _jsonld(bid, book, n_ar, canon, desc, headline=title.rsplit(" | ", 1)[0]), esc(name), crumb, esc(book), n_ar, esc(book), n_ar,
        body_html, notice, grades, grade_note, src, near_html, render_sharh(bid, n), bid, esc(str(n)), esc(book), n_ar, esc(issue), prev_html, next_html)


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
        ex = heuristic_matn(r["t"]) or plain(r["t"])
        if not plain(r["t"]):
            ex = "لا يوجد متن لهذا الرقم في المصدر المتاح."
        ex = (ex[:120] + "…") if len(ex) > 120 else ex
        lis.append('      <li><a href="%s.html">حديث %s</a><div class="ex">%s</div></li>'
                   % (page_key(r["n"]), ar_num(page_key(r["n"])), esc(ex)))
    first, last = ar_num(page_key(nums[0])), ar_num(page_key(nums[-1]))
    prev_html = ('<a href="%s.html" aria-label="الباب السابق">→ الباب السابق</a>' % prev_key) if prev_key else '<a href="#" aria-disabled="true" aria-label="لا يوجد باب سابق">→ الباب السابق</a>'
    next_html = ('<a href="%s.html" aria-label="الباب التالي">الباب التالي ←</a>' % next_key) if next_key else '<a href="#" aria-disabled="true" aria-label="لا يوجد باب تالٍ">الباب التالي ←</a>'
    return (
        '<!doctype html>\n<html lang="ar" dir="rtl" data-theme="light">\n<head>\n'
        '<meta charset="utf-8">\n'
        '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; base-uri \'self\'; object-src \'none\'; img-src \'self\' data:; style-src \'self\' \'unsafe-inline\'; font-src \'self\' data:; script-src \'self\'; connect-src \'self\' https://hdith.com">\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        '<title>%s</title>\n<meta name="description" content="%s">\n'
        '<link rel="canonical" href="%s">\n'
        '<meta property="og:type" content="article">\n'
        '<meta property="og:site_name" content="%s">\n'
        '<meta property="og:locale" content="ar_AR">\n'
        '<meta property="og:title" content="%s">\n'
        '<meta property="og:url" content="%s">\n'
        '<meta name="theme-color" content="#F8F5EE">\n'
        '<link rel="icon" href="../../favicon-192.png">\n'
        '<link rel="stylesheet" href="../../fonts.css">\n'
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
