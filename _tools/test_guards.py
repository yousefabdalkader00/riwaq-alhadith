#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اختبارات حارس المولّد (بند ١ و٩ و١٨).

تشغيل: python3 tools/test_guards.py
تخرج بصفر لو نجحت، وبغير صفر لو فشل أي فحص.
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PY = sys.executable
FAILS = []


def run(env_extra, args=()):
    env = dict(os.environ)
    env.pop("ALLOW_H", None)
    env.pop("CONFIRM", None)
    env.pop("OUT_DIR", None)
    env.update(env_extra)
    return subprocess.run([PY, os.path.join(HERE, "gen_pages.py")] + list(args),
                          cwd=ROOT, env=env, capture_output=True, text=True, timeout=300)


def check(name, cond, detail=""):
    print(("PASS  " if cond else "FAIL  ") + name + ((" — " + detail) if detail and not cond else ""))
    if not cond:
        FAILS.append(name)


def main():
    # 1) الكتابة داخل h محظورة افتراضيًا
    r = run({}, ["--out", "h", "--dry-run"])
    check("رفض الكتابة في h بلا تصريح", r.returncode != 0 and "محظورة" in (r.stdout + r.stderr),
          r.stdout + r.stderr)

    # 2) h محظورة حتى لو ALLOW_H وحدها
    r = run({"ALLOW_H": "1"}, ["--out", "h", "--dry-run"])
    check("رفض h بـ ALLOW_H وحدها", r.returncode != 0, r.stdout + r.stderr)

    # 3) المخرج الافتراضي معاينة وليس h
    sys.path.insert(0, HERE)
    src = open(os.path.join(HERE, "gen_pages.py"), encoding="utf-8").read()
    check("المخرج الافتراضي ليس h", 'os.environ.get("OUT_DIR", os.path.join("preview", "h"))' in src)
    check("لا حذف مسبق للمجلد (rm -rf)", "rm -rf" not in src and "rmtree(target" not in src)

    # 4) رفض المسارات الخطرة
    for bad in ("..", "/tmp/out-riwaq-test", "h/../h"):
        r = run({}, ["--out", bad, "--dry-run"])
        check("رفض المسار %s" % bad, r.returncode != 0, r.stdout + r.stderr)

    # 5) ملف الـworkflow لا يحذف h ولا يكتب فيه افتراضيًا
    wf = open(os.path.join(ROOT, ".github/workflows/gen-pages.yml"), encoding="utf-8").read()
    check("الـworkflow لا يحذف مجلد الإخراج", 'rm -rf "$OUT_DIR"' not in wf and "rm -rf \"$OUT_DIR\"" not in wf)
    check("الـworkflow افتراضيه preview/h", 'default: "preview/h"' in wf)
    check("الـworkflow يشغّل الفحص الحارس", "test_guards.py" in wf)

    # 6) الأعداد في counts.json متسقة مع نفسها
    cpath = os.path.join(ROOT, "counts.json")
    if os.path.exists(cpath):
        c = json.load(open(cpath, encoding="utf-8"))
        t = c["totals"]
        check("counts: مجموع الصفحات = صفحات الأحاديث + صفحات الأبواب + صفحات الأرقام الناقصة",
              t["static_pages"] == t["pages"] + t["chapter_pages"] + t.get("gap_pages", 0), str(t))
        check("counts: مجموع صفوف الكتب = الإجمالي",
              sum(b["source_rows"] for b in c["books"].values()) == t["source_rows"])
        check("counts: صفوف المصدر = التي لها متن + الفارغة",
              t["source_rows"] == t["with_text"] + t["empty"])
    else:
        check("counts.json موجود", False)

    print("\n%d فشل" % len(FAILS))
    return 0 if not FAILS else 1


if __name__ == "__main__":
    sys.exit(main())
