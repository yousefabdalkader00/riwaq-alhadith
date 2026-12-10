# -*- coding: utf-8 -*-
"""يبني d-daily.json: حديث اليوم لجزء من الأيام القادمة بحجم صغير جدًا،
بدل ما الصفحة تنزّل hadith-daily.json كامل (١.٨ م.ب) عشان تعرض حديث واحد.
نفس منطق الاختيار المستخدم في index.html وفي daily-push.yml.
التشغيل: python3 tools/gen_daily_window.py [عدد الأيام]"""
import json, os, sys, datetime
from zoneinfo import ZoneInfo

SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DAYS = int(sys.argv[1]) if len(sys.argv) > 1 else 200
START = datetime.date(2026, 11, 29)          # كما في daily-push.yml
NINE = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah", "malik", "ahmed", "darimi"]

items = json.load(open(os.path.join(SRC, "hadith-daily.json"), encoding="utf-8"))


def book_id(x):
    import re
    m = re.match(r"^([a-z]+):", str(x.get("link") or ""))
    bid = m.group(1) if m else ""
    return "ahmed" if bid == "ahmad" else bid


items = [x for x in items if book_id(x) in NINE]
n = len(items)
today = datetime.datetime.now(ZoneInfo("Africa/Cairo")).date()
days = []
for k in range(DAYS):
    d = today + datetime.timedelta(days=k)
    idx = ((d - START).days % n + n) % n
    h = items[idx]
    days.append({"d": d.isoformat(), "t": h.get("text"), "b": h.get("book"), "n": h.get("number"), "l": h.get("link")})

out = {"v": 1, "n": n, "start": today.isoformat(), "days": days}
p = os.path.join(SRC, "d-daily.json")
with open(p, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
print("d-daily.json:", os.path.getsize(p) // 1024, "KB,", DAYS, "days, from", today.isoformat())
