/* ==========================================================================
   رواق الحديث — تصميم ٤ (معاينة) · app.js
   نفس التقنية: HTML/CSS/JS ساكن، بيانات الموقع الأصلية (d-*.gz · counts.json)
   ========================================================================== */
'use strict';

/* ------------------------------- ثوابت ------------------------------- */
const ROOT = '../';
const ARD = '٠١٢٣٤٥٦٧٨٩';
const ar = n => String(n).replace(/[0-9]/g, d => ARD[+d]);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const BOOKS = [
  { id: 'bukhari',  name: 'صحيح البخاري',  author: 'محمد بن إسماعيل البخاري',  death: 256, color: 'emerald', shape: 'arch',    file: 'bukhari' },
  { id: 'muslim',   name: 'صحيح مسلم',     author: 'مسلم بن الحجاج النيسابوري', death: 261, color: 'sapphire', shape: 'arch',   file: 'muslim' },
  { id: 'abudawud', name: 'سنن أبي داود',  author: 'سليمان بن الأشعث السجستاني', death: 275, color: 'ruby', shape: 'rounded', file: 'abudawud' },
  { id: 'tirmidhi', name: 'سنن الترمذي',   author: 'محمد بن عيسى الترمذي',      death: 279, color: 'gold', shape: 'pointed', file: 'tirmidhi' },
  { id: 'nasai',    name: 'سنن النسائي',   author: 'أحمد بن شعيب النسائي',      death: 303, color: 'sapphire', shape: 'rounded', file: 'nasai' },
  { id: 'ibnmajah', name: 'سنن ابن ماجه',  author: 'محمد بن يزيد ابن ماجه',     death: 273, color: 'emerald', shape: 'square', file: 'ibnmajah' },
  { id: 'malik',    name: 'موطأ مالك',     author: 'مالك بن أنس الأصبحي',       death: 179, color: 'ruby', shape: 'arch',    file: 'malik' },
  { id: 'ahmed',    name: 'مسند أحمد',     author: 'أحمد بن محمد بن حنبل',      death: 241, color: 'gold', shape: 'square',  parts: ['ahmad1', 'ahmad2', 'ahmad3'], embed: 'ahmad' },
  { id: 'darimi',   name: 'سنن الدارمي',   author: 'عبد الله بن عبد الرحمن الدارمي', death: 255, color: 'emerald', shape: 'pointed', file: 'darimi', embed: 'darimi' }
];
const bookOf = id => BOOKS.find(b => b.id === id);

/* الموضوعات: نفس قائمة الموقع (٥٢ موضوعًا) */
const TOPICS = [
  ['الصلاة',['الصلاة','صلاة']],
  ['الصيام',['الصيام','الصوم']],
  ['الزكاة',['الزكاة','زكاة']],
  ['الحج والعمرة',['الحج','العمرة']],
  ['الطهارة',['الطهارة','الوضوء','الغسل']],
  ['الإيمان',['الإيمان','التوحيد']],
  ['الدعاء',['الدعاء','الذكر','دعا']],
  ['الأخلاق',['الأخلاق','الخلق','الأدب']],
  ['الصدقة',['الصدقة','صدقة']],
  ['الجهاد',['الجهاد','جهاد']],
  ['النكاح',['النكاح','الزواج','تزوج']],
  ['الجنائز',['الجنازة','الجنائز','الميت']],
  ['العلم',['العلم','العالم']],
  ['الزهد',['الزهد','زهد','زاهد','الزهادة','الرقاق']],
  ['التوبة',['التوبة','تاب']],
  ['القرآن',['القرآن','سورة','آية']],
  ['الرزق والتجارة',['الرزق','رزق','التجارة','البيوع','البيع']],
  ['بر الوالدين',['الوالدين','والديه','والدي','بر الوالدين','أمه وأبيه']],
  ['الصبر',['الصبر','صبر','يصبر','صابر']],
  ['الاستغفار',['الاستغفار','أستغفر']],
  ['النية',['النية','نوى','النيات']],
  ['صلة الرحم',['الرحم','صلة الرحم']],
  ['الكذب',['الكذب','كذب','يكذب']],
  ['الغيبة والنميمة',['الغيبة','غيبة','النميمة','نميمة','اغتاب','يغتاب','النمام']],
  ['الربا',['الربا','ربا']],
  ['الحسد',['الحسد','حسد','يحسد','حاسد','حسدا']],
  ['الشكر',['الشكر','شكر','الشاكرين','الشكور']],
  ['الصدق',['الصدق','صدق','يصدق']],
  ['الأمانة',['الأمانة','أمانة','الخيانة','خيانة','غدر','الغادر','الخائن','أمانات']],
  ['التسبيح',['التسبيح','سبحان','يسبح']],
  ['الأذان',['الأذان','أذان']],
  ['المساجد',['المسجد','المساجد']],
  ['الجمعة',['الجمعة','العيد']],
  ['الحيض والنفاس',['الحيض','النفاس','المستحاضة']],
  ['الميراث',['الميراث','الفرائض','الوصية']],
  ['الطلاق',['الطلاق','طلق','الخلع']],
  ['العتق والرق',['العتق','الرق','أعتق']],
  ['الحدود',['الحدود','الحد','الزنا','السرقة']],
  ['الأشربة والخمر',['الخمر','الأشربة','النبيذ']],
  ['الأطعمة',['الأطعمة','الطعام','الذبائح']],
  ['اللباس والزينة',['اللباس','لباس','الزينة','زينة','ثوب','الحلي']],
  ['الطب والمرض',['الطب','المرض','الرقية','الدواء','دواء','الحجامة','المريض']],
  ['الفتن وأشراط الساعة',['الفتن','الساعة','الفتنة']],
  ['الجنة والنار',['الجنة','النار']],
  ['فضل الصحابة',['الصحابة','أصحاب النبي','فضائل الصحابة']],
  ['رمضان',['رمضان']],
  ['التوكل واليقين',['التوكل','اليقين','المتوكل','يتوكل','مستيقن']],
  ['حقوق المسلم',['حق المسلم','حقوق']],
  ['النساء والأولاد',['النساء','الولد','الأولاد']],
  ['الأيمان والنذور',['حلف','يحلف','أقسم','النذر','نذر','الكفارة','كفارة']],
  ['السفر',['السفر','المسافر']],
  ['الرؤيا والمنام',['الرؤيا','المنام','الحلم']]
];
const TOPIC_ICON = ['mosque','moon','coin','kaaba','drop','star','pray','heart'];
const TOPIC_COLOR = ['emerald','sapphire','gold','ruby'];

/* ------------------------------- أدوات ------------------------------- */
const norm = s => String(s || '')
  .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[^\u0621-\u064A0-9a-zA-Z ]+/g, ' ')
  .replace(/\s+/g, ' ').trim();

/* فهرس يحفظ مواضع الحروف الأصلية لتمييز الكلمة بدون قطعها */
function normIndex(text) {
  let out = '', map = [];
  for (let i = 0; i < text.length; i++) {
    let c = text[i];
    if (/[\u064B-\u0652\u0670\u0640]/.test(c)) continue;
    if ('أإآٱ'.includes(c)) c = 'ا'; else if (c === 'ى') c = 'ي';
    else if (c === 'ؤ') c = 'و'; else if (c === 'ئ') c = 'ي'; else if (c === 'ة') c = 'ه';
    if (!/[\u0621-\u064A0-9a-zA-Z ]/.test(c)) { if (out.endsWith(' ')) continue; c = ' '; }
    out += c.toLowerCase(); map.push(i);
  }
  return { norm: out, map };
}
function highlight(text, terms) {
  if (!terms || !terms.length) return esc(text);
  const { norm: N, map } = normIndex(text);
  const hits = [];
  for (const t of terms) {
    const nt = norm(t); if (!nt) continue;
    let from = 0, at;
    while ((at = N.indexOf(nt, from)) !== -1) { hits.push([at, at + nt.length]); from = at + nt.length; if (hits.length > 40) break; }
  }
  if (!hits.length) return esc(text);
  hits.sort((a, b) => a[0] - b[0]);
  const merged = [hits[0]];
  for (const h of hits.slice(1)) { const last = merged[merged.length - 1]; if (h[0] <= last[1]) last[1] = Math.max(last[1], h[1]); else merged.push(h); }
  let out = '', pos = 0;
  for (const [s, e] of merged) {
    const os = map[s], oe = e - 1 < map.length ? map[e - 1] + 1 : text.length;
    out += esc(text.slice(pos, os)) + '<mark>' + esc(text.slice(os, oe)) + '</mark>';
    pos = oe;
  }
  return out + esc(text.slice(pos));
}


function snippet(text, terms, before, after) {
  const { norm: N, map } = normIndex(text);
  let at = -1;
  for (const t of terms) { const nt = norm(t); if (!nt) continue; const k = N.indexOf(nt); if (k >= 0 && (at < 0 || k < at)) at = k; }
  if (at < 0) return text.slice(0, (before || 60) + (after || 160));
  const orig = map[at] || 0;
  const st = Math.max(0, orig - (before || 60)), en = Math.min(text.length, orig + (after || 160));
  return (st > 0 ? '… ' : '') + text.slice(st, en) + (en < text.length ? ' …' : '');
}

/* ------------------------------- التخزين ------------------------------- */
/* ------------------------------- البيانات ------------------------------- */
const cache = { books: new Map(), counts: null, chapters: null, split: null, daily: null, hd: null, hdMap: null };

