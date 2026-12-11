# -*- coding: utf-8 -*-
"""المصدر الوحيد لاسم الموقع والمسار الأساسي: site.json في جذر الريبو."""
import json
import os

_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with open(os.path.join(_ROOT, "site.json"), encoding="utf-8") as _f:
    CFG = json.load(_f)

NAME = CFG["name"]
NAME_HTML = CFG.get("name_html", NAME)
OWNER = CFG["owner"]
REPO = CFG["repo"]
SITE_URL = CFG["site_url"]
SHARE_IMAGE = CFG.get("share_image", "")
DESCRIPTION = CFG.get("description", "")
RAW_BASE = "https://raw.githubusercontent.com/%s/%s/main/" % (OWNER, REPO)
