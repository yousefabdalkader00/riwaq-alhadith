#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""فحص SEO لصفحات الأحاديث المولّدة — ما يعد به القالب فقط (pages_lib).

  python3 tools/test_h_seo.py h      # كما في workflow إعادة التوليد
  python3 tools/test_h_seo.py        # الافتراضي h

لكل صفحة في h/**/*.html (أحاديث وأبواب):
  - <title> موجود وغير فارغ ولا يبدأ بسند (حدثنا فلان...)؛
  - meta description موجود وغير فارغ؛
  - canonical موجود ويشير إلى مسار الصفحة نفسه؛
  - JSON-LD موجود وقابل للتحليل و@context فيه schema.org؛
  - noindex على الصفحات الفارغة/الفجوات فقط، وموجود عليها حتمًا.
يمر على ~68 ألف صفحة من غير شبكة، ويخرج بـ 1 عند أي فشل.
"""
import html as html_mod
import json
import os
import re
import sys
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
try:
    from pages_lib import isnad_start
except Exception:  # بديل مطابق لقاعدة pages_lib لو تعذّر الاستيراد
    _DIAC = re.compile(r"[\u064b-\u0652\u0640\u200f\u200e]")

    def isnad_start(t):
        s = _DIAC.sub("", t or "").strip()
        return bool(re.match(
            r"^(و)?(حدثنا|حدثني|أخبرنا|أخبرني|أنبأنا|قال حدثنا|قال حدثني|"
            r"قال أخبرنا|قال أخبرني|وحدثنا|وحدثني|وعن|عن\s+(?!النبي|رسول))", s))

RE_TITLE = re.compile(r"<title>(.*?)</title>", re.S)
RE_DESC = re.compile(r'<meta name="description" content="([^"]*)"')
RE_CANON = re.compile(r'<link rel="canonical" href="([^"]+)"')
RE_ROBOTS = re.compile(r'<meta name="robots" content="([^"]*)"')
RE_JSONLD = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)
EMPTY_MARK = "note-empty"  # علامة صفحة الرقم بلا متن في القالب


def title_is_isnad(title):
    """العنوان يبدأ بسند؟ صيغة المتن: «المتن — الكتاب · حديث ن | الموقع»،
    والصيغة القديمة: «الكتاب — حديث ن: حدثنا فلان...»."""
    head = title.split(" — ")[0]
    if isnad_start(title) or isnad_start(head):
        return True
    if " · حديث " not in title and ": " in title:
        return isnad_start(title.split(": ", 1)[1])
    return False


def main(argv):
    h_dir = os.path.abspath(argv[1] if len(argv) > 1 else "h")
    if not os.path.isdir(h_dir):
        print("test_h_seo: مجلد غير موجود: %s" % h_dir)
        return 2
    h_name = os.path.basename(h_dir)

    pages = []
    for dirpath, _dirs, names in os.walk(h_dir):
        for name in names:
            if name.endswith(".html"):
                pages.append(os.path.join(dirpath, name))
    pages.sort()

    fails = Counter()
    examples = defaultdict(list)

    def fail(kind, rel, detail=""):
        fails[kind] += 1
        if len(examples[kind]) < 5:
            examples[kind].append(rel + ((" :: " + detail) if detail else ""))

    def check_page(path):
        found = []

        def fail(kind, rel, detail=""):
            found.append((kind, rel, detail))

        rel_in_h = os.path.relpath(path, h_dir).replace(os.sep, "/")
        rel = h_name + "/" + rel_in_h
        with open(path, encoding="utf-8", errors="replace") as f:
            page = f.read()
        head = page.split("</head>", 1)[0]

        m = RE_TITLE.search(head)
        title = html_mod.unescape(m.group(1)).strip() if m else ""
        if not title:
            fail("title-missing", rel)
        elif title_is_isnad(title):
            fail("title-isnad", rel, title[:80])

        m = RE_DESC.search(head)
        if not m or not html_mod.unescape(m.group(1)).strip():
            fail("description-empty", rel)

        m = RE_CANON.search(head)
        if not m:
            fail("canonical-missing", rel)
        elif not m.group(1).split("?")[0].rstrip("/").endswith("/" + rel):
            # نسخة رقم مكررة (1132-2): canonicalها للرقم الأساسي مقصود
            import re as _re
            base = _re.sub(r"-\d+\.html$", ".html", rel)
            if not (_re.search(r"/\d+-\d+\.html$", rel)
                    and m.group(1).split("?")[0].rstrip("/").endswith("/" + base)):
                fail("canonical-mismatch", rel, m.group(1))

        m = RE_JSONLD.search(head)
        if not m:
            fail("jsonld-missing", rel)
        else:
            try:
                data = json.loads(m.group(1))
                if "schema.org" not in str(data.get("@context", "")):
                    fail("jsonld-context", rel)
            except ValueError:
                fail("jsonld-invalid", rel)

        m = RE_ROBOTS.search(head)
        noindex = bool(m and "noindex" in m.group(1))
        empty_page = EMPTY_MARK in page
        if empty_page and not noindex:
            fail("empty-without-noindex", rel)
        elif noindex and not empty_page:
            fail("noindex-on-content", rel)
        return noindex, found

    noindex_pages = 0
    with ThreadPoolExecutor(max_workers=8) as pool:
        for noindex, found in pool.map(check_page, pages):
            noindex_pages += 1 if noindex else 0
            for kind, rel, detail in found:
                fail(kind, rel, detail)

    total = sum(fails.values())
    print("test_h_seo: dir=%s pages=%d noindex=%d failures=%d"
          % (h_name, len(pages), noindex_pages, total))
    for kind in sorted(fails):
        print("FAIL %s: %d" % (kind, fails[kind]))
        for ex in examples[kind]:
            print("  e.g. %s" % ex)
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
