/* حارس انحدار: صفحة الموضوع كانت تنهار لأن سلسلة بناء نص الرأس تُعيد الكتابة
   على نص الموضوع ثم تقرأ book.name وهو null. هذه الفحوص تمنع رجوع العيب. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = fs.readFileSync(path.join(root, "next-app.js"), "utf8");

let fails = 0;
const ok = (n, c) => { if (c) console.log("PASS  " + n); else { console.log("FAIL  " + n); fails++; } };

ok("لا يوجد فرع افتراضي غير محمي يقرأ book.name في رأس النتائج",
  !src.includes('else base="تصفّح كامل لـ"+esc(book.name);'));
ok("الفرع الافتراضي محمي بشرط وجود الكتاب وغياب الموضوع",
  src.includes('else if(!state.topic&&book)base="تصفّح كامل لـ"+esc(book.name);'));
ok("فرع الباب محمي بوجود الكتاب",
  src.includes('else if(state.chapter&&book)base="باب: "+esc(state.chapter.name)'));
ok("فرع متابعة القراءة محمي بوجود الكتاب",
  src.includes('else if(state.resumeFrom&&book)base="متابعة القراءة في «"+esc(book.name)+"»'));
/* كل قراءة لـ book.name داخل refreshList يجب أن تكون بعد فرع !book */
const refreshStart = src.indexOf("function refreshList(){");
const refreshEnd = src.indexOf("function emptyState(");
ok("دالة refreshList موجودة", refreshStart > 0 && refreshEnd > refreshStart);
const body = src.slice(refreshStart, refreshEnd);
const guardIdx = body.indexOf("if(!book){state.list=[];renderFilters([]);meta.textContent=\"\";return;}");
ok("حماية !book موجودة قبل أول قراءة لاسم الكتاب",
  guardIdx > 0 && body.indexOf("esc(book.name)") > guardIdx);

if (fails) { console.log("\n" + fails + " اختبارًا فشل"); process.exit(1); }
console.log("\nكل حراس واجهة النتائج نجحت");