async function getBytes(url) {
  const r = await fetch(url, { cache: 'force-cache' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return new Uint8Array(await r.arrayBuffer());
}
async function gunzip(bytes) {
  if (!('DecompressionStream' in window)) throw new Error('لا يدعم متصفحك فك الضغط. حدّث كروم أو سفاري ثم أعد المحاولة.');
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).text();
}
function concatBytes(arrs) {
  const len = arrs.reduce((a, b) => a + b.length, 0), out = new Uint8Array(len);
  let o = 0; for (const a of arrs) { out.set(a, o); o += a.length; } return out;
}

async function loadCounts() {
  if (cache.counts) return cache.counts;
  try { cache.counts = await (await fetch(ROOT + 'counts.json')).json(); }
  catch (e) { cache.counts = { totals: { with_text: 67284 }, books: {} }; }
  return cache.counts;
}
async function loadChapters() {
  if (cache.chapters) return cache.chapters;
  cache.chapters = JSON.parse(await gunzip(await getBytes(ROOT + 'd-chapters.gz')));
  return cache.chapters;
}
async function loadSplit() {
  if (cache.split) return cache.split;
  cache.split = JSON.parse(await gunzip(await getBytes(ROOT + 'd-splitmap.gz')));
  return cache.split;
}
async function loadDaily() {
  if (cache.daily) return cache.daily;
  cache.daily = await (await fetch(ROOT + 'd-daily.json')).json();
  return cache.daily;
}
async function loadHadithDaily() {
  if (cache.hd) return cache.hd;
  cache.hd = await (await fetch(ROOT + 'hadith-daily.json')).json();
  return cache.hd;
}
async function sharhOf(bookId, num) {
  if (!cache.hdMap) {
    const list = await loadHadithDaily();
    const m = new Map();
    for (const h of list) if (h.sharh && h.link) m.set(h.link, { text: h.sharh, src: h.sharh_src || '' });
    cache.hdMap = m;
  }
  return cache.hdMap.get(bookId + ':' + num) || null;
}

/* تحويل بيانات الكتاب إلى شكل واحد */
function normalizeBook(b, json) {
  const list = [];
  if (b.embed === 'ahmad') {
    const titles = json.titles || {};
    for (const row of json.h || []) {
      const [n, k, t, g] = row;
      if (typeof t !== 'string' || !t) continue;
      list.push({ n: +n, t, ch: +k || 0, g: g ? [{ grade: g, scholar: 'شعيب الأرنؤوط (طبعة الرسالة)' }] : [], chap: titles[k] || '' });
    }
  } else if (b.embed === 'darimi') {
    for (const row of Array.isArray(json) ? json : []) {
      const [n, t, g] = row;
      if (typeof t !== 'string' || !t) continue;
      list.push({ n: +n, t, ch: 0, g: g ? [{ grade: g, scholar: 'حسين سلامة أسد (المحقق)' }] : [], chap: '' });
    }
  } else {
    for (const h of json.hadiths || []) {
      if (!h || typeof h.text !== 'string' || !h.text) continue;
      list.push({ n: +h.hadithnumber, t: h.text, ch: (h.reference && +h.reference.book) || 0, g: (h.grades || []).map(x => ({ grade: x.grade, scholar: x.scholar })), chap: '' });
    }
  }
  list.sort((a, b2) => a.n - b2.n);
  list.forEach((h, i) => { h.i = i; });
  return { id: b.id, list, byNum: new Map(list.map(h => [h.n, h])) };
}

async function loadBook(id) {
  if (cache.books.has(id)) return cache.books.get(id);
  const b = bookOf(id);
  const p = (async () => {
    let bytes;
    if (b.parts) bytes = concatBytes(await Promise.all(b.parts.map(f => getBytes(ROOT + 'd-' + f + '.gz'))));
    else bytes = await getBytes(ROOT + 'd-' + b.file + '.gz');
    return normalizeBook(b, JSON.parse(await gunzip(bytes)));
  })();
  cache.books.set(id, p);
  try { return await p; } catch (e) { cache.books.delete(id); throw e; }
}

/* الدرجات: نفس تحويل الموقع */
const GRADE_TOKENS = [
  [/\bVery Daif\b/g, 'شديد الضعف'], [/\bSahih\b/g, 'صحيح'], [/\bHasan\b/g, 'حسن'], [/\bDaif\b|\bDaeef\b/g, 'ضعيف'],
  [/\bIsnaad\b|\bSanad\b/g, 'الإسناد'], [/\bLighairihi\b/g, 'لغيره'], [/\bMunkar\b/g, 'منكر'], [/\bMaudu\b|\bMawdu\b/g, 'موضوع'],
  [/\bBatil\b/g, 'باطل'], [/\bShadh\b/g, 'شاذ'], [/\bMalool\b/g, 'معلول'], [/\bMaqtu\b/g, 'مقطوع'], [/\bMauquf\b|\bMuquf\b/g, 'موقوف'],
  [/\bMursal\b/g, 'مرسل'], [/\bVery\b/g, 'شديد'], [/\bAgreed Upon\b/g, 'متفق عليه'], [/\bBukhari\b/g, 'البخاري'], [/\bMuslim\b/g, 'مسلم'],
  [/\bMukhtasar\b/g, 'مختصر'], [/\bAfter\b/g, 'بعد'], [/\bAnd\b/g, 'و'], [/\bMutawatir\b/g, 'متواتر'], [/\bHadith\b/g, 'الحديث']
];
const gradeAr = g => { if (!g) return ''; let o = String(g); for (const [re, a] of GRADE_TOKENS) o = o.replace(re, a); return o; };
const gradeKind = g => { const t = gradeAr(g); if (/ضعيف|منكر|موضوع|باطل|شاذ|متروك|معلول/.test(t)) return 'bad'; if (/حسن/.test(t)) return 'warn'; if (/صحيح|متفق/.test(t)) return 'ok'; return 'neutral'; };


/* ------------------------------- أيقونات ------------------------------- */
const ICON = {
  home:'<svg viewBox="0 0 24 24"><path d="M3.6 10.6 12 3.6l8.4 7"/><path d="M5.6 9.9V20h12.8V9.9"/><path d="M9.9 20v-5.3h4.2V20"/></svg>',
  books:'<svg viewBox="0 0 24 24"><path d="M4 4.6h5.1a2.8 2.8 0 0 1 2.8 2.8V20a2.4 2.4 0 0 0-2.4-2.4H4z"/><path d="M20 4.6h-5.1A2.8 2.8 0 0 0 12 7.4V20a2.4 2.4 0 0 1 2.4-2.4H20z"/></svg>',
  search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.4"/><path d="m16 16 4.6 4.6"/></svg>',
  topics:'<svg viewBox="0 0 24 24"><rect x="3.6" y="3.6" width="7" height="7" rx="1.8"/><rect x="13.4" y="3.6" width="7" height="7" rx="1.8"/><rect x="3.6" y="13.4" width="7" height="7" rx="1.8"/><rect x="13.4" y="13.4" width="7" height="7" rx="1.8"/></svg>',
  heart:'<svg viewBox="0 0 24 24"><path d="M12 20s-7.4-4.6-7.4-9.3A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7.4 3C19.4 15.4 12 20 12 20z"/></svg>',
  bell:'<svg viewBox="0 0 24 24"><path d="M18 8.4A6 6 0 006 8.4c0 6.6-2.6 8.2-2.6 8.2a.9.9 0 00.6 1.6h16a.9.9 0 00.6-1.6S18 15 18 8.4z"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg>',
  copy:'<svg viewBox="0 0 24 24"><rect x="8.6" y="8.6" width="10.8" height="10.8" rx="2.4"/><path d="M15.4 8.6V6.5a2 2 0 0 0-2-2H6.5a2 2 0 0 0-2 2v6.9a2 2 0 0 0 2 2h2.1"/></svg>',
  share:'<svg viewBox="0 0 24 24"><path d="M12 3.6v10.8"/><path d="m8 7 4-3.4L16 7"/><path d="M5 13v6.4h14V13"/></svg>',
  save:'<svg viewBox="0 0 24 24"><path d="M6.6 3.8h10.8v16.4L12 16.4l-5.4 3.8z"/></svg>',
  font:'<svg viewBox="0 0 24 24"><path d="M4 19.4 9.6 5h1.3L16.6 19.4"/><path d="M6.2 15h7.7"/><path d="M17.6 19.4h4"/><path d="M19.6 12.6v6.8"/></svg>',
  tash:'<svg viewBox="0 0 24 24"><path d="M5 7h14"/><path d="M5 12h9"/><path d="M5 17h11"/></svg>',
  chev:'<svg viewBox="0 0 24 24"><path d="m14 6-6 6 6 6"/></svg>',
  chevD:'<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
  check:'<svg viewBox="0 0 24 24"><path d="m5 12.6 4.6 4.4L19 7"/></svg>',
  trash:'<svg viewBox="0 0 24 24"><path d="M4.6 7h14.8"/><path d="M9.6 7V4.9h4.8V7"/><path d="M6.6 7l1 12.1h8.8L17.4 7"/></svg>',
  retry:'<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4.6V10h-5.4"/></svg>',
  back:'<svg viewBox="0 0 24 24"><path d="M20 12H4.5"/><path d="M10.5 5.5 4 12l6.5 6.5"/></svg>',
  book:'<svg viewBox="0 0 24 24"><path d="M12 6.4C10.6 5.2 8.6 4.6 6 4.6v13c2.6 0 4.6.6 6 1.8 1.4-1.2 3.4-1.8 6-1.8v-13c-2.6 0-4.6.6-6 1.8z"/><path d="M12 6.4v13"/></svg>',
  seal:'<svg viewBox="0 0 24 24"><circle cx="12" cy="10" r="6.4"/><path d="m8.6 15.4-1 5 4.4-2 4.4 2-1-5"/></svg>',
  spark:'<svg viewBox="0 0 24 24"><path d="M12 3v4M12 17v4M4.8 12h4M15.2 12h4M6.6 6.6l2.8 2.8M14.6 14.6l2.8 2.8M17.4 6.6l-2.8 2.8M9.4 14.6l-2.8 2.8"/></svg>',
  system:'<svg viewBox="0 0 24 24"><rect x="3.6" y="3.6" width="16.8" height="16.8" rx="3"/><path d="M3.6 9h16.8M9 20.4V9"/></svg>'
};
const STAR8 = '<svg viewBox="0 0 24 24"><path d="M12 1 L13.76 7.75 L19.78 4.22 L16.25 10.24 L23 12 L16.25 13.76 L19.78 19.78 L13.76 16.25 L12 23 L10.24 16.25 L4.22 19.78 L7.75 13.76 L1 12 L7.75 10.24 L4.22 4.22 L10.24 7.75 Z"/></svg>';
const QUOTE = '<svg viewBox="0 0 32 32"><path d="M13.6 6.4c-4.4 1.8-7.2 5.6-7.2 10.4 0 5.2 2.8 8.8 6.6 8.8 3 0 5.2-2 5.2-4.8 0-2.7-1.9-4.6-4.4-4.6-.5 0-1 .1-1.3.2.5-2.3 2.2-4.3 4.6-5.6zM27.2 6.4c-4.4 1.8-7.2 5.6-7.2 10.4 0 5.2 2.8 8.8 6.6 8.8 3 0 5.2-2 5.2-4.8 0-2.7-1.9-4.6-4.4-4.6-.5 0-1 .1-1.3.2.5-2.3 2.2-4.3 4.6-5.6z"/></svg>';
const CORNER = '<span class="corner-orn" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M2 11V6a4 4 0 0 1 4-4h5"/><path d="M5 11V8a3 3 0 0 1 3-3h3"/><path d="M8 8l2-2 2 2-2 2z" fill="currentColor" stroke="none" opacity=".55"/></svg></span>';
const ORN = `<div class="orn-div" aria-hidden="true">${STAR8}</div>`;

/* ------------------------------- التخزين ------------------------------- */
const SKEY = 'riwaq5:';
const store = {
  get(k, d) { try { const v = localStorage.getItem(SKEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(SKEY + k, JSON.stringify(v)); } catch (e) {} }
};
const theme = {
  apply(t) { document.documentElement.dataset.theme = t; document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#0B1220' : '#F8F5EE'); },
  init() { const t = store.get('theme', 'light'); this.apply(t); return t; },
  toggle() { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', t); this.apply(t); return t; }
};

/* ------------------------------- القشرة ------------------------------- */
const mainEl = document.getElementById('main');
const NAV = [
  { href: '#/', label: 'الرئيسية', icon: ICON.home, key: 'home' },
  { href: '#/library', label: 'الكتب', icon: ICON.books, key: 'library' },
  { href: '#/topics', label: 'الموضوعات', icon: ICON.topics, key: 'topics' },
  { href: '#/favorites', label: 'المفضلة', icon: ICON.heart, key: 'favorites' }
];
function renderNav(active) {
  document.getElementById('dock').innerHTML = NAV.map(n =>
    `<a href="${n.href}" ${active === n.key ? 'aria-current="page"' : ''}>${n.icon}<span>${n.label}</span></a>`).join('');
}
const go = h => { location.hash = h; };
function toast(msg, action) {
  const t = document.getElementById('toast');
  t.innerHTML = `<span>${esc(msg)}</span>`;
  if (action) {
    const b = document.createElement('button');
    b.textContent = action.label;
    b.onclick = () => { action.run(); t.classList.remove('show'); };
    t.appendChild(b);
  }
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), action ? 6000 : 2400);
}
function setTitle(t) { document.title = t ? t + ' · رواق الحديث (معاينة ٥)' : 'رواق الحديث — موسوعة الحديث الشريف'; }
function setUnreadDot() {
  const dot = document.getElementById('notifDot');
  dot.hidden = !notifications().some(n => !n.read);
}

/* ------------------------------- حالات ------------------------------- */
function stateError(e) {
  return `<div class="state">
    <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="40"/><path d="M60 38v26"/><circle cx="60" cy="77" r="2.4" fill="currentColor" stroke="none"/></svg>
    <h3>تعذّر تحميل البيانات</h3>
    <p>${esc(e && e.message ? e.message : 'خطأ غير متوقع')} — تحقّق من الاتصال ثم أعد المحاولة.</p>
    <button class="btn primary" onclick="route()">${ICON.retry} حاول مرة أخرى</button>
  </div>`;
}
function stateEmpty(title, text, cta) {
  return `<div class="state">
    <svg viewBox="0 0 120 120"><path d="M60 16l10.5 21 23 3-16.7 16.2 4 23L60 68.6 39.2 79.2l4-23L26.5 40l23-3z"/><path d="M42 92h36"/><path d="M48 101h24"/></svg>
    <h3>${esc(title)}</h3><p>${esc(text)}</p>${cta || ''}
  </div>`;
}
function skeleton(n) {
  return Array.from({ length: n || 3 }, () =>
    `<div class="fiche" style="margin-bottom:12px"><div class="sk sk-line w30"></div><div class="sk sk-line w90"></div><div class="sk sk-line w70"></div></div>`).join('');
}

/* ------------------------------- المسارات ------------------------------- */
async function route() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  const q = new URLSearchParams(qs || '');
  const p = path.split('/').filter(Boolean);
  window.scrollTo(0, 0);
  try {
    if (!p.length) { renderNav('home'); await viewHome(); }
    else if (p[0] === 'library') { renderNav('library'); await viewLibrary(); }
    else if (p[0] === 'book') { renderNav('library'); await viewBook(p[1], p[2], p[3]); }
    else if (p[0] === 'h') { renderNav('library'); await viewHadith(p[1], p[2]); }
    else if (p[0] === 'search') { renderNav(''); await viewSearch(q); }
    else if (p[0] === 'topics') { renderNav('topics'); await viewTopics(); }
    else if (p[0] === 'topic') { renderNav('topics'); await viewTopic(+p[1] || 0); }
    else if (p[0] === 'favorites') { renderNav('favorites'); await viewFavorites(); }
    else if (p[0] === 'notifications') { renderNav(''); await viewNotifications(); }
    else if (p[0] === 'qudsi') { renderNav(''); await viewQudsi(); }
    else if (p[0] === 'privacy') { renderNav(''); viewPrivacy(); }
    else if (p[0] === 'system') { renderNav(''); viewSystem(); }
    else if (p[0] === 'report') { renderNav(''); viewReport(); }
    else { renderNav(''); view404(); }
  } catch (e) { mainEl.innerHTML = stateError(e); }
  setUnreadDot();
}

/* ------------------------------- مكوّنات ------------------------------- */
const COVER_ICON = '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4 6.2 20.5l1.1-6.5L2.6 9.4l6.5-.9z"/></svg>';
function cover(b, w, h) {
  const cls = b.color === 'emerald' ? '' : b.color;
  return `<span class="mini-cover ${cls}" style="width:${w}px;height:${h}px" aria-hidden="true">${COVER_ICON}</span>`;
}
function bookCard(b, count, pct) {
  return `<a class="bookcard" href="#/book/${b.id}">
    ${cover(b, 52, 70)}
    <span class="bc-body">
      <b>${esc(b.name)}</b>
      <span class="bc-meta"><span class="bc-auth">${esc(b.author)} · ت ${ar(b.death)}هـ</span><span class="bc-count">${count ? ar(count) : '—'}</span></span>
      ${pct != null ? `<span class="bar"><i style="width:${pct}%"></i></span>` : ''}
    </span>
    <span class="chev">${ICON.chev}</span>
  </a>`;
}

/* ------------------------------- الرئيسية ------------------------------- */
function todayCairo() { return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' }); }
const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function arDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return ar(iso || '');
  return `${ar(+m[3])} ${AR_MONTHS[+m[2] - 1]} ${ar(m[1])}`;
}
function dailyEntry() {
  const d = cache.daily; if (!d || !d.days || !d.days.length) return null;
  const t = todayCairo(); let pick = null;
  for (const day of d.days) { if (day.d <= t) pick = day; }
  return pick || d.days[d.days.length - 1];
}

async function viewHome() {
  setTitle('الرئيسية');
  const counts = await loadCounts();
  const total = counts.totals?.with_text || 67284;
  const last = store.get('lastRead', null);
  mainEl.innerHTML = `
  <section class="masthead">
    <p class="kicker">موسوعة الحديث الشريف</p>
    <h1>رواق الحديث</h1>
    <div class="orn-div" aria-hidden="true" style="margin:var(--s3) 0">${STAR8}</div>
    <p class="sub">${ar(9)} كتب · ${ar(total)} حديثًا · بحث في الصحيحين والسنن والموطأ والمسند</p>
    <form class="searchbar hero-search" id="homeForm" role="search">
      ${ICON.search}
      <input id="homeQ" type="search" placeholder="ابحث في الحديث…" aria-label="بحث في الأحاديث" enterkeyhint="search">
      <button class="go" type="submit">بحث</button>
    </form>
    <div class="sugg" id="sugg">
      ${['الصلاة','الصبر','بر الوالدين','النية','الدعاء'].map(s => `<button class="chip" type="button" data-q="${s}">${s}</button>`).join('')}
    </div>
  </section>

  <div id="dailySlot">${skeleton(1)}</div>

  ${last ? '<div id="continueSlot"></div>' : ''}

  <div class="sec-head"><h2>تصفّح</h2></div>
  <div class="quick">
    <a class="qcard" href="#/library"><span class="qi">${ICON.books}</span><b>الكتب</b><small>${ar(9)} كتب في المكتبة</small></a>
    <a class="qcard" href="#/search"><span class="qi">${ICON.search}</span><b>البحث</b><small>${ar(total)} حديثًا</small></a>
    <a class="qcard" href="#/topics"><span class="qi">${ICON.topics}</span><b>الموضوعات</b><small>${ar(TOPICS.length)} موضوعًا</small></a>
    <a class="qcard" href="#/favorites"><span class="qi">${ICON.heart}</span><b>المفضلة</b><small>${ar(favList().length)} محفوظًا</small></a>
  </div>

  <div class="sec-head"><h2>المكتبة</h2><a href="#/library">كل الكتب ${ICON.chev}</a></div>
  <div class="lib-preview">
    ${BOOKS.slice(0, 2).map(b => bookCard(b, counts.books?.[b.id]?.with_text)).join('')}
  </div>

  <div class="sec-head"><h2>موضوعات مختارة</h2><a href="#/topics">الكل ${ICON.chev}</a></div>
  <div class="topic-grid">${[0, 6, 7, 17, 18, 12].map(i => topicCard(i)).join('')}</div>

  ${ORN}
  <p class="small" style="text-align:center">معاينة تصميم ٥ — <a href="#/system">نظام التصميم والتوكنز</a> · <a href="#/report">تقرير المطابقة</a></p>`;

  document.getElementById('homeForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = document.getElementById('homeQ').value.trim();
    if (v) go('#/search?q=' + encodeURIComponent(v));
  });
  document.getElementById('sugg').addEventListener('click', e => {
    const b = e.target.closest('[data-q]'); if (b) go('#/search?q=' + encodeURIComponent(b.dataset.q));
  });

  try {
    const d = await loadDaily();
    const day = dailyEntry();
    const book = BOOKS.find(b => b.name === day.b) || BOOKS[0];
    const href = '#/h/' + book.id + '/' + day.n;
    const chap = (await loadBook(book.id).catch(() => null));
    document.getElementById('dailySlot').innerHTML = `
    <section class="fiche paper daily tap">
      ${CORNER}
      <div class="quote" aria-hidden="true">${QUOTE}</div>
      <div class="meta">
        <span class="pill gold">حديث اليوم</span>
        <span class="pill">${esc(day.b)}</span>
        <span class="pill">حديث ${ar(day.n)}</span>
      </div>
      <p class="matn">${esc(day.t)}</p>
      <p class="small" style="margin:0 0 var(--s4)">${esc(arDate(day.d))}</p>
      <div class="actions">
        <button class="btn" data-act="save" data-book="${book.id}" data-num="${day.n}">${ICON.save} حفظ</button>
        <button class="btn" data-act="copy" data-book="${book.id}" data-num="${day.n}" data-text="${esc(day.t)}">${ICON.copy} نسخ</button>
        <button class="btn" data-act="share" data-book="${book.id}" data-num="${day.n}" data-text="${esc(day.t)}">${ICON.share} مشاركة</button>
      </div>
      <a class="btn ghost wide" style="margin-top:10px" href="${href}">اقرأ الحديث كاملًا ${ICON.chev}</a>
    </section>`;
    bindActions(document.getElementById('dailySlot'));
  } catch (e) { document.getElementById('dailySlot').innerHTML = ''; }

  if (last) {
    const b = bookOf(last.book);
    const slot = document.getElementById('continueSlot');
    if (slot && b) slot.innerHTML = `
      <div class="sec-head"><h2>تابع القراءة</h2></div>
      <a class="bookcard" href="#/h/${b.id}/${last.num}">
        ${cover(b, 52, 70)}
        <span class="bc-body"><b>${esc(b.name)}</b><span>آخر ما قرأت: حديث ${ar(last.num)}</span></span>
        <span class="chev">${ICON.chev}</span>
      </a>`;
  }
}

