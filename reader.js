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
/* توحيد المفضلة: riwaq_favs هو المفتاح الوحيد بين الرئيسية وصفحات الأحاديث.
   riwaq_saved القديم {id:"bukhari:1",t,u} يُرحَّل إليه {b,n,s,ts} بلا فقدان،
   وما لا يُفسَّر يبقى في riwaq_saved ولا يُحذف. */
(function(){try{
  var raw=localStorage.getItem("riwaq_saved");if(!raw)return;
  var saved;try{saved=JSON.parse(raw);}catch(e){return;}
  if(!Array.isArray(saved))return;
  if(!saved.length){localStorage.removeItem("riwaq_saved");return;}
  var favRaw=localStorage.getItem("riwaq_favs"),favs=[];
  if(favRaw){try{favs=JSON.parse(favRaw);}catch(e){return;}}
  if(!Array.isArray(favs))return;
  var seen={};favs.forEach(function(f){if(f&&f.b!=null&&f.n!=null)seen[f.b+":"+String(f.n)]=1;});
  var left=[];
  saved.forEach(function(o){
    var m=o&&typeof o.id==="string"&&/^([a-z]+):([0-9]+(?:\.[0-9]+)?)$/.exec(o.id);
    if(!m){left.push(o);return;}
    var key=m[1]+":"+m[2];if(seen[key])return;seen[key]=1;
    favs.push({b:m[1],n:/^[0-9]+$/.test(m[2])?parseInt(m[2],10):m[2],s:String(o.t||"").slice(0,90),ts:Date.now()});
  });
  localStorage.setItem("riwaq_favs",JSON.stringify(favs));
  if(left.length)localStorage.setItem("riwaq_saved",JSON.stringify(left));
  else localStorage.removeItem("riwaq_saved");
}catch(e){}})();
  var KEY = "riwaq_reader_v1";
  var d = document.documentElement;
  var cfg = { size: 22, lh: 2.1, width: 760, font: "matn", theme: "light" };
  var stored = null;
  try { stored = localStorage.getItem(KEY); if (stored) { var s = JSON.parse(stored); for (var k in s) if (s[k] != null) cfg[k] = s[k]; } } catch (e) {}
  /* الثيم المشترك: riwaq_theme يكسب؛ وإن غاب رُحّل إليه ثيم القارئ المحفوظ */
  var sharedTheme = null;
  try { sharedTheme = localStorage.getItem("riwaq_theme"); } catch (e) {}
  if (sharedTheme === "dark" || sharedTheme === "light") cfg.theme = sharedTheme;
  else if (stored && (cfg.theme === "dark" || cfg.theme === "light")) { try { localStorage.setItem("riwaq_theme", cfg.theme); } catch (e) {} }
  /* أول زيارة نهاري دائماً: cfg.theme الافتراضي light */

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {}
    try { localStorage.setItem("riwaq_theme", cfg.theme); } catch (e) {}
  }
  /* الخطوط صارت محلية (fonts.css) ولا طلب لأي جهة خارجية؛ خط النسخ متاح
     في نفس الملف ويُحمَّل عند أول استخدام فعلي. */
  function ensureNaskh() {}
  function apply() {
    d.style.setProperty("--hsize", cfg.size + "px");
    d.style.setProperty("--lh", cfg.lh);
    d.style.setProperty("--rwidth", cfg.width + "px");
    if (cfg.font === "naskh") ensureNaskh();
    d.style.setProperty("--mfont", cfg.font === "ui" ? 'var(--ui)' : (cfg.font === "naskh" ? '"Noto Naskh Arabic","Amiri",serif' : 'var(--matn)'));
    d.setAttribute("data-theme", cfg.theme);
    var _tm = document.querySelector('meta[name="theme-color"]');
    if (!_tm) { _tm = document.createElement("meta"); _tm.setAttribute("name", "theme-color"); document.head.appendChild(_tm); }
    _tm.setAttribute("content", cfg.theme === "dark" ? "#0B1220" : "#F8F5EE");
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

  /* المتن وحده: صفحة الحديث تعرض المتن أولًا والسند مطويًا، فالنسخ والصورة
     والمقتطف المحفوظ تُبنى على المتن لا على السند (P1-1, P1-2, P2-4). */
  function matnText() {
    var m = document.querySelector(".matn");
    var t = m ? m.textContent.replace(/\s+/g, " ").trim() : "";
    if (!t) { var i = document.querySelector(".isnad-t"); t = i ? i.textContent.replace(/\s+/g, " ").trim() : ""; }
    return t;
  }
  function isnadText() {
    var i = document.querySelector(".isnad-t");
    return i ? i.textContent.replace(/\s+/g, " ").trim() : "";
  }
  function bookName() { return acts ? acts.getAttribute("data-book") : ""; }
  function numAr() { return acts ? acts.getAttribute("data-num") : ""; }
  function refLine() { return bookName() + " — حديث " + numAr(); }

  /* النسخ لا يكذب: لا يُعلن النجاح إلا إذا نجح فعلًا (P1-3) */
  function copy(txt, btn) {
    var o = btn ? btn.textContent : "";
    function ok() { if (!btn) return; btn.textContent = "تم النسخ ✓"; setTimeout(function () { btn.textContent = o; }, 1400); }
    function fail() { if (!btn) return; btn.textContent = "تعذّر النسخ — حدّد النص يدويًا"; setTimeout(function () { btn.textContent = o; }, 2800); }
    function legacy() {
      var t = document.createElement("textarea");
      t.value = txt; t.setAttribute("readonly", "");
      t.style.position = "fixed"; t.style.top = "-1000px"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      var done = false;
      try { done = document.execCommand("copy"); } catch (e) { done = false; }
      t.remove();
      if (done) ok(); else fail();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(ok, legacy);
    } else legacy();
  }
  if (el("copyBtn")) el("copyBtn").addEventListener("click", function () { copy(matnText(), this); });
  if (el("copyRefBtn")) el("copyRefBtn").addEventListener("click", function () {
    var full = [matnText(), isnadText()].filter(Boolean).join("\n\n");
    copy(full + "\n\n" + refLine() + "\n" + location.href, this);
  });

  if (el("shareBtn")) el("shareBtn").addEventListener("click", function () {
    var self = this;
    if (navigator.share) navigator.share({ title: document.title, url: location.href }).catch(function () {});
    else if (navigator.clipboard) { navigator.clipboard.writeText(location.href); self.textContent = "تم نسخ الرابط ✓"; setTimeout(function () { self.textContent = "مشاركة"; }, 1400); }
  });

  /* صورة الحديث: المتن كامل دائماً، والصورة تتمدد طولياً على قد النص
     (لا قص ولا «…»)، بألوان الوضع الحالي وإطار ذهبي. */
  function drawCard() {
    var t = matnText(), W = 1080, pad = 72;
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    var fs = t.length > 6000 ? 30 : (t.length > 3000 ? 34 : (t.length > 1200 ? 40 : 50));
    var lh = Math.round(fs * 1.95), max = W - 2 * pad;
    var c = document.createElement("canvas");
    var x = c.getContext("2d");
    x.direction = "rtl";
    x.font = fs + "px Amiri, 'Noto Naskh Arabic', serif";
    var words = t.split(/\s+/), lines = [], line = "";
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (line && x.measureText(test).width > max) { lines.push(line); line = words[i]; }
      else line = test;
    }
    if (line) lines.push(line);
    var headH = 250, footH = 110;
    var H = Math.max(1080, headH + lines.length * lh + footH);
    c.width = W; c.height = H;
    x = c.getContext("2d"); x.direction = "rtl";
    x.fillStyle = dark ? "#0B1220" : "#F8F5EE"; x.fillRect(0, 0, W, H);
    x.fillStyle = dark ? "#131C2E" : "#FFFFFF"; x.fillRect(28, 28, W - 56, H - 56);
    x.strokeStyle = dark ? "#D4AF6A" : "#C5A059"; x.lineWidth = 3;
    x.strokeRect(14, 14, W - 28, H - 28);
    x.lineWidth = 1; x.strokeRect(28, 28, W - 56, H - 56);
    x.textAlign = "center";
    x.fillStyle = dark ? "#E5CE9C" : "#123C2E";
    x.font = "bold 48px Amiri, serif";
    x.fillText("رَوَاق الحَدِيث", W / 2, 108);
    x.fillStyle = dark ? "#A9B6C9" : "#4E5F56";
    x.font = "600 28px sans-serif";
    x.fillText(bookName() + " · حديث رقم " + numAr(), W / 2, 162);
    x.strokeStyle = dark ? "#D4AF6A" : "#C5A059"; x.lineWidth = 2;
    x.beginPath(); x.moveTo(pad, 196); x.lineTo(W - pad, 196); x.stroke();
    x.font = fs + "px Amiri, 'Noto Naskh Arabic', serif";
    x.textAlign = "right";
    x.fillStyle = dark ? "#F3F1EA" : "#1D2321";
    var y = headH + Math.round(fs * 0.86);
    for (var k = 0; k < lines.length; k++) { x.fillText(lines[k], W - pad, y + k * lh); }
    x.textAlign = "center";
    x.fillStyle = dark ? "#A9B6C9" : "#4E5F56";
    x.font = "26px sans-serif";
    x.fillText("yousefabdalkader00.github.io/riwaq-alhadith", W / 2, H - 52);
    c.toBlob(function (b) {
      if (!b) return;
      var fname = "hadith-" + numAr() + ".png";
      var file = null;
      try { file = new File([b], fname, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: refLine() }).catch(function () {});
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = fname;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }, "image/png");
  }
  if (el("cardBtn")) el("cardBtn").addEventListener("click", function () {
    var btn = this;
    function run() { btn.removeAttribute("aria-busy"); drawCard(); }
    btn.setAttribute("aria-busy", "true");
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(run, run);
    } else run();
  });

  /* المفضلة الموحدة riwaq_favs بنفس شكل التطبيق {b,n,s,ts} */
  function favs() { try { var a = JSON.parse(localStorage.getItem("riwaq_favs") || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function favRef() {
    var id = acts ? acts.getAttribute("data-id") || "" : "";
    var m = /^([a-z]+):([0-9]+(?:\.[0-9]+)?)$/.exec(id);
    return m ? { b: m[1], n: /^[0-9]+$/.test(m[2]) ? parseInt(m[2], 10) : m[2] } : null;
  }
  if (el("saveBtn")) {
    var sv = el("saveBtn"), ref = favRef();
    var on = !!ref && favs().some(function (o) { return o.b === ref.b && String(o.n) === String(ref.n); });
    sv.textContent = on ? "محفوظ ✓" : "حفظ";
    sv.setAttribute("aria-pressed", String(on));
    sv.addEventListener("click", function () {
      if (!ref) return;
      var a = favs(), i = -1;
      for (var j = 0; j < a.length; j++) if (a[j].b === ref.b && String(a[j].n) === String(ref.n)) { i = j; break; }
      if (i >= 0) { a.splice(i, 1); sv.textContent = "حفظ"; sv.setAttribute("aria-pressed", "false"); }
      else {
        a.unshift({ b: ref.b, n: ref.n, s: (matnText() || refLine()).slice(0, 90), ts: Date.now() });
        sv.textContent = "محفوظ ✓"; sv.setAttribute("aria-pressed", "true");
      }
      try { localStorage.setItem("riwaq_favs", JSON.stringify(a)); } catch (e) {}
    });
  }
  /* ملاحظة: نافذة حوار منسقة داخل الصفحة بدل prompt المتصفح */
  if (el("noteBtn")) el("noteBtn").addEventListener("click", function () {
    var btn = this, id = acts.getAttribute("data-id"), cur = "";
    try { cur = (JSON.parse(localStorage.getItem("riwaq_notes") || "{}"))[id] || ""; } catch (e) {}
    var back = document.createElement("div");
    back.className = "note-back";
    back.innerHTML =
      '<div class="note-dialog" role="dialog" aria-modal="true" aria-labelledby="noteTitle">' +
      '<h2 id="noteTitle">ملاحظتك على هذا الحديث</h2>' +
      '<p class="note-hint">تُحفظ على جهازك فقط، ولا تُرسل إلى أي خادم.</p>' +
      '<label class="note-lbl" for="noteText">الملاحظة</label>' +
      '<textarea id="noteText" rows="5"></textarea>' +
      '<div class="note-actions">' +
      '<button type="button" class="btn primary" id="noteSave">حفظ</button>' +
      (cur ? '<button type="button" class="btn" id="noteDel">حذف الملاحظة</button>' : '') +
      '<button type="button" class="btn" id="noteCancel">إلغاء</button>' +
      '</div></div>';
    document.body.appendChild(back);
    var ta = back.querySelector("#noteText");
    ta.value = cur;
    function close() {
      document.removeEventListener("keydown", onKey, true);
      back.remove();
      if (btn && btn.focus) btn.focus();
    }
    function persist(v) {
      var o = {};
      try { o = JSON.parse(localStorage.getItem("riwaq_notes") || "{}"); } catch (e) {}
      if (v && v.trim()) o[id] = v.trim(); else delete o[id];
      try { localStorage.setItem("riwaq_notes", JSON.stringify(o)); } catch (e) {}
      btn.textContent = o[id] ? "ملاحظة ✓" : "ملاحظة";
      close();
    }
    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab") return;
      var f = back.querySelectorAll("textarea,button");
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", onKey, true);
    back.addEventListener("click", function (e) { if (e.target === back) close(); });
    back.querySelector("#noteSave").addEventListener("click", function () { persist(ta.value); });
    back.querySelector("#noteCancel").addEventListener("click", close);
    var del = back.querySelector("#noteDel");
    if (del) del.addEventListener("click", function () { persist(""); });
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  });
  if (el("noteBtn")) {
    try {
      var _notes = JSON.parse(localStorage.getItem("riwaq_notes") || "{}");
      if (_notes[acts.getAttribute("data-id")]) el("noteBtn").textContent = "ملاحظة ✓";
    } catch (e) {}
  }

  /* زر نسخ السند داخل الطوية: النسخ الافتراضي صار للمتن وحده */
  (function () {
    var box = document.querySelector(".isnad"), sum = box && box.querySelector("summary");
    if (!sum) return;
    var cb = document.createElement("button");
    cb.type = "button"; cb.className = "isnad-copy"; cb.textContent = "نسخ السند";
    sum.appendChild(cb);
    cb.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      copy(isnadText(), cb);
    });
  })();

  /* الشرح مكانه الطبيعي تحت الحديث مباشرة، قبل الأحاديث القريبة */
  (function () {
    var sec = document.querySelector(".sharh-sec"), near = document.querySelector(".near");
    if (sec && near && near.parentNode) near.parentNode.insertBefore(sec, near);
  })();

  /* شرح مسلم والنسائي بالخريطتين المتحقق منهما: قارئ منفصل يُحمَّل لهذين
     الكتابين فقط، ويستبدل قسم الشرح المضمّن القديم أو يضيفه إن غاب. */
  (function () {
    if (!/\/h\/(muslim|nasai)\/[0-9]+\.html$/.test(location.pathname)) return;
    var sc = document.createElement("script");
    sc.src = "../../sharh-reader.js?v=81";
    sc.defer = true;
    (document.head || document.documentElement).appendChild(sc);
  })();

  /* شرح أحمد والدارمي الحي من hdith.com عند الضغط فقط، مع نسبة ورابط.
     صفحات h القديمة CSPها connect-src 'self' فيُحجب الجلب حتى إعادة
     توليدها؛ عندها يظهر بديل صريح يفتح الحديث في التطبيق بشرحه. */
  (function () {
    var m = /\/h\/(ahmed|darimi)\/([0-9]+)\.html$/.exec(location.pathname);
    if (!m) return;
    var bookId = m[1], num = m[2];
    var sec = document.createElement("section");
    sec.className = "sharh-sec hdith-sec";
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "btn gold sharh-btn";
    btn.setAttribute("aria-expanded", "false");
    btn.textContent = (bookId === "ahmed" ? "شرح الفتح الرباني" : "شرح فتح المنان") + " ⌄";
    var box = document.createElement("div");
    box.className = "sharh-box hd-box hidden";
    sec.appendChild(btn); sec.appendChild(box);
    var near = document.querySelector(".near");
    if (near && near.parentNode) near.parentNode.insertBefore(sec, near);
    else if (acts && acts.parentNode) acts.parentNode.insertBefore(sec, acts.nextSibling);
    else document.body.appendChild(sec);
    var loaded = null;
    btn.addEventListener("click", function () {
      function run() {
        window.RiwaqHdithSharh.toggle(btn, bookId, num, matnText(), box,
          "../../?h=" + bookId + ":" + num + "&sharh=1");
      }
      if (window.RiwaqHdithSharh) { run(); return; }
      if (!loaded) {
        loaded = new Promise(function (res, rej) {
          var sc = document.createElement("script");
          sc.src = "../../hdith-sharh.js?v=84";
          sc.onload = res; sc.onerror = rej;
          document.head.appendChild(sc);
        });
      }
      loaded.then(run, function () {
        box.classList.remove("hidden");
        box.textContent = "تعذّر تحميل وحدة الشرح الآن؛ تحقق من الاتصال ثم أعد المحاولة.";
      });
    });
  })();

  apply();
})();
