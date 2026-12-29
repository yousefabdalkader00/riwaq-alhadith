# -*- coding: utf-8 -*-
"""يبني صفحة تقدّم مستقلة (progress.html) من progress-status.json.
الصفحة عربية، خفيفة، وبتتحدّث لوحدها كل ٣ دقايق. التشغيل: python3 tools/gen_progress.py"""
import json, os, html, datetime, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sitecfg  # noqa: E402

SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
st = json.load(open(os.path.join(SRC, "progress-status.json"), encoding="utf-8"))

BADGE = {"done": ("خلص", "b-done"), "wip": ("شغال فيها", "b-wip"), "todo": ("لسه", "b-todo")}
rows = []
for p in st["phases"]:
    label, cls = BADGE.get(p["status"], BADGE["todo"])
    notes = "".join("<li>%s</li>" % html.escape(n) for n in p.get("notes", []))
    rows.append(
        '<li class="ph %s"><div class="ph-h"><span class="ph-n">%s</span><span class="ph-t">%s</span>'
        '<span class="badge %s">%s</span></div>%s%s</li>'
        % (p["status"], html.escape(str(p["n"])), html.escape(p["title"]), cls, label,
           ('<div class="ph-w">آخر تحديث: %s</div>' % html.escape(p["when"])) if p.get("when") else "",
           ('<ul class="ph-notes">%s</ul>' % notes) if notes else "")
    )

doc = """<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="refresh" content="180">
<title>تقدّم @NAME@ ٢.٠</title>
<style>
:root{--green:#0f3b2e;--green2:#155844;--blue:#1d4e6f;--gold:#b08d3f;--ivory:#fbf8f1;--ink:#1f2421;--soft:#6b756f;--line:#e2ddd0}
*{box-sizing:border-box}
body{margin:0;background:var(--ivory);color:var(--ink);font-family:"Segoe UI",Tahoma,system-ui,sans-serif;line-height:1.8}
.wrap{max-width:720px;margin:0 auto;padding:14px 14px 40px}
header{background:linear-gradient(160deg,var(--green),var(--green2) 55%,var(--blue));color:#fff;border-radius:16px;padding:16px 16px 14px;margin-bottom:12px}
header h1{margin:0;font-size:21px}
header .sub{font-size:12.5px;color:#cfe0d6;margin-top:3px}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px;margin-bottom:12px}
.card h2{margin:0 0 8px;font-size:16px;color:var(--green)}
.now{background:#fff;border:2px solid var(--gold);border-radius:16px;padding:14px;margin-bottom:12px}
.now h2{margin:0 0 6px;font-size:15px;color:var(--gold)}
.now p{margin:0;font-size:15px}
.now .when{font-size:12.5px;color:var(--soft);margin-top:6px}
ul{list-style:none;margin:0;padding:0}
.ph{border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin-bottom:8px;background:#fff}
.ph-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ph-n{background:var(--green);color:#fff;border-radius:8px;min-width:26px;height:26px;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:700}
.ph-t{font-weight:700;flex:1;font-size:14.5px}
.badge{font-size:11.5px;font-weight:700;border-radius:999px;padding:2px 9px}
.b-done{background:#e3f2e8;color:#14603f}
.b-wip{background:#fdf1d8;color:#8a5b0b}
.b-todo{background:#eee;color:#666}
.ph-w{font-size:12px;color:var(--soft);margin-top:3px}
.ph-notes{margin:6px 0 0;padding-inline-start:16px;list-style:disc;font-size:13px;color:#39433d}
.ph-notes li{margin-bottom:2px}
.ph.done{border-color:#cfe6d8}
.ph.wip{border-color:#f0d9a8;background:#fffdf6}
img{width:100%;height:auto;border-radius:12px;border:1px solid var(--line);display:block}
.cap{font-size:12px;color:var(--soft);margin-top:6px}
footer{font-size:12px;color:var(--soft);text-align:center;margin-top:14px}
</style></head><body><div class="wrap">
<header><h1>تقدّم @NAME@ ٢.٠</h1><div class="sub">صفحة متابعة حيّة — بتتحدّث لوحدها بعد كل مرحلة</div></header>
<div class="now"><h2>آخر تحديث</h2><p>{{HEAD}}</p><div class="when">{{WHEN}}</div></div>
<div class="card"><h2>لقطة من النسخة الجديدة</h2>
<img src="shot.png" alt="لقطة من الموقع"><div class="cap">{{CAP}}</div></div>
<div class="card"><h2>المراحل</h2><ul>{{ROWS}}</ul></div>
<div class="card"><h2>الجاي</h2><p style="margin:0;font-size:14px">{{NEXT}}</p></div>
<footer>آخر تحديث للصفحة: {{UPD}} — الصفحة دي مستقلة عن نسخة المعاينة.</footer>
</div></body></html>"""
doc = (doc.replace("{{HEAD}}", html.escape(st["headline"]))
          .replace("{{WHEN}}", html.escape(st["headline_when"]))
          .replace("{{CAP}}", html.escape(st.get("shot_caption", "")))
          .replace("{{ROWS}}", "".join(rows))
          .replace("{{NEXT}}", html.escape(st["next"]))
          .replace("{{UPD}}", html.escape(st["updated"])))

out = os.path.join(SRC, "progress", "index.html")
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, "w", encoding="utf-8").write(doc.replace("@NAME@", sitecfg.NAME))
print("progress/index.html written:", len(doc), "chars")