function iconFor(i) {
  const kind = TOPIC_ICON[i % TOPIC_ICON.length];
  const paths = {
    mosque:'<path d="M4 20v-6.4a8 8 0 0 1 16 0V20"/><path d="M4 20h16"/><path d="M9.6 20v-3.8a2.4 2.4 0 0 1 4.8 0V20"/>',
    moon:'<path d="M19 14.8A7.5 7.5 0 1 1 9.2 5a6 6 0 0 0 9.8 9.8z"/>',
    coin:'<circle cx="12" cy="12" r="7.4"/><path d="M12 8.2v7.6"/><path d="M10 9.8h3.2a1.8 1.8 0 0 1 0 3.6H10"/><path d="M10 13.4h4"/>',
    kaaba:'<rect x="5" y="6" width="14" height="13" rx="1.6"/><path d="M5 10h14"/><path d="M12 6v13"/>',
    drop:'<path d="M12 3.6c3 4 6 6.6 6 9.6a6 6 0 0 1-12 0c0-3 3-5.6 6-9.6z"/>',
    star:'<path d="M12 3.6l2.7 5.5 6 .9-4.4 4.2 1.1 6L12 17.3l-5.4 2.9 1.1-6L3.3 10l6-.9z"/>',
    pray:'<path d="M5 20V9.6a3 3 0 0 1 6 0V20"/><path d="M13 20V9.6a3 3 0 0 1 6 0V20"/><path d="M3.6 20h16.8"/>',
    heart:'<path d="M12 20s-7.4-4.6-7.4-9.3A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7.4 3C19.4 15.4 12 20 12 20z"/>'
  }[kind];
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}
function topicCard(i) {
  const t = TOPICS[i]; const cnt = cache.topics?.[i];
  return `<a class="topic-card" href="#/topic/${i}">
    <span class="topic-ico">${iconFor(i)}</span>
    <span><b>${esc(t[0])}</b><small>${cnt ? ar(cnt) + ' حديثًا' : 'استعرض'}</small></span></a>`;
}

