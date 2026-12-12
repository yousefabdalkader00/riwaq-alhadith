/* رواق الحديث — صفحة الحديث: تحكمات القراءة والإجراءات (بدون أي تحميل بيانات) */
(function () {
  "use strict";

/* ترحيل مفاتيح التخزين القديمة rawda_* إلى riwaq_* (بند ٨ من تقرير التدقيق)
   ينسخ القديم إلى الجديد فقط إن غاب الجديد، ولا يحذف القديم. */
(function(){try{
  var K=["theme","smode","saved","notes","lists","favs","bm","prog","goal","lead","font","stats","recent","reader_v1","daily_v1","activity","ios_hint"];
  var PREF=["rawda_","mawsua_"];
  for(var p=0;p<PREF.length;p++)for(var i=0;i<K.length;i++){
    var ok=PREF[p]+K[i], nk="riwaq_"+K[i], v=null;
    try{v=localStorage.getItem(ok);}catch(e){continue;}
    if(v===null)continue;
    var cur=null;try{cur=localStorage.getItem(nk);}catch(e){}
    if(cur===null||cur===""){try{localStorage.setItem(nk,v);}catch(e){}}
  }
}catch(e){}})();
  var KEY = "riwaq_reader_v1";
  var d = document.documentElement;
  var cfg = { size: 22, lh: 2.1, width: 760, font: "matn", theme: "light" };
  var stored = null;
  try { stored = localStorage.getItem(KEY); if (stored) { var s = JSON.parse(stored); for (var k in s) if (s[k] != null) cfg[k] = s[k]; } } catch (e) {}
  if (!stored && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches) cfg.theme = "dark";

  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }
  function apply() {
    d.style.setProperty("--hsize", cfg.size + "px");
    d.style.setProperty("--lh", cfg.lh);
    d.style.setProperty("--rwidth", cfg.width + "px");
    d.style.setProperty("--mfont", cfg.font === "ui" ? 'var(--ui)' : (cfg.font === "naskh" ? '"Noto Naskh Arabic","Amiri",serif' : 'var(--matn)'));
    d.setAttribute("data-theme", cfg.theme);
    var bs = document.querySelectorAll("[data-press]");
    for (var i = 0; i < bs.length; i++) {
      var g = bs[i].getAttribute("data-press"), v = bs[i].getAttribute("data-val");
      bs[i].setAttribute("aria-pressed", String(String(cfg[g]) === String(v)));
    }
    var th = document.getElementById("themeBtn");
    if (th) th.textContent = cfg.theme === "dark" ? "☀" : "◐";
  }

  var acts = document.getElementById("acts");
  if (acts) {
    var issue = acts.getAttribute("data-issue") || "#";
    acts.innerHTML =
      '<button class="btn primary" id="copyBtn">نسخ</button>' +
      '<button class="btn" id="copyRefBtn">نسخ مع المرجع</button>' +
      '<button class="btn" id="shareBtn">مشاركة</button>' +
      '<button class="btn gold" id="cardBtn">صورة</button>' +
      '<button class="btn" id="saveBtn">حفظ</button>' +
      '<button class="btn" id="noteBtn">ملاحظة</button>' +
      '<a class="btn" href="' + issue + '" rel="noopener">إبلاغ عن خطأ</a>';
  }

  var host = document.getElementById("ctrlHost");
  if (host) {
    host.innerHTML =
      '<button class="fab" id="fab" aria-label="إعدادات القراءة">Aa</button>' +
      '<div class="ctrl" id="ctrl" role="dialog" aria-label="إعدادات القراءة">' +
      '<div class="ctrl-row"><span class="ctrl-lbl">حجم الخط</span><div class="seg">' +
      '<button data-set="size" data-val="-" aria-label="تصغير">أ−</button>' +
      '<button data-set="size" data-val="+" aria-label="تكبير">أ+</button></div>' +
      '<span class="ctrl-lbl">نوع الخط</span><div class="seg">' +
      '<button data-set="font" data-val="matn" data-press="font">أميري</button>' +
      '<button data-set="font" data-val="ui" data-press="font">واجهة</button>' +
      '<button data-set="font" data-val="naskh" data-press="font">نسخ</button></div></div>' +
      '<div class="ctrl-row"><span class="ctrl-lbl">تباعد السطور</span><div class="seg">' +
      '<button data-set="lh" data-val="1.8" data-press="lh">ضيق</button>' +
      '<button data-set="lh" data-val="2.1" data-press="lh">وسط</button>' +
      '<button data-set="lh" data-val="2.6" data-press="lh">واسع</button></div>' +
      '<span class="ctrl-lbl">عرض القراءة</span><div class="seg">' +
      '<button data-set="width" data-val="620" data-press="width">ضيق</button>' +
      '<button data-set="width" data-val="760" data-press="width">متوسط</button>' +
      '<button data-set="width" data-val="1100" data-press="width">عريض</button></div></div>' +
      '<div class="ctrl-row"><span class="ctrl-lbl">الوضع</span><div class="seg">' +
      '<button data-set="theme" data-val="light" data-press="theme">نهاري</button>' +
      '<button data-set="theme" data-val="dark" data-press="theme">ليلي</button></div>' +
      '<div class="seg"><button data-set="focus" data-val="1">وضع التركيز</button></div></div>' +
      '<button class="sheet-close" id="ctrlClose">إغلاق</button></div>';
  }

  function el(id) { return document.getElementById(id); }
  var sheet = el("ctrl"), fab = el("fab");
  if (fab) fab.addEventListener("click", function () { sheet.classList.toggle("open"); });
  if (el("ctrlClose")) el("ctrlClose").addEventListener("click", function () { sheet.classList.remove("open"); });

  document.querySelectorAll("[data-set]").forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.getAttribute("data-set"), v = b.getAttribute("data-val");
      if (f === "size") cfg.size = Math.max(16, Math.min(34, cfg.size + (v === "+" ? 2 : -2)));
      else if (f === "lh") cfg.lh = parseFloat(v);
      else if (f === "width") cfg.width = parseInt(v, 10);
      else if (f === "font") cfg.font = v;
      else if (f === "theme") cfg.theme = v;
      else if (f === "focus") document.body.classList.toggle("focus");
      save(); apply();
    });
  });
  var thBtn = el("themeBtn");
  if (thBtn) thBtn.addEventListener("click", function () { cfg.theme = cfg.theme === "dark" ? "light" : "dark"; save(); apply(); });

  function matnText() { var m = document.querySelector(".matn"); return m ? m.textContent.replace(/\s+/g, " ").trim() : ""; }
  function bookName() { return acts ? acts.getAttribute("data-book") : ""; }
  function numAr() { return acts ? acts.getAttribute("data-num") : ""; }
  function refLine() { return bookName() + " — حديث " + numAr(); }

  function copy(txt, btn) {
    var done = function () { var o = btn.textContent; btn.textContent = "تم النسخ ✓"; setTimeout(function () { btn.textContent = o; }, 1400); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, done);
    else { var t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (e) {} t.remove(); done(); }
  }
  if (el("copyBtn")) el("copyBtn").addEventListener("click", function () { copy(matnText(), this); });
  if (el("copyRefBtn")) el("copyRefBtn").addEventListener("click", function () { copy(matnText() + "\n\n" + refLine() + "\n" + location.href, this); });

  if (el("shareBtn")) el("shareBtn").addEventListener("click", function () {
    var self = this;
    if (navigator.share) navigator.share({ title: document.title, url: location.href }).catch(function () {});
    else if (navigator.clipboard) { navigator.clipboard.writeText(location.href); self.textContent = "تم نسخ الرابط ✓"; setTimeout(function () { self.textContent = "مشاركة"; }, 1400); }
  });

  if (el("cardBtn")) el("cardBtn").addEventListener("click", function () {
    var t = matnText(), W = 1080, H = 1080, c = document.createElement("canvas");
    c.width = W; c.height = H;
    var x = c.getContext("2d");
    x.fillStyle = "#F5F1E7"; x.fillRect(0, 0, W, H);
    x.fillStyle = "#193D32"; x.fillRect(0, 0, W, 150);
    x.fillStyle = "#B49A62"; x.fillRect(0, 150, W, 6);
    x.textAlign = "center"; x.fillStyle = "#FFFDF8";
    x.font = "bold 46px Amiri, serif"; x.fillText("\u0631\u064e\u0648\u0627\u0642 \u0627\u0644\u062d\u062f\u064a\u062b", W / 2, 96);
    x.fillStyle = "#193D32"; x.font = "600 26px sans-serif";
    x.fillText(bookName() + " \u00b7 \u062d\u062f\u064a\u062b \u0631\u0642\u0645 " + numAr(), W / 2, 214);
    var top = 285, bottom = H - 130, max = W - 150;
    function wrap(fs, lh) {
      x.font = fs + "px Amiri, serif";
      var words = t.split(/\s+/), lines = [], line = "";
      for (var i = 0; i < words.length; i++) {
        var test = line ? line + " " + words[i] : words[i];
        if (x.measureText(test).width > max && line) { lines.push(line); line = words[i]; }
        else line = test;
        if (top + (lines.length + 1) * lh > bottom) { line += " \u2026"; break; }
      }
      if (line) lines.push(line);
      return lines;
    }
    var sizes = [58, 54, 50, 46, 42, 38, 34, 30], lines = null, fs = 32, lh = 52;
    for (var si = 0; si < sizes.length; si++) {
      var cand = wrap(sizes[si], Math.round(sizes[si] * 1.95));
      if (top + cand.length * Math.round(sizes[si] * 1.95) <= bottom) { lines = cand; fs = sizes[si]; lh = Math.round(sizes[si] * 1.95); break; }
    }
    if (!lines) { fs = 32; lh = 52; lines = wrap(fs, lh); }
    x.font = fs + "px Amiri, serif";
    var y = top + Math.max(0, (bottom - top - lines.length * lh) / 2) + Math.round(fs * 0.86);
    x.textAlign = "right"; x.fillStyle = "#292D28";
    for (var k = 0; k < lines.length; k++) { x.fillText(lines[k], W - 70, y + k * lh); }
    x.textAlign = "center"; x.fillStyle = "#77796F"; x.font = "26px sans-serif";
    x.fillText("yousefabdalkader00.github.io/riwaq-alhadith", W / 2, H - 46);
    c.toBlob(function (b) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "hadith-" + numAr() + ".png"; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }, "image/png");
  });

  function saved() { try { return JSON.parse(localStorage.getItem("riwaq_saved") || "[]"); } catch (e) { return []; } }
  if (el("saveBtn")) {
    var sv = el("saveBtn"), id = acts.getAttribute("data-id");
    var on = saved().some(function (o) { return o.id === id; });
    sv.textContent = on ? "محفوظ ✓" : "حفظ";
    sv.addEventListener("click", function () {
      var a = saved(), i = -1;
      for (var j = 0; j < a.length; j++) if (a[j].id === id) { i = j; break; }
      if (i >= 0) { a.splice(i, 1); sv.textContent = "حفظ"; }
      else { a.push({ id: id, t: bookName() + " — حديث " + numAr(), u: location.href }); sv.textContent = "محفوظ ✓"; }
      try { localStorage.setItem("riwaq_saved", JSON.stringify(a)); } catch (e) {}
    });
  }
  if (el("noteBtn")) el("noteBtn").addEventListener("click", function () {
    var id = acts.getAttribute("data-id"), cur = "";
    try { cur = (JSON.parse(localStorage.getItem("riwaq_notes") || "{}"))[id] || ""; } catch (e) {}
    var v = prompt("ملاحظتك على هذا الحديث (تُحفظ على جهازك فقط):", cur);
    if (v === null) return;
    var o = {};
    try { o = JSON.parse(localStorage.getItem("riwaq_notes") || "{}"); } catch (e) {}
    if (v.trim()) o[id] = v.trim(); else delete o[id];
    try { localStorage.setItem("riwaq_notes", JSON.stringify(o)); } catch (e) {}
  });

  apply();
})();
