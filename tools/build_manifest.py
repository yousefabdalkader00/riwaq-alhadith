#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يولّد manifest.webmanifest من site.json (المصدر الوحيد للاسم والمسار)."""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitecfg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
path = os.path.join(ROOT, "manifest.webmanifest")
with open(path, encoding="utf-8") as f:
    m = json.load(f)

base = "/%s/" % sitecfg.REPO
m["id"] = base
m["name"] = sitecfg.NAME
m["short_name"] = sitecfg.NAME
m["start_url"] = base
m["scope"] = base
if sitecfg.DESCRIPTION:
    m["description"] = sitecfg.DESCRIPTION
with open(path, "w", encoding="utf-8") as f:
    json.dump(m, f, ensure_ascii=False, indent=2)
    f.write("\n")
print("manifest:", m["name"], m["start_url"])