/* ------------------------------- المكتبة ------------------------------- */
async function viewLibrary() {
  setTitle('المكتبة');
  mainEl.innerHTML = `<h1 style="margin-bottom:6px">المكتبة</h1>
    <p class="lead" style="margin-bottom:var(--s4)">تسعة كتب من الصحيحين والسنن والموطأ والمسند، مع عدد أحاديث كل كتاب وموضع قراءتك.</p>
    ${skeleton(3)}`;
  const counts = await loadCounts();
  const total = counts.totals?.with_text || 0;
  const sort = store.get('libSort', 'count');
  const list = BOOKS.slice();
  if (sort === 'count') list.sort((a, b) => (counts.books?.[b.id]?.with_text || 0) - (counts.books?.[a.id]?.with_text || 0));
  if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  if (sort === 'imam') list.sort((a, b) => a.death - b.death);
  const read = store.get('read', {});
  mainEl.innerHTML = `<h1 style="margin-bottom:6px">المكتبة</h1>
    <p class="lead">${ar(BOOKS.length)} كتب · ${ar(total)} حديثًا في المصدر</p>
    <div class="filters">
      <button class="chip ${sort === 'count' ? 'on' : ''}" data-sort="count">عدد الأحاديث</button>
      <button class="chip ${sort === 'name' ? 'on' : ''}" data-sort="name">الترتيب</button>
      <button class="chip ${sort === 'imam' ? 'on' : ''}" data-sort="imam">الأئمة</button>
    </div>
    <div class="lib-list">
    ${list.map(b => {
      const n = counts.books?.[b.id]?.with_text || 0;
      const pct = read[b.id] && n ? Math.min(100, Math.round((read[b.id] / n) * 100)) : 0;
      return `<a class="bookcard" href="#/book/${b.id}">
        ${cover(b, 60, 82)}
        <span class="bc-body">
          <b>${esc(b.name)}</b>
          <span>${esc(b.author)} · ت ${ar(b.death)}هـ</span>
          <span class="bar"><i style="width:${pct}%"></i></span>
        </span>
        <span class="bc-count">${n ? ar(n) : '—'}</span>
        <span class="chev">${ICON.chev}</span>
      </a>`;
    }).join('')}
    </div>
    ${ORN}
    <p class="small" style="text-align:center">الأعداد من counts.json في الموقع نفسه · الترقيم ترقيم المصدر.</p>`;
  mainEl.querySelectorAll('[data-sort]').forEach(b => b.addEventListener('click', () => { store.set('libSort', b.dataset.sort); viewLibrary(); }));
}

/* ------------------------------- المفضلة (تخزين) ------------------------------- */
function favList() { return store.get('fav', []); }
function isSaved(book, num) { return favList().some(f => f.book === book && f.num === num); }
function toggleSave(book, num) {
  const list = favList();
  const i = list.findIndex(f => f.book === book && f.num === num);
  if (i >= 0) { const [removed] = list.splice(i, 1); store.set('fav', list); return { saved: false, removed }; }
  list.unshift({ book, num, at: Date.now() });
  store.set('fav', list); return { saved: true };
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta);
    ta.select(); try { document.execCommand('copy'); } catch (e2) {} ta.remove(); return true;
  }
}
const takhrij = (id, n) => `${bookOf(id).name} — حديث ${ar(n)}`;
function bindActions(scope) {
  scope.querySelectorAll('[data-act]').forEach(btn => {
    if (btn._bound) return; btn._bound = true;
    btn.addEventListener('click', async () => {
      const act = btn.dataset.act, book = btn.dataset.book, num = +btn.dataset.num;
      if (act === 'copy') {
        await copyText(`${btn.dataset.text || ''}\n\n— ${takhrij(book, num)}\nرواق الحديث`);
        toast('تم النسخ');
      } else if (act === 'save') {
        const r = toggleSave(book, num);
        btn.classList.toggle('on', r.saved);
        btn.setAttribute('aria-pressed', r.saved ? 'true' : 'false');
        if (btn.classList.contains('fb')) btn.innerHTML = `${ICON.save} ${r.saved ? 'محفوظ' : 'حفظ'}`;
        toast(r.saved ? 'أُضيف إلى المفضلة' : 'أُزيل من المفضلة', r.saved ? null : { label: 'تراجع', run: () => { toggleSave(book, num); toast('تم التراجع'); route(); } });
      } else if (act === 'share') {
        const txt = `${btn.dataset.text || ''}\n\n— ${takhrij(book, num)}\nرواق الحديث`;
        if (navigator.share) { try { await navigator.share({ title: 'رواق الحديث', text: txt }); } catch (e2) {} }
        else { await copyText(txt); toast('تم النسخ للمشاركة'); }
      }
    });
  });
}

/* ------------------------------- صفحة الكتاب ------------------------------- */
async function chaptersOf(id, data) {
  try {
    const ch = await loadChapters();
    if (ch && ch[id] && ch[id].length) {
      return ch[id].map(([name, from, to], i) => ({ i, name, from, to, count: data.list.filter(h => h.n >= from && h.n <= to).length }));
    }
  } catch (e) {}
  if (data.list[0] && data.list[0].chap) {
    const map = new Map();
    for (const h of data.list) {
      const k = h.ch;
      if (!map.has(k)) map.set(k, { i: k, name: h.chap || 'باب ' + (k + 1), from: h.n, to: h.n, count: 0 });
      const c = map.get(k); c.to = h.n; c.count++;
    }
    return [...map.values()].sort((a, b) => a.i - b.i);
  }
  return [{ i: 0, name: 'الكتاب كاملًا', from: data.list[0]?.n || 1, to: data.list[data.list.length - 1]?.n || 0, count: data.list.length }];
}

async function viewBook(id, seg, cidx) {
  const b = bookOf(id);
  if (!b) return view404();
  setTitle(b.name);
  const counts = await loadCounts();
  const total = counts.books?.[b.id]?.with_text || '';
  mainEl.innerHTML = `
    <div class="crumb"><a href="#/">الرئيسية</a>${ICON.chev}<a href="#/library">المكتبة</a>${ICON.chev}<span>${esc(b.name)}</span></div>
    <div class="bookhero">
      ${cover(b, 84, 114)}
      <div style="flex:1;min-width:0">
        <h1>${esc(b.name)}</h1>
        <p class="small" style="margin:6px 0 0">${esc(b.author)} · ت ${ar(b.death)}هـ</p>
        <p class="small" style="margin:2px 0 0">${total ? ar(total) + ' حديثًا في المصدر' : ''}</p>
      </div>
    </div>
    <form class="searchbar" id="inBook" role="search" style="margin-bottom:var(--s3)">
      ${ICON.search}
      <input id="inBookQ" type="search" placeholder="ابحث داخل ${esc(b.name)}…" aria-label="بحث داخل الكتاب">
      <button class="go" type="submit">بحث</button>
    </form>
    <div class="filters">
      <input class="select" id="jumpNum" type="number" inputmode="numeric" min="1" placeholder="انتقل إلى رقم الحديث" style="flex:1;min-width:150px" aria-label="رقم الحديث">
      <button class="btn" id="jumpBtn" type="button">انتقال</button>
    </div>
    <div id="chapWrap">${skeleton(4)}</div>`;

  document.getElementById('inBook').addEventListener('submit', e => {
    e.preventDefault();
    const v = document.getElementById('inBookQ').value.trim();
    if (v) go('#/search?q=' + encodeURIComponent(v) + '&b=' + b.id);
  });
  const jump = () => { const n = +document.getElementById('jumpNum').value; if (n > 0) go('#/h/' + b.id + '/' + n); };
  document.getElementById('jumpBtn').addEventListener('click', jump);
  document.getElementById('jumpNum').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); jump(); } });

  try {
    const data = await loadBook(b.id);
    const chapters = await chaptersOf(b.id, data);
    const wrap = document.getElementById('chapWrap');
    if (seg === 'c' && cidx != null) {
      const ch = chapters.find(c => String(c.i) === String(cidx));
      if (!ch) { wrap.innerHTML = stateEmpty('الباب غير موجود', 'ارجع إلى فهرس الكتاب واختر بابًا آخر.'); return; }
      const list = data.list.filter(h => h.n >= ch.from && h.n <= ch.to);
      wrap.innerHTML = `
        <div class="crumb" style="position:static;margin-bottom:var(--s3)"><a href="#/book/${b.id}">${esc(b.name)}</a>${ICON.chev}<span>${esc(ch.name)}</span></div>
        <h2 style="margin-bottom:6px">${esc(ch.name)}</h2>
        <p class="small" style="margin-bottom:var(--s4)">${ar(list.length)} حديثًا · من ${ar(ch.from)} إلى ${ar(ch.to)}</p>
        <div class="list">
        ${list.slice(0, 40).map(h => `<a class="fiche tap result" href="#/h/${b.id}/${h.n}">
          <div class="r-top"><span class="pill gold">حديث ${ar(h.n)}</span>${h.g.length ? `<span class="pill ${gradeKind(h.g[0].grade) === 'ok' ? 'em' : gradeKind(h.g[0].grade) === 'bad' ? 'ruby' : 'gold'}">${esc(gradeAr(h.g[0].grade))}</span>` : ''}</div>
          <div class="r-txt">${esc(h.t.slice(0, 240))}</div>
        </a>`).join('')}
        </div>
        ${list.length > 40 ? `<p class="small" style="text-align:center;margin-top:var(--s4)">تُعرض أول ٤٠ من ${ar(list.length)} — استخدم البحث داخل الكتاب للوصول إلى الباقي.</p>` : ''}`;
      return;
    }
    wrap.innerHTML = `
      <h2 style="margin-bottom:6px">أبواب الكتاب</h2>
      <p class="small" style="margin-bottom:var(--s4)">${ar(chapters.length)} بابًا · مرقّمة بعدد أحاديث كل باب.</p>
      <ol class="chapters">
        ${chapters.map(c => `<li><a class="chapter" href="#/book/${b.id}/c/${c.i}">
          <span class="cnum">${ar(c.i + 1)}</span>
          <span class="cname">${esc(c.name)}</span>
          <span class="ccount">${ar(c.count)} حديثًا</span>
          ${ICON.chev}
        </a></li>`).join('')}
      </ol>`;
  } catch (e) {
    document.getElementById('chapWrap').innerHTML = stateError(e);
  }
}

