/* اختبارات فلاتر البحث (بند ١٩): تُقرأ دالة applyFilters من next-app.js نفسه مع بدائل
   بسيطة للاعتماديات (state/CHAPTERS/hasSharh) حتى نختبر منطق التصفية الفعلي. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = fs.readFileSync(path.join(root, "next-app.js"), "utf8");
const start = src.indexOf("function applyFilters(pool){");
const end = src.indexOf("function seg(id,label,opts,val){");
if (start < 0 || end < 0) { console.error("FAIL: لم أجد applyFilters في next-app.js"); process.exit(1); }
const fnSrc = src.slice(start, end);

const AR2EN = (s) => String(s || "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
const BOOKS = [{ id: "bukhari" }];
let fails = 0;
const ok = (n, c) => { if (c) console.log("PASS  " + n); else { console.log("FAIL  " + n); fails++; } };

function makeApp({ state, chapters, bookList, topics = [], tpState = () => ({}), due = () => [], hasSharh = () => false }) {
  const CHAPTERS = chapters;
  const TOPICS = topics;
  const tpDue = () => due();
  const tpKey = (b, h) => b.id + ":" + h.n;
  return new Function(
    "state", "AR2EN", "BOOKS", "CHAPTERS", "TOPICS", "tpState", "tpDue", "tpKey", "hasSharh",
    fnSrc + "\nreturn applyFilters;"
  )(state, AR2EN, BOOKS, CHAPTERS, TOPICS, tpState, tpDue, tpKey, hasSharh);
}

const list = [1, 2, 3, 4, 5, 6].map((n) => ({ n: String(n), t: "x".repeat(n * 10) }));
const pool = list.map((h) => ({ book: { id: "bukhari" }, h, sc: 3 }));
const baseState = () => ({ fBooks: new Set(), fGrade: "", sort: "", tab: "all", fNumFrom: "", fNumTo: "", fChapter: "", tpMode: "all", topic: null, currentBook: null, books: { bukhari: list } });

/* ١) بلا فلاتر: كل النتائج */
let st = baseState();
let apply = makeApp({ state: st, chapters: null, bookList: list });
ok("بلا فلاتر ترجع كل النتائج", apply(pool).length === 6);

/* ٢) فلتر رقم الحديث من/إلى */
st = baseState(); st.fNumFrom = "3"; st.fNumTo = "5";
apply = makeApp({ state: st, chapters: null, bookList: list });
let r = apply(pool).map((x) => +x.h.n);
ok("من ٣ إلى ٥ يعطي ٣ و٤ و٥", JSON.stringify(r) === JSON.stringify([3, 4, 5]));
st = baseState(); st.fNumFrom = "٤";
apply = makeApp({ state: st, chapters: null, bookList: list });
ok("يقبل الأرقام العربية", JSON.stringify(apply(pool).map((x) => +x.h.n)) === JSON.stringify([4, 5, 6]));
st = baseState(); st.fNumTo = "2";
apply = makeApp({ state: st, chapters: null, bookList: list });
ok("إلى ٢ يعطي ١ و٢", JSON.stringify(apply(pool).map((x) => +x.h.n)) === JSON.stringify([1, 2]));
st = baseState(); st.fNumFrom = "9";
apply = makeApp({ state: st, chapters: null, bookList: list });
ok("نطاق بلا نتائج يرجع فارغًا", apply(pool).length === 0);

/* ٣) فلتر الباب بالفهرس */
const chapters = { bukhari: [["كتاب أول", 0, 2], ["كتاب ثانٍ", 3, 5]] };
st = baseState(); st.currentBook = { id: "bukhari" }; st.fChapter = "1";
apply = makeApp({ state: st, chapters, bookList: list });
ok("الباب الثاني يعطي ٤ و٥ و٦", JSON.stringify(apply(pool).map((x) => +x.h.n)) === JSON.stringify([4, 5, 6]));
st = baseState(); st.currentBook = { id: "bukhari" }; st.fChapter = "0";
apply = makeApp({ state: st, chapters, bookList: list });
ok("الباب الأول يعطي ١ و٢ و٣", JSON.stringify(apply(pool).map((x) => +x.h.n)) === JSON.stringify([1, 2, 3]));
/* الباب لا يعمل بلا كتاب مفتوح */
st = baseState(); st.fChapter = "1";
apply = makeApp({ state: st, chapters, bookList: list });
ok("الباب يُتجاهل بلا كتاب محدد", apply(pool).length === 6);

/* ٤) مسار الموضوع: «ابدأ هنا» يستثني المُتمّ ويرتّب الأقصر أولًا */
const topic = ["موضوع", ["x"]];
st = baseState(); st.topic = topic; st.tpMode = "start";
apply = makeApp({
  state: st, chapters: null, bookList: list, topics: [topic],
  tpState: () => ({ "bukhari:1": { d: Date.now(), i: 0 } }),
});
r = apply(pool).map((x) => +x.h.n);
ok("«ابدأ هنا» يستثني المُتمّ", !r.includes(1) && r.length === 5);
ok("«ابدأ هنا» يبدأ بالأقصر متنًا", r[0] === 2);

/* ٥) «مراجعة اليوم» تعرض المستحق فقط */
st = baseState(); st.topic = topic; st.tpMode = "review";
apply = makeApp({ state: st, chapters: null, bookList: list, topics: [topic], due: () => ["bukhari:3"] });
ok("مراجعة اليوم تعرض المستحق فقط", JSON.stringify(apply(pool).map((x) => +x.h.n)) === JSON.stringify([3]));

/* ٦) الفلاتر تجتمع معًا */
st = baseState(); st.topic = topic; st.tpMode = "start"; st.fNumFrom = "3";
apply = makeApp({ state: st, chapters: null, bookList: list, topics: [topic], tpState: () => ({ "bukhari:4": { d: Date.now(), i: 0 } }) });
ok("رقم + مسار يجتمعان", JSON.stringify(apply(pool).map((x) => +x.h.n)) === JSON.stringify([3, 5, 6]));

if (fails) { console.log("\n" + fails + " اختبارًا فشل"); process.exit(1); }
console.log("\nكل اختبارات الفلاتر نجحت");
