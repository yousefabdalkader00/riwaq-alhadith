#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""فحص روابط داخلي: كل href/src محلي في الصفحات يجب أن يشير إلى ملف موجود.

  python3 tools/check_links.py --sample 500     # عينة عشوائية ثابتة
  python3 tools/check_links.py --all            # كل الصفحات (68 ألف)
"""
import argparse
import glob
import os
import random
import re
import sys
from urllib.parse import unquote, urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RE_REF = re.compile(r'(?:href|src)="([^"]+)"')


def local_refs(page):
    for ref in RE_REF.findall(page):
        if ref.startswith(("http://", "https://", "//", "mailto:", "tel:", "data:", "#", "javascript:")):
            continue
        if "'" in ref or "+" in ref or "${" in ref:
            continue  # قالب جافاسكربت داخل نص، ليس رابطاً ثابتاً
        path = urlsplit(ref).path
        if not path:
            continue
        yield unquote(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sample", type=int, default=0)
    ap.add_argument("--all", action="store_true")
    args = ap.parse_args()
    pages = sorted(glob.glob(os.path.join(ROOT, "*.html")))
    hadith = sorted(glob.glob(os.path.join(ROOT, "h", "*", "*.html")))
    if args.all:
        pages += hadith
    elif args.sample:
        pages += random.Random(99).sample(hadith, min(args.sample, len(hadith)))
    missing = []
    checked = 0
    for p in pages:
        rel_dir = os.path.relpath(os.path.dirname(p), ROOT)
        try:
            page = open(p, encoding="utf-8").read()
        except OSError:
            continue
        for ref in local_refs(page):
            # روابط مطلقة بمسار الموقع (/riwaq-alhadith/...) كما في 404.html
            abs_ref = ref[len("/riwaq-alhadith/"):] if ref.startswith("/riwaq-alhadith/") else None
            if abs_ref is not None:
                target = os.path.normpath(os.path.join(ROOT, abs_ref))
            elif ref.startswith("/"):
                target = os.path.normpath(os.path.join(ROOT, ref.lstrip("/")))
            else:
                target = os.path.normpath(os.path.join(ROOT, rel_dir, ref))
            checked += 1
            if not os.path.exists(target):
                missing.append((os.path.relpath(p, ROOT), ref))
    print("pages=%d refs=%d missing=%d" % (len(pages), checked, len(missing)))
    for m in missing[:40]:
        print("MISSING", m[0], "->", m[1])
    return 0 if not missing else 1


if __name__ == "__main__":
    sys.exit(main())