/* ------------------------------- صفحة الحديث ------------------------------- */
function splitHadith(id, h) {
  const sp = cache.split && cache.split[id] && cache.split[id][h.i];
  if (!sp || sp <= 0 || sp >= h.t.length - 10) return { sanad: '', matn: h.t };
  return { sanad: h.t.slice(0, sp).trim(), matn: h.t.slice(sp).trim() };
}

async function viewHadith(id, num) {
  const b = bookOf(id);
  if (!b) return view404();
  const n = +num;
  setTitle('حديث ' + ar(n));
  mainEl.innerHTML = skeleton(3);
  const [data] = await Promise.all([loadBook(b.id), loadSplit().catch(() => null)]);
  const h = data.byNum.get(n);
  if (!h) {
    mainEl.innerHTML = `<div class="crumb"><a href="#/">الرئيسية</a>${ICON.chev}<a href="#/book/${b.id}">${esc(b.name)}</a></div>
      ${stateEmpty('لا يوجد حديث بهذا الرقم', 'ترقيم هذا الكتاب في المصدر لا يشمل الرقم المطلوب.', `<a class="btn primary" href="#/book/${b.id}">فهرس ${esc(b.name)}</a>`)}`;
    return;
  }
  const idx = h.i;
  const prev = data.list[idx - 1], next = data.list[idx + 1];
  const chapters = await chaptersOf(b.id, data).catch(() => []);
  const ch = chapters.find(c => n >= c.from && n <= c.to);
  const { sanad, matn } = splitHadith(b.id, h);
  const sharh = await sharhOf(b.id, n).catch(() => null);
  const saved = isSaved(b.id, n);
  const same = data.list.filter(x => ch && x.n >= ch.from && x.n <= ch.to && x.n !== n).slice(0, 4);

  mainEl.innerHTML = `
  <div class="crumb">
    <a href="#/">الرئيسية</a>${ICON.chev}
    <a href="#/book/${b.id}">${esc(b.name)}</a>
    ${ch ? ICON.chev + `<a href="#/book/${b.id}/c/${ch.i}">${esc(ch.name)}</a>` : ''}
  </div>

  <div class="hadith-meta">
    <span class="num-seal" aria-label="رقم الحديث ${ar(n)}">${STAR8}<span>${ar(n)}</span></span>
    <div style="flex:1;min-width:0">
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <span class="pill">${esc(b.name)}</span>
        ${h.g.length ? h.g.slice(0, 2).map(g => `<span class="pill ${gradeKind(g.grade) === 'ok' ? 'em' : gradeKind(g.grade) === 'bad' ? 'ruby' : 'gold'}">${esc(gradeAr(g.grade))}</span>`).join('') : `<span class="pill">بلا حكم في المصدر</span>`}
      </div>
      ${h.g.length ? `<p class="small" style="margin:6px 0 0">${esc([...new Set(h.g.map(g => g.scholar).filter(Boolean))].join(' · '))}</p>` : ''}
    </div>
  </div>

  <article class="fiche paper reader">
    ${CORNER}
    ${sanad ? `<p class="isnad">${esc(sanad)}</p>` : ''}
    <p class="matn" id="matnText">${esc(matn)}</p>
  </article>

  ${sharh ? `<details class="sharh">
      <summary>الشرح ${ICON.chevD}</summary>
      <div class="body">${esc(sharh.text)}${sharh.src ? `<p class="small" style="margin-top:12px">المصدر: ${esc(sharh.src)}</p>` : ''}</div>
    </details>`
    : `<p class="small" style="margin:var(--s4) 0">لا يوجد شرح متاح لهذا الحديث في هذه النسخة.</p>`}

  <div class="nav-pair">
    ${prev ? `<a class="nav-btn" href="#/h/${b.id}/${prev.n}"><span>السابق</span><b>حديث ${ar(prev.n)}</b></a>` : `<span class="nav-btn" disabled><span>السابق</span><b>—</b></span>`}
    ${next ? `<a class="nav-btn" href="#/h/${b.id}/${next.n}"><span>التالي</span><b>حديث ${ar(next.n)}</b></a>` : `<span class="nav-btn" disabled><span>التالي</span><b>—</b></span>`}
  </div>

  ${same.length ? `<div class="sec-head"><h2>من نفس الباب</h2><span class="sub">${esc(ch ? ch.name : '')}</span></div>
    <div class="list">${same.map(x => `<a class="fiche tap result" href="#/h/${b.id}/${x.n}">
      <div class="r-top"><span class="pill gold">حديث ${ar(x.n)}</span></div>
      <div class="r-txt">${esc(x.t.slice(0, 200))}</div>
    </a>`).join('')}</div>` : ''}

  <div class="floatbar" id="floatbar" role="toolbar" aria-label="أدوات الحديث">
    <button class="fb ${saved ? 'on' : ''}" data-act="save" data-book="${b.id}" data-num="${n}" aria-pressed="${saved}">${ICON.save} ${saved ? 'محفوظ' : 'حفظ'}</button>
    <span class="sep" aria-hidden="true"></span>
    <button class="fb" data-act="copy" data-book="${b.id}" data-num="${n}" data-text="${esc(h.t)}">${ICON.copy} نسخ</button>
    <button class="fb" data-act="share" data-book="${b.id}" data-num="${n}" data-text="${esc(h.t)}">${ICON.share} مشاركة</button>
    <span class="sep" aria-hidden="true"></span>
    <button class="fb" id="fontBtn" aria-pressed="false">${ICON.font} أ+</button>
    <button class="fb" id="tashBtn" aria-pressed="true">${ICON.tash} تشكيل</button>
  </div>`;

  bindActions(mainEl);
  const fb = document.getElementById('floatbar');
  const showBar = () => fb.classList.toggle('show', window.scrollY > 220);
  showBar();
  window.addEventListener('scroll', showBar, { passive: true });

  const sizes = ['', 'big', 'small'];
  let si = 0;
  document.getElementById('fontBtn').addEventListener('click', e => {
    si = (si + 1) % 3;
    const m = document.getElementById('matnText');
    m.classList.remove('big', 'small'); if (sizes[si]) m.classList.add(sizes[si]);
    e.currentTarget.setAttribute('aria-pressed', si ? 'true' : 'false');
  });
  let tash = true;
  document.getElementById('tashBtn').addEventListener('click', e => {
    tash = !tash;
    e.currentTarget.setAttribute('aria-pressed', tash ? 'true' : 'false');
    const strip = s => s.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
    document.getElementById('matnText').textContent = tash ? matn : strip(matn);
    const s = document.querySelector('.isnad');
    if (s) s.textContent = tash ? sanad : strip(sanad);
  });

  store.set('lastRead', { book: b.id, num: n, at: Date.now() });
  const read = store.get('read', {}); if (!read[b.id] || read[b.id] < n) { read[b.id] = n; store.set('read', read); }

  let tx = 0, ty = 0;
  mainEl.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  mainEl.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 60) return;
    if (dx < 0 && next) go('#/h/' + b.id + '/' + next.n);
    else if (dx > 0 && prev) go('#/h/' + b.id + '/' + prev.n);
  }, { passive: true });
}

/* ------------------------------- البحث ------------------------------- */
const RECENT = 'recent';
function pushRecent(q) {
  if (!q) return;
  const list = store.get(RECENT, []).filter(x => x !== q);
  list.unshift(q); store.set(RECENT, list.slice(0, 8));
}
function gradeFilter(list, g) { return g ? list.filter(h => h.g.some(x => gradeKind(x.grade) === g)) : list; }

