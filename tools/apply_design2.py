#!/usr/bin/env python3
"""يحقن نظام التصميم ٢.٠ + الوضع الليلي + تصميم الرئيسية في index.html و next-app.js.
idempotent: علامات <!--design2--> و /*design2*/ تمنع التكرار لو اشتغل تاني."""
import os
import re

SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(SRC, "index.html")
APP = os.path.join(SRC, "next-app.js")
CSS = open(os.path.join(SRC, "design2.css"), encoding="utf-8").read()

html = open(HTML, encoding="utf-8").read()

# ---------- ١) سكربت مبكر لاختيار الوضع قبل الرسم ----------
EARLY = """<script id="themeBoot">
/*design2*/ (function(){try{var s=localStorage.getItem("rawda_theme");
var t=s||(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");
document.documentElement.setAttribute("data-theme",t);}catch(e){}})();
</script>
"""
if 'id="themeBoot"' not in html:
    anchor = "<style>"
    i = html.index(anchor)
    html = html[:i] + EARLY + html[i:]

# ---------- ٢) الهيدر: مجموعة أدوات + زرار الوضع ----------
OLD_TOOLS = """    <button id="installBtn" class="icon-btn hidden" aria-label="تثبيت الموقع كتطبيق">تثبيت التطبيق</button>"""
NEW_TOOLS = """    <div class="topbar-tools">
    <button id="themeBtn" class="icon-btn" type="button" aria-label="تبديل الوضع الليلي" title="الوضع الليلي / النهاري"><span class="ico-sun" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6"/></svg></span><span class="ico-moon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 14.5A8.2 8.2 0 1 1 9.5 4a6.6 6.6 0 0 0 10.5 10.5z"/></svg></span></button>
    <button id="installBtn" class="icon-btn hidden" aria-label="تثبيت الموقع كتطبيق">تثبيت التطبيق</button>"""
if 'id="themeBtn"' not in html:
    assert OLD_TOOLS in html
    html = html.replace(OLD_TOOLS, NEW_TOOLS, 1)
    # اقفل الـ div بعد زرار المصادر
    OLD_END = """    <button id="srcBtn" class="icon-btn" title="عن المصادر" aria-label="المصادر وحدود التغطية">المصادر</button>"""
    html = html.replace(OLD_END, OLD_END + "\n    </div>", 1)

# ---------- ٣) أنماط التصميم ----------
STYLE = "\n<style id=\"design2\">\n" + CSS + "\n</style>\n"
if 'id="design2"' not in html:
    html = html.replace("</body>", STYLE + "</body>", 1)

# ---------- ٤) سكربت التبديل ----------
TOGGLE = """<script>
/*design2*/ (function(){
  var btn=document.getElementById("themeBtn");if(!btn)return;
  function sync(){var t=document.documentElement.getAttribute("data-theme")||"light";
    btn.setAttribute("aria-pressed",t==="dark"?"true":"false");
    btn.setAttribute("aria-label",t==="dark"?"التبديل إلى الوضع النهاري":"التبديل إلى الوضع الليلي");}
  btn.addEventListener("click",function(){
    var t=document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark";
    document.documentElement.setAttribute("data-theme",t);
    try{localStorage.setItem("rawda_theme",t);}catch(e){}
    sync();});
  sync();
})();
</script>
"""
if html.count("/*design2*/ (function(){\n  var btn") == 0:
    html = html.replace("</body>", TOGGLE + "</body>", 1)

open(HTML, "w", encoding="utf-8").write(html)

# ---------- ٥) الرئيسية الجديدة ----------
app = open(APP, encoding="utf-8").read()
OLD_HOME = """    <section class="hero">
      <div class="kicker">الكتب التسعة · بحث فيها جميعًا</div>
      <h1>رَوضة الحديث</h1>
      <p>ابحث بالكلمة أو الجملة في الكتب التسعة كلها من مصادر موثقة معلنة، مع إفصاح واضح عن حدود تغطية كل مصدر، وبحث يتجاهل التشكيل وصور الحروف.</p>
    </section>
    ${searchBoxHTML("ابحث في كل الكتب… مثال: من كانت هجرته")}
    <div class="search-hint">البحث يشمل الكتب التسعة. الكتب التي لم تُحمَّل بعد ستُجلب من الإنترنت عند أول بحث، ومنها مسند أحمد والدارمي (يُحمَّلان من ملفات الموقع). الشرح متاح لعدد محدود من الأحاديث، والتفاصيل في «المصادر».</div>
    <div id="statsCard"></div>
    <div id="favSec"></div>
    <div class="topics" id="topics"></div>
    <div class="filters" id="filters"></div>
    <div class="results-meta" id="rmeta"></div>
    <div id="list"></div>
    <div id="moreWrap"></div>
    <div class="books-grid" id="grid"></div>`;"""
NEW_HOME = """    <section class="home-hero">
      <div class="kicker">الكتب التسعة · بحث فيها جميعًا</div>
      <h1>رَوضة الحديث</h1>
      <p>ابحث بالكلمة أو الجملة في الكتب التسعة كلها من مصادر موثقة معلنة، مع إفصاح واضح عن حدود تغطية كل مصدر، وبحث يتجاهل التشكيل وصور الحروف.</p>
      <div class="hero-search">${searchBoxHTML("ابحث في كل الكتب… مثال: من كانت هجرته")}</div>
    </section>
    <div class="home-stats">
      <div class="hs"><b>${arNum(BOOKS.length)}</b><span>كتب</span></div>
      <div class="hs"><b>${arNum(TOPICS.length)}</b><span>موضوعًا</span></div>
      <div class="hs"><b>${totalRows()?arNum(totalRows()):"…"}</b><span>حديثًا في المصادر</span></div>
    </div>
    <div id="statsCard"></div>
    <div id="favSec"></div>
    <div class="sec-head"><h2>تصفّح الموضوعات</h2><button type="button" class="sec-more" id="allTopicsBtn">كل المواضيع</button></div>
    <div class="topics" id="topics"></div>
    <div class="filters" id="filters"></div>
    <div class="results-meta" id="rmeta"></div>
    <div id="list"></div>
    <div id="moreWrap"></div>
    <div class="sec-head"><h2>الكتب التسعة</h2><span class="sec-more" style="color:var(--soft)">اضغط كتابًا لتصفحه</span></div>
    <div class="books-grid" id="grid"></div>
    <div class="search-hint">البحث يشمل الكتب التسعة. الكتب التي لم تُحمَّل بعد ستُجلب من الإنترنت عند أول بحث، ومنها مسند أحمد والدارمي (يُحمَّلان من ملفات الموقع). الشرح متاح لعدد محدود من الأحاديث، والتفاصيل في «المصادر».</div>`;"""
if NEW_HOME not in app:
    assert OLD_HOME in app, "home template not found"
    app = app.replace(OLD_HOME, NEW_HOME, 1)
    # دالة إجمالي الأحاديث المحمّلة
    if "function totalRows()" not in app:
        app = app.replace("function renderHome(){",
            "function totalRows(){return BOOKS.reduce(function(s,b){return s+((state.books[b.id]||[]).length);},0);}\nfunction renderHome(){", 1)
open(APP, "w", encoding="utf-8").write(app)
print("design2 injected ok")
