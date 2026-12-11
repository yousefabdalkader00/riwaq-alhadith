#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""صورة إشعار حديث اليوم (1200×630) بثلاث واجهات: green / paper / brand.

PIL + libraqm بيوصّلوا الحروف العربية صح (تشكيل + اتجاه RTL) من غير reshaper/bidi.

  python3 tools/make_push_image.py --variant green --text-file /tmp/matn.txt \
      --book "صحيح البخاري" --num 1 --out /downloads/push-1-green.png
"""
import argparse
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitecfg  # noqa: E402

W, H = 1200, 630
GREEN = (20, 83, 45)        # #14532d
GREEN_DARK = (13, 56, 31)
WHITE = (255, 255, 255)
PAPER = (243, 244, 246)     # #F3F4F6
INK = (23, 32, 27)
GOLD = (200, 162, 74)

FONT_DIR = os.environ.get("PUSH_FONT_DIR", "/usr/share/fonts/truetype/noto")


def _resolve(names):
    """يدوّر على ملف الخط في مجلد الخطوط المخصص أو خطوط النظام."""
    d = os.environ.get("PUSH_FONT_DIR", "").strip()
    dirs = [d] if d else ["/usr/share/fonts/truetype/noto"]
    for d in dirs:
        if not d:
            continue
        for n in names:
            p = os.path.join(d, n)
            if os.path.exists(p):
                return p
    return None


NASKH = _resolve(["NotoNaskhArabic-Regular.ttf", "NotoNaskhArabic.ttf", "NotoNaskhArabic[wght].ttf"]) \
    or os.path.join(FONT_DIR, "NotoNaskhArabic-Regular.ttf")
NASKH_B = _resolve(["NotoNaskhArabic-Bold.ttf", "NotoNaskhArabic-Bold[wght].ttf"]) or NASKH
KUFI = _resolve(["NotoKufiArabic-Regular.ttf", "NotoKufiArabic.ttf", "NotoKufiArabic[wght].ttf"]) \
    or os.path.join(FONT_DIR, "NotoKufiArabic-Regular.ttf")
KUFI_B = _resolve(["NotoKufiArabic-Bold.ttf", "NotoKufiArabic-Bold[wght].ttf"]) or KUFI

AR_DIGITS = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")
DOT = "\u00b7"  # ·


def fnt(path, size):
    return ImageFont.truetype(path, size)


def vgrad(size, top, bottom):
    img = Image.new("RGB", size, top)
    d = ImageDraw.Draw(img)
    for y in range(size[1]):
        t = y / (size[1] - 1)
        d.line([(0, y), (size[0], y)], fill=tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return img


def stars(img, color, alpha=22, step=132, r=24):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for gy in range(0, img.size[1] + step, step):
        for gx in range(0, img.size[0] + step, step):
            ox = gx + (step // 2 if (gy // step) % 2 else 0)
            pts = []
            for k in range(16):
                ang = math.pi * 2 * k / 16
                rad = r if k % 2 == 0 else r * 0.56
                pts.append((ox + rad * math.cos(ang), gy + rad * math.sin(ang)))
            d.polygon(pts, outline=color + (alpha,))
    img.paste(Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB"), (0, 0))


def wrap(draw, text, f, max_w):
    out, cur = [], ""
    for word in text.split():
        trial = (cur + " " + word).strip()
        if draw.textlength(trial, font=f) <= max_w or not cur:
            cur = trial
        else:
            out.append(cur)
            cur = word
    if cur:
        out.append(cur)
    return out


def block(draw, text, f, max_w, line_gap=1.34):
    lines = wrap(draw, text, f, max_w)
    asc, desc = f.getmetrics()
    lh = int((asc + desc) * line_gap)
    return lines, lh, len(lines) * lh


def draw_lines(draw, lines, f, y, fill, lh, x_center=W / 2):
    for line in lines:
        w = draw.textlength(line, font=f)
        draw.text((x_center - w / 2, y), line, font=f, fill=fill, direction="rtl", language="ar")
        y += lh
    return y


def fit(draw, text, path, max_w, max_h, sizes, gap=1.34):
    for s in sizes:
        f = fnt(path, s)
        lines, lh, h = block(draw, text, f, max_w, gap)
        if h <= max_h:
            return f, lines, lh, h
    f = fnt(path, sizes[-1])
    lines, lh, h = block(draw, text, f, max_w, gap)
    return f, lines, lh, h


def source_line(book, num):
    return "%s %s حديث %s" % (book, DOT, str(num).translate(AR_DIGITS))


def variant_green(text, book, num):
    img = vgrad((W, H), GREEN, GREEN_DARK)
    stars(img, WHITE, 20)
    d = ImageDraw.Draw(img)

    # كلمة الموقع فوق
    wm = fnt(KUFI_B, 34)
    t = sitecfg.NAME
    tw = d.textlength(t, font=wm)
    d.text(((W - tw) / 2, 40), t, font=wm, fill=WHITE, direction="rtl", language="ar")
    d.line([(W / 2 - 64, 96), (W / 2 + 64, 96)], fill=GOLD, width=2)

    max_w, top, bottom = W - 200, 150, 470
    f, lines, lh, h = fit(d, text, NASKH, max_w, bottom - top, (52, 48, 44, 40, 36, 32, 28))
    y = top + max(0, (bottom - top - h) // 2)
    draw_lines(d, lines, f, y, WHITE, lh)

    draw_source(d, 528, book, num, (226, 232, 226), NASKH, 27)
    return img


def draw_source(d, y, book, num, color, path, size):
    """سطر المصدر مع نقطة وسطى مرسومة (الخط مافيهوش glyph للنقطة الوسطى)."""
    f = fnt(path, size)
    a = book
    b = "حديث " + str(num).translate(AR_DIGITS)
    wa = d.textlength(a, font=f)
    wb = d.textlength(b, font=f)
    gap = max(10, int(size * 0.55))
    r = max(3, int(size * 0.10))
    total = wa + gap * 2 + 2 * r + wb
    right = W / 2 + total / 2
    d.text((right - wa, y), a, font=f, fill=color, direction="rtl", language="ar")
    cx = right - wa - gap - r
    cy = y + size * 0.52
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
    d.text((cx - r - gap - wb, y), b, font=f, fill=color, direction="rtl", language="ar")


def seal(draw, cx, cy, r, fg, bg=None, label=None):
    if bg:
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=bg)
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=fg, width=3)
    draw.ellipse([cx - r + 8, cy - r + 8, cx + r - 8, cy + r - 8], outline=fg, width=1)
    # نجمة ثمانية
    rr = r * 0.50
    pts = []
    for i in range(16):
        ang = math.pi * 2 * i / 16 - math.pi / 2
        rad = rr if i % 2 == 0 else rr * 0.52
        pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
    draw.polygon(pts, outline=fg, width=2)
    if label:
        f = fnt(KUFI_B, max(12, int(r * 0.30)))
        w = draw.textlength(label, font=f)
        draw.text((cx - w / 2, cy + r * 0.46), label, font=f, fill=fg, direction="rtl", language="ar")


def variant_paper(text, book, num):
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    # إطار أخضر رفيع مزدوج
    d.rectangle([34, 34, W - 34, H - 34], outline=GREEN, width=3)
    d.rectangle([46, 46, W - 46, H - 46], outline=(20, 83, 45, 90), width=1)

    # ختم صغير فوق
    seal(d, W / 2, 112, 46, GREEN, label=None)
    f_lab = fnt(KUFI_B, 19)
    lab = sitecfg.NAME
    lw = d.textlength(lab, font=f_lab)
    d.text(((W - lw) / 2, 168), lab, font=f_lab, fill=GREEN, direction="rtl", language="ar")

    max_w, top, bottom = W - 220, 210, 500
    f, lines, lh, h = fit(d, text, NASKH, max_w, bottom - top, (50, 46, 42, 38, 34, 30, 27))
    y = top + max(0, (bottom - top - h) // 2)
    draw_lines(d, lines, f, y, INK, lh)

    draw_source(d, 528, book, num, GREEN, NASKH, 26)
    return img


def variant_brand():
    img = vgrad((W, H), GREEN, GREEN_DARK)
    stars(img, WHITE, 18, step=150, r=26)
    d = ImageDraw.Draw(img)
    seal(d, W / 2, 176, 74, WHITE, label=None)
    f = fnt(NASKH_B, 84)
    t = "حديث اليوم"
    w = d.textlength(t, font=f)
    d.text(((W - w) / 2, 280), t, font=f, fill=WHITE, direction="rtl", language="ar")
    d.line([(W / 2 - 90, 432), (W / 2 + 90, 432)], fill=GOLD, width=3)
    f2 = fnt(KUFI_B, 30)
    t2 = sitecfg.NAME
    w2 = d.textlength(t2, font=f2)
    d.text(((W - w2) / 2, 462), t2, font=f2, fill=PAPER, direction="rtl", language="ar")
    f3 = fnt(KUFI, 21)
    t3 = "من البخاري إلى الدارمي، حديث واحد كل يوم"
    w3 = d.textlength(t3, font=f3)
    d.text(((W - w3) / 2, 530), t3, font=f3, fill=(198, 214, 200), direction="rtl", language="ar")
    return img


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--variant", choices=["green", "paper", "brand"], required=True)
    ap.add_argument("--text-file")
    ap.add_argument("--text")
    ap.add_argument("--book", default="صحيح البخاري")
    ap.add_argument("--num", default="1")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    if a.variant == "brand":
        img = variant_brand()
    else:
        text = a.text
        if a.text_file:
            with open(a.text_file, encoding="utf-8") as fh:
                text = fh.read()
        if not text:
            print("no text", file=sys.stderr)
            raise SystemExit(2)
        text = " ".join(text.split())
        img = variant_green(text, a.book, a.num) if a.variant == "green" else variant_paper(text, a.book, a.num)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)) or ".", exist_ok=True)
    img.save(a.out, "PNG", optimize=True)
    print("wrote", a.out, img.size)


if __name__ == "__main__":
    main()
