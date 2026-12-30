/* اختبارات بنود إصلاح next-app.js (2026-12-24):
   ١) ?q= عند التهيئة  ٢) وضع المتون يفتح بالكروت  ٣) رجوع واحد لرابط #h=
   ٤) نتائج تدريجية في أول بحث شامل  ٥) d-chapters.gz مرة واحدة
   ٦) حذف الكود الميت  ٧) الأعداد من counts.json  ٨) خط صورة الحديث.
   تُقرأ الدوال من next-app.js نفسه وتُحاكى باعتماديات بسيطة. */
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
const arNum = (v) => String(v).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

/* ---- ١) ?q= عند التهيئة يستدعي runSearch لا renderHome فارغًا ---- */
const initBlock = slice("else if(DEEP)openBook", "window.addEventListener(\"hashchange\"");
ok("?q= يُقرأ ويُشغَّل بحثه عند التهيئة",
  initBlock.includes('get("q")') && initBlock.includes("runSearch()"));
ok("بحث ?q= لا يسبق موضوع ?t= (الأولوية للموضوع كما كانت)",
  initBlock.indexOf("runTopic") < initBlock.indexOf("runSearch()"));

/* ---- ٢) وضع المتون: browse لا يُصفَّر في openBook ---- */
const openBlock = slice("async function openBookInner", "function renderBookView()");
ok("openBook يُبقي browse في وضع المتون بلا رابط مباشر",
  openBlock.includes("state.browse=!!(state.matnOnly&&directN==null)"));
ok("لا تصفير browse غير المشروط القديم في openBook",
  !openBlock.includes('state.scope="book";state.browse=false'));

/* ---- ٣) رابط #h=: pushState مرة واحدة ولا إعادة فتح في load ---- */
ok("لا مستمع load يعيد فتح الرابط المباشر", !src.includes('addEventListener("load"'));
ok("الهدف الممثَّل في الرابط الحالي يُستبدل لا يُدفع",
  openBlock.includes("navPop||already") && openBlock.includes('location.hash==="#h="+book.id'));
ok("طلب الفتح نفسه أثناء التحميل يرجع الوعد الجاري",
  src.includes("openBookFlight.key===key"));
ok("hashchange يتجاهل الحديث المعروض أصلًا",
  src.includes("String(state.direct)===String(dl[1])"));

/* ---- ٤) البحث الشامل: الكتب الناقصة تُستكمل أولًا ثم رسم واحد ----
   تغيّر الشرط ٣٠ ديسمبر: ممنوع تتغيّر النتايج تحت إيد المستخدم، فمفيش رسم
   تدريجي ولا طبقة حاجبة — حالة هادئة داخل مساحة النتائج ورسم واحد في الآخر. */
{
  const block = slice("let searchSeq=0;", "\nfunction gradeClass(");
  const books = ["bukhari", "muslim", "malik", "darimi"].map((id) => ({ id, name: id }));
  const state = { scope: "all", query: "النية", tab: "all", currentBook: null, books: {}, cached: {}, failedBooks: {} };
  const snapshots = [];
  let overlayShown = 0, progress = [];
  const cntEl = { textContent: "" };
  const documentStub = { getElementById: (id) => (id === "cnt" ? cntEl : { textContent: "", scrollIntoView() {}, remove() {} }) };
  /* ٣٠ ديسمبر (مساءً): البحث بقى يعرض النتائج من أول كتاب مكتمل بدل انتظار
     الكتب التسعة، بعد شكوى يوسف إن البحث بطيء. الترتيب محفوظ بحدّ (watermark):
     لا يُعرض كتاب إلا إذا اكتملت الكتب التي قبله بترتيب BOOKS، فالنتائج
     تُضاف في آخر القائمة ولا تتبدّل نتيجة تحت يد القارئ. */
  const delays = { bukhari: 10, muslim: 20, malik: 30, darimi: 40 };
  const { runSearch } = new Function(
    "BOOKS", "state", "loadBook", "showOverlay", "setOverlay", "hideOverlay",
    "refreshHomeStats", "updateCards", "ensureSharhPatch", "arNum", "refreshList", "document",
    block + "\nreturn {runSearch};"
  )(books, state,
    async (b) => { await new Promise((r) => setTimeout(r, delays[b.id])); state.books[b.id] = [{ n: 1 }]; },
    () => { overlayShown++; }, () => {}, () => {}, () => {}, () => {},
    async () => {}, arNum,
    () => { snapshots.push(books.filter((b) => state.books[b.id]).map((b) => b.id).join(",")); cntEl.textContent = "نتائج"; },
    documentStub);
  await runSearch(true);
  ok("الرسم لا يسبق اكتمال أول كتاب", snapshots.every((x) => x !== ""));
  ok("كل رسم يضيف ولا يرجع لعدد كتب أقل",
    snapshots.every((x, i) => i === 0 || x.split(",").length >= snapshots[i - 1].split(",").length));
  ok("حدّ الرسم التقدمي موجود في الكود (لا كتاب قبل اكتمال ما قبله)",
    block.includes("searchWatermark") && block.includes("wm<=searchWatermark"));
  ok("آخر رسم بعد اكتمال الكتب كلها", snapshots[snapshots.length - 1] === "bukhari,muslim,malik,darimi");
  ok("لا طبقة حاجبة أثناء البحث", overlayShown === 0);
  ok("كل كتاب حُمّل مرة واحدة", Object.keys(state.books).length === 4);
  ok("البحث بيمرّر وضع quiet لـensureAllBooks", block.includes("{quiet:true"));
}
/* ensureAllBooks بلا callback (الموضوعات) تُبقي الطبقة الحاجبة كما كانت */
{
  const block = slice("async function ensureAllBooks(onBook,opts){", "\nfunction gradeClass(");
  const books = [{ id: "a", name: "أ" }];
  const state = { books: {}, cached: {}, failedBooks: {} };
  let shown = 0, hidden = 0;
  const ensureAllBooks = new Function(
    "BOOKS", "state", "loadBook", "showOverlay", "setOverlay", "hideOverlay",
    "refreshHomeStats", "updateCards", "ensureSharhPatch", "arNum",
    block + "\nreturn ensureAllBooks;"
  )(books, state, async (b) => { state.books[b.id] = []; },
    () => { shown++; }, () => {}, () => { hidden++; }, () => {}, () => {},
    async () => {}, arNum);
  await ensureAllBooks();
  ok("بلا callback تبقى الطبقة الحاجبة ورسائلها", shown === 1 && hidden === 1);
}

