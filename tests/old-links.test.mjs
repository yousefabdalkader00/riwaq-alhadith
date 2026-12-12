/* اختبار تحويل الروابط القديمة (بند ٢): تُقرأ دالة oldTarget من صفحة التحويل نفسها. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const html = fs.readFileSync(path.join(root, "redirect-old", "index.html"), "utf8");
const s = html.indexOf("function oldTarget(");
const e = html.indexOf("(function(){", s);
if (s < 0 || e < 0) { console.error("FAIL: لم أجد oldTarget في صفحة التحويل"); process.exit(1); }
const { oldTarget } = new Function(html.slice(s, e) + "\nreturn {oldTarget};")();

let fails = 0;
const eq = (name, got, want) => { if (got === want) console.log("PASS  " + name); else { console.log("FAIL  " + name + "\n  got : " + got + "\n  want: " + want); fails++; } };

const OLD = "https://yousefabdalkader00.github.io/rawdat-alhadith";
const NEW = "https://yousefabdalkader00.github.io/riwaq-alhadith";
eq("الجذر", oldTarget(OLD + "/"), NEW + "/");
eq("بلا شرطة أخيرة", oldTarget(OLD), NEW + "/");
eq("صفحة حديث", oldTarget(OLD + "/h/bukhari/1.html"), NEW + "/h/bukhari/1.html");
eq("صفحة كتاب", oldTarget(OLD + "/book-muslim.html"), NEW + "/book-muslim.html");
eq("مع استعلام", oldTarget(OLD + "/index.html?q=%D8%B5%D9%84%D8%A7%D8%A9"), NEW + "/index.html?q=%D8%B5%D9%84%D8%A7%D8%A9");
eq("مع مرساة", oldTarget(OLD + "/h/muslim/5.html#matn"), NEW + "/h/muslim/5.html#matn");
eq("مسار لا يوجد في الجديد يبقى كما هو", oldTarget(OLD + "/old-page.html"), NEW + "/old-page.html");
eq("رابط غير صالح يرجع للرئيسية الجديدة", oldTarget("not a url"), NEW + "/");
eq("اسم مشابه لا يُقتطع خطأً", oldTarget("https://yousefabdalkader00.github.io/rawdat-alhadith2/x.html"), NEW + "/rawdat-alhadith2/x.html");

if (fails) { console.log("\n" + fails + " اختبارًا فشل"); process.exit(1); }
console.log("\nكل اختبارات تحويل الروابط القديمة نجحت");
