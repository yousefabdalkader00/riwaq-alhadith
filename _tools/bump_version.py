#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يرفع رقم نسخة الواجهة في index.html وversion.json معًا (كسر كاش المتصفح والـPWA).

  python3 tools/bump_version.py          # +1
  python3 tools/bump_version.py --check   # يتحقق أنهما متساويان
"""
import argparse
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IDX = os.path.join(ROOT, "index.html")
VER = os.path.join(ROOT, "version.json")


def read():
    idx = open(IDX, encoding="utf-8").read()
    m = re.search(r"next-app\.js\?v=(\d+)", idx)
    j = json.load(open(VER, encoding="utf-8"))
    return idx, (int(m.group(1)) if m else None), j


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    idx, iv, j = read()
    jv = int(j.get("v") or 0)
    if args.check:
        ok = iv is not None and iv == jv
        print("index=%s version.json=%s %s" % (iv, jv, "OK" if ok else "MISMATCH"))
        return 0 if ok else 1
    new = max(iv or 0, jv) + 1
    idx = re.sub(r"next-app\.js\?v=\d+", "next-app.js?v=%d" % new, idx)
    open(IDX, "w", encoding="utf-8").write(idx)
    j["v"] = new
    json.dump(j, open(VER, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    open(VER, "a", encoding="utf-8").write("\n")
    print("v=%d" % new)
    return 0


if __name__ == "__main__":
    sys.exit(main())
