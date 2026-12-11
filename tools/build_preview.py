#!/usr/bin/env python3
"""يبني نسخة معاينة من الموقع في مجلد preview/ تُنشر على ريبو riwaq-alhadith-preview.

النسخة بتقرأ ملفات البيانات من الموقع الحي (__RIWAQ_BASE) عشان ما نرفعش ٤٠ م.ب،
وبتشيل سكربت الإشعارات نهائيًا عشان ما يتسجلش مشترك جديد على أصل تاني.
"""
import os
import re
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitecfg  # noqa: E402

SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(SRC, "preview")
LIVE = "https://yousefabdalkader00.github.io/riwaq-alhadith/"

os.makedirs(OUT, exist_ok=True)

# ---------- index.html ----------
html = open(os.path.join(SRC, "index.html"), encoding="utf-8").read()

# 1) شيل بلوك الإشعارات (OneSignal + عامل الخدمة) نهائيًا من نسخة المعاينة
start = html.index('<script>\n/* ===== التنبيه اليومي')
end = html.index("</script>", start) + len("</script>")
html = html[:start] + "<!-- التنبيه اليومي متوقف في نسخة المعاينة -->" + html[end:]

# 2) شيل زرار الإشعارات ونافذته من الهيكل
html = re.sub(r'<button id="notifBtn".*?</button>\s*', "", html, count=1, flags=re.S)
html = re.sub(r'<div id="nbSheet".*?\n</div>\n', "", html, count=1, flags=re.S)

# 3) وجّه كل ملفات البيانات للموقع الحي + غيّر رقم نسخة السكربت
html = html.replace(
    '<script src="next-app.js?v=52"></script>',
    '<script>window.__RIWAQ_BASE="' + LIVE + '";window.__RIWAQ_TOPICS_URL="d-topics.json";</script>\n<script src="next-app.js?v=52p"></script>',
)
open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(html)

# ---------- next-app.js ----------
app = open(os.path.join(SRC, "next-app.js"), encoding="utf-8").read()
# ملفات المتون تُحمَّل بمسار نسبي؛ في المعاينة لازم من الموقع الحي
app = app.replace(
    's.src="d-matn-"+i+".js?v=3";',
    's.src=BASE+"d-matn-"+i+".js?v=3";',
)
# طبقة الشروح موجودة في مجلد المعاينة نفسه، فنتركها نسبية
open(os.path.join(OUT, "next-app.js"), "w", encoding="utf-8").write(app)

# ---------- ملفات مساعدة ----------
import glob
for pat in ("book-*.html", "topic-*.html", "books.html", "archive.html", "sitemap.html"):
    for f in glob.glob(os.path.join(SRC, pat)):
        shutil.copy2(f, os.path.join(OUT, os.path.basename(f)))

for name in ("d-topics.json","d-daily.json","sharh-patch.js", "manifest.webmanifest", "icon-192.png", "icon-512.png",
             "icon-1024.png", "icon-maskable-512.png", "favicon.ico", "favicon-192.png", "apple-touch-icon.png",
             sitecfg.SHARE_IMAGE, "riwaq-lockup.png"):
    src = os.path.join(SRC, name)
    if os.path.exists(src):
        shutil.copy2(src, os.path.join(OUT, name))

# ---------- صفحة تنبيه صغيرة أعلى الموقع ----------
banner = '''<div id="previewBanner" style="position:sticky;top:0;z-index:99;background:#8a6a2f;color:#fff;font-family:system-ui,Tahoma,sans-serif;font-size:13px;text-align:center;padding:7px 10px">نسخة معاينة للتجربة — ليست الموقع الرسمي</div>
'''
p = os.path.join(OUT, "index.html")
html = open(p, encoding="utf-8").read()
html = html.replace("<body>", "<body>\n" + banner, 1)
open(p, "w", encoding="utf-8").write(html)

print("preview built:", sorted(os.listdir(OUT)))
