/* اختبارات بنود كود ريفيو 2026-12-24 (٢،٣،٤،٦،٧،٨،١٣،١٦):
   تُقرأ الدوال من next-app.js نفسه حتى لا تُختبر نسخة منفصلة عن التطبيق. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = fs.readFileSync(path.join(root, "next-app.js"), "utf8");

let fails = 0;
const ok = (n, c) => { if (c) console.log("PASS  " + n); else { console.log("FAIL  " + n); fails++; } };
const slice = (a, b) => {
  const i = src.indexOf(a), j = src.indexOf(b, i + a.length);
  if (i < 0 || j < 0) { console.error("FAIL: لم أجد مقطعًا: " + a); process.exit(1); }
  return src.slice(i, j);
};

/* ---- esc/arNum/validHadithNum دفاعية (بند ٤) ---- */
const escBlock = slice("const AR_DIGITS", "/* ==================== ترجمة الأحكام");
const { esc, arNum, validHadithNum } =
  new Function(escBlock + "\nreturn {esc, arNum, validHadithNum};")();
ok("esc تهرب HTML", esc('<img src=x onerror="a">') === "&lt;img src=x onerror=&quot;a&quot;&gt;");
ok("esc تقبل null وundefined وأرقامًا", esc(null) === "" && esc(undefined) === "" && esc(5) === "5");
ok("arNum تحوّل الأرقام وتهرب الباقي", arNum(123) === "١٢٣" && arNum("<b>1</b>") === "&lt;b&gt;١&lt;/b&gt;");
ok("arNum تقبل null", arNum(null) === "");
ok("رقم صحيح صالح", validHadithNum(728) && validHadithNum("728"));
ok("رقم عشري صالح (مسلم)", validHadithNum(728.01) && validHadithNum("728.01"));
ok("ملحق صالح (أحمد)", validHadithNum("ملحق 10"));
ok("رقم خبيث مرفوض", !validHadithNum('1"><script>alert(1)</script>') && !validHadithNum("1;DROP") && !validHadithNum("") && !validHadithNum(null));

/* ---- parseBook يسقط الفاسد عند حدود البيانات (بند ٤) ---- */
const normBlock = slice("const DIACRITICS", "/* ==================== مطابقة الموضوعات");
const parseBlock = slice("function parseBook(book,json){", "\nfunction loadBook(");
const parseBook = new Function(
  "validHadithNum", "isWeakGradeAr", "gradeAr", "isWeakGrade", "scholarAr",
  normBlock + "\n" + parseBlock + "\nreturn parseBook;"
)(validHadithNum, () => false, (g) => (typeof g === "string" ? g : ""), () => false, (n) => String(n || ""));
let list = parseBook({ src: "fawaz" }, { hadiths: [
  { hadithnumber: 1, text: "نص سليم", grades: [{ name: "X", grade: "صحيح" }] },
  { hadithnumber: '2"><svg onload=alert(1)>', text: "رقم خبيث" },
  { hadithnumber: 3, text: 42 },
  null, "junk",
  { hadithnumber: 728.01, text: "عشري سليم", grades: "ليست مصفوفة" },
]});
ok("parseBook يبقي السليم ويسقط الخبيث وغير النصي",
  list.length === 2 && list[0].n === 1 && list[1].n === 728.01);
list = parseBook({ src: "embed-ahmad" }, { titles: { 0: "باب" }, h: [
  [1, 0, "نص", "", ""], ["ملحق 5", 0, "ملحق سليم", "", ""],
  ["<b>2</b>", 0, "رقم خبيث", "", ""], "junk", [3, 0, null, "", ""],
]});
ok("parseBook أحمد: ملحق يبقى والخبيث يسقط", list.length === 2 && list[1].n === "ملحق 5");
ok("parseBook يتحمل JSON فاسد البنية", parseBook({ src: "fawaz" }, null).length === 0 &&
  parseBook({ src: "embed-darimi" }, { x: 1 }).length === 0);

