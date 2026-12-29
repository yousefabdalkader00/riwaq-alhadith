#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""مصدر واحد لأعداد الأحاديث (بند ٣ من تقرير التدقيق).

يحسب من ملفات البيانات نفسها أربعة تعريفات مختلفة كانت متفرقة في الموقع:
  source_rows      صفوف المصدر كما هي (يشمل الأرقام المكررة)
  unique_numbers   أرقام فريدة (كتاب + رقم)
  with_text        صفوف لها متن
  empty            صفوف بلا متن في المصدر
  pages            صفحات حديث ثابتة (ملف لكل رقم فريد)
  chapter_pages    صفحات أبواب
  static_pages     صفحات ثابتة كلها

يكتب counts.json، ويحدّث الأرقام المكتوبة في الصفحات، ويتحقق من عدم اختلافها.

  python3 tools/counts.py --write     # يكتب counts.json ويحدّث الصفحات
  python3 tools/counts.py --check     # يتحقق فقط (يفشل لو اختلف شيء)
"""
import argparse
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import pages_lib as P  # noqa: E402

COUNTS_PATH = os.path.join(ROOT, "counts.json")


def compute(cache_dir=None):
    cache_dir = cache_dir or os.path.join(ROOT, ".cache")
    chapters = P.load_chapters(ROOT)
    books = {}
    tot = {"source_rows": 0, "unique_numbers": 0, "with_text": 0, "empty": 0,
           "pages": 0, "chapter_pages": 0, "gap_pages": 0,
           "duplicate_numbers": 0, "duplicate_rows": 0}
    for bid in P.BOOK_ORDER:
        rows = P.load_book(bid, cache_dir, ROOT)
        nums = [P.page_key(r["n"]) for r in rows]
        uniq = len(set(nums))
        with_text = sum(1 for r in rows if P.clean(r["t"]))
        # صفحات الأرقام الناقصة: المولّد يكتب صفحة عربية لكل رقم مفقود بين
        # أصغر رقم وأكبر رقم (فجوات أحمد والدارمي)، وهي صفحات منشورة فعلاً.
        ints = set(r["n"] for r in rows if isinstance(r["n"], int))
        gaps = len(set(range(min(ints), max(ints) + 1)) - ints) if ints else 0
        chs = len(chapters.get(bid) or [])
        books[bid] = {
            "name": P.BOOK_NAME[bid],
            "source_rows": len(rows),
            "unique_numbers": uniq,
            "with_text": with_text,
            "empty": len(rows) - with_text,
            "pages": uniq,
            "chapter_pages": chs,
            "gap_pages": gaps,
        }
        for k in ("source_rows", "unique_numbers", "with_text", "empty", "pages", "chapter_pages", "gap_pages"):
            tot[k] += books[bid][k]
        tot["duplicate_rows"] += len(rows) - uniq
    tot["duplicate_numbers"] = tot["duplicate_rows"]  # كل رقم مكرر يزيد صفًا واحدًا هنا
    tot["static_pages"] = tot["pages"] + tot["chapter_pages"] + tot["gap_pages"]
    return {"version": 1, "books": books, "totals": tot}


def ar(n):
    return P.ar_num(n)


def _num(s):
    return int(re.sub(r"[^\d]", "", s))


def update_html(counts, write):
    """يحدّث الأرقام المكتوبة في books.html وصفحات الكتب وnext-app.js."""
    problems = []
    tot = counts["totals"]

    # books.html: جدول الكتب + المقدمة + الرقم الاحتياطي في السكربت
    p = os.path.join(ROOT, "books.html")
    s = open(p, encoding="utf-8").read()
    orig = s
    for bid, b in counts["books"].items():
        pat = re.compile(r'(<a href="book-%s\.html">[^<]*</a></td><td>)([٠-٩٬,]+)(</td>)' % bid)
        m = pat.search(s)
        if not m:
            problems.append("books.html: صف الكتاب %s غير موجود" % bid)
            continue
        if _num(m.group(2)) != b["with_text"]:
            s = pat.sub(lambda mm: mm.group(1) + ar(b["with_text"]) + mm.group(3), s, count=1)
    # رقم المقدمة، والرقم المكتوب في سطر السكربت الذي يستبدله
    m = re.search(r"(للبحث في )([٠-٩]+)( حديثًا)", s)
    if m and _num(m.group(2)) != tot["with_text"]:
        s = s[:m.start(2)] + ar(tot["with_text"]) + s[m.end(2):]
    m = re.search(r"lead\.innerHTML\.replace\(/([٠-٩]+)/", s)
    if m and _num(m.group(1)) != tot["with_text"]:
        s = s[:m.start(1)] + ar(tot["with_text"]) + s[m.end(1):]
    if s != orig:
        if write:
            open(p, "w", encoding="utf-8").write(s)
        else:
            problems.append("books.html: أرقام مختلفة عن counts.json")

    # صفحات الكتب: الوصف والمقدمة والملاحظة
    for bid, b in counts["books"].items():
        p = os.path.join(ROOT, "book-%s.html" % bid)
        if not os.path.exists(p):
            continue
        s = open(p, encoding="utf-8").read()
        orig = s
        nums = set(_num(x) for x in re.findall(r"([٠-٩٬,]{3,})\s+حديثًا", s))
        for old in nums:
            if old == b["with_text"]:
                continue
            s = re.sub(r"(%s)(\s+حديثًا)" % ar(old), lambda m: ar(b["with_text"]) + m.group(2), s)
        if s != orig:
            if write:
                open(p, "w", encoding="utf-8").write(s)
            else:
                problems.append("book-%s.html: أرقام مختلفة عن counts.json" % bid)

    # next-app.js: الرقم الاحتياطي
    p = os.path.join(ROOT, "next-app.js")
    s = open(p, encoding="utf-8").read()
    m = re.search(r"const TOTAL_ROWS = (\d+);", s)
    if not m:
        problems.append("next-app.js: TOTAL_ROWS غير موجود")
    elif int(m.group(1)) != tot["with_text"]:
        s2 = s.replace(m.group(0), "const TOTAL_ROWS = %d;" % tot["with_text"], 1)
        if write:
            open(p, "w", encoding="utf-8").write(s2)
        else:
            problems.append("next-app.js: TOTAL_ROWS = %s بدل %d" % (m.group(1), tot["with_text"]))
    return problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--cache", default="")
    args = ap.parse_args()
    counts = compute(args.cache or None)

    if args.write:
        with open(COUNTS_PATH, "w", encoding="utf-8") as f:
            json.dump(counts, f, ensure_ascii=False, indent=2)
            f.write("\n")
        problems = update_html(counts, write=True)
        print("كتبت counts.json وحدّثت الصفحات")
        for p in problems:
            print("تنبيه:", p)
        print(json.dumps(counts["totals"], ensure_ascii=False))
        return 0

    problems = []
    if not os.path.exists(COUNTS_PATH):
        problems.append("counts.json غير موجود")
    else:
        cur = json.load(open(COUNTS_PATH, encoding="utf-8"))
        if cur.get("totals") != counts["totals"]:
            problems.append("counts.json: الأرقام المحسوبة تختلف عن الملف")
        for bid, b in counts["books"].items():
            if (cur.get("books", {}).get(bid) or {}) != b:
                problems.append("counts.json: أرقام الكتاب %s مختلفة" % bid)
    problems += update_html(counts, write=False)
    for p in problems:
        print("FAIL:", p)
    print("OK" if not problems else "FAILED")
    return 0 if not problems else 1


if __name__ == "__main__":
    sys.exit(main())
