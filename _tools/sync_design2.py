# -*- coding: utf-8 -*-
"""يزامن محتوى <style id="design2"> في index.html مع design2.css بعد أي تعديل في ملف الـCSS."""
import os, re
SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
css = open(os.path.join(SRC, "design2.css"), encoding="utf-8").read()
p = os.path.join(SRC, "index.html")
html = open(p, encoding="utf-8").read()
new, n = re.subn(r'(<style id="design2">\n).*?(\n</style>)', lambda m: m.group(1) + css + m.group(2), html, flags=re.S)
assert n == 1, "style block not found exactly once: %d" % n
open(p, "w", encoding="utf-8").write(new)
print("design2 synced:", len(css), "chars")