/* ---- مخطط استيراد النسخة الاحتياطية (بند ٤) ---- */
const BOOKS = [{ id: "bukhari" }, { id: "muslim" }, { id: "ahmed" }];
const sanitizeImport = new Function("BOOKS", "validHadithNum",
  slice("function sanitizeImport(d){", "\nfunction openMyData(") + "\nreturn sanitizeImport;"
)(BOOKS, validHadithNum);
ok("استيراد غير كائن مرفوض", sanitizeImport(null) === null && sanitizeImport([1]) === null && sanitizeImport("x") === null);
const clean = sanitizeImport({
  favorites: [
    { b: "bukhari", n: 1, s: "سليم", ts: 5 },
    { b: "bukhari", n: '1"><script>alert(1)</script>', s: "خبيث" },
    { b: "evil", n: 2, s: "كتاب مجهول" },
    { b: "muslim", n: "728.01", s: 42, ts: "أمس", extra: "<b>" },
    "junk",
  ],
  notes: { "bukhari:1": "ملاحظة", "bukhari:<script>": "خبيثة", "evil:1": "مجهولة", "muslim:2": 9 },
  progress: { bukhari: "10", evil: "1", muslim: "<b>" },
  stats: { total: -5, days: { "2026-12-24": 3, "يوم": 9 }, read: { "bukhari:1": "2026-12-24", "bukhari:x": "2026-12-24" } },
  bookmarks: [{ b: "ahmed", n: "ملحق 3", s: "س", label: "وسم" }],
  lists: [{ name: "قائمة", items: [{ b: "bukhari", n: 2, s: "س" }, { b: "bukhari", n: "x" }] }, { name: 5, items: [] }],
  goal: { daily: 9999 },
  activity: [
    { t: 1, type: "read", b: "bukhari", n: "1", label: "" },
    { t: 2, type: "hack", b: "bukhari", n: "1" },
    { t: "3", type: "fav", b: "bukhari", n: "1" },
  ],
  unknownField: "<script>alert(1)</script>",
});
ok("المفضلة: السليم يبقى والخبيث والمجهول يسقطان",
  clean.favorites.length === 2 && clean.favorites[0].n === "1" && clean.favorites[1].s === "" && !("extra" in clean.favorites[1]));
ok("الملاحظات: مفاتيح وقيم صالحة فقط",
  JSON.stringify(Object.keys(clean.notes)) === JSON.stringify(["bukhari:1"]));
ok("التقدم: كتب معروفة وأرقام صالحة فقط",
  JSON.stringify(clean.progress) === JSON.stringify({ bukhari: "10" }));
ok("الإحصاءات: لا سالب ولا تواريخ فاسدة",
  clean.stats.total === 0 && clean.stats.days["2026-12-24"] === 3 &&
  Object.keys(clean.stats.days).length === 1 && Object.keys(clean.stats.read).length === 1);
ok("العلامات: ملحق يبقى بوسمه", clean.bookmarks.length === 1 && clean.bookmarks[0].label === "وسم");
ok("القوائم: اسم نصي وعناصر صالحة فقط",
  clean.lists.length === 1 && clean.lists[0].items.length === 1);
ok("الهدف محصور في ٢٠٠", clean.goal.daily === 200);
ok("النشاط: أنواع معروفة ووقت رقمي فقط", clean.activity.length === 1);
ok("الحقول المجهولة تُسقَط", !("unknownField" in clean));
const partial = sanitizeImport({ favorites: "ليست مصفوفة", notes: [] });
ok("حقل فاسد النوع يُتجاهل فلا يمسح الحالي", !("favorites" in partial) && !("notes" in partial));

/* ---- مهلة الجلب وإعادة محاولة جزء أحمد (بندا ٢ و٨) ---- */
const fetchBlock = slice("const FETCH_TIMEOUT_MS", "/* ==================== نماذج البيانات")
  .replace("const FETCH_TIMEOUT_MS=10000;", "const FETCH_TIMEOUT_MS=30;");