/* ---- ٥) d-chapters.gz مرة واحدة بين ensureChapters وensureMaps ---- */
{
  const block = slice("let SHARH_MAP=null", "let matnDone=false;");
  let chapterFetches = 0;
  const fetchGz = async (u) => {
    if (u === "d-chapters.gz") { chapterFetches++; await new Promise((r) => setTimeout(r, 10)); return JSON.stringify({ bukhari: [["باب", 0, 1]] }); }
    return JSON.stringify({});
  };
  const api = new Function("fetchGz", "loadMatn",
    block + "\nreturn {ensureMaps, ensureChapters, get CHAPTERS(){return CHAPTERS;}};"
  )(fetchGz, async () => ({}));
  const [ch] = await Promise.all([api.ensureChapters(), api.ensureMaps(), api.ensureChapters()]);
  ok("d-chapters.gz جُلب مرة واحدة مع الطلبات المتزامنة", chapterFetches === 1);
  ok("CHAPTERS مُلئت من الجلب المشترك", !!(ch && ch.bukhari) && !!(api.CHAPTERS && api.CHAPTERS.bukhari));
  await api.ensureMaps(); await api.ensureChapters();
  ok("لا جلب ثانٍ بعد النجاح", chapterFetches === 1);
}
{ /* فشل الأبواب: الوعد يُصفَّر فتنجح إعادة المحاولة، وensureMaps يفشل لا يبتلع */
  const block = slice("let SHARH_MAP=null", "let matnDone=false;");
  let n = 0;
  const fetchGz = async (u) => {
    if (u === "d-chapters.gz") { n++; if (n === 1) throw new Error("net"); return JSON.stringify({ muslim: [] }); }
    return JSON.stringify({});
  };
  const api = new Function("fetchGz", "loadMatn",
    block + "\nreturn {ensureMaps, ensureChapters};"
  )(fetchGz, async () => ({}));
  let mapsFailed = false;
  try { await api.ensureMaps(); } catch (e) { mapsFailed = true; }
  ok("فشل d-chapters يُفشل ensureMaps (لا خرائط ناقصة صامتة)", mapsFailed);
  const ch = await api.ensureChapters();
  ok("إعادة المحاولة بعد الفشل تنجح", !!(ch && ch.muslim) && n === 2);
}

/* ---- ٦) الكود الميت محذوف ---- */
ok("gunzipB64 محذوفة", !src.includes("gunzipB64"));
ok("countTopics محذوفة", !src.includes("countTopics"));

/* ---- ٧) الأعداد من counts.json مصدرًا واحدًا ---- */
{
  const counts = JSON.parse(fs.readFileSync(path.join(root, "counts.json"), "utf8"));
  const block = slice("function totalRows(){", "function renderHome(){");
  const books = Object.keys(counts.books).map((id) => ({ id }));
  const state = { books: { bukhari: new Array(counts.books.bukhari.with_text) } }; // كتاب واحد محمّل
  const hsEl = { textContent: "" };
  const api = new Function(
    "BOOKS", "state", "TOTAL_ROWS", "countsTotal", "countsByBook", "countsPromise",
    "BASE", "CACHE_VER", "fetch", "document", "arNum", "updateCards",
    block + "\nreturn {loadCounts, displayTotal, get countsByBook(){return countsByBook;}};"
  )(books, state, 67284, null, null, null, "", 16,
    async (u) => ({ ok: u.startsWith("counts.json"), json: async () => counts }),
    { getElementById: () => hsEl }, arNum, () => {});
  ok("قبل الجلب: الاحتياطي لا المجموع الجزئي لكتاب واحد", api.displayTotal() === 67284);
  await api.loadCounts();
  ok("المجموع من counts.json totals.with_text", api.displayTotal() === counts.totals.with_text);
  ok("عدد كل كتاب من counts.json", api.countsByBook.bukhari === counts.books.bukhari.with_text
    && api.countsByBook.ahmed === counts.books.ahmed.with_text);
  ok("hsRows حُدّثت بالمجموع الصحيح", hsEl.textContent === arNum(counts.totals.with_text));
  ok("الاحتياطي المدمج يطابق counts.json الحالي",
    src.includes("const TOTAL_ROWS = " + counts.totals.with_text + ";"));
}

/* ---- ٨) خط صورة الحديث محمّل فعلًا ---- */
ok("لا Tajawal غير المحمّل في hadithImage", !src.includes("Tajawal"));
ok("hadithImage تستخدم IBM Plex Sans Arabic المحمّل وتنتظر جاهزيته",
  src.includes("document.fonts.load(\"700 46px 'IBM Plex Sans Arabic'\")")
  && (src.match(/'IBM Plex Sans Arabic','Noto Naskh Arabic'/g) || []).length >= 2);

console.log(fails ? "\n" + fails + " فشل" : "\nكل اختبارات إصلاحات next-app.js نجحت");
process.exit(fails ? 1 : 0);