async function viewSearch(params) {
  const query = (params.get('q') || '').trim();
  const bSel = params.get('b') || 'all';
  const gSel = params.get('g') || '';
  setTitle(query ? 'بحث: ' + query : 'البحث');
  mainEl.innerHTML = `
    <form class="searchbar" id="sForm" role="search">
      ${ICON.search}
      <input id="sQ" type="search" value="${esc(query)}" placeholder="ابحث في الحديث…" aria-label="بحث" enterkeyhint="search">
      <button class="go" type="submit">بحث</button>
    </form>
    <div class="filters">
      <select class="select" id="sBook" aria-label="الكتاب">
        <option value="all" ${bSel === 'all' ? 'selected' : ''}>كل الكتب</option>
        ${BOOKS.map(b => `<option value="${b.id}" ${bSel === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
      </select>
      <button class="chip ${gSel === '' ? 'on' : ''}" data-g="">الكل</button>
      <button class="chip ${gSel === 'ok' ? 'on' : ''}" data-g="ok">صحيح</button>
      <button class="chip ${gSel === 'warn' ? 'on' : ''}" data-g="warn">حسن</button>
      <button class="chip ${gSel === 'bad' ? 'on' : ''}" data-g="bad">ضعيف</button>
    </div>
    <div id="recentWrap"></div>
    <div id="results" aria-live="polite"></div>`;

  document.getElementById('sForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = document.getElementById('sQ').value.trim();
    go('#/search?q=' + encodeURIComponent(v) + (bSel !== 'all' ? '&b=' + bSel : '') + (gSel ? '&g=' + gSel : ''));
  });
  document.getElementById('sBook').addEventListener('change', e => {
    go('#/search?q=' + encodeURIComponent(query) + (e.target.value !== 'all' ? '&b=' + e.target.value : '') + (gSel ? '&g=' + gSel : ''));
  });
  mainEl.querySelectorAll('[data-g]').forEach(btn => btn.addEventListener('click', () => {
    go('#/search?q=' + encodeURIComponent(query) + (bSel !== 'all' ? '&b=' + bSel : '') + (btn.dataset.g ? '&g=' + btn.dataset.g : ''));
  }));

  const recent = store.get(RECENT, []);
  if (!query) {
    document.getElementById('recentWrap').innerHTML = recent.length ? `
      <div class="sec-head"><h2>آخر عمليات البحث</h2></div>
      <div class="sugg" style="flex-wrap:wrap">${recent.map(r => `<button class="chip" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>` : '';
    document.getElementById('recentWrap').querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => go('#/search?q=' + encodeURIComponent(b.dataset.r))));
    document.getElementById('results').innerHTML = stateEmpty('ابحث في ٦٧٢٨٤ حديثًا', 'اكتب كلمة أو جملة، أو اختر موضوعًا من صفحة الموضوعات.');
    return;
  }

  pushRecent(query);
  const out = document.getElementById('results');
  out.innerHTML = `<p class="small" id="sProg">جارٍ البحث…</p>${skeleton(3)}`;
  const terms = query.split(/\s+/).filter(Boolean);
  const nq = norm(query);
  const books = bSel === 'all' ? BOOKS.map(b => b.id) : [bSel];
  let results = [], done = 0, found = 0;

  const paint = () => {
    if (!results.length && done === books.length) {
      out.innerHTML = stateEmpty('لا نتائج لهذا البحث', `لم نجد «${query}» في ${bSel === 'all' ? 'الكتب المختارة' : bookOf(bSel).name}. جرّب كلمة أقصر أو بلا تشكيل.`,
        `<button class="btn primary" onclick="go('#/search?q=${encodeURIComponent(query)}&b=all')">ابحث في كل الكتب</button>`);
      return;
    }
    out.innerHTML = `<p class="small" id="sProg" style="margin:0 0 var(--s4)">تم البحث في ${ar(done)} من ${ar(books.length)} كتب · ${ar(found)} نتيجة${found > 40 ? ' (تُعرض أول ٤٠)' : ''}</p>
      <div class="list">${results.slice(0, 40).map(r => {
        const b = bookOf(r.book);
        return `<a class="fiche tap result" href="#/h/${r.book}/${r.num}">
          <div class="r-top">
            <span class="pill gold">${esc(b.name)}</span>
            <span class="pill">حديث ${ar(r.num)}</span>
            ${r.grade ? `<span class="pill ${gradeKind(r.grade) === 'ok' ? 'em' : gradeKind(r.grade) === 'bad' ? 'ruby' : 'gold'}">${esc(gradeAr(r.grade))}</span>` : ''}
          </div>
          <div class="r-txt">${highlight(snippet(r.text, terms, 50, 220), terms)}</div>
        </a>`;
      }).join('')}</div>`;
  };

  for (const id of books) {
    try {
      const data = await loadBook(id);
      for (const h of gradeFilter(data.list, gSel)) {
        const nh = h.norm || (h.norm = norm(h.t));
        let sc = 0;
        if (nq && nh.includes(nq)) sc = 3;
        else if (terms.length) {
          let hit = 0; for (const t of terms) if (nh.includes(norm(t))) hit++;
          sc = hit === terms.length ? 2 : (hit ? 1 : 0);
        }
        if (sc) { results.push({ book: id, num: h.n, text: h.t, grade: h.g[0] ? h.g[0].grade : '', score: sc }); found++; }
      }
      results.sort((a, b) => b.score - a.score);
      results = results.slice(0, 240);
    } catch (e) {
      if (books.length === 1) { out.innerHTML = stateError(e); return; }
    }
    done++; paint();
  }
  paint();
}

/* ------------------------------- الموضوعات ------------------------------- */
async function viewTopics() {
  setTitle('الموضوعات');
  mainEl.innerHTML = `<h1 style="margin-bottom:6px">الموضوعات</h1>
    <p class="lead" style="margin-bottom:var(--s4)">${ar(TOPICS.length)} موضوعًا بأعداد الأحاديث المطابقة في الكتب التسعة.</p>
    <div class="topic-grid">${TOPICS.map((t, i) => topicCard(i)).join('')}</div>`;
}
async function viewTopic(i) {
  const t = TOPICS[i]; if (!t) return view404();
  setTitle(t[0]);
  const cnt = cache.topics?.[i];
  mainEl.innerHTML = `
    <div class="crumb"><a href="#/topics">الموضوعات</a>${ICON.chev}<span>${esc(t[0])}</span></div>
    <div class="hadith-meta">
      <span class="num-seal">${STAR8}<span style="font-size:0">•</span></span>
      <div><h1 style="font-size:var(--t-24)">${esc(t[0])}</h1>
      <p class="small" style="margin:2px 0 0">${cnt ? ar(cnt) + ' حديثًا مطابقًا في الكتب التسعة' : ''}</p></div>
    </div>
    <div class="filters">${t[1].map(k => `<span class="pill">${esc(k)}</span>`).join('')}</div>
    <a class="btn primary wide" href="#/search?q=${encodeURIComponent(t[1][0])}">${ICON.search} ابحث عن «${esc(t[1][0])}» في كل الكتب</a>
    <div class="sec-head"><h2>نماذج من الأحاديث</h2><span class="sub">من صحيح البخاري</span></div>
    <div id="topicList" class="list">${skeleton(3)}</div>`;
  try {
    const data = await loadBook('bukhari');
    const keys = t[1].map(norm);
    const hits = [];
    for (const h of data.list) {
      const nh = h.norm || (h.norm = norm(h.t));
      if (keys.some(k => nh.includes(k))) { hits.push(h); if (hits.length >= 8) break; }
    }
    document.getElementById('topicList').innerHTML = hits.length ? hits.map(h => `
      <a class="fiche tap result" href="#/h/bukhari/${h.n}">
        <div class="r-top"><span class="pill gold">صحيح البخاري</span><span class="pill">حديث ${ar(h.n)}</span></div>
        <div class="r-txt">${esc(snippet(h.t, keys, 40, 220))}</div>
      </a>`).join('')
      : stateEmpty('لا نماذج في البخاري', 'هذا الموضوع لا يظهر في الكتاب المحمّل — استخدم زر البحث للوصول إلى الكتب كلها.');
  } catch (e) { document.getElementById('topicList').innerHTML = stateError(e); }
}

/* ------------------------------- المفضلة ------------------------------- */
async function viewFavorites() {
  setTitle('المفضلة');
  const list = favList();
  if (!list.length) {
    mainEl.innerHTML = `<h1 style="margin-bottom:var(--s4)">المفضلة</h1>
      ${stateEmpty('لا محفوظات بعد', 'اضغط «حفظ» في أي حديث ليظهر هنا، ويبقى محفوظًا في متصفحك.', `<a class="btn primary" href="#/">اذهب إلى الرئيسية</a>`)}`;
    return;
  }
  const sort = store.get('favSort', 'new');
  const books = [...new Set(list.map(f => f.book))];
  const tab = store.get('favTab', 'all');
  let items = tab === 'all' ? list.slice() : list.filter(f => f.book === tab);
  if (sort === 'new') items.sort((a, b) => b.at - a.at);
  else items.sort((a, b) => bookOf(a.book).name.localeCompare(bookOf(b.book).name, 'ar') || a.num - b.num);
  mainEl.innerHTML = `<h1 style="margin-bottom:var(--s4)">المفضلة <span class="small">(${ar(list.length)})</span></h1>
    <div class="tabs">
      <button class="chip ${tab === 'all' ? 'on' : ''}" data-tab="all">الكل</button>
      ${books.map(b => `<button class="chip ${tab === b ? 'on' : ''}" data-tab="${b}">${esc(bookOf(b).name)}</button>`).join('')}
      <button class="chip" id="sortBtn">${sort === 'new' ? 'الأحدث أولًا' : 'حسب الكتاب'}</button>
    </div>
    <div class="list" id="favList"></div>`;
  document.getElementById('favList').innerHTML = items.map(f => {
    const b = bookOf(f.book);
    return `<div class="row">
      <div style="flex:1;min-width:0">
        <a href="#/h/${f.book}/${f.num}" style="color:inherit;text-decoration:none">
          <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px"><span class="pill gold">${esc(b.name)}</span><span class="pill">حديث ${ar(f.num)}</span></div>
          <span class="small">اضغط لفتح الحديث</span>
        </a>
      </div>
      <button class="iconbtn trash" data-del="${f.book}:${f.num}" aria-label="حذف من المفضلة">${ICON.trash}</button>
    </div>`;
  }).join('');
  document.getElementById('favList').querySelectorAll('[data-del]').forEach(btn => btn.addEventListener('click', () => {
    const [bk, nm] = btn.dataset.del.split(':');
    toggleSave(bk, +nm);
    toast('أُزيل من المفضلة', { label: 'تراجع', run: () => { toggleSave(bk, +nm); viewFavorites(); } });
    viewFavorites();
  }));
  mainEl.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { store.set('favTab', b.dataset.tab); viewFavorites(); }));
  document.getElementById('sortBtn').addEventListener('click', () => { store.set('favSort', sort === 'new' ? 'book' : 'new'); viewFavorites(); });
}

