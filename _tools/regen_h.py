#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""مولّد صفحات الأحاديث الكاملة (النسخة الغنية) — يعمل من داخل المستودع وحده.

الاستخدام:
  # معاينة آمنة في مجلد منفصل (الافتراضي)
  python3 tools/regen_h.py --out preview/h --sample 50

  # فحص المطابقة: هل يعيد المولّد إنتاج الصفحات الحالية حرفيًا؟
  python3 tools/regen_h.py --verify h --sample 300 --meta legacy

  # إعادة توليد كاملة في مكانها (بعد النسخة الاحتياطية والموافقة فقط)
  python3 tools/regen_h.py --out h --meta matn --allow-h --confirm REPLACE-H

قواعد السلامة:
  - المجلد الافتراضي للمخرَج معاينة (preview/h) وليس h.
  - الكتابة داخل h تتطلب --allow-h و--confirm REPLACE-H معًا.
  - لا حذف لأي مجلد: التوليد يكتب فوق الملفات فقط، و--prune يحذف الزائد
    بعد التأكد من أن الناتج سليم (عدد الصفحات ≥ 90% من الحالي).
"""
import argparse
import os
import random
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import pages_lib as P  # noqa: E402

CONFIRM = "REPLACE-H"


def safe_out(out, allow_h, confirm):
    ap = os.path.abspath(out)
    root = os.path.abspath(ROOT)
    if os.path.isabs(out) and not ap.startswith(root + os.sep):
        raise SystemExit("ممنوع الكتابة خارج المستودع: %s" % out)
    if ".." in out.split(os.sep):
        raise SystemExit("ممنوع مسار فيه .. : %s" % out)
    if ap == root or ap == os.sep:
        raise SystemExit("ممنوع الكتابة في جذر المستودع")
    if ap == os.path.join(root, "h"):
        if not (allow_h and confirm == CONFIRM):
            raise SystemExit("الكتابة داخل h محظورة بلا --allow-h --confirm %s" % CONFIRM)
    return ap


def book_pages(bid, rows, chapters, meta, with_chapters=True, keep=None):
    """يولّد (اسم الملف، المحتوى) لكل صفحة في كتاب. keep = فهارس مختارة.

    التنقل السابق/التالي يتخطى الأرقام بلا متن، وصفحة الرقم بلا متن
    تقترح أقرب حديثين بنص. والأرقام الناقصة أصلًا من ترقيم المصدر
    (فجوات الدارمي وأحمد) تُولَّد لها صفحة عربية موحدة لا 404 إنجليزية.
    """
    keys = [P.page_key(r["n"]) for r in rows]
    has_text = [bool(P.clean(r["t"])) for r in rows]

    def neighbor(i, step):
        j = i + step
        while 0 <= j < len(rows):
            if has_text[j]:
                n = rows[j]["n"]
                return keys[j], (P.ar_num(n) if isinstance(n, int) else str(n))
            j += step
        return None

    def near_links(i, count=3):
        """أقرب الأحاديث بنص حول هذا الحديث، بلا تكرار (P3-6)."""
        out, seen = [], set()
        for step in (-1, 1, -2, 2, -3, 3):
            j = i + step
            if not (0 <= j < len(rows)) or not has_text[j]:
                continue
            if keys[j] in seen:
                continue
            seen.add(keys[j])
            n = rows[j]["n"]
            out.append((keys[j], P.ar_num(n) if isinstance(n, int) else str(n)))
            if len(out) >= count:
                break
        return out

    idxs = keep if keep is not None else range(len(rows))
    for i in idxs:
        prev_info = neighbor(i, -1)
        next_info = neighbor(i, 1)
        yield keys[i] + ".html", P.render_hadith(
            bid, rows[i], i, chapters,
            prev_info[0] if prev_info else None,
            next_info[0] if next_info else None,
            meta=meta, prev_info=prev_info, next_info=next_info,
            near_items=near_links(i) if has_text[i] else None)
    if keep is None:
        ints = sorted(set(r["n"] for r in rows if isinstance(r["n"], int)))
        present = set(ints)
        by_num = {}
        for i, r in enumerate(rows):
            if isinstance(r["n"], int) and has_text[i]:
                by_num.setdefault(r["n"], i)
        for n in range(min(ints), max(ints) + 1) if ints else []:
            if n in present:
                continue
            prev_i = max((k for k in by_num if k < n), default=None)
            next_i = min((k for k in by_num if k > n), default=None)
            prev_info = (keys[by_num[prev_i]], P.ar_num(prev_i)) if prev_i is not None else None
            next_info = (keys[by_num[next_i]], P.ar_num(next_i)) if next_i is not None else None
            row = {"n": n, "t": "", "g": []}
            yield "%d.html" % n, P.render_hadith(
                bid, row, -1, chapters,
                prev_info[0] if prev_info else None,
                next_info[0] if next_info else None,
                meta=meta, prev_info=prev_info, next_info=next_info)
    if not with_chapters:
        return
    chs = chapters.get(bid) or []
    for ci, (name, start, end) in enumerate(chs):
        prev_key = "b%d" % (ci - 1) if ci > 0 else None
        next_key = "b%d" % (ci + 1) if ci + 1 < len(chs) else None
        yield "b%d.html" % ci, P.render_chapter(bid, name, start, end, rows, prev_key, next_key, ci=ci)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="preview/h")
    ap.add_argument("--books", default="")
    ap.add_argument("--only", default="", help="مثال: bukhari:1,muslim:2")
    ap.add_argument("--sample", type=int, default=0, help="عينة عشوائية ثابتة لكل كتاب")
    ap.add_argument("--meta", default="matn", choices=["matn", "legacy"])
    ap.add_argument("--verify", default="", help="مجلد الصفحات الحالية للمقارنة")
    ap.add_argument("--no-chapters", action="store_true")
    ap.add_argument("--prune", action="store_true", help="حذف ملفات h غير الناتجة (بعد الفحص)")
    ap.add_argument("--allow-h", action="store_true")
    ap.add_argument("--confirm", default="")
    ap.add_argument("--cache", default=os.path.join(ROOT, ".cache"))
    args = ap.parse_args()

    out = None
    if not args.verify:
        out = safe_out(args.out, args.allow_h, args.confirm)

    books = [b for b in (args.books.split(",") if args.books else P.BOOK_ORDER) if b]
    only = set(x for x in args.only.split(",") if x)
    chapters = P.load_chapters(ROOT)
    P.SPLITMAP_CACHE.update(P.load_matnmap(ROOT))

    stats = {"written": 0, "same": 0, "diff": 0}
    diffs = []
    for bid in books:
        rows = P.load_book(bid, args.cache, ROOT)
        keep = None
        if only:
            keep = [i for i, r in enumerate(rows)
                    if "%s:%s" % (bid, r["n"]) in only or "%s:%s" % (bid, P.page_key(r["n"])) in only]
        elif args.sample and args.sample < len(rows):
            keep = sorted(random.Random(1234).sample(range(len(rows)), args.sample))
        if keep is not None and not keep:
            continue
        target = os.path.join(args.verify or out, bid)
        if out:
            os.makedirs(target, exist_ok=True)
        for name, content in book_pages(bid, rows, chapters, args.meta, with_chapters=(not args.no_chapters and keep is None), keep=keep):
            if args.verify:
                p = os.path.join(target, name)
                if not os.path.exists(p):
                    stats["diff"] += 1
                    if len(diffs) < 10:
                        diffs.append((bid, name, "ملف غير موجود"))
                    continue
                cur = open(p, encoding="utf-8").read()
                if cur == content:
                    stats["same"] += 1
                else:
                    stats["diff"] += 1
                    if len(diffs) < 10:
                        a = cur.splitlines()
                        b = content.splitlines()
                        line = next((i for i in range(min(len(a), len(b))) if a[i] != b[i]), min(len(a), len(b)))
                        diffs.append((bid, name, "سطر %d\n  الحالي: %s\n  الناتج: %s" % (
                            line + 1, a[line][:200] if line < len(a) else "—", b[line][:200] if line < len(b) else "—")))
            else:
                with open(os.path.join(target, name), "w", encoding="utf-8") as f:
                    f.write(content)
                stats["written"] += 1

    for d in diffs:
        print("DIFF", d[0], d[1], d[2])
    if args.verify:
        print("identical=%d different=%d" % (stats["same"], stats["diff"]))
        return 0 if stats["diff"] == 0 else 1
    print("written=%d to %s" % (stats["written"], out))
    return 0


if __name__ == "__main__":
    sys.exit(main())
