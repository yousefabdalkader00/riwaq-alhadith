#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يعيد بناء خرائط الموقع من الملفات الفعلية، ويستبعد الصفحات بلا متن (noindex).

  python3 tools/gen_sitemaps.py            # كتابة
  python3 tools/gen_sitemaps.py --check    # التحقق فقط
"""
import argparse
import datetime
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
import sitecfg  # noqa: E402

SITE = sitecfg.SITE_URL
LIMIT = 22500
ORDER = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik", "ahmed", "darimi"]


def sort_key(path):
    bid = os.path.basename(os.path.dirname(path))
    name = os.path.basename(path)[:-5]
    if name.startswith("b"):
        return (ORDER.index(bid), 1, int(name[1:]), 0)
    m = re.match(r"^(\d+)(?:-(\d+))?$", name)
    if m:
        return (ORDER.index(bid), 0, int(m.group(1)), int(m.group(2) or 0))
    m = re.match(r"^mulhaq-(\d+)$", name)
    if m:
        return (ORDER.index(bid), 2, int(m.group(1)), 0)
    return (ORDER.index(bid), 3, 0, 0)


def urls():
    out = []
    for bid in ORDER:
        for p in sorted(glob.glob(os.path.join(ROOT, "h", bid, "*.html")), key=sort_key):
            head = open(p, encoding="utf-8").read(3000)
            if 'name="robots" content="noindex' in head:
                continue
            lm = datetime.date.fromtimestamp(os.path.getmtime(p)).isoformat()
            out.append(("%sh/%s/%s" % (SITE, bid, os.path.basename(p)), lm))
    return out


def build(all_urls):
    files = {}
    chunks = [all_urls[i:i + LIMIT] for i in range(0, len(all_urls), LIMIT)]
    for i, ch in enumerate(chunks, 1):
        body = ['<?xml version="1.0" encoding="UTF-8"?>',
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
        for u, lm in ch:
            body.append("  <url><loc>%s</loc><lastmod>%s</lastmod><changefreq>yearly</changefreq><priority>0.6</priority></url>" % (u, lm))
        body.append("</urlset>")
        files["sitemap-hadith-%d.xml" % i] = "\n".join(body) + "\n"
    index = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
             "  <sitemap><loc>%ssitemap-pages.xml</loc><lastmod>%s</lastmod></sitemap>" % (SITE, datetime.date.today().isoformat())]
    for name in files:
        lm = max((d for _, d in chunks[int(name.split("-")[-1].split(".")[0]) - 1]), default=datetime.date.today().isoformat())
        index.append("  <sitemap><loc>%s%s</loc><lastmod>%s</lastmod></sitemap>" % (SITE, name, lm))
    index.append("</sitemapindex>")
    files["sitemap.xml"] = "\n".join(index) + "\n"
    return files


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    all_urls = urls()
    files = build(all_urls)
    bad = []
    for name, content in files.items():
        p = os.path.join(ROOT, name)
        cur = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
        if cur != content:
            bad.append(name)
            if not args.check:
                open(p, "w", encoding="utf-8").write(content)
    print("urls=%d files=%s changed=%s" % (len(all_urls), list(files), bad))
    if args.check and bad:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
