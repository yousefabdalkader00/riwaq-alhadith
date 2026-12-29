#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""إصلاح عناوين وأوصاف صفحات الأحاديث في مكانها (بند ٥ و٤ من تقرير التدقيق).

يقرأ الصفحة كما هي، ويستخرج متن الحديث من نصها نفسه بفاصل السند/المتن
المحفوظ في d-splitmap.gz، ثم يعيد كتابة سطور الرأس فقط:
  <title> / description / og:title / og:description / description داخل JSON-LD
ويضيف noindex وتنبيهًا للصفحات التي لا متن لها في المصدر.
لا يلمس بقية الصفحة (النص والسند والتنقل تبقى كما هي حرفيًا).

  python3 tools/fix_page_meta.py --dry-run            # إحصاء فقط
  python3 tools/fix_page_meta.py --limit 20           # تجربة على 20 صفحة
  python3 tools/fix_page_meta.py --out /tmp/h-fixed   # نسخة معدّلة في مجلد آخر
  python3 tools/fix_page_meta.py                      # تعديل h في مكانه
"""
import argparse
import html
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import pages_lib as P  # noqa: E402

TITLE_MAX = 70
DESC_MAX = 155
EMPTY_NOTE = ('<p class="note-empty">لا يوجد متن لهذا الرقم في المصدر المتاح. '
              'قد يكون الرقم محجوزًا أو إحالة إلى حديث آخر.</p>')

RE_TITLE = re.compile(r"<title>(.*?)</title>")
RE_DESC = re.compile(r'<meta name="description" content="(.*?)">')
RE_OG_T = re.compile(r'<meta property="og:title" content="(.*?)">')
RE_OG_D = re.compile(r'<meta property="og:description" content="(.*?)">')
RE_ROBOTS = re.compile(r'<meta name="robots"')
RE_MATN = re.compile(r'(<p class="matn">)(.*?)(</p>)', re.S)
RE_JSONLD = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)
RE_ID = re.compile(r'data-id="([a-z]+):([^"]+)"')


def build_meta(book, n_disp, matn):
    if not matn:
        return ("%s · حديث %s | %s" % (book, n_disp, P.NAME), "")
    head = P.cut(matn, TITLE_MAX) if len(matn) > TITLE_MAX else matn
    title = "%s — %s · حديث %s | %s" % (head, book, n_disp, P.NAME)
    desc = (matn[:DESC_MAX] + "…") if len(matn) > DESC_MAX else matn
    return (title, desc)


def fix_one(path, splitmap, dry=True, idxmap=None):
    """يرجع (حالة, تفاصيل). الحالات: changed / same / skipped / empty."""
    src = open(path, encoding="utf-8").read()
    m = RE_ID.search(src)
    if not m:
        return "skipped", "بلا data-id"
    bid, key = m.group(1), m.group(2)
    book = P.BOOK_NAME.get(bid)
    if not book:
        return "skipped", "كتاب غير معروف"
    mm = RE_MATN.search(src)
    body = mm.group(2) if mm else ""
    text = P.clean(html.unescape(body))
    matn = ""
    if text and idxmap is not None:
        idx = idxmap.get(bid, {}).get(key)
        if idx is not None:
            matn = P.plain(P.matn_of(splitmap, bid, idx, text))
    if text and (not matn or P.isnad_start(matn)):
        matn = P.heuristic_matn(text) or matn
    n_disp = P.ar_num(key) if key.isdigit() else key
    title, desc = build_meta(book, n_disp, matn)

    out = src
    out = RE_TITLE.sub(lambda _: "<title>%s</title>" % P.esc(title), out, count=1)
    out = RE_DESC.sub(lambda _: '<meta name="description" content="%s">' % P.esc(desc), out, count=1)
    out = RE_OG_T.sub(lambda _: '<meta property="og:title" content="%s">' % P.esc(title), out, count=1)
    out = RE_OG_D.sub(lambda _: '<meta property="og:description" content="%s">' % P.esc(desc), out, count=1)

    def _json(m2):
        try:
            import json
            j = json.loads(m2.group(2))
        except ValueError:
            return m2.group(0)
        for node in j.get("@graph", []):
            if node.get("@type") == "Article":
                node["description"] = desc
        return m2.group(1) + json.dumps(j, ensure_ascii=False, separators=(",", ":")) + m2.group(3)
    out = RE_JSONLD.sub(_json, out, count=1)

    if not text:
        if not RE_ROBOTS.search(out):
            out = out.replace('<link rel="canonical"',
                              '<meta name="robots" content="noindex,follow">\n<link rel="canonical"', 1)
        if EMPTY_NOTE not in out:
            out = out.replace('<p class="matn"></p>', '<p class="matn"></p>\n    ' + EMPTY_NOTE, 1)

    if out == src:
        return ("empty" if not text else "same"), ""
    if not dry:
        with open(path, "w", encoding="utf-8") as f:
            f.write(out)
    return ("empty" if not text else "changed"), ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=os.path.join(ROOT, "h"))
    ap.add_argument("--out", default="", help="مجلد بديل للنسخة المعدّلة")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--books", default="")
    ap.add_argument("--cache", default=os.path.join(ROOT, ".cache"))
    ap.add_argument("--no-data", action="store_true", help="بلا بيانات: يستخدم نص الصفحة كما هو")
    args = ap.parse_args()

    splitmap = P.load_matnmap(ROOT)
    books = set(args.books.split(",")) if args.books else None
    idxmap = {}
    if not args.no_data:
        for bid in (books or P.BOOK_ORDER):
            rows = P.load_book(bid, args.cache, ROOT)
            idxmap[bid] = {P.page_key(r["n"]): i for i, r in enumerate(rows)}
    stats = {"changed": 0, "same": 0, "skipped": 0, "empty": 0}
    n = 0
    for bid in sorted(os.listdir(args.root)):
        d = os.path.join(args.root, bid)
        if not os.path.isdir(d) or (books and bid not in books):
            continue
        outd = os.path.join(args.out, bid) if args.out else d
        if args.out:
            os.makedirs(outd, exist_ok=True)
        for name in sorted(os.listdir(d)):
            if not name.endswith(".html"):
                continue
            p = os.path.join(d, name)
            if args.out:
                # نسخة: ننسخ الملف أولًا ثم نعدّل النسخة
                target = os.path.join(outd, name)
                if not os.path.exists(target):
                    with open(target, "w", encoding="utf-8") as f:
                        f.write(open(p, encoding="utf-8").read())
                p = target
            st, _ = fix_one(p, splitmap, dry=args.dry_run, idxmap=idxmap)
            stats[st] += 1
            n += 1
            if args.limit and n >= args.limit:
                print(stats)
                return 0
    print(stats)
    return 0


if __name__ == "__main__":
    sys.exit(main())
