#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""حارس الملفات الداخلية (بند P0-١ من تقرير التدقيق).

الموقع منشور من جذر الفرع، فأي ملف هنا قد يصير متاحًا للتنزيل بضغطة.
قاعدة النشر: كل ما يبدأ بشرطة سفلية (مثل _tools و_tests) لا ينشره Jekyll،
فيسكن التطوير هناك. هذا الحارس يمنع رجوع ملفات التطوير إلى الجذر أو إلى
مجلدات منشورة، ويفشل الـCI قبل أي دفع يكسر القاعدة.

التشغيل: python3 _tools/check_public_clean.py
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BAD_EXT = (".md", ".py", ".sh", ".mjs", ".yml", ".yaml", ".txt", ".log", ".csv")
# ملفات نصية مسموحة في الجذر لأن المتصفح يحتاجها فعلاً
ROOT_ALLOWED = {"robots.txt", "manifest.webmanifest", "site.json", "version.json",
                "counts.json", "sitemap.xml", "google6a51bf38784b805b.html",
                "googlec59ce07c568b1d29.html"}
# مجلدات تطوير قديمة يجب ألا تعود منشورة
FORBIDDEN_DIRS = ("tools", "tests", "progress", "preview-fix", "test", "preview")
REQUIRED = ("_tools/counts.py", "_tests/search.test.mjs", "_tools/docs")

fails = []
for name in sorted(os.listdir(ROOT)):
    path = os.path.join(ROOT, name)
    if os.path.isfile(path):
        if name.lower().endswith(BAD_EXT) and name not in ROOT_ALLOWED:
            fails.append("ملف تطوير في الجذر: " + name)
for name in FORBIDDEN_DIRS:
    if os.path.isdir(os.path.join(ROOT, name)):
        fails.append("مجلد منشور يجب أن يبدأ بشرطة سفلية: " + name)
for rel in REQUIRED:
    if not os.path.exists(os.path.join(ROOT, rel)):
        fails.append("مفقود: " + rel)

for f in fails:
    print("FAIL:", f)
print("OK" if not fails else "FAILED")
sys.exit(0 if not fails else 1)
