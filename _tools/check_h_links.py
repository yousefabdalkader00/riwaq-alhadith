#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""فحص روابط صفحات الأحاديث: كل href/src داخلي يجب أن يشير إلى ملف موجود.

  python3 tools/check_h_links.py h      # كما في workflow إعادة التوليد
  python3 tools/check_h_links.py        # الافتراضي h

يُبنى فهرس ملفات مجلد الأحاديث مرة واحدة، وتُفحص الأهداف خارجه
(index.html وbook-*.html وreader.css...) بوجودها على القرص مع تخزين
مؤقت، فيمر على ~68 ألف صفحة بسرعة ومن غير شبكة.

الروابط الخارجية تُتخطى، عدا روابط موقعنا نفسه المطلقة
(https://...github.io/riwaq-alhadith/...) فهي داخلية وتُفحص.
يخرج بـ 1 لو وُجد رابط مكسور واحد، وبـ 0 لو الكل سليم.
"""
import json
import os
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import unquote, urlsplit

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
RE_REF = re.compile(rb'(?:href|src)\s*=\s*"([^"]+)"|(?:href|src)\s*=\s*\'([^\']+)\'')
SKIP_PREFIXES = ("mailto:", "tel:", "data:", "javascript:", "#")


def site_base():
    """(رابط الموقع الكامل، مساره الأساسي) من site.json إن وُجد."""
    try:
        with open(os.path.join(REPO, "site.json"), encoding="utf-8") as f:
            url = json.load(f)["site_url"]
    except (OSError, ValueError, KeyError):
        return "", "/riwaq-alhadith/"
    return url, urlsplit(url).path or "/"


def main(argv):
    h_dir = os.path.abspath(argv[1] if len(argv) > 1 else "h")
    if not os.path.isdir(h_dir):
        print("check_h_links: مجلد غير موجود: %s" % h_dir)
        return 2
    root = os.path.dirname(h_dir)          # جذر الموقع = أبو مجلد الأحاديث
    h_name = os.path.basename(h_dir)
    site_url, base_path = site_base()

    # فهرس ملفات مجلد الأحاديث مرة واحدة (مسارات نسبية من جذر الموقع)
    files = set()
    pages = []
    for dirpath, _dirs, names in os.walk(h_dir):
        rel_dir = os.path.relpath(dirpath, root)
        for name in names:
            rel = os.path.join(rel_dir, name).replace(os.sep, "/")
            files.add(rel)
            if name.endswith(".html"):
                pages.append((os.path.join(dirpath, name), rel))
    pages.sort(key=lambda p: p[1])

    exists_cache = {}

    def exists(rel):
        """هل يوجد هدف نسبي من جذر الموقع؟ (مجلد = فيه index.html)"""
        if rel in files:
            return True
        if rel not in exists_cache:
            target = os.path.join(root, rel)
            exists_cache[rel] = os.path.isfile(target) or os.path.isfile(
                os.path.join(target, "index.html"))
        return exists_cache[rel]

    def check_page(page):
        path, rel = page
        page_dir = os.path.dirname(rel)
        with open(path, "rb") as f:
            data = f.read()
        found, count = [], 0
        for m in RE_REF.finditer(data):
            ref = (m.group(1) or m.group(2)).decode("utf-8", "replace").strip()
            if not ref or ref.startswith(SKIP_PREFIXES):
                continue
            if site_url and ref.startswith(site_url):
                ref = base_path + ref[len(site_url):]
            elif ref.startswith(("http://", "https://", "//")):
                continue
            target_path = unquote(urlsplit(ref).path)
            if not target_path:
                continue
            if target_path.startswith(base_path):
                target = target_path[len(base_path):]
            elif target_path.startswith("/"):
                target = target_path.lstrip("/")
            else:
                target = os.path.normpath(os.path.join(page_dir, target_path))
            target = target.replace(os.sep, "/")
            if target in (".", ""):
                target = "index.html"
            count += 1
            if target.startswith("../") or not exists(target):
                found.append((rel, ref))
        return count, found

    broken = []
    refs = 0
    with ThreadPoolExecutor(max_workers=8) as pool:
        for count, found in pool.map(check_page, pages):
            refs += count
            broken.extend(found)

    print("check_h_links: dir=%s pages=%d refs=%d broken=%d"
          % (h_name, len(pages), refs, len(broken)))
    for page, ref in broken[:20]:
        print("BROKEN %s -> %s" % (page, ref))
    if len(broken) > 20:
        print("... و%d رابطًا مكسورًا آخر" % (len(broken) - 20))
    return 1 if broken else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