/* ------------------------------- الإشعارات ------------------------------- */
function notifications() {
  const read = store.get('notifRead', []);
  const t = todayCairo();
  const days = ((cache.daily && cache.daily.days) || []).filter(d => d.d <= t);
  return days.slice(-12).reverse().map(d => ({ id: d.d, date: d.d, text: d.t, book: d.b, num: d.n, read: read.includes(d.d) }));
}
async function viewNotifications() {
  setTitle('الإشعارات');
  await loadDaily().catch(() => null);
  const items = notifications();
  mainEl.innerHTML = `<h1 style="margin-bottom:var(--s4)">الإشعارات</h1>
    <div class="filters"><button class="chip" id="readAll">${ICON.check} تعليم الكل كمقروء</button></div>
    <div class="list">${items.map(n => {
      const b = BOOKS.find(x => x.name === n.book) || BOOKS[0];
      return `<a class="row ${n.read ? '' : 'unread'}" href="#/h/${b.id}/${n.num}" style="text-decoration:none;color:inherit">
        ${n.read ? '' : '<span class="dot" aria-label="غير مقروء"></span>'}
        <span style="flex:1;min-width:0">
          <b style="font-size:var(--t-15)">حديث اليوم · ${esc(arDate(n.date))}</b>
          <span class="small" style="display:block;margin-top:2px">${esc(n.book)} — حديث ${ar(n.num)}</span>
          <span style="display:block;font-family:'Amiri',serif;font-size:19px;line-height:1.9;margin-top:6px">${esc(n.text.slice(0, 150))}…</span>
        </span>
      </a>`;
    }).join('')}</div>`;
  document.getElementById('readAll').addEventListener('click', () => {
    store.set('notifRead', items.map(n => n.id)); viewNotifications(); setUnreadDot(); toast('تم تعليم الكل كمقروء');
  });
  const r = store.get('notifRead', []);
  items.forEach(n => { if (!r.includes(n.id)) r.push(n.id); });
  store.set('notifRead', r);
}

/* ------------------------------- القدسي ------------------------------- */
async function viewQudsi() {
  setTitle('الأحاديث القدسية');
  mainEl.innerHTML = `<h1 style="margin-bottom:6px">الأحاديث القدسية</h1>
    <p class="lead" style="margin-bottom:var(--s4)">من نسخة المصدر نفسها المستخدمة في الموقع.</p>
    <div id="qList">${skeleton(4)}</div>`;
  try {
    const url = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@df57907be35291c91ad6a6691180e22ca9920784/editions/ara-qudsi.min.json';
    const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const list = (j.hadiths || []).slice(0, 40);
    document.getElementById('qList').innerHTML = list.length ? `<div class="list">${list.map(h => `
      <div class="fiche paper">
        <div class="r-top" style="display:flex;gap:6px;margin-bottom:10px"><span class="pill gold">حديث قدسي</span><span class="pill">${ar(h.hadithnumber)}</span></div>
        <p class="matn" style="font-size:19px;line-height:2">${esc(h.text)}</p>
      </div>`).join('')}</div>` : stateEmpty('لا بيانات', 'لم تُرجع النسخة أحاديث.');
  } catch (e) { document.getElementById('qList').innerHTML = stateError(e); }
}

/* ------------------------------- صفحات ثابتة ------------------------------- */
function viewPrivacy() {
  setTitle('الخصوصية');
  mainEl.innerHTML = `<h1 style="margin-bottom:var(--s4)">الخصوصية</h1>
  <div class="prose">
    <p>هذه معاينة تصميم. لا حساب ولا تسجيل، ولا تُرسل بياناتك إلى أي جهة من هذه الصفحة.</p>
    <h2>ما يُحفظ في متصفحك</h2>
    <ul><li>المفضلة وما حفظته من أحاديث.</li><li>آخر موضع قراءة وآخر عمليات البحث.</li><li>الوضع الليلي/النهاري وحجم الخط.</li></ul>
    <p>كل ذلك في ذاكرة المتصفح المحلية فقط، ويُمسح بمسح بيانات الموقع.</p>
    <h2>البيانات</h2>
    <p>نصوص الأحاديث والأحكام تُجلب من ملفات الموقع نفسها وتُعرض كما هي بلا تغيير حرف.</p>
  </div>`;
}
function view404() {
  setTitle('صفحة غير موجودة');
  mainEl.innerHTML = `<div style="padding-top:var(--s6)"><div class="state">
    <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="38"/><path d="M46 46l28 28M74 46 46 74"/></svg>
    <h3>الصفحة غير موجودة</h3><p>الرابط الذي فتحته لا يقابل صفحة في هذا الموقع.</p>
    <a class="btn primary" href="#/">${ICON.back} رجوع إلى الرئيسية</a>
  </div></div>`;
}

