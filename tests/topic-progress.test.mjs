/* اختبارات مسار الموضوع (بند ٢٢): تُقرأ دوال التقدّم من next-app.js نفسه. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = fs.readFileSync(path.join(root, "next-app.js"), "utf8");
const start = src.indexOf("const TP_PROG_KEY");
const end = src.indexOf("const tpSorted=");
if (start < 0 || end < 0) { console.error("FAIL: لم أجد دوال مسار الموضوع"); process.exit(1); }
const code = src.slice(start, end);
const store = {};
const localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
};
const { tpMark, tpState, tpDue, tpKey } = new Function("localStorage", code + "\nreturn {tpMark,tpState,tpDue,tpKey};")(localStorage);

let fails = 0;
const ok = (n, c) => { if (c) console.log("PASS  " + n); else { console.log("FAIL  " + n); fails++; } };
const book = { id: "bukhari" }, h = { n: 1 };

ok("لا تقدّم في البداية", Object.keys(tpState(0)).length === 0);
ok("المفتاح كتاب:رقم", tpKey(book, h) === "bukhari:1");
ok("التسجيل يرجّع true", tpMark(0, book, h, true) === true);
ok("العنصر مسجَّل", !!tpState(0)["bukhari:1"]);
ok("غير مستحق للمراجعة فورًا", tpDue(0).length === 0);
/* المراجعة المتباعدة: ١ ثم ٣ ثم ٧ ثم ٣٠ ثم ٩٠ يومًا */
const KEY = "riwaq_tp_prog";
store[KEY] = JSON.stringify({ 0: { "bukhari:1": { d: Date.now() - 2 * 86400000, i: 0 } } });
ok("مستحق بعد يومين (الفاصل يوم)", tpDue(0).length === 1);
store[KEY] = JSON.stringify({ 0: { "bukhari:1": { d: Date.now() - 2 * 86400000, i: 1 } } });
ok("غير مستحق بعد يومين والفاصل ٣ أيام", tpDue(0).length === 0);
store[KEY] = JSON.stringify({ 0: { "bukhari:1": { d: Date.now() - 8 * 86400000, i: 2 } } });
ok("مستحق بعد ٨ أيام والفاصل ٧", tpDue(0).length === 1);
/* الترقّي يزيد الفاصل ثم يتوقف عند آخر فاصل */
store[KEY] = JSON.stringify({ 0: { "bukhari:1": { d: Date.now() - 8 * 86400000, i: 2 } } });
tpMark(0, book, h, true);
ok("إعادة التسجيل ترفع الفاصل", tpState(0)["bukhari:1"].i === 3);
store[KEY] = JSON.stringify({ 0: { "bukhari:1": { d: Date.now() - 200 * 86400000, i: 4 } } });
tpMark(0, book, h, true);
ok("الفاصل لا يتجاوز آخر قيمة", tpState(0)["bukhari:1"].i === 4);
ok("الإزالة ترجّع false", tpMark(0, book, h, false) === false);
ok("العنصر أُزيل", !tpState(0)["bukhari:1"]);
/* الموضوعات مستقلة عن بعضها */
tpMark(3, book, h, true);
ok("تقدّم موضوع لا يظهر في موضوع آخر", Object.keys(tpState(0)).length === 0 && Object.keys(tpState(3)).length === 1);
ok("البيانات محفوظة كنص JSON صالح", typeof store[KEY] === "string" && !!JSON.parse(store[KEY]));

if (fails) { console.log("\n" + fails + " اختبارًا فشل"); process.exit(1); }
console.log("\nكل اختبارات مسار الموضوع نجحت");
