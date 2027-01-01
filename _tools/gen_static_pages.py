#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يوحّد الصفحات الثابتة على هوية التطبيق: هيدر واحد + وضع ليلي + ورقة أنماط واحدة.

المستهدف: صفحات الموضوعات (٥٢)، فهرس الكتب، الخصوصية، الأرشيف، خريطة الموقع، ٤٠٤.
التغيير محصور في: الهيدر، ورقة الأنماط، سكربت الثيم، وسم <html>. المحتوى كما هو.

  python3 _tools/gen_static_pages.py           # يطبّق
  python3 _tools/gen_static_pages.py --check    # يقول هل الملفات مطابقة بلا كتابة
"""
import argparse
import glob
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

THEME_JS = '<script src="pages-theme.js"></script>\n'

TOPBAR = (
    '<header class="topbar">\n'
    '  <div class="topbar-inner">\n'
    '    <a class="app-title" href="index.html">'
    '<img class="brand-mark" src="logo.svg?v=89" alt="" width="38" height="38" decoding="async">'
    '\u0631\u0648\u0627\u0642 \u0627\u0644\u062d\u062f\u064a\u062b</a>\n'
    '    <div class="topbar-tools">\n'
    '      <button id="themeBtn" class="icon-btn" type="button" aria-label="\u062a\u0628\u062f\u064a\u0644 \u0627\u0644\u0648\u0636\u0639 \u0627\u0644\u0644\u064a\u0644\u064a" title="\u0627\u0644\u0648\u0636\u0639 \u0627\u0644\u0644\u064a\u0644\u064a / \u0627\u0644\u0646\u0647\u0627\u0631\u064a">'
    '<span class="ico-sun" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/>'
    '<path d="M12 2.5v2.2M12 19.3v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6"/></svg></span>'
    '<span class="ico-moon" aria-hidden="true"><svg viewBox="0 0 24 24">'
    '<path d="M20 14.5A8.2 8.2 0 1 1 9.5 4a6.6 6.6 0 0 0 10.5 10.5z"/></svg></span></button>\n'
    '      <a class="icon-btn" href="index.html" aria-label="\u0627\u0644\u0628\u062d\u062b \u0641\u064a \u0627\u0644\u0645\u0648\u0642\u0639">\u0628\u062d\u062b</a>\n'
    '    </div>\n'
    '  </div>\n'
    '</header>\n'
)


def targets():
    out = sorted(glob.glob(os.path.join(ROOT, "topic-t*.html")))
    # 404.html مستثنى عمدًا: يُخدَم لأي مسار مفقود، فمسارات أصوله مطلقة
    # (/riwaq-alhadith/...) ولا تصلح معها المسارات النسبية.
    for name in ("books.html", "privacy.html", "archive.html", "sitemap.html"):
        p = os.path.join(ROOT, name)
        if os.path.exists(p):
            out.append(p)
    return out


BASE_404 = '<base href="/riwaq-alhadith/">\n'


def fix_404(path):
    """صفحة 404 تُخدَم لأي مسار مفقود، فمساراتها كانت مطلقة.

    نجعلها نسبية مع <base href> لجذر الموقع: تعمل من أي عمق، وتصير مثل بقية
    الصفحات الثابتة (وهو ما يفحصه workflow توحيد الصفحات).
    """
    s = open(path, encoding="utf-8").read()
    if "/riwaq-alhadith/" not in s:
        return s, s
    orig = s
    if '<base href="/riwaq-alhadith/">' in s:
        return orig, orig
    s = s.replace('href="/riwaq-alhadith/', 'href="').replace('src="/riwaq-alhadith/', 'src="')
    s = s.replace('action="/riwaq-alhadith/', 'action="')
    if "<base " not in s:
        s = re.sub(r"(<head[^>]*>)", r"\1\n" + BASE_404, s, count=1)
    return orig, s


def transform(path):
    s = open(path, encoding="utf-8").read()
    orig = s

    # ١) html: data-theme
    s = re.sub(r"<html(?![^>]*data-theme)", '<html data-theme="light"', s, count=1)

    # ٢) سكربت الثيم أول ما يفتح <head> (قبل الرسم)
    if 'src="pages-theme.js"' not in s:
        # بعض الصفحات فيها <head> و<meta> في سطر واحد، فالإدخال بعد <head> مباشرة
        s = re.sub(r"<head>", "<head>\n" + THEME_JS, s, count=1)

    # ٢ب) لون شريط المتصفح ومنطقة الأمان: عاجي نهاراً (pages-theme.js يبدّله ليلياً)
    s = s.replace('<meta name="viewport" content="width=device-width,initial-scale=1">',
                  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">')
    if 'name="theme-color"' not in s:
        s = re.sub(r'(<meta name="viewport"[^>]*>\n)',
                   r'\1<meta name="theme-color" content="#F8F5EE">\n', s, count=1)

    # ٣) نشيل الأنماط المحلية كلها
    s = re.sub(r"\n?<style>.*?</style>", "", s, flags=re.S)

    # ٤) ورقة أنماط واحدة
    if 'riwaq.css' not in s:
        s = re.sub(r'(<link rel="stylesheet" href="https://fonts\.googleapis\.com[^"]*"[^>]*>)',
                   r'\1\n<link rel="stylesheet" href="riwaq.css">', s, count=1)
    if 'riwaq.css' not in s:
        s = re.sub(r"(</head>)", '<link rel="stylesheet" href="riwaq.css">\n\\1', s, count=1)

    # ٤ب) الخطوط محلية: لا طلب لأي جهة خارجية (P3-1)
    s = re.sub(r'<link rel="preconnect" href="https://fonts\.(googleapis|gstatic)\.com"[^>]*>', '', s)
    s = re.sub(r'<noscript><link rel="stylesheet" href="https://fonts\.googleapis\.com/css2[^"]*"></noscript>', '', s)
    s = re.sub(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/css2[^"]*"[^>]*>',
               '<link rel="stylesheet" href="fonts.css">', s)
    if 'fonts.css' not in s:
        if 'href="riwaq.css"' in s:
            s = s.replace('<link rel="stylesheet" href="riwaq.css">',
                          '<link rel="stylesheet" href="riwaq.css">\n<link rel="stylesheet" href="fonts.css">', 1)
        else:
            s = re.sub(r"(</head>)", '<link rel="stylesheet" href="fonts.css">\n\\1', s, count=1)
    s = s.replace("style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
                  "style-src 'self' 'unsafe-inline'")
    s = s.replace("font-src 'self' https://fonts.gstatic.com data:", "font-src 'self' data:")

    # ٤ج) P1-5: توضيح أن رقم الموضوع يحسب كل ألفاظه لا الكلمة الواحدة
    if os.path.basename(path).startswith("topic-t") and "lead-note" not in s:
        s = re.sub(r'(<p class="lead">.*?</p>)',
                   r'\1\n<p class="lead-note" style="font-size:14px;opacity:.85;margin-top:-4px">'
                   r'الرقم أعلاه يحسب كل ألفاظ الموضوع مجتمعة، لا الكلمة الواحدة، '
                   r'ولهذا يختلف عن عدد نتائج البحث عن الكلمة نفسها داخل التطبيق.</p>',
                   s, count=1, flags=re.S)

    # ٥) الهيدر: نحفظ شريط التنقل إن وُجد، ونبدّل الهيدر القديم بهيدر التطبيق
    crumb = ""
    m = re.search(r"<header[^>]*>(.*?)</header>\n?", s, re.S)
    if m:
        cm = re.search(r"<nav[^>]*>.*?</nav>", m.group(1), re.S)
        if cm:
            crumb = cm.group(0).replace('class="crumb"', 'class="crumb"').strip() + "\n"
        s = s[:m.start()] + s[m.end():]

    # ٦) الهيدر قبل حاوية المحتوى
    anchor = re.search(r'<div class="wrap">', s)
    if not anchor:
        anchor = re.search(r"<main[^>]*>", s)
    if not anchor:
        raise SystemExit("لم أجد حاوية المحتوى في %s" % path)
    s = s[:anchor.start()] + TOPBAR + s[anchor.start():]

    # ٧) شريط التنقل تحت الهيدر داخل الحاوية
    if crumb:
        cm2 = re.search(r'(<div class="wrap">\s*\n)', s)
        if cm2:
            s = s[:cm2.end()] + crumb + s[cm2.end():]
        else:
            mm = re.search(r"<main[^>]*>\s*\n", s)
            if mm:
                s = s[:mm.end()] + crumb + s[mm.end():]

    # ٨) الأرشيف: قائمة البطاقات تحتاج صنفًا صريحًا بعد إزالة الأنماط العامة
    if path.endswith("archive.html"):
        s = s.replace("<ul><li>", '<ul class="archive"><li>', 1)

    # ٩) ٤٠٤: أسماء الأصناف صريحة
    if path.endswith("404.html"):
        if 'class="search-form"' not in s:
            s = s.replace("<form ", '<form class="search-form" ', 1)
        if 'class="quick"' not in s:
            s = s.replace('<nav aria-label="روابط سريعة">', '<nav class="quick" aria-label="روابط سريعة">', 1)

    return orig, s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    changed = 0
    p404 = os.path.join(ROOT, "404.html")
    for p in targets() + ([p404] if os.path.exists(p404) else []):
        orig, new = (fix_404(p) if p.endswith("404.html") else transform(p))
        if new != orig:
            changed += 1
            if not args.check:
                open(p, "w", encoding="utf-8").write(new)
    print("%d ملفًا من %d %s" % (changed, len(targets()), "مختلف" if args.check else "اتغيّر"))
    return 1 if (args.check and changed) else 0


if __name__ == "__main__":
    sys.exit(main())
