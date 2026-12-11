#!/usr/bin/env python3
"""يولّد صفحة ثابتة صغيرة لكل حديث (og:title / og:description بنص الحديث) لمعاينة واتساب."""
import json, os, re, sys, zlib, urllib.request, html
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitecfg  # noqa: E402

SITE = sitecfg.SITE_URL
APP = os.environ.get("APP_PAGE", "index.html")      # الصفحة التي تفتح الحديث
OUT = os.environ.get("OUT_DIR", "h")
ONLY = os.environ.get("ONLY", "")                   # "bukhari:16,muslim:1" للتجربة
FAWAZ = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-%s.min.json"
FAWAZ_BOOKS = [("bukhari", "صحيح البخاري"), ("muslim", "صحيح مسلم"), ("abudawud", "سنن أبي داود"),
               ("tirmidhi", "سنن الترمذي"), ("nasai", "سنن النسائي"), ("ibnmajah", "سنن ابن ماجه"),
               ("malik", "موطأ مالك")]

def get(url):
    for i in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "riwaq-gen"}), timeout=120).read()
        except Exception as e:
            err = e
    raise err

def books():
    for bid, name in FAWAZ_BOOKS:
        j = json.loads(get(FAWAZ % bid))
        yield bid, name, [(h["hadithnumber"], h["text"]) for h in j["hadiths"]]
    raw = b"".join(get(SITE + "d-ahmad%d.gz" % i) for i in (1, 2, 3))
    yield "ahmed", "مسند أحمد", [(h[0], h[2]) for h in json.loads(zlib.decompress(raw, 31))["h"]]
    yield "darimi", "سنن الدارمي", [(h[0], h[1]) for h in json.loads(zlib.decompress(get(SITE + "d-darimi.gz"), 31))]

def clean(t):
    return re.sub(r"\s+", " ", t.replace("\u200f", "").replace("\u200e", "")).strip()

def matn(t):
    """يتخطى السند إن وُجد نص النبي ﷺ بين علامتي تنصيص قرب البداية."""
    i = t.find('"')
    if 0 < i < 700:
        r = t[i + 1:].replace('"', "").strip()
        if len(r) > 25: return r
    return t

def cut(t, n):
    if len(t) <= n: return t
    s = t[:n].rsplit(" ", 1)[0]
    return s + "…"

def page(bid, name, n, text):
    t = clean(text)
    title = "%s · حديث رقم %s" % (name, n)
    desc = cut(matn(t), 200)
    url = "%s%s/%s/%s.html" % (SITE, OUT, bid, n)
    dest = "%s%s?h=%s:%s" % (SITE, APP, bid, n)
    e = html.escape
    return ('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>%s | @NAME@</title><meta name="description" content="%s">'
            '<link rel="canonical" href="%s"><meta property="og:type" content="article">'
            '<meta property="og:site_name" content="@NAME@"><meta property="og:locale" content="ar_AR">'
            '<meta property="og:title" content="%s"><meta property="og:description" content="%s">'
            '<meta property="og:url" content="%s"><meta name="twitter:card" content="summary">'
            '<style>body{font-family:serif;max-width:640px;margin:0 auto;padding:18px;line-height:2;background:#fff;color:#222}'
            'h1{font-size:18px;color:#555}p{font-size:20px}a{display:inline-block;margin-top:12px;padding:10px 18px;background:#444;color:#fff;border-radius:8px;text-decoration:none}</style>'
            '</head><body><h1>%s</h1><p>%s</p><a href="%s">افتح في @NAME@</a>'
            '<script>location.replace(%s)</script></body></html>\n') % (
        e(title), e(desc), e(url), e(title), e(desc), e(url), e(title), e(cut(t, 700)), e(dest, True), json.dumps(dest))

def main():
    only = set(x for x in ONLY.split(",") if x)
    total = size = 0
    for bid, name, items in books():
        d = os.path.join(OUT, bid); os.makedirs(d, exist_ok=True)
        for n, text in items:
            if not clean(text): continue
            if only and "%s:%s" % (bid, n) not in only: continue
            s = page(bid, name, n, text)
            open(os.path.join(d, "%s.html" % n), "w", encoding="utf-8").write(s.replace("@NAME@", sitecfg.NAME))
            total += 1; size += len(s.encode())
    print("pages", total, "bytes", size)

main()