const gzBlock = slice("async function fetchGzPart(u){", "\nasync function fetchGz(url){");
function makeFetch(fetchImpl) {
  return new Function("fetch", "BASE", "CACHE_VER",
    fetchBlock + "\n" + gzBlock + "\nreturn {fetchTimed, fetchGzPart};"
  )(fetchImpl, "", 16);
}
let calls = 0;
let api = makeFetch(async () => {
  calls++;
  if (calls === 1) throw new Error("network");
  return { ok: true, blob: async () => "جزء سليم" };
});
const part = await api.fetchGzPart("d-ahmad2.gz");
ok("جزء أحمد الفاشل يُعاد وحده وينجح", part === "جزء سليم" && calls === 2);
api = makeFetch((url, opts) => new Promise((_, rej) => {
  if (opts && opts.signal) opts.signal.addEventListener("abort", () => rej(new Error("aborted")));
}));
let timedOut = false;
try { await api.fetchTimed("https://example.invalid/x"); } catch (e) { timedOut = /aborted/.test(e.message); }
ok("الجلب المعلّق يُلغى بالمهلة", timedOut);

/* ---- تحميل متوازٍ محدود في ensureAllBooks (بند ٢) ---- */
const allBlock = slice("async function ensureAllBooks(onBook,opts){", "\nfunction gradeClass(");
{
  const books = Array.from({ length: 7 }, (_, i) => ({ id: "b" + i, name: "كتاب " + i }));
  const state = { books: {}, cached: {}, failedBooks: {} };
  let active = 0, maxActive = 0;
  const msgs = [];
  const ensureAllBooks = new Function(
    "BOOKS", "state", "loadBook", "showOverlay", "setOverlay", "hideOverlay",
    "refreshHomeStats", "updateCards", "ensureSharhPatch", "arNum",
    allBlock + "\nreturn ensureAllBooks;"
  )(books, state,
    async (b) => { active++; maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, 15)); active--; state.books[b.id] = []; },
    (t, m) => msgs.push(m), (t, m) => msgs.push(m), () => {}, () => {}, () => {},
    async () => {}, arNum);
  await ensureAllBooks();
  ok("التوازي محدود بثلاثة ولا يتجاوزها", maxActive <= 3);
  ok("التوازي فعلي لا تسلسلي", maxActive > 1);
  ok("كل الكتب حُمّلت", Object.keys(state.books).length === 7);
  ok("رسائل التقدم باقية", msgs.some((m) => /من/.test(m)));
}

/* ---- حراس بنيوية (بنود ٣،٦،٧،١٣،١٦) ---- */
ok("مصدر jsDelivr مثبّت بكوميت كامل لا فرع متحرك",
  /hadith-api@[0-9a-f]{40}\/editions\//.test(src) && !src.includes("hadith-api@1/"));
ok("sharh-patch لا يُحمَّل فور فتح الصفحة",
  src.includes("function ensureSharhPatch()") && !src.includes('addEventListener("DOMContentLoaded", go)'));
ok("sharh-patch يُطلب عند فتح كتاب والبحث الشامل",
  (src.match(/ensureSharhPatch\(\)\.catch/g) || []).length >= 2);
ok("فتح الكتاب غير مرهون بالخرائط",
  src.includes("const mapsP=ensureMaps().then(()=>true).catch(()=>false);") &&
  !src.includes("await ensureMaps();"));
ok("لا فتح كل الكتب المحفوظة عند الخمول", !src.includes("requestIdleCallback"));
ok("window.__test محصورة بـ?debug=1",
  src.includes("if(/[?&]debug=1(?:&|$)/.test(location.search)){") &&
  src.indexOf("debug=1") < src.indexOf("window.__test="));
ok("روابط الحديث مرمّزة", src.includes('encodeURIComponent(String(h.n))'));
ok("معرّف hadeethenc متحقق منه رقميًا", src.includes("exactRaw") && src.includes("encodeURIComponent(exact)"));
ok("المفاتيح القديمة تُحذف بعد ترحيل ناجح", src.includes("localStorage.removeItem(ok)"));

console.log(fails ? "\n" + fails + " فشل" : "\nكل اختبارات بنود الكود ريفيو نجحت");
process.exit(fails ? 1 : 0);
