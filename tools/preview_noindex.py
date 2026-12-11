#!/usr/bin/env python3
"""يجعل شجرة المعاينة غير مفهرسة: noindex, nofollow + canonical على المعاينة.

الاستخدام: python3 preview_noindex.py /downloads/preview-repo
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitecfg  # noqa: E402

PROD = sitecfg.SITE_URL
PREV = sitecfg.PREVIEW_URL
ROBOTS = '<meta name="robots" content="noindex, nofollow">'
ROBOTS_RE = re.compile(r'<meta name="robots" content="[^"]*">')


def fix(html):
    changed = False
    if PROD in html:
        html = html.replace(PROD, PREV)
        changed = True
    if ROBOTS_RE.search(html):
        new = ROBOTS_RE.sub(ROBOTS, html)
        if new != html:
            html = new
            changed = True
    elif "<head>" in html:
        html = html.replace("<head>", "<head>\n" + ROBOTS, 1)
        changed = True
    return html, changed


def main(root):
    total = 0
    touched = 0
    for dirpath, _dirs, files in os.walk(root):
        if ".git" in dirpath.split(os.sep):
            continue
        for f in files:
            if not f.endswith(".html"):
                continue
            p = os.path.join(dirpath, f)
            with open(p, encoding="utf-8") as fh:
                html = fh.read()
            new, changed = fix(html)
            total += 1
            if changed:
                with open(p, "w", encoding="utf-8") as fh:
                    fh.write(new)
                touched += 1
    print("pages:", total, "updated:", touched)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/downloads/preview-repo")
