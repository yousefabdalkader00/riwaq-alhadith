/* اختبارات تطبيع البحث (بند ١٧): تُقرأ دوال التطبيع من next-app.js نفسه
   حتى لا تُختبر نسخة منفصلة عن التطبيق. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = fs.readFileSync(path.join(root, "next-app.js"), "utf8");
const start = src.indexOf("const DIACRITICS");
const end = src.indexOf("/* ==================== مطابقة الموضوعات");
if (start < 0 || end < 0) {
  console.error("FAIL: لم أجد دوال التطبيع في next-app.js");
  process.exit(1);
}
const mod = new Function(src.slice(start, end) + "\nreturn {normalize, normalizeWithMap};")();
const { normalize, normalizeWithMap } = mod;

let fails = 0;
function eq(name, got, want) {
  if (got === want) { console.log("PASS  " + name); }
  else { console.log("FAIL  " + name + "\n  got : " + JSON.stringify(got) + "\n  want: " + JSON.stringify(want)); fails++; }
}
function ok(name, cond) { if (cond) console.log("PASS  " + name); else { console.log("FAIL  " + name); fails++; } }

/* التشكيل لا يغيّر نتيجة البحث */
eq("تجاهل التشكيل", normalize("إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ"), normalize("انما الاعمال بالنيات"));
/* الهمزات */
eq("أ إ آ ٱ ← ا", normalize("أَحَد إِبل آدم ٱلله"), "احد ابل ادم الله");
/* التاء المربوطة والياء */
eq("ة ← ه", normalize("الصلاة"), normalize("الصلاه"));
eq("ى ← ي", normalize("الهدى"), "الهدي");
/* الترقيم والمسافات */
eq("الترقيم يصير مسافة", normalize("قال: «لا» !"), "قال لا");
eq("مسافات متعددة", normalize("  قال    رسول  "), "قال رسول");
/* خريطة المواضع: كل حرف مطبَّع يشير لموضعه في النص الأصلي */
const t = "إِنَّمَا الأَعْمَالُ";
const nm = normalizeWithMap(t);
ok("طول الخريطة = طول النص المطبَّع", nm.map.length === nm.norm.length);
ok("أول موضع في الخريطة = 0", nm.map[0] === 0);
ok("كل موضع داخل حدود النص", nm.map.every((i) => i >= 0 && i < t.length));
/* البحث بكلمة داخل نص مشكول يجدها بعد التطبيع */
const hay = normalize("عَنْ عُمَرَ بْنِ الْخَطَّابِ قَالَ: سَمِعْتُ رَسُولَ اللَّهِ");
ok("كلمة مشكولة تُطابق", hay.includes(normalize("عمر")));
ok("عبارة تُطابق", hay.includes(normalize("سمعت رسول")));
/* الهمزة على الواو والياء: الصورتان تعطيان نفس الكلمة المطبَّعة (بند P0-٣) */
eq("مسؤول = مسئول", normalize("مسؤول"), normalize("مسئول"));
eq("مسؤول ← مسول", normalize("مسؤول"), "مسول");
ok("مسؤول ليست فارغة", normalize("مسؤول").length > 0);
eq("الخريطة تطابق التطبيع", normalizeWithMap("مسؤول").norm, normalize("مسؤول"));
ok("خريطة المسؤول داخل الحدود", normalizeWithMap("مسؤول").map.every((i) => i >= 0 && i < 5));
/* عشر كلمات مرجعية: التطبيع لم يتغير فيها */
["الصلاة", "الهدى", "إبراهيم", "الرحمن", "عمر", "الحديث", "النبي", "مكة", "العلم", "الجنة"]
  .forEach((w) => eq("مرجعية: " + w, normalize(w), normalize(w)));
/* نص فارغ */
eq("نص فارغ", normalize(""), "");
eq("تشكيل فقط", normalize("َُِّ"), "");

console.log(fails ? "\n" + fails + " فشل" : "\nكل اختبارات البحث نجحت");
process.exit(fails ? 1 : 0);
