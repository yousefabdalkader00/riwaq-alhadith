#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""حراس الجذر: مزامنة design2، انتهاء نافذة حديث اليوم، عناوين/أوصاف
الصفحات الجذرية بلا تكرار، وcanonical وJSON-LD سليمة فيها."""
import datetime
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    fails = []
    index = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    css = open(os.path.join(ROOT, "design2.css"), encoding="utf-8").read()
    m = re.search(r'<style id="design2">\n(.*?)\n</style>', index, re.S)
    if not m or m.group(1) != css:
        fails.append("design2.css غير متزامن مع index.html (شغّل tools/sync_design2.py)")
    daily = json.load(open(os.path.join(ROOT, "d-daily.json"), encoding="utf-8"))
    start = datetime.date.fromisoformat(daily["start"])
    end = start + datetime.timedelta(days=int(daily["n"]) - 1)
    if end - datetime.date.today() < datetime.timedelta(days=60):
        fails.append("نافذة حديث اليوم تنتهي %s — جدّدها بـtools/gen_daily_window.py" % end)
    titles, descs = {}, {}
    for p in sorted(glob.glob(os.path.join(ROOT, "*.html"))):
        name = os.path.basename(p)
        if name.startswith("google"):
            continue
        html = open(p, encoding="utf-8").read()
        t = re.search(r"<title>([^<]+)</title>", html)
        d = re.search(r'name="description" content="([^"]*)"', html)
        if t:
            if t.group(1) in titles:
                fails.append("عنوان مكرر: %s و%s" % (titles[t.group(1)], name))
            titles[t.group(1)] = name
        if d and d.group(1):
            if d.group(1) in descs:
                fails.append("وصف مكرر: %s و%s" % (descs[d.group(1)], name))
            descs[d.group(1)] = name
        if 'name="robots" content="noindex' not in html:
            if 'rel="canonical"' not in html:
                fails.append("%s بلا canonical" % name)
            for block in re.findall(r'application/ld\+json">(.*?)</script>', html, re.S):
                try:
                    json.loads(block)
                except Exception:
                    fails.append("%s JSON-LD غير صالح" % name)
    if fails:
        print("\n".join(fails))
        return 1
    print("root guards: ok (daily window ends %s, %d titles)" % (end, len(titles)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
