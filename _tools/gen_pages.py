#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""مولّد صفحات المعاينة الصغيرة (og:title / og:description فقط).

هذا المولّد **لا** ينتج الصفحات الغنية الموجودة في h/. الصفحات الغنية ينتجها
tools/regen_h.py. لذلك كل ما يكتبه هنا افتراضيًا يذهب إلى preview/h، والكتابة
داخل h محظورة إلا بتصريحين صريحين معًا: --allow-h و --confirm REPLACE-H.

قواعد السلامة (بند ١ من تقرير التدقيق):
  * المجلد الافتراضي preview/h وليس h.
  * رفض المسارات المطلقة خارج المستودع، ورفض «..» ورفض جذر المستودع.
  * لا حذف مسبق لأي مجلد: التوليد في مجلد مؤقت، ثم فحص الناتج، ثم النقل.
  * رفض الكتابة فوق مجلد فيه صفحات غنية إلا بتصريح صريح.
  * فحص الناتج: كل ملف > 500 بايت وفيه <title>، وعدد الصفحات > 0.
"""
import argparse
import html
import json
import os
import re
import shutil
import sys
import tempfile
import urllib.request
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import sitecfg  # noqa: E402

SITE = sitecfg.SITE_URL
APP = os.environ.get("APP_PAGE", "index.html")
OUT = os.environ.get("OUT_DIR", os.path.join("preview", "h"))
ONLY = os.environ.get("ONLY", "")
ALLOW_H = os.environ.get("ALLOW_H", "") == "1"
CONFIRM = os.environ.get("CONFIRM", "")
CONFIRM_WORD = "REPLACE-H"
DRY = os.environ.get("DRY_RUN", "") == "1"

FAWAZ = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-%s.min.json"
FAWAZ_BOOKS = [("bukhari", "صحيح البخاري"), ("muslim", "صحيح مسلم"), ("abudawud", "سنن أبي داود"),
               ("tirmidhi", "سنن الترمذي"), ("nasai", "سنن النسائي"), ("ibnmajah", "سنن ابن ماجه"),
               ("malik", "موطأ مالك")]


def get(url):
    err = None
    for _ in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "riwaq-gen"}),
                                          timeout=120).read()
        except Exception as e:  # noqa: BLE001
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
    i = t.find('"')
    if 0 < i < 700:
        r = t[i + 1:].replace('"', "").strip()
        if len(r) > 25:
            return r
    return t


def cut(t, n):
    if len(t) <= n:
        return t
    return t[:n].rsplit(" ", 1)[0] + "…"


def page(bid, name, n, text):
    t = clean(text)
    title = "%s · حديث رقم %s" % (name, n)
    desc = cut(matn(t), 200)
    url = "%s%s/%s/%s.html" % (SITE, OUT, bid, n)
    dest = "%s%s?h=%s:%s" % (SITE, APP, bid, n)
    e = html.escape
    return ('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<meta name="robots" content="noindex, follow">'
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


def check_out_dir(out):
    """يرفض المسارات الخطرة، ويرفض الكتابة فوق صفحات غنية بلا تصريح."""
    ap = os.path.abspath(out)
    root = os.path.abspath(ROOT)
    if ap == root or ap == os.path.sep:
        raise SystemExit("ممنوع الكتابة في جذر المستودع أو الجذر")
    if os.path.isabs(out) and not ap.startswith(root + os.sep):
        raise SystemExit("ممنوع الكتابة خارج المستودع: %s" % out)
    if ".." in out.split(os.sep):
        raise SystemExit("ممنوع مسار فيه .. : %s" % out)
    if ap == os.path.join(root, "h"):
        if not (ALLOW_H and CONFIRM == CONFIRM_WORD):
            raise SystemExit("الكتابة داخل h محظورة: تحتاج ALLOW_H=1 و CONFIRM=%s معًا" % CONFIRM_WORD)
    if os.path.isdir(ap):
        rich = 0
        for d in os.listdir(ap)[:50]:
            p = os.path.join(ap, d)
            if os.path.isdir(p):
                for f in os.listdir(p)[:5]:
                    try:
                        head = open(os.path.join(p, f), encoding="utf-8").read(4000)
                    except OSError:
                        continue
                    if "reader.js" in head:
                        rich += 1
                        break
            if rich:
                break
        if rich and not (ALLOW_H and CONFIRM == CONFIRM_WORD):
            raise SystemExit("المجلد %s فيه صفحات غنية (reader.js) — ممنوع استبدالها" % out)
    return ap


def validate(tmp):
    files = total = 0
    for root, _dirs, names in os.walk(tmp):
        for n in names:
            if not n.endswith(".html"):
                continue
            p = os.path.join(root, n)
            size = os.path.getsize(p)
            if size < 500:
                raise SystemExit("صفحة صغيرة بشكل غير متوقع: %s (%d بايت)" % (p, size))
            if "<title>" not in open(p, encoding="utf-8").read(2000):
                raise SystemExit("صفحة بلا عنوان: %s" % p)
            files += 1
            total += size
    if files == 0:
        raise SystemExit("لم تُنتج أي صفحة — إيقاف بلا كتابة")
    return files, total


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=OUT)
    ap.add_argument("--only", default=ONLY)
    ap.add_argument("--app", default=APP)
    ap.add_argument("--dry-run", action="store_true", default=DRY)
    args = ap.parse_args()
    globals()["OUT"] = args.out
    globals()["APP"] = args.app
    target = check_out_dir(args.out)

    only = set(x for x in (args.only or "").split(",") if x)
    tmp = tempfile.mkdtemp(prefix="riwaq-gen-")
    total = size = 0
    try:
        for bid, name, items in books():
            d = os.path.join(tmp, bid)
            os.makedirs(d, exist_ok=True)
            for n, text in items:
                if not clean(text):
                    continue
                if only and "%s:%s" % (bid, n) not in only:
                    continue
                s = page(bid, name, n, text)
                with open(os.path.join(d, "%s.html" % n), "w", encoding="utf-8") as f:
                    f.write(s.replace("@NAME@", sitecfg.NAME))
                total += 1
                size += len(s.encode())
        files, nbytes = validate(tmp)
        print("pages=%d bytes=%d" % (files, nbytes))
        if args.dry_run:
            print("dry-run: لم يُكتب شيء في %s" % target)
            return 0
        os.makedirs(target, exist_ok=True)
        for bid in os.listdir(tmp):
            src = os.path.join(tmp, bid)
            dst = os.path.join(target, bid)
            os.makedirs(dst, exist_ok=True)
            for n in os.listdir(src):
                shutil.copyfile(os.path.join(src, n), os.path.join(dst, n))
        print("كتبت في %s" % target)
        return 0
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
