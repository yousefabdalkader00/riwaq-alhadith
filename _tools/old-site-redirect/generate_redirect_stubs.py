#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يولّد صفحات تحويل (200 + meta refresh 0 + canonical دقيق) للمسارات
الأساسية في مستودع التحويل القديم rawdat-alhadith.

لماذا: GitHub Pages لا يتيح تحويل 301، ويقدّم 404.html بحالة HTTP 404
لأي مسار عميق، فتسجّله محركات البحث 404 رغم تحويل الجافاسكربت للزائر.
صفحة موجودة فعلًا بحالة 200 وفيها meta refresh بمهلة صفر وcanonical
إلى العنوان الجديد المقابل هي أقوى إشارة تحويل متاحة على Pages،
وتُعامل معاملة التحويل الدائم. المسارات العميقة h/** (نحو 68 ألفًا)
لا تُولَّد لها صفحات: تبقى على 404.html المحسّن، وتوليد 68 ألف صفحة
تضخيم للمستودع بلا مقابل متناسب.

الاستخدام (يكتب في مجلد تختاره، ولا يكتب داخل مستودع رواق نفسه):
  python3 tools/old-site-redirect/generate_redirect_stubs.py --out /tmp/rawdat-stubs
ثم تُنسخ النواتج مع index.html و404.html المجاورين إلى جذر مستودع
rawdat-alhadith وتُدفع هناك (انظر README.md المجاور).
"""
import argparse
import glob
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NEW = "https://yousefabdalkader00.github.io/riwaq-alhadith/"

# مسارات أساسية موجودة في جذر الموقع الجديد ولها مقابل قديم محتمل الفهرسة.
BASIC = ["books.html", "archive.html", "sitemap.html", "privacy.html"]

STUB = """<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>انتقل الموقع إلى «رواق الحديث»</title>
<link rel="canonical" href="{url}">
<meta http-equiv="refresh" content="0;url={url}">
<script>location.replace("{url}" + location.search + location.hash);</script>
</head>
<body style="font-family:system-ui,'Segoe UI',Tahoma,sans-serif;text-align:center;padding:40px 20px">
<p>انتقلت هذه الصفحة إلى <a href="{url}">رواق الحديث</a>.</p>
</body>
</html>
"""


def basic_paths():
    paths = list(BASIC)
    for pat in ("book-*.html", "topic-*.html"):
        paths += sorted(os.path.basename(p) for p in glob.glob(os.path.join(ROOT, pat)))
    # لا تولّد صفحة لمسار لم يعد موجودًا في الموقع الجديد.
    return [p for p in paths if os.path.exists(os.path.join(ROOT, p))]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True, help="مجلد الإخراج (خارج مستودع رواق)")
    args = ap.parse_args()
    out = os.path.abspath(args.out)
    if out == ROOT or out.startswith(ROOT + os.sep):
        print("ممنوع الكتابة داخل مستودع رواق نفسه: %s" % out)
        return 1
    os.makedirs(out, exist_ok=True)
    paths = basic_paths()
    for name in paths:
        with open(os.path.join(out, name), "w", encoding="utf-8") as f:
            f.write(STUB.format(url=NEW + name))
    print("stubs=%d out=%s" % (len(paths), out))
    return 0


if __name__ == "__main__":
    sys.exit(main())
