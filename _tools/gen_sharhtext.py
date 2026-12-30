#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يستخرج نصوص الشروح من مصادر OpenITI ويبني ملف بيانات واحد للصفحات الثابتة.

المصدر: نفس الخريطة (url + map) الموجودة في sharh-patch.js — نفس المقاطع
ونفس التنظيف، حتى يكون النص في صفحة الحديث مطابقًا لما يعرضه التطبيق.

  python3 _tools/gen_sharhtext.py            # يبني d-sharhtext.json.gz
  python3 _tools/gen_sharhtext.py --check    # يقارن الموجود بالمصدر بلا كتابة

المخرج: {book: {hadith_number: [فقرة, فقرة, ...]}} مضغوطًا بـgzip.
"""
import argparse
import gzip
import json
import os
import re
import sys
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PATCH = os.path.join(ROOT, "sharh-patch.js")
OUT = os.path.join(ROOT, "d-sharhtext.json.gz")
CACHE = os.path.join(ROOT, ".cache", "openiti")

BAB = re.compile(r"^[\u0660-\u06690-9]{1,5}\s*[-\u2013\u2014.]?\s*(\u0628\u0627\u0628|\u0643\u062a\u0627\u0628)(\s|$)")


def layers():
    """(book, url, map) من sharh-patch.js — نفس الترتيب."""
    src = open(PATCH, encoding="utf-8").read()
    out = []
    for m in re.finditer(r"^    ([a-z]+): \{\n(.*?)^    \}", src, re.S | re.M):
        bid, body = m.group(1), m.group(2)
        url = re.search(r'url: "([^"]+)"', body)
        mp = re.search(r'map: "([^"]+)"', body)
        if url and mp:
            out.append((bid, url.group(1), mp.group(1)))
    return out


def decode(mp):
    """فك ترميز الخريطة: رقم الحديث ← (إزاحة, طول) بالبايت."""
    o = {}
    pn = 0
    pst = 0
    for part in mp.split(";"):
        dd = part.split(".")
        if len(dd) != 3:
            continue
        st = dd[1]
        sg = 1
        if st[0] == "m":
            sg = -1
            st = st[1:]
        elif st[0] == "p":
            st = st[1:]
        pn += int(dd[0], 36)
        pst += sg * int(st, 36)
        o[pn / 100] = (pst, int(dd[2], 36))
    return o


def fetch(url):
    os.makedirs(CACHE, exist_ok=True)
    name = os.path.join(CACHE, re.sub(r"[^A-Za-z0-9._-]", "_", url.rsplit("/", 1)[-1]))
    if os.path.exists(name) and os.path.getsize(name) > 10000:
        return open(name, encoding="utf-8").read()
    req = urllib.request.Request(url, headers={"User-Agent": "riwaq-gen"})
    data = urllib.request.urlopen(req, timeout=180).read().decode("utf-8", "replace")
    open(name, "w", encoding="utf-8").write(data)
    return data


def paragraphs(txt):
    """فقرات مقروءة من مقطع OpenITI.

    المصدر أسطر متصلة (كل سطر يبدأ بـ~~) بلا فواصل فقرات، فنعيد تجميع
    الجمل في فقرات بطول معقول، ونُسقط الجملة الأخيرة لأن المقطع محدود
    الطول فقد تكون مقطوعة في وسطها.
    """
    t = str(txt).replace("\r", "")
    t = re.sub(r"\n~~", " ", t).replace("~~", " ")
    t = re.sub(r"PageV\d+P\d+", " ", t)
    t = re.sub(r"\bms\d{3,}\b", " ", t)
    t = re.sub(r"\s*#\s*\|\s*", " ", t)
    t = re.sub(r"(^|\s)#\s*", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    t = re.sub(r"^[\s\u0660-\u06690-9]{1,5}\s*\(\s*([^)]{0,120})\)\s*", r"\1 ", t)
    t = re.sub(r"^[\s\u0660-\u06690-9]{1,5}[)\]]?[\s.\-\u2013\u2014:]*", "", t)
    t = re.sub(r"^[\(\)\[\]\s]+", "", t).strip()
    if not t:
        return []
    # المقطع محدود الطول فقد ينتهي في وسط كلمة: نُسقط الكلمة الأخيرة ونضع علامة قطع.
    # نصوص OpenITI هنا بلا نقاط ترقيم أصلًا، فلا يمكن الاعتماد على نهايات الجمل.
    if t[-1] not in ".!\u061f\u060c":
        sp = t.rfind(" ")
        if sp > 0:
            t = t[:sp].rstrip(" \u060c\u061b:-")
    paras, cur = [], ""
    for w in t.split(" "):
        if cur and len(cur) + len(w) + 1 > 420:
            paras.append(cur)
            cur = w
        else:
            cur = (cur + " " + w) if cur else w
    if cur:
        paras.append(cur)
    if paras:
        paras[-1] = paras[-1].rstrip() + " \u2026"
    return paras


def build():
    out = {}
    total = 0
    for bid, url, mp in layers():
        table = decode(mp)
        text = fetch(url)
        raw = text.encode("utf-8")
        got = {}
        for n, (off, ln) in table.items():
            chunk = raw[off:off + ln].decode("utf-8", "ignore")
            paras = paragraphs(chunk)
            if paras:
                got[str(int(n)) if float(n).is_integer() else str(n)] = paras
        out[bid] = got
        total += len(got)
        print("%-9s %5d شرح · %6.1f ميجا نص خام" % (bid, len(got), len(raw) / 1048576.0))
    return out, total


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    data, total = build()
    blob = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    gz = gzip.compress(blob, 9)
    print("المجموع: %d شرح · JSON %.1f ميجا · gzip %.1f ميجا" % (
        total, len(blob) / 1048576.0, len(gz) / 1048576.0))
    if args.check:
        cur = open(OUT, "rb").read() if os.path.exists(OUT) else b""
        print("الملف الحالي مطابق" if cur == gz else "الملف الحالي مختلف")
        return 0 if cur == gz else 1
    open(OUT, "wb").write(gz)
    print("كُتب %s" % OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
