/* رواق الحديث — شرح أحمد والدارمي الحي من hdith.com عند الضغط فقط.
   شروط المصدر: نسبة hdith.com وربط رابط العنصر، وممنوع الجمع بالجملة؛
   لذلك لا تخزين ولا تضمين ثابت هنا: استدعاء حي لكل حديث يفتحه القارئ.
   المطابقة صارمة: رقم الحديث عندهم = رقمنا + تسلسل كلمات من المتن
   يظهر في مقتطف نتيجتهم، وإلا لا يُعرض شرح مشكوك فيه. */
(function () {
  "use strict";
  var CFG = {
    ahmed: { bookId: 8, sourceId: 124910, btn: "شرح الفتح الرباني", hide: "إخفاء شرح الفتح الرباني",
             title: "الفتح الرباني لترتيب مسند الإمام أحمد", author: "أحمد البنا الساعاتي" },
    darimi: { bookId: 9, sourceId: 9067138, btn: "شرح فتح المنان", hide: "إخفاء شرح فتح المنان",
              title: "فتح المنان شرح وتحقيق كتاب الدارمي", author: "نبيل بن هاشم الغمري" }
  };
  var cache = {}; /* ذاكرة جلسة فقط، لا تخزين دائم للنصوص */

  function norm(s) {
    return String(s == null ? "" : s)
      .replace(/[ً-ٰٟـ]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ء/g, "ا").replace(/[ؤئ]/g, "")
      .replace(/ة/g, "ه").replace(/ى/g, "ي")
      .replace(/[^ء-غف-ي٠-٩0-9\s]/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  function words(s) { var n = norm(s); return n ? n.split(" ") : []; }
  /* أطول تسلسل كلمات متتالٍ مشترك بين متننا ومقتطفهم */
  function longestRun(a, b) {
    var set = {}, best = 0;
    for (var i = 0; i + 4 <= b.length; i++) set[b.slice(i, i + 4).join(" ")] = 1;
    for (var j = 0; j + 4 <= a.length; j++) if (set[a.slice(j, j + 4).join(" ")]) best = Math.max(best, 4);
    return best;
  }
  function phrase(matn, from) {
    var raw = String(matn || "").replace(/[ً-ٰٟـ]/g, "").split(/\s+/).filter(Boolean);
    return raw.slice(from, from + 7).join(" ");
  }
  function getJSON(url) {
    var ctl = ("AbortController" in window) ? new AbortController() : null;
    var t = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : null;
    return fetch(url, ctl ? { signal: ctl.signal } : undefined).then(function (r) {
      if (t) clearTimeout(t);
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    }, function (e) { if (t) clearTimeout(t); throw e; });
  }
  function findHadith(cfg, num, matn) {
    var tries = [phrase(matn, 0), phrase(matn, 5)].filter(function (p, i, a) { return p && a.indexOf(p) === i; });
    var mw = words(matn);
    function attempt(i) {
      if (i >= tries.length) return Promise.resolve(null);
      var url = "https://hdith.com/api/v1/hadiths/search?q=" + encodeURIComponent(tries[i]) +
                "&book_id=" + cfg.bookId + "&per_page=20";
      return getJSON(url).then(function (j) {
        var rows = (j && j.data) || [];
        for (var k = 0; k < rows.length; k++) {
          var r = rows[k];
          if (String(r.number) !== String(num)) continue;
          if (!r.book || r.book.id !== cfg.bookId) continue;
          if (longestRun(mw, words(r.excerpt || "")) < 4) continue;
          if (!/^https:\/\/hdith\.com\//.test(String(r.url || ""))) continue;
          return r;
        }
        return attempt(i + 1);
      });
    }
    return attempt(0);
  }
  function findPassages(cfg, hadithId) {
    var found = [];
    function page(p) {
      var url = "https://hdith.com/api/v1/hadiths/" + hadithId +
                "/passages?max_chars=100&per_page=50&page=" + p;
      return getJSON(url).then(function (j) {
        var rows = (j && j.data) || [];
        rows.forEach(function (r) {
          if (r && r.source && r.source.id === cfg.sourceId) found.push(r);
        });
        var last = j && j.meta && j.meta.last_page;
        if (p < Math.min(last || 1, 8)) return page(p + 1);
        return found;
      });
    }
    return page(1);
  }
  function fullPassage(id) {
    var parts = [];
    function chunk(off) {
      var url = "https://hdith.com/api/v1/passages/" + id + "?max_chars=20000&offset=" + off;
      return getJSON(url).then(function (j) {
        var d = j && j.data;
        if (!d) throw new Error("empty");
        parts.push(String(d.text || ""));
        if (d.truncated && d.next_offset != null && parts.length < 6) return chunk(d.next_offset);
        return { meta: d, text: parts.join("") };
      });
    }
    return chunk(0);
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function render(box, cfg, data) {
    box.innerHTML = "";
    box.appendChild(el("h4", null, cfg.title + " — " + cfg.author));
    if (!data.passages.length) {
      box.appendChild(el("div", null,
        "لا يوجد مقطع من هذا الشرح مربوط بهذا الحديث عند المصدر، أو لم تثبت مطابقته برقمه ومتنه، فلا نعرض شرحًا مشكوكًا فيه."));
    }
    data.passages.forEach(function (p) {
      var t = el("div", "fb-text");
      String(p.text || "").split(/\n+/).forEach(function (para) {
        if (para.trim()) t.appendChild(el("p", null, para.trim()));
      });
      box.appendChild(t);
      var loc = [];
      if (p.meta.volume) loc.push("ج " + p.meta.volume);
      if (p.meta.page) loc.push("ص " + p.meta.page);
      if (loc.length) box.appendChild(el("div", "src-line", loc.join("، ")));
    });
    var note = el("div", "fb-note");
    note.appendChild(document.createTextNode(
      "يُجلب هذا الشرح حيًّا عند فتحه من hdith.com دون تخزين، ونصه كما هو عندهم وقد يتناول ألفاظًا من روايات أخرى للحديث. المصدر: "));
    var a = el("a", null, "hdith.com — صفحة الحديث");
    a.href = data.url; a.target = "_blank"; a.rel = "noopener";
    note.appendChild(a);
    box.appendChild(note);
  }
  function toggle(btn, bookId, num, matn, box, fallbackHref) {
    var cfg = CFG[bookId];
    if (!cfg || !box) return;
    if (!box.classList.contains("hidden")) {
      box.classList.add("hidden"); btn.textContent = cfg.btn + " ⌄";
      btn.setAttribute("aria-expanded", "false"); return;
    }
    btn.textContent = cfg.hide; btn.setAttribute("aria-expanded", "true");
    box.classList.remove("hidden");
    var key = bookId + "|" + num;
    if (cache[key]) { render(box, cfg, cache[key]); return; }
    box.innerHTML = "";
    var load = el("div", "sh-loading", "جارٍ جلب الشرح حيًّا من hdith.com…");
    load.setAttribute("role", "status");
    box.appendChild(load);
    findHadith(cfg, num, matn).then(function (hit) {
      if (!hit) return { url: "https://hdith.com/encyclopedia/book/b-" + cfg.bookId, passages: [] };
      return findPassages(cfg, hit.id).then(function (rows) {
        return Promise.all(rows.slice(0, 4).map(function (r) { return fullPassage(r.id); }))
          .then(function (ps) { return { url: hit.url, passages: ps }; });
      });
    }).then(function (data) {
      cache[key] = data;
      render(box, cfg, data);
    }).catch(function () {
      box.innerHTML = "";
      box.appendChild(el("div", null,
        "تعذّر جلب الشرح الآن من hdith.com؛ تحقق من الاتصال ثم أعد المحاولة."));
      var retry = el("button", "mini-btn", "إعادة المحاولة");
      retry.type = "button";
      retry.onclick = function () { box.classList.add("hidden"); toggle(btn, bookId, num, matn, box, fallbackHref); };
      box.appendChild(retry);
      if (fallbackHref) {
        var p = el("div", "src-line");
        var a = el("a", null, "أو افتح الحديث في التطبيق وافتح الشرح من هناك");
        a.href = fallbackHref;
        p.appendChild(a);
        box.appendChild(p);
      }
    });
  }
  window.RiwaqHdithSharh = { CFG: CFG, toggle: toggle };
})();
