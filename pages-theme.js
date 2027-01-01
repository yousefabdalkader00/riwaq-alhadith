/* الوضع الليلي في الصفحات الثابتة — نفس مفتاح التطبيق riwaq_theme
   يُحمَّل في <head> قبل الرسم حتى لا يظهر وميض بالوضع الخطأ. */
(function () {
  "use strict";
  function current() {
    var t = null;
    try { t = localStorage.getItem("riwaq_theme"); } catch (e) {}
    if (t !== "dark" && t !== "light") {
      t = "light"; /* أول زيارة نهاري دائماً */
    }
    return t;
  }
  function set(t) {
    document.documentElement.setAttribute("data-theme", t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement("meta"); m.setAttribute("name", "theme-color"); document.head.appendChild(m); }
    m.setAttribute("content", t === "dark" ? "#0B1220" : "#F8F5EE");
  }
  set(current());
  function wire() {
    var btn = document.getElementById("themeBtn");
    if (!btn) return;
    function sync() {
      var t = document.documentElement.getAttribute("data-theme") || "light";
      btn.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
      btn.setAttribute("aria-label", t === "dark" ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي");
      btn.setAttribute("title", t === "dark" ? "الوضع النهاري" : "الوضع الليلي");
    }
    btn.addEventListener("click", function () {
      var t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      set(t);
      try { localStorage.setItem("riwaq_theme", t); } catch (e) {}
      sync();
    });
    sync();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();
})();
