/* رواق الحديث — شرح أحمد والدارمي الحي من hdith.com عند الضغط فقط.
   شروط المصدر: نسبة hdith.com وربط رابط العنصر، وممنوع الجمع بالجملة؛
   لذلك لا تخزين ولا تضمين ثابت هنا: استدعاء حي لكل حديث يفتحه القارئ.
   الأولوية لشرح الكتاب نفسه، ولو غاب يُعرض أفضل شرح لنفس المتن عبر
   التخريج باسمه ومؤلفه وجزئه وصفحته. المطابقة صارمة: رقم الحديث
   عندهم = رقمنا + تسلسل كلمات من المتن في نتيجتهم وفي مقطع الشرح،
   وإلا لا يُعرض شرح مشكوك فيه. */
(function () {
  "use strict";
  var CFG = {
    ahmed: { bookId: 8, btn: "شرح الحديث", hide: "إخفاء شرح الحديث",
             own: [{ id: 124910, title: "الفتح الرباني لترتيب مسند الإمام أحمد", author: "أحمد البنا الساعاتي" }] },
    darimi: { bookId: 9, btn: "شرح الحديث", hide: "إخفاء شرح الحديث",
              own: [{ id: 9067138, title: "فتح المنان شرح وتحقيق كتاب الدارمي", author: "نبيل بن هاشم الغمري" },
                    { id: 912, title: "شرح مسند الدارمي", author: "مرزوق بن هياس الزهراني" }] }
  };
  /* شروح معروفة تُقدَّم عند غياب شرح الكتاب، بترتيب التفضيل */
  var PREF = ["فتح الباري", "المنهاج شرح صحيح مسلم", "شرح النووي", "عون المعبود",
              "تحفة الأحوذي", "حاشية السندي", "شرح الزرقاني", "إرشاد الساري",
              "فتح المنعم", "بذل المجهود", "ذخيرة العقبى", "مرشد ذوي الحجا"];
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
  /* أطول تسلسل كلمات متتالٍ مشترك بين متننا ونصهم */
  function longestRun(a, b) {
    var pos = {}, best = 0, i, j;
    for (i = 0; i < b.length; i++) (pos[b[i]] = pos[b[i]] || []).push(i);
    for (i = 0; i < a.length; i++) {
      var starts = pos[a[i]] || [];
      for (j = 0; j < starts.length; j++) {
        var k = 0;
        while (i + k < a.length && starts[j] + k < b.length && a[i + k] === b[starts[j] + k]) k++;
        if (k > best) best = k;
      }
    }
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
  function prefRank(title) {
    for (var i = 0; i < PREF.length; i++) if (String(title || "").indexOf(PREF[i]) >= 0) return i;
    return PREF.length;
  }
  /* مرشحو الشرح من مقاطع الشرح وشروح التخريج، بلا تكرار */
  function candidates(cfg, hadithId, matn) {
    var mw = words(matn);
    var p1 = getJSON("https://hdith.com/api/v1/hadiths/" + hadithId +
                     "/passages?section=sharh&max_chars=600&per_page=50");
    var p2 = getJSON("https://hdith.com/api/v1/hadiths/" + hadithId +
                     "/commentaries?max_chars=600&per_page=50");
    /* فشل نقطة واحدة لا يُسقط الشرح كله؛ الخطأ الحقيقي لو فشلتا معاً */
    var wrap = function (p) {
      return p.then(function (v) { return { ok: true, v: v }; },
                    function (e) { return { ok: false, e: e }; });
    };
    return Promise.all([wrap(p1), wrap(p2)]).then(function (w) {
      if (!w[0].ok && !w[1].ok) throw w[0].e;
      var res = [w[0].ok ? w[0].v : null, w[1].ok ? w[1].v : null];
      var out = [], seen = {};
      function add(c) {
        var key = c.sourceId + "|" + c.volume + "|" + c.page;
        if (seen[key]) return;
        seen[key] = 1;
        c.run = longestRun(mw, words((c.heading || "") + " " + (c.text || "")));
        c.own = cfg.own.some(function (o) { return o.id === c.sourceId; });
        c.rank = prefRank(c.title);
        out.push(c);
      }
      ((res[0] && res[0].data) || []).forEach(function (r) {
        if (!r || !r.source) return;
        add({ kind: "passage", id: r.id, sourceId: r.source.id, title: r.source.title,
              author: r.source.author || "", volume: r.volume, page: r.page,
              heading: r.heading || "", text: r.text || "" });
      });
      ((res[1] && res[1].data) || []).forEach(function (r) {
        if (!r || r.type_id !== 6 || !r.book) return; /* نوع «الشروح» فقط */
        add({ kind: "commentary", id: r.id, sourceId: r.book.id, title: r.book.title,
              author: "", volume: r.volume, page: r.page,
              heading: r.chapter || "", text: r.text || "", url: r.url || "" });
      });
      return out;
    });
  }
  /* اختيار: شرح الكتاب أولاً (أفضل مقطع لكل مصدر)، وإلا أفضل شرح تخريج
     مطابق للمتن بتسلسل ثلاث كلمات على الأقل */
  function choose(cfg, cands) {
    var own = [];
    cfg.own.forEach(function (o) {
      var mine = cands.filter(function (c) { return c.sourceId === o.id; })
                      .sort(function (a, b) { return b.run - a.run; });
      if (mine.length) own.push(mine[0]);
    });
    if (own.length) return own;
    var takhrij = cands.filter(function (c) { return !c.own && c.run >= 3; })
      .sort(function (a, b) { return (a.rank - b.rank) || (b.run - a.run); });
    return takhrij.length ? [takhrij[0]] : [];
  }
  function fullText(c, hadithId) {
    if (c.kind === "passage") {
      var parts = [];
      var chunk = function (off) {
        return getJSON("https://hdith.com/api/v1/passages/" + c.id +
                       "?max_chars=20000&offset=" + off).then(function (j) {
          var d = j && j.data;
          if (!d) throw new Error("empty");
          parts.push(String(d.text || ""));
          if (d.truncated && d.next_offset != null && parts.length < 6) return chunk(d.next_offset);
          c.text = parts.join("");
          if (d.source) { c.title = d.source.title || c.title; c.author = d.source.author || c.author; }
          if (d.volume) c.volume = d.volume;
          if (d.page) c.page = d.page;
          return c;
        });
      };
      return chunk(0);
    }
    /* شرح تخريج: نص أطول من نفس النقطة، ومؤلف الكتاب من صفحته */
    var pText = getJSON("https://hdith.com/api/v1/hadiths/" + hadithId +
                        "/commentaries?max_chars=20000&per_page=25").then(function (j) {
      var rows = (j && j.data) || [];
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].id === c.id) {
          c.text = String(rows[i].text || c.text);
          c.truncated = !!rows[i].truncated;
          break;
        }
      }
      return c;
    });
    var pAuthor = getJSON("https://hdith.com/api/v1/books/" + c.sourceId).then(function (j) {
      var d = j && j.data;
      if (d && d.author && d.author.name) c.author = d.author.name;
      if (d && d.title) c.title = d.title;
      return c;
    }, function () { return c; });
    return Promise.all([pText, pAuthor]).then(function () { return c; });
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function render(box, cfg, data) {
    box.innerHTML = "";
    if (!data.sections.length) {
      box.appendChild(el("div", null,
        "لا يوجد شرح مربوط بهذا الحديث عند المصدر، أو لم تثبت مطابقته برقمه ومتنه، فلا نعرض شرحًا مشكوكًا فيه."));
    }
    data.sections.forEach(function (s) {
      box.appendChild(el("h4", null, s.title + (s.author ? " — " + s.author : "")));
      if (!s.own) box.appendChild(el("div", "src-line",
        "شرح لنفس متن الحديث من كتاب آخر عبر التخريج، لا شرح هذا الكتاب نفسه."));
      var t = el("div", "fb-text");
      String(s.text || "").split(/\n+/).forEach(function (para) {
        if (para.trim()) t.appendChild(el("p", null, para.trim()));
      });
      box.appendChild(t);
      var loc = [];
      if (s.volume) loc.push("ج " + s.volume);
      if (s.page) loc.push("ص " + s.page);
      if (s.truncated) loc.push("النص مقتطف هنا ويكمل عند المصدر");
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
      if (!hit) return { url: "https://hdith.com/encyclopedia/book/b-" + cfg.bookId, sections: [] };
      return candidates(cfg, hit.id, matn).then(function (cands) {
        var chosen = choose(cfg, cands);
        return Promise.all(chosen.map(function (c) { return fullText(c, hit.id); }))
          .then(function (sections) { return { url: hit.url, sections: sections }; });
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
  window.RiwaqHdithSharh = { CFG: CFG, toggle: toggle,
    _test: { norm: norm, words: words, longestRun: longestRun, choose: choose, prefRank: prefRank } };
})();