/* ------------------------------- نظام التصميم ------------------------------- */
const TOKENS = [
  ['--bg', '#F8F5EE', '#0B1220', 'خلفية الصفحة (رقّ/عاجي · ليل بحري)'],
  ['--surface', '#FFFFFF', '#131C2E', 'سطح البطاقة (فيشة)'],
  ['--raised', '#FFFFFF', '#1A2438', 'سطح مرتفع (شريط عائم، توست)'],
  ['--text', '#1D2321', '#F3F1EA', 'حبر النص الأساسي'],
  ['--muted', '#5F6F68', '#8B97AB', 'نص ثانوي (بيانات وصفية)'],
  ['--emerald', '#123C2E', '#2E7F63', 'أخضر الغابة: الهوية، الأزرار الأساسية، الصحيح'],
  ['--gold', '#C5A059', '#D4AF6A', 'ذهبي عتيق: الزخرفة والحدود والتمييز'],
  ['--gold-ink', '#8A6A2C', '#D4AF6A', 'ذهبي للنص (تباين كافٍ)'],
  ['--ruby', '#8E2C3B', '#E58A96', 'ياقوتي: الضعيف والحذف'],
  ['--sapphire', '#1F4E8C', '#86B4F0', 'أزرق: الروابط'],
  ['--border / --line', '#E7E0D2 · rgba(29,35,33,.09)', '#22304A · rgba(243,241,234,.09)', 'الحدود والخطوط الشعرية'],
  ['--gold-line', 'rgba(197,160,89,.42)', 'rgba(212,175,106,.38)', 'شعرية ذهبية'],
  ['--shadow-1/2/3', 'طبقات ناعمة + حدّ حاد', 'نفس البنية بظل أعمق', 'ظل بيئي + ظل قريب'],
  ['--shadow-gold', 'حلقة ذهبية + توهّج', 'نفسها', 'حالة التركيز/التنشيط']
];
const TYPE_SCALE = [
  ['38px', 'Reem Kufi 600', 'عنوان رئيسي في الصفحات التسويقية'],
  ['30px', 'Reem Kufi 600', 'H1 في الصفحات'],
  ['24px', 'Reem Kufi 600 / Amiri 400', 'H2 · متن الحديث'],
  ['20px', 'Reem Kufi 600 / Amiri 400', 'H3 · عنوان القسم'],
  ['17px', 'Cairo 500', 'سند الحديث · نص بارز'],
  ['15px', 'Cairo 400/500', 'نص الواجهة الأساسي'],
  ['13px', 'Cairo 400', 'بيانات وصفية · أزرار صغيرة'],
  ['12px', 'Cairo 600', 'شارات · تسميات · عدّادات']
];
const WIRE_HOME = `┌──────────────────────────────────────────┐
│ ● رواق الحديث      🔍  🔖  🔔  ☾          │ topbar (sticky, frosted)
├──────────────────────────────────────────┤
│            موسوعة الحديث الشريف           │ kicker 12px gold
│               رواق الحديث                │ H1 30px Reem Kufi
│                 ─ ✦ ─                    │ ornamental divider
│        ٩ كتب · ٦٧٢٨٤ حديثًا · بحث        │ sub 13px muted
│  ┌────────────────────────────────────┐  │
│  │ 🔍  ابحث في الحديث…        [ بحث ] │  │ searchbar (pill, focus ring)
│  └────────────────────────────────────┘  │
│  (الصلاة) (الصبر) (بر الوالدين) (النية)  │ suggestion chips
│                                          │
│  ╭─────────────── فيشة ───────────────╮  │
│  │ ❝        [حديث اليوم][البخاري][٩]  │  │ hero fiche: quote + pills
│  │                                    │  │
│  │        مَن يَحْرِمِ الرِّفقَ…        │  │ matn 24px Amiri
│  │                                    │  │
│  │   [حفظ]      [نسخ]     [مشاركة]    │  │ action footer (3 أزرار)
│  │            اقرأ الحديث كاملًا ›     │  │
│  ╰────────────────────────────────────╯  │
│                                          │
│  تصفّح                                   │ section head
│  ┌────────┐┌────────┐┌────────┐┌──────┐ │
│  │ 📚 الكتب││🔍 البحث││▦ موضوعات││♡ مفضلة│ │ 4 mini-cards (tactile)
│  └────────┘└────────┘└────────┘└──────┘ │
│                                          │
│  المكتبة                        الكل ›   │
│  ┌────────────────────────────────────┐  │
│  │ ▮▮ غلاف  صحيح البخاري     ٧٥٨٠ ›   │  │ bookcard (mini cover + count)
│  └────────────────────────────────────┘  │
├──────────────────────────────────────────┤
│      ⌂ الرئيسية  ▤ الكتب  ▦ الموضوعات  ♡ │ dock (floating pill)
└──────────────────────────────────────────┘`;
const WIRE_LIB = `┌──────────────────────────────────────────┐
│ المكتبة                                  │
│ ٩ كتب · ٦٧٢٥٤ حديثًا                     │
│ (عدد الأحاديث) (الترتيب) (الأئمة)        │ filter/sort chips
│ ┌──────────────────────────────────────┐ │
│ │ ▮▮  صحيح مسلم                ٧٣٦٠  › │ │
│ │     مسلم بن الحجاج · ت ٢٦١هـ          │ │
│ │     ▬▬▬▬▬▬▬▭▭▭▭▭ (تقدّم القراءة)      │ │
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ ▮▮  صحيح البخاري             ٧٥٨٠  › │ │
│ └──────────────────────────────────────┘ │
└──────────────────────────────────────────┘`;
const WIRE_READ = `┌──────────────────────────────────────────┐
│ الرئيسية ‹ صحيح البخاري ‹ كتاب الإيمان   │ sticky breadcrumb
├──────────────────────────────────────────┤
│ ✦٧    [صحيح البخاري] [صحيح]              │ number seal + metadata pills
│                                          │
│ ╭──────────── فيشة ورقية ──────────────╮ │
│ │ حدّثنا عبد الله بن محمد… (سند مموّه) │ │ isnad 17px muted
│ │                                      │ │
│ │   الإيمان بضع وستون شعبة…            │ │ matn 24px Amiri
│ ╰──────────────────────────────────────╯ │
│ ▸ الشرح                                  │ collapsible
│ [السابق]            [التالي]             │ prev/next
│                                          │
│   ( ح��ظ | نسخ | مشاركة | أ+ | تشكيل )   │ floating action bar
└──────────────────────────────────────────┘`;
const WIRE_SEARCH = `┌──────────────────────────────────────────┐
│ 🔍  الصلاة                        [ بحث ]│ prominent searchbar
│ [كل الكتب ▾] (الكل) (صحيح) (حسن) (ضعيف) │ filters
│ ٣٠١٧ نتيجة · ٩ كتب                       │ count line
│ ╭──────────────────────────────────────╮ │
│ │ [صحيح البخاري] [حديث ٤٧٦]            │ │ source pills
│ │ … وأقيموا الصلاة وآتوا الزكاة …       │ │ snippet, gold mark
│ ╰──────────────────────────────────────╯ │
└──────────────────────────────────────────┘`;
const INTERACTIONS = [
  ['تحويم البطاقة', 'رفع ٢px + ظل أعمق + حدّ ذهبي', '180–240ms ease-out'],
  ['ضغط', 'تصغير ٠.٩٨', '150ms'],
  ['حفظ', 'الأيقونة تُملأ ذهبيًا بنبضة واحدة + توست بتراجع', '240ms'],
  ['نسخ', 'توست «تم النسخ» ٢.٤ ثانية', '180ms'],
  ['تركيز الحقل', 'حلقة ذهبية + توهّج حول حقل البحث', '240ms'],
  ['الشريط العائم', 'يظهر بعد ٢٢٠px تمرير', '240ms'],
  ['الشرح', 'فتح بانسياب (opacity + translate)', '240ms'],
  ['التبويب النشط', 'خط ذهبي صغير ينمو من المنتصف', '240ms'],
  ['التمرير الأفقي', 'السحب على صفحة الحديث = السابق/التالي', 'لمس'],
  ['تقليل الحركة', 'prefers-reduced-motion يوقف كل الانتقالات', '—']
];
const STATES = [
  ['تحميل', 'هياكل عظمية (shimmer) بنفس شكل البطاقة النهائية'],
  ['فارغ', 'رسمة SVG ذهبية + جملة مفيدة + زر إجراء'],
  ['خطأ', 'رسمة تنبيه + سبب الخطأ + «حاول مرة أخرى»'],
  ['لا نتائج', 'جملة تشرح أين بحثنا + زر «ابحث في كل الكتب»'],
  ['غير موجود', 'صفحة ٤٠٤ بنفس النظام + زر رجوع'],
  ['نجاح', 'توست عائم بحدّ ذهبي وإجراء تراجع عند الحذف']
];
function viewSystem() {
  setTitle('نظام التصميم');
  mainEl.innerHTML = `
  <h1 style="margin-bottom:6px">نظام التصميم</h1>
  <p class="lead">التوكنز والمقاسات والبنية البصرية لتصميم ٥ — نفس القيم المستخدمة في كل شاشة.</p>
  ${ORN}
  <h2>١. الألوان</h2>
  <div style="overflow-x:auto"><table class="tbl">
    <thead><tr><th>المتغير</th><th>نهاري</th><th>ليلي</th><th>الاستخدام</th></tr></thead>
    <tbody>${TOKENS.map(([k, l, d, u]) => `<tr><td dir="ltr" style="text-align:start;font-family:monospace;font-size:12px">${esc(k)}</td>
      <td dir="ltr" style="text-align:start"><span style="display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid var(--line-strong);background:${l.startsWith('#') ? l : 'transparent'};vertical-align:middle"></span> ${esc(l)}</td>
      <td dir="ltr" style="text-align:start"><span style="display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid var(--line-strong);background:${d.startsWith('#') ? d : 'transparent'};vertical-align:middle"></span> ${esc(d)}</td>
      <td>${esc(u)}</td></tr>`).join('')}</tbody></table></div>

  <h2 style="margin-top:var(--s6)">٢. الطباعة</h2>
  <div style="overflow-x:auto"><table class="tbl">
    <thead><tr><th>المقاس</th><th>الخط</th><th>الاستخدام</th></tr></thead>
    <tbody>${TYPE_SCALE.map(([s, f, u]) => `<tr><td dir="ltr" style="text-align:start">${s}</td><td>${esc(f)}</td><td>${esc(u)}</td></tr>`).join('')}</tbody></table></div>
  <p class="small" style="margin-top:10px">المتن والسند بخط Amiri (نسخ)، والواجهة Cairo، والعناوين Reem Kufi. أرقام العدّادات بأرقام هندية وtabular.</p>

  <h2 style="margin-top:var(--s6)">٣. المسافات والزوايا والظلال</h2>
  <div style="overflow-x:auto"><table class="tbl">
    <thead><tr><th>الرمز</th><th>القيمة</th><th>الاستخدام</th></tr></thead>
    <tbody>
      <tr><td dir="ltr">--s1…--s7</td><td dir="ltr">4 · 8 · 12 · 16 · 24 · 32 · 48</td><td>مقياس المسافات</td></tr>
      <tr><td dir="ltr">--r-fiche</td><td dir="ltr">18px</td><td>زاوية الفيشة</td></tr>
      <tr><td dir="ltr">--r-inner</td><td dir="ltr">12px</td><td>زاوية عنصر داخلي</td></tr>
      <tr><td dir="ltr">--r-pill</td><td dir="ltr">999px</td><td>شارات · حقل البحث · الشريط العائم</td></tr>
      <tr><td dir="ltr">--shadow-1/2/3</td><td dir="ltr">حدّ حاد + ظل بيئي متعدد الطبقات</td><td>ارتفاع البطاقة</td></tr>
      <tr><td dir="ltr">--shadow-gold</td><td dir="ltr">0 0 0 1px gold-line + glow</td><td>التركيز والتنشيط</td></tr>
    </tbody></table></div>

  <h2 style="margin-top:var(--s6)">٤. بنية الشاشات</h2>
  <p class="small">الرئيسية</p><pre class="wire">${esc(WIRE_HOME)}</pre>
  <p class="small">المكتبة</p><pre class="wire">${esc(WIRE_LIB)}</pre>
  <p class="small">قارئ الحديث</p><pre class="wire">${esc(WIRE_READ)}</pre>
  <p class="small">نتائج البحث</p><pre class="wire">${esc(WIRE_SEARCH)}</pre>

  <h2 style="margin-top:var(--s6)">٥. التفاعلات</h2>
  <div style="overflow-x:auto"><table class="tbl">
    <thead><tr><th>التفاعل</th><th>السلوك</th><th>المدة</th></tr></thead>
    <tbody>${INTERACTIONS.map(([a, b, c]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td><td dir="ltr" style="text-align:start">${esc(c)}</td></tr>`).join('')}</tbody></table></div>

  <h2 style="margin-top:var(--s6)">٦. الحالات</h2>
  <div style="overflow-x:auto"><table class="tbl">
    <thead><tr><th>الحالة</th><th>الشكل</th></tr></thead>
    <tbody>${STATES.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div>
  ${ORN}
  <p class="small" style="text-align:center"><a href="#/">رجوع إلى الرئيسية</a> · <a href="#/report">تقرير مطابقة البريف</a></p>`;
}

/* ------------------------------- تقرير ------------------------------- */
const REPORT = [
  ['الهوية البصرية', 'رقّ عاجي + أخضر غابة + ذهبي عتيق، زخارف نجمة ثمانية بشفافية منخفضة، خطوط شعرية', 1],
  ['نظام الفيشة', 'كل وحدة داخل بطاقة بزاوية ١٨px، ظل متعدد الطبقات، حدّ شعري، شريط ذهبي أعلى البطاقة وزخرفة زاوية', 1],
  ['الرئيسية', 'ماستهد تحريري + فاصل زخرفي + بحث + اقتراحات + فيشة حديث اليوم (علامة اقتباس، شارات، متن، ٣ أزرار) + شبكة ٤ بطاقات + معاينة المكتبة + موضوعات', 1],
  ['المكتبة', 'بطاقات كتب بغلاف مصغّر ونبض عدد وشارة عدد وشريط تقدّم، مع شرائح فرز (عدد الأحاديث · الترتيب · الأئمة)', 1],
  ['البحث', 'حقل بارز بحلقة تركيز ذهبية، شرائح كتاب ودرجة، بطاقات نتائج بشارات مصدر وسطر عدد وتمييز ذهبي', 1],
  ['قارئ الحديث', 'مسار ثابت، شارات بيانات، ختم رقم، فيشة ورقية للقراءة، شريط أدوات عائم (حفظ · نسخ · مشاركة · أ+ · تشكيل)، شرح قابل للطي، سابق/تالي', 1],
  ['التنقل', 'شريط علوي (بحث · محفوظات · إشعارات · وضع) وشريط سفلي عائم بخمس؟ أربع تبويبات ومؤشر ذهبي', 1],
  ['RTL', 'اتجاه كامل من اليمين، chevron لليسار للانتقال للأعمق', 1],
  ['التباين', 'نص أساسي وثانوي فوق ٤.٥:١ في الوضعين', 1],
  ['الاستجابة', 'عمود قراءة ٧٢٠px، شبكات ١/٢/٤ أعمدة حسب العرض، بلا تمرير أفقي', 1],
  ['الحالات', 'تحميل · فارغ · خطأ · لا نتائج · ٤٠٤ · توست', 1],
  ['المنسوخ والضعيف', 'لا بيانات لهما في الموقع', 0]
];
function viewReport() {
  setTitle('تقرير المطابقة');
  mainEl.innerHTML = `<h1 style="margin-bottom:6px">تقرير مطابقة البريف</h1>
    <p class="lead" style="margin-bottom:var(--s4)">كل بند من بنود التصميم وحالته في هذه المعاينة.</p>
    <div style="overflow-x:auto"><table class="tbl">
      <thead><tr><th>البند</th><th>التفاصيل</th><th>الحالة</th></tr></thead>
      <tbody>${REPORT.map(([a, b, ok]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td><td class="${ok ? 'y' : 'n'}">${ok ? 'مطبّق' : 'غير مطبّق'}</td></tr>`).join('')}</tbody></table></div>
    <p class="small" style="margin-top:var(--s4)">البيانات كلها من ملفات الموقع نفسه؛ لا حديث ولا حكم ولا شرح مُختلق.</p>`;
}

/* ------------------------------- التهيئة ------------------------------- */
async function init() {
  theme.init();
  const tp = new URLSearchParams(location.search).get('theme');
  if (tp === 'dark' || tp === 'light') { store.set('theme', tp); theme.apply(tp); }
  document.getElementById('themeBtn').addEventListener('click', () => theme.toggle());
  document.getElementById('notifBtn').addEventListener('click', () => go('#/notifications'));
  document.getElementById('savedBtn').addEventListener('click', () => go('#/favorites'));
  document.getElementById('quickSearch').addEventListener('click', () => {
    if (location.hash.startsWith('#/search')) { const s = document.getElementById('sQ'); if (s) s.focus(); }
    else go('#/search');
  });
  window.addEventListener('hashchange', route);
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
      e.preventDefault(); const s = mainEl.querySelector('input[type=search]'); if (s) s.focus();
    }
  });
  try {
    const r = await fetch(ROOT + 'd-topics.json');
    if (r.ok) { const j = await r.json(); cache.topics = j.counts || {}; }
  } catch (e) {}
  await route();
}
document.addEventListener('DOMContentLoaded', init);
