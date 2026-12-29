#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""روابط ثابتة لأحاديث صفحات المواضيع (topic-*.html).

العيب: كل كارت حديث في صفحات المواضيع كان يربط بهاش/استعلام التطبيق
(‎#h=bukhari:7‎ أو ‎?h=bukhari:6‎) بدل صفحة الحديث الثابتة h/<book>/<num>.html،
فلا يصل الزائر ولا محرك البحث من صفحة الموضوع إلى صفحة الحديث نفسها.

مولّد صفحات المواضيع نفسه غير موجود في هذا المستودع (لا سكربت في tools/
ينتج كروت ‎class="had"‎)، لذلك هذا السكربت هو خطوة ما بعد التوليد والحارس:
  * بلا وسائط: يحوّل روابط الكروت إلى h/<book>/<num>.html (idempotent).
  * ‎--check‎: يفشل إن بقي رابط تطبيق، أو نقص رابط ثابت عن كارت،
    أو أشار رابط إلى ملف h/ غير موجود. يُستدعى من CI حتى لا يرجع العيب
    عند أي إعادة توليد لصفحات المواضيع.
"""
import argparse
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# رابط كارت كما كان ينتجه المولّد: عنوان التطبيق + #h= أو ?h= + كتاب:رقم
APP_LINK = re.compile(
    r'<a href="https://yousefabdalkader00\.github\.io/riwaq-alhadith/[#?]h='
    r'([a-z]+):(\d+)">افتح في التطبيق</a>'
)
PERMALINK = re.compile(r'<a href="h/([a-z]+)/(\d+)\.html">صفحة الحديث</a>')
CARD = re.compile(r'class="had"')


def fix(html):
    return APP_LINK.sub(
        lambda m: '<a href="h/%s/%s.html">صفحة الحديث</a>' % (m.group(1), m.group(2)),
        html,
    )


def audit(path, html):
    """يرجع (عدد الكروت، عدد الروابط الثابتة، قائمة مشاكل)."""
    cards = len(CARD.findall(html))
    links = PERMALINK.findall(html)
    problems = []
    if APP_LINK.search(html):
        problems.append("بقي رابط تطبيق (#h=/?h=) بدل الرابط الثابت")
    if len(links) != cards:
        problems.append("كروت=%d روابط ثابتة=%d" % (cards, len(links)))
    for book, num in links:
        if not os.path.exists(os.path.join(ROOT, "h", book, num + ".html")):
            problems.append("هدف غير موجود: h/%s/%s.html" % (book, num))
    return cards, len(links), problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="فحص فقط بلا كتابة")
    args = ap.parse_args()

    pages = sorted(glob.glob(os.path.join(ROOT, "topic-*.html")))
    if not pages:
        print("لا صفحات مواضيع — إيقاف")
        return 1
    total_cards = total_links = changed = 0
    failures = []
    for path in pages:
        html = open(path, encoding="utf-8").read()
        if not args.check:
            new = fix(html)
            if new != html:
                with open(path, "w", encoding="utf-8") as f:
                    f.write(new)
                changed += 1
                html = new
        cards, links, problems = audit(path, html)
        total_cards += cards
        total_links += links
        for p in problems:
            failures.append("%s: %s" % (os.path.basename(path), p))
    print("topic pages=%d cards=%d permalinks=%d changed=%d"
          % (len(pages), total_cards, total_links, changed))
    for f in failures:
        print("FAIL", f)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
