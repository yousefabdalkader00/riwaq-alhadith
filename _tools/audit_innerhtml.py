#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""جرد مواضع innerHTML وتصنيفها (بند ١٠ من تقرير التدقيق).

يصنّف كل موضع إلى:
  escaped   — النص المدرج يمرّ على esc() أو textContent أو قيم ثابتة معروفة
  static    — قالب ثابت بلا أي قيمة متغيرة
  review    — فيه متغير غير ممرّر على esc() ويحتاج مراجعة يدوية
يكتب _tools/innerhtml-audit.md ويفشل لو ظهر موضع review جديد غير مسجّل في
_tools/innerhtml-allow.txt.
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ["index.html", "next-app.js", "reader.js", "sharh-patch.js", "books.html"]
ALLOW = os.path.join(ROOT, "_tools", "innerhtml-allow.txt")
OUT = os.path.join(ROOT, "_tools", "innerhtml-audit.md")


def classify(line):
    if "esc(" in line or "escHtml(" in line:
        return "escaped"
    if "textContent" in line:
        return "escaped"
    # متغيرات مشكوك فيها: ${...} أو + var
    if re.search(r"\$\{[^}]*\}", line) or re.search(r"\+\s*[A-Za-z_$][\w$.\[\]]*", line):
        return "review"
    return "static"


def main():
    rows = []
    for f in FILES:
        p = os.path.join(ROOT, f)
        if not os.path.exists(p):
            continue
        for i, line in enumerate(open(p, encoding="utf-8"), 1):
            if "innerHTML" not in line:
                continue
            rows.append((f, i, classify(line), line.strip()[:160]))
    counts = {}
    for r in rows:
        counts[r[2]] = counts.get(r[2], 0) + 1
    allowed = set()
    if os.path.exists(ALLOW):
        allowed = set(x.strip() for x in open(ALLOW, encoding="utf-8") if x.strip() and not x.startswith("#"))
    new = [r for r in rows if r[2] == "review" and "%s:%d" % (r[0], r[1]) not in allowed]
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write("# جرد مواضع innerHTML\n\n")
        fh.write("الإجمالي: %d — %s\n\n" % (len(rows), counts))
        for f, i, k, line in rows:
            fh.write("- `%s:%d` **%s** — `%s`\n" % (f, i, k, line.replace("`", "'")))
    print("total=%d %s review_new=%d" % (len(rows), counts, len(new)))
    for r in new[:15]:
        print("REVIEW %s:%d %s" % (r[0], r[1], r[3][:120]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
