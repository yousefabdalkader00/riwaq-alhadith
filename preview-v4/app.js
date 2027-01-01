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
const ICON = {
  home:'<svg viewBox="0 0 24 24"><path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9.8V20h13V9.8"/><path d="M9.8 20v-5.4h4.4V20"/></svg>',
  books:'<svg viewBox="0 0 24 24"><path d="M4 4.5h5.2a2.8 2.8 0 0 1 2.8 2.8V20a2.4 2.4 0 0 0-2.4-2.4H4z"/><path d="M20 4.5h-5.2A2.8 2.8 0 0 0 12 7.3V20a2.4 2.4 0 0 1 2.4-2.4H20z"/></svg>',
  search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  topics:'<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg>',
  heart:'<svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-9.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 3C19.5 15.4 12 20 12 20z"/></svg>',
  bell:'<svg viewBox="0 0 24 24"><path d="M18 8.4A6 6 0 006 8.4c0 6.6-2.6 8.2-2.6 8.2a.9.9 0 00.6 1.6h16a.9.9 0 00.6-1.6S18 15 18 8.4z"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg>',
  copy:'<svg viewBox="0 0 24 24"><rect x="8.5" y="8.5" width="11" height="11" rx="2.4"/><path d="M15.5 8.5V6.4a2 2 0 0 0-2-2H6.4a2 2 0 0 0-2 2v7.1a2 2 0 0 0 2 2h2.1"/></svg>',
  share:'<svg viewBox="0 0 24 24"><path d="M12 3.5v11"/><path d="m8 7 4-3.5L16 7"/><path d="M5 13v6.5h14V13"/></svg>',
  save:'<svg viewBox="0 0 24 24"><path d="M6.5 3.5h11v17l-5.5-3.8-5.5 3.8z"/></svg>',
  font:'<svg viewBox="0 0 24 24"><path d="M4 19.5 9.5 5h1.4L16.5 19.5"/><path d="M6.2 15h7.6"/><path d="M17.5 19.5h4"/><path d="M19.5 12.5v7"/></svg>',
  tash:'<svg viewBox="0 0 24 24"><path d="M5 7h14"/><path d="M5 12h9"/><path d="M5 17h11"/></svg>',
  chev:'<svg viewBox="0 0 24 24"><path d="m8 5 7 7-7 7"/></svg>',
  check:'<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7"/></svg>',
  trash:'<svg viewBox="0 0 24 24"><path d="M4.5 7h15"/><path d="M9.5 7V4.8h5V7"/><path d="M6.5 7l1 12.2h9L17.5 7"/></svg>',
  retry:'<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4.5V10h-5.4"/></svg>',
  back:'<svg viewBox="0 0 24 24"><path d="M20 12H4.5"/><path d="M10.5 5.5 4 12l6.5 6.5"/></svg>',
  image:'<svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="2.4"/><circle cx="9" cy="10" r="1.6"/><path d="m4.5 17 5-4.5 4 3.5 2.5-2 3.5 3"/></svg>',
  arrow:'<svg viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg>'
};
const star8 = '<svg viewBox="0 0 24 24"><path d="M12 1 L13.76 7.75 L19.78 4.22 L16.25 10.24 L23 12 L16.25 13.76 L19.78 19.78 L13.76 16.25 L12 23 L10.24 16.25 L4.22 19.78 L7.75 13.76 L1 12 L7.75 10.24 L4.22 4.22 L10.24 7.75 Z"/></svg>';
const cornerSvg = '<svg viewBox="0 0 32 32"><path d="M2 14V6a4 4 0 0 1 4-4h8"/><path d="M6 14V10a4 4 0 0 1 4-4h4"/><path d="M9 9.5l2.2-2.2L13.4 9.5 11.2 11.7z" fill="currentColor" stroke="none" opacity=".7"/></svg>';
const corners = `<span class="corner tl">${cornerSvg}</span><span class="corner tr">${cornerSvg}</span><span class="corner bl">${cornerSvg}</span><span class="corner br">${cornerSvg}</span>`;
const divider = `<div class="divider" aria-hidden="true">${star8}</div>`;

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
const SKEY = 'riwaq4:';
const store = {
  get(k, d) { try { const v = localStorage.getItem(SKEY + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(SKEY + k, JSON.stringify(v)); } catch (e) {} }
};
const theme = {
  apply(t) { document.documentElement.dataset.theme = t; document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#0B1222' : '#F6F0E1'); },
  init() { const t = store.get('theme', 'light'); this.apply(t); return t; },
  toggle() { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', t); this.apply(t); return t; }
};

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

/* ------------------------------- القشرة ------------------------------- */
const mainEl = document.getElementById('main');
const NAV = [
  { href: '#/', label: 'الرئيسية', icon: ICON.home, key: 'home' },
  { href: '#/library', label: 'الكتب', icon: ICON.books, key: 'library' },
  { href: '#/search', label: 'البحث', icon: ICON.search, key: 'search' },
  { href: '#/topics', label: 'الموضوعات', icon: ICON.topics, key: 'topics' },
  { href: '#/favorites', label: 'المفضلة', icon: ICON.heart, key: 'favorites' }
];
function renderNav(active) {
  document.getElementById('tabbar').innerHTML = NAV.map(n =>
    `<a class="tab" href="${n.href}" ${active === n.key ? 'aria-current="page"' : ''}>${n.icon}<span>${n.label}</span></a>`).join('');
  document.getElementById('sideNav').innerHTML = NAV.map(n =>
    `<a class="side-link" href="${n.href}" ${active === n.key ? 'aria-current="page"' : ''}>${n.icon}<span>${n.label}</span></a>`).join('')
    + `<a class="side-link" href="#/notifications">${ICON.bell}<span>الإشعارات</span></a>`
    + `<a class="side-link" href="#/qudsi">${ICON.star || ICON.books}<span>الأحاديث القدسية</span></a>`
    + `<a class="side-link" href="#/report">${ICON.check}<span>تقرير البريف</span></a>`;
}
function setUnreadDot() {
  const dot = document.getElementById('notifDot');
  const items = notifications();
  dot.hidden = !items.some(n => !n.read);
}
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
  toast._t = setTimeout(() => t.classList.remove('show'), action ? 6000 : 2600);
}
const go = h => { location.hash = h; };
const back = () => { if (history.length > 1) history.back(); else go('#/'); };

/* عناوين الصفحات */
function setTitle(t) { document.title = t ? t + ' · رواق الحديث (معاينة)' : 'رواق الحديث — تصميم ٤ (معاينة)'; }

/* ------------------------------- المسارات ------------------------------- */
async function route() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  const q = new URLSearchParams(qs || '');
  const parts = path.split('/').filter(Boolean);
  mainEl.scrollTop = 0;
  window.scrollTo(0, 0);
  document.getElementById('readbar').style.width = '0';

  try {
    if (!parts.length) { renderNav('home'); await viewHome(); }
    else if (parts[0] === 'library') { renderNav('library'); await viewLibrary(); }
    else if (parts[0] === 'book') { renderNav('library'); await viewBook(parts[1], parts[2], parts[3]); }
    else if (parts[0] === 'h') { renderNav('library'); await viewHadith(parts[1], parts[2]); }
    else if (parts[0] === 'search') { renderNav('search'); await viewSearch(q); }
    else if (parts[0] === 'topics') { renderNav('topics'); await viewTopics(); }
    else if (parts[0] === 'topic') { renderNav('topics'); await viewTopic(+parts[1] || 0); }
    else if (parts[0] === 'favorites') { renderNav('favorites'); await viewFavorites(); }
    else if (parts[0] === 'notifications') { renderNav(''); await viewNotifications(); }
    else if (parts[0] === 'qudsi') { renderNav(''); await viewQudsi(); }
    else if (parts[0] === 'privacy') { renderNav(''); viewPrivacy(); }
    else if (parts[0] === 'report') { renderNav(''); viewReport(); }
    else { renderNav(''); view404(); }
  } catch (e) {
    mainEl.innerHTML = stateError(e);
  }
  setUnreadDot();
}

/* ------------------------------- حالات ------------------------------- */
function stateError(e) {
  return `<div class="state">
    <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="42"/><path d="M60 38v28"/><circle cx="60" cy="78" r="2.4" fill="currentColor" stroke="none"/></svg>
    <h3>تعذّر تحميل البيانات</h3>
    <p>${esc(e && e.message ? e.message : 'حدث خطأ غير متوقع')} — تحقق من الاتصال بالإنترنت ثم أعد المحاولة.</p>
    <button class="btn gold" onclick="route()">${ICON.retry} حاول مرة أخرى</button>
  </div>`;
}
function stateEmpty(title, text, cta) {
  return `<div class="state">
    <svg viewBox="0 0 120 120"><path d="M60 14l11 22 24 3-17.5 17 4.2 24L60 69 38.3 80l4.2-24L25 39l24-3z"/><path d="M42 92h36"/><path d="M48 101h24"/></svg>
    <h3>${esc(title)}</h3><p>${esc(text)}</p>${cta || ''}
  </div>`;
}
function skeletonRows(n) {
  return Array.from({ length: n || 3 }, () =>
    `<div class="card" style="margin-bottom:12px"><div class="sk sk-line w40"></div><div class="sk sk-line w90"></div><div class="sk sk-line w70"></div></div>`).join('');
}

/* ------------------------------- غلاف الكتاب ------------------------------- */
function coverHTML(b, extra) {
  const c = b.color;
  const map = { emerald: 'var(--emerald)', sapphire: 'var(--sapphire)', ruby: 'var(--ruby)', gold: 'var(--gold)' };
  const bg = {
    emerald: `linear-gradient(160deg, color-mix(in srgb, var(--emerald) 88%, black) 0%, color-mix(in srgb, var(--emerald) 62%, black) 100%)`,
    sapphire: `linear-gradient(160deg, color-mix(in srgb, var(--sapphire) 86%, black) 0%, color-mix(in srgb, var(--sapphire) 58%, black) 100%)`,
    ruby: `linear-gradient(160deg, color-mix(in srgb, var(--ruby) 84%, black) 0%, color-mix(in srgb, var(--ruby) 56%, black) 100%)`,
    gold: `linear-gradient(160deg, color-mix(in srgb, var(--gold) 78%, black) 0%, color-mix(in srgb, var(--gold) 44%, black) 100%)`
  }[c];
  return `<div class="cover ${b.shape}" style="background:${bg};color:${c === 'gold' ? '#1A1408' : '#FFF8E7'}">
    <div class="cv-frame">
      <span class="cv-star">${star8}</span>
      <span class="cv-title">${esc(b.name)}</span>
      <span class="cv-sub">${esc(b.author.split(' ').slice(0, 2).join(' '))}</span>
    </div>
    ${extra || ''}
  </div>`;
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
  const t = todayCairo();
  let pick = null;
  for (const day of d.days) { if (day.d <= t) pick = day; }
  return pick || d.days[d.days.length - 1];
}

async function viewHome() {
  setTitle('الرئيسية');
  const [counts] = await Promise.all([loadCounts()]);
  const total = counts.totals?.with_text || 67284;
  const last = store.get('lastRead', null);
  mainEl.innerHTML = `
  <section class="hero pattern">
    <div class="hero-in">
      <p class="eyebrow" style="text-align:center;margin:0">الكتب التسعة · بحث فيها جميعًا</p>
      <h1 class="hero-title">رواق <span>الحديث</span></h1>
      <p class="hero-sub">ابحث بالكلمة أو الجملة في الصحيحين والسنن والموطأ والمسند، مع نسبة كل حديث إلى كتابه ورقمه.</p>
      <form class="search" id="homeSearch" role="search">
        ${ICON.search}
        <input id="homeQ" type="search" placeholder="ابحث عن كلمة أو جملة…" aria-label="بحث في الأحاديث" enterkeyhint="search">
        <button class="go" type="submit">بحث</button>
      </form>
      <div class="sugg" id="sugg" aria-label="اقتراحات بحث سريعة">
        ${['الصلاة', 'الصبر', 'بر الوالدين', 'النية', 'الدعاء', 'الصدق'].map(s => `<button class="chip" type="button" data-q="${s}">${s}</button>`).join('')}
      </div>
      <div class="hero-stat">
        <div><b>${ar(total)}</b><span>حديثًا في المصدر</span></div>
        <div><b>${ar(9)}</b><span>كتب</span></div>
        <div><b>${ar(TOPICS.length)}</b><span>موضوعًا</span></div>
      </div>
    </div>
  </section>

  <div id="dailySlot">${skeletonRows(1)}</div>

  ${last ? `<div id="continueSlot"></div>` : ''}

  <h2 style="margin:var(--s-4) 0 var(--s-3)">أقسام يكثر البحث عنها</h2>
  <div class="sec-grid">
    ${[[0, 'emerald'], [12, 'sapphire'], [7, 'ruby'], [6, 'gold']].map(([i, col]) => {
      const t = TOPICS[i]; const cnt = cache.topics?.[i] || '';
      return `<a class="sec-tile" href="#/topic/${i}">
        <span class="sec-ico" style="color:var(--${col});border-color:color-mix(in srgb,var(--${col}) 40%,transparent);background:color-mix(in srgb,var(--${col}) 10%,transparent)">${iconFor(i)}</span>
        <b>${esc(t[0])}</b><small>${cnt ? ar(cnt) + ' حديثًا' : 'استعرض'}</small></a>`;
    }).join('')}
  </div>

  <h2 style="margin:var(--s-4) 0 var(--s-3)">المكتبة</h2>
  <div class="covers">
    ${BOOKS.slice(0, 6).map(b => `<a class="coverlink" href="#/book/${b.id}" aria-label="${esc(b.name)}">${coverHTML(b)}<div class="cover-item" style="margin-top:6px"><span class="nm">${esc(b.name)}</span><span class="ct">${ar(counts.books?.[b.id]?.with_text || '')} حديثًا</span></div></a>`).join('')}
  </div>
  <a class="btn ghost wide" style="margin-top:var(--s-3)" href="#/library">كل الكتب التسعة ${ICON.arrow}</a>

  <h2 style="margin:var(--s-4) 0 var(--s-3)">موضوعات مختارة</h2>
  <div class="topic-grid">
    ${[0, 6, 7, 17, 18, 12].map(i => topicCard(i)).join('')}
  </div>
  <a class="btn ghost wide" style="margin-top:var(--s-3)" href="#/topics">كل الموضوعات ${ICON.arrow}</a>
  ${divider}
  <p class="small" style="text-align:center">معاينة تصميم ٤ — البيانات من ملفات الموقع نفسها.</p>
  `;

  document.getElementById('homeSearch').addEventListener('submit', e => {
    e.preventDefault();
    const v = document.getElementById('homeQ').value.trim();
    if (v) go('#/search?q=' + encodeURIComponent(v));
  });
  document.getElementById('sugg').addEventListener('click', e => {
    const b = e.target.closest('[data-q]'); if (b) go('#/search?q=' + encodeURIComponent(b.dataset.q));
  });

  // حديث اليوم
  try {
    const d = await loadDaily();
    const day = dailyEntry();
    const book = BOOKS.find(b => b.name === day.b) || BOOKS[0];
    const link = (day.l || '').split(':');
    const href = '#/h/' + (book.id) + '/' + (day.n || link[1]);
    document.getElementById('dailySlot').innerHTML = `
    <section class="frame pattern daily" style="margin-top:var(--s-4)">
      ${corners}
      <p class="eyebrow" style="margin:0">حديث اليوم · ${esc(arDate(day.d))}</p>
      <p class="matn">${esc(day.t)}</p>
      <div class="daily-meta"><span>${esc(day.b)}</span><span aria-hidden="true">·</span><span>حديث ${ar(day.n)}</span></div>
      <div class="daily-acts">
        <a class="btn gold sm" href="${href}">${ICON.books} اقرأ</a>
        <button class="btn sm" data-act="copy" data-book="${book.id}" data-num="${day.n}" data-text="${esc(day.t)}">${ICON.copy} نسخ</button>
        <button class="btn sm" data-act="save" data-book="${book.id}" data-num="${day.n}">${ICON.save} حفظ</button>
        <button class="btn sm" data-act="share" data-book="${book.id}" data-num="${day.n}" data-text="${esc(day.t)}">${ICON.share} مشاركة</button>
      </div>
    </section>`;
    bindHadithActions(document.getElementById('dailySlot'));
  } catch (e) { document.getElementById('dailySlot').innerHTML = ''; }

  // تابع القراءة
  if (last) {
    const b = bookOf(last.book);
    const slot = document.getElementById('continueSlot');
    if (slot && b) slot.innerHTML = `
      <h2 style="margin:var(--s-4) 0 var(--s-3)">تابع القراءة</h2>
      <a class="card" style="display:flex;gap:12px;align-items:center;text-decoration:none;color:inherit" href="#/h/${b.id}/${last.num}">
        <div style="width:56px;flex:0 0 56px">${coverHTML(b)}</div>
        <div style="flex:1;min-width:0">
          <b style="font-family:'Reem Kufi',sans-serif">${esc(b.name)}</b>
          <p class="small" style="margin:2px 0 0">آخر ما قرأت: حديث ${ar(last.num)}</p>
        </div>
        ${ICON.arrow}
      </a>`;
  }
}

function iconFor(i) {
  const kind = TOPIC_ICON[i % TOPIC_ICON.length];
  const p = {
    mosque: '<path d="M4 20v-6.5a8 8 0 0 1 16 0V20"/><path d="M4 20h16"/><path d="M9.5 20v-4a2.5 2.5 0 0 1 5 0v4"/><path d="M12 5.5V3.2"/>',
    moon: '<path d="M19 14.8A7.5 7.5 0 1 1 9.2 5a6 6 0 0 0 9.8 9.8z"/>',
    coin: '<circle cx="12" cy="12" r="7.5"/><path d="M12 8v8"/><path d="M9.8 9.6h3.4a1.9 1.9 0 0 1 0 3.8H10"/><path d="M9.8 13.4h4.2"/>',
    kaaba: '<rect x="5" y="6" width="14" height="13" rx="1.6"/><path d="M5 10h14"/><path d="M12 6v13"/>',
    drop: '<path d="M12 3.5c3 4 6 6.6 6 9.7a6 6 0 0 1-12 0c0-3.1 3-5.7 6-9.7z"/>',
    star: '<path d="M12 3.5l2.7 5.6 6.1.8-4.4 4.3 1.1 6.1L12 17.4l-5.5 2.9 1.1-6.1L3.2 9.9l6.1-.8z"/>',
    pray: '<path d="M5 20V9.5a3 3 0 0 1 6 0V20"/><path d="M13 20V9.5a3 3 0 0 1 6 0V20"/><path d="M3.5 20h17"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-9.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 3C19.5 15.4 12 20 12 20z"/>'
  }[kind];
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
}
function topicCard(i) {
  const t = TOPICS[i]; const col = TOPIC_COLOR[i % TOPIC_COLOR.length];
  const cnt = cache.topics?.[i];
  return `<a class="topic-card" href="#/topic/${i}">
    <span class="topic-ico" style="color:var(--${col});border-color:color-mix(in srgb,var(--${col}) 40%,transparent);background:color-mix(in srgb,var(--${col}) 10%,transparent)">${iconFor(i)}</span>
    <span><b>${esc(t[0])}</b><small>${cnt ? ar(cnt) + ' حديثًا' : 'استعرض'}</small></span></a>`;
}

/* ------------------------------- المكتبة ------------------------------- */
async function viewLibrary() {
  setTitle('المكتبة');
  mainEl.innerHTML = `<h1 style="margin:var(--s-4) 0 var(--s-2)">المكتبة</h1>
    <p class="lead" style="margin-bottom:var(--s-4)">تسعة كتب من الصحيحين والسنن والموطأ والمسند، مع عدد أحاديث كل كتاب وموضع قراءتك.</p>
    ${skeletonRows(3)}`;
  const counts = await loadCounts();
  const read = store.get('read', {});
  mainEl.innerHTML = `<h1 style="margin:var(--s-4) 0 var(--s-2)">المكتبة</h1>
    <p class="lead" style="margin-bottom:var(--s-4)">تسعة كتب من الصحيحين والسنن والموطأ والمسند، مع عدد أحاديث كل كتاب وموضع قراءتك.</p>
    <div class="lib-grid">
    ${BOOKS.map(b => {
      const n = counts.books?.[b.id]?.with_text || '';
      const pct = read[b.id] ? Math.min(100, Math.round((read[b.id] / (n || 1)) * 100)) : 0;
      return `<a class="card lib-card" href="#/book/${b.id}" style="text-decoration:none;color:inherit">
        ${coverHTML(b)}
        <div class="lib-info">
          <b>${esc(b.name)}</b>
          <span class="au">${esc(b.author)} · ت ${ar(b.death)}هـ</span>
          <span class="n">${n ? ar(n) + ' حديثًا' : '—'}</span>
          <div class="progress" aria-label="تقدّم القراءة ${ar(pct)}٪"><i style="width:${pct}%"></i></div>
        </div>
      </a>`;
    }).join('')}
    </div>
    ${divider}
    <p class="small" style="text-align:center">عدد الأحاديث من counts.json في الموقع نفسه. الترقيم ترقيم المصدر.</p>`;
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
    <div class="crumb"><a href="#/">الرئيسية</a>${ICON.arrow}<span>${esc(b.name)}</span></div>
    <div class="bookhead">
      <div style="width:96px;flex:0 0 96px">${coverHTML(b)}</div>
      <div style="flex:1;min-width:0">
        <h1>${esc(b.name)}</h1>
        <p class="small" style="margin:4px 0 0">${esc(b.author)} · ت ${ar(b.death)}هـ</p>
        <p class="small" style="margin:2px 0 0">${total ? ar(total) + ' حديثًا في المصدر' : ''}</p>
      </div>
    </div>
    <form class="search" id="inBook" role="search" style="margin-bottom:var(--s-3)">
      ${ICON.search}
      <input id="inBookQ" type="search" placeholder="ابحث داخل ${esc(b.name)}…" aria-label="بحث داخل الكتاب">
      <button class="go" type="submit">بحث</button>
    </form>
    <div class="filters">
      <input class="select" id="jumpNum" type="number" inputmode="numeric" min="1" placeholder="انتقل إلى رقم الحديث" style="flex:1;min-width:150px" aria-label="رقم الحديث">
      <button class="btn" id="jumpBtn" type="button">انتقال</button>
    </div>
    <div id="chapWrap">${skeletonRows(4)}</div>`;

  document.getElementById('inBook').addEventListener('submit', e => {
    e.preventDefault();
    const v = document.getElementById('inBookQ').value.trim();
    if (v) go('#/search?q=' + encodeURIComponent(v) + '&b=' + b.id);
  });
  const jump = () => {
    const n = +document.getElementById('jumpNum').value;
    if (n > 0) go('#/h/' + b.id + '/' + n);
  };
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
        <div class="crumb" style="padding-top:0"><a href="#/book/${b.id}">${esc(b.name)}</a>${ICON.arrow}<span>${esc(ch.name)}</span></div>
        <h2 style="margin:var(--s-3) 0 var(--s-2)">${esc(ch.name)}</h2>
        <p class="small" style="margin-bottom:var(--s-3)">${ar(list.length)} حديثًا · من ${ar(ch.from)} إلى ${ar(ch.to)}</p>
        <div class="list">
        ${list.slice(0, 40).map(h => `<a class="card" href="#/h/${b.id}/${h.n}" style="text-decoration:none;color:inherit;display:block">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
            <span class="starnum sm">${star8}<span>${ar(h.n)}</span></span>
            ${h.g.length ? `<span class="badge ${gradeKind(h.g[0].grade)}">${esc(gradeAr(h.g[0].grade))}</span>` : ''}
          </div>
          <p style="margin:0;font-family:'Amiri',serif;font-size:var(--f-18);line-height:1.95;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${esc(h.t.slice(0, 260))}</p>
        </a>`).join('')}
        </div>
        ${list.length > 40 ? `<p class="small" style="text-align:center;margin-top:var(--s-3)">تُعرض أول ٤٠ من ${ar(list.length)} — استخدم البحث داخل الكتاب للوصول إلى الباقي.</p>` : ''}`;
      return;
    }
    wrap.innerHTML = `
      <h2 style="margin:var(--s-2) 0 var(--s-2)">أبواب الكتاب</h2>
      <p class="small" style="margin-bottom:var(--s-3)">${ar(chapters.length)} بابًا · مرقّمة بعدد أحاديث كل باب.</p>
      <ol class="chapters">
        ${chapters.map(c => `<li><a class="chapter" href="#/book/${b.id}/c/${c.i}">
          <span class="cnum">${ar(c.i + 1)}</span>
          <span class="cname">${esc(c.name)}</span>
          <span class="ccount">${ar(c.count)} حديثًا</span>
          ${ICON.arrow}
        </a></li>`).join('')}
      </ol>`;
  } catch (e) {
    document.getElementById('chapWrap').innerHTML = stateError(e);
  }
}

/* ------------------------------- صفحة الحديث ------------------------------- */
function splitHadith(id, h) {
  const sp = cache.split && cache.split[id] && cache.split[id][h.i];
  const text = h.t;
  if (!sp || sp <= 0 || sp >= text.length - 10) return { sanad: '', matn: text };
  return { sanad: text.slice(0, sp).trim(), matn: text.slice(sp).trim() };
}
function takhrij(id, n) {
  const b = bookOf(id);
  return `${b.name} — حديث ${ar(n)}`;
}

async function viewHadith(id, num) {
  const b = bookOf(id);
  if (!b) return view404();
  const n = +num;
  setTitle('حديث ' + ar(n));
  mainEl.innerHTML = `${skeletonRows(3)}`;
  const [data] = await Promise.all([loadBook(b.id), loadSplit().catch(() => null)]);
  const h = data.byNum.get(n);
  if (!h) {
    mainEl.innerHTML = `<div class="crumb"><a href="#/">الرئيسية</a>${ICON.arrow}<a href="#/book/${b.id}">${esc(b.name)}</a></div>
      ${stateEmpty('لا يوجد حديث بهذا الرقم', 'ترقيم هذا الكتاب في المصدر لا يشمل الرقم المطلوب. جرّب رقمًا آخر أو ابحث داخل الكتاب.', `<a class="btn gold" href="#/book/${b.id}">فهرس ${esc(b.name)}</a>`)}`;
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
    <a href="#/">الرئيسية</a>${ICON.arrow}
    <a href="#/book/${b.id}">${esc(b.name)}</a>
    ${ch ? ICON.arrow + `<a href="#/book/${b.id}/c/${ch.i}">${esc(ch.name)}</a>` : ''}
  </div>

  <div class="hadith-head frame" style="margin-top:var(--s-2);padding:var(--s-3)">
    ${corners}
    <span class="starnum" aria-label="رقم الحديث ${ar(n)}">${star8}<span>${ar(n)}</span></span>
    <div style="flex:1;min-width:0">
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${h.g.length ? h.g.slice(0, 3).map(g => `<span class="badge ${gradeKind(g.grade)}">${esc(gradeAr(g.grade))}</span>`).join('') : `<span class="badge neutral">بلا حكم في المصدر</span>`}
      </div>
      ${h.g.length ? `<p class="small" style="margin:6px 0 0">${esc([...new Set(h.g.map(g => g.scholar).filter(Boolean))].join(' · '))}</p>` : ''}
    </div>
  </div>

  <div class="toolbar" id="toolbar" role="toolbar" aria-label="أدوات الحديث">
    <button class="tool ${saved ? 'saved' : ''}" id="saveBtn" aria-pressed="${saved}" data-act="save" data-book="${b.id}" data-num="${n}">${ICON.save} ${saved ? 'محفوظ' : 'حفظ'}</button>
    <button class="tool" data-act="copy" data-book="${b.id}" data-num="${n}" data-text="${esc(h.t)}">${ICON.copy} نسخ</button>
    <button class="tool" data-act="share" data-book="${b.id}" data-num="${n}" data-text="${esc(h.t)}">${ICON.share} مشاركة</button>
    <button class="tool" id="fontBtn" aria-pressed="false">${ICON.font} أ+</button>
    <button class="tool" id="tashBtn" aria-pressed="true">${ICON.tash} تشكيل</button>
  </div>

  <article class="reader" id="reader">
    ${sanad ? `<p class="isnad">${esc(sanad)}</p>` : ''}
    <p class="matn" id="matnText">${esc(matn)}</p>
  </article>

  ${sharh ? `<details class="sharh" style="margin-top:var(--s-3)">
      <summary>الشرح ${ICON.chev}</summary>
      <div class="body">${esc(sharh.text)}${sharh.src ? `<p class="small" style="margin-top:12px">المصدر: ${esc(sharh.src)}</p>` : ''}</div>
    </details>`
    : `<p class="small" style="margin-top:var(--s-3);color:var(--muted)">لا يوجد شرح متاح لهذا الحديث في هذه النسخة.</p>`}

  <div class="nav-pair">
    ${prev ? `<a class="nav-btn" href="#/h/${b.id}/${prev.n}"><span>السابق</span><b>حديث ${ar(prev.n)}</b></a>` : `<span class="nav-btn" disabled><span>السابق</span><b>—</b></span>`}
    ${next ? `<a class="nav-btn" href="#/h/${b.id}/${next.n}"><span>التالي</span><b>حديث ${ar(next.n)}</b></a>` : `<span class="nav-btn" disabled><span>التالي</span><b>—</b></span>`}
  </div>

  ${same.length ? `<h2 style="margin:var(--s-4) 0 var(--s-3)">من نفس الباب</h2>
    <div class="list">${same.map(x => `<a class="card" href="#/h/${b.id}/${x.n}" style="text-decoration:none;color:inherit;display:block">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px"><span class="starnum sm">${star8}<span>${ar(x.n)}</span></span>
      <span class="small">${esc(x.chap || ch?.name || '')}</span></div>
      <p style="margin:0;font-family:'Amiri',serif;font-size:var(--f-18);line-height:1.95;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(x.t.slice(0, 200))}</p>
    </a>`).join('')}</div>` : ''}
  ${divider}
  <p class="small" style="text-align:center">النص منقولة كما هي من مصدر الكتاب، بلا تغيير حرف.</p>
  `;

  bindHadithActions(mainEl);

  // حجم الخط
  const sizes = ['', 'big', 'small'];
  let si = 0;
  document.getElementById('fontBtn').addEventListener('click', () => {
    si = (si + 1) % 3;
    const m = document.getElementById('matnText');
    m.classList.remove('big', 'small'); if (sizes[si]) m.classList.add(sizes[si]);
    document.getElementById('fontBtn').setAttribute('aria-pressed', si ? 'true' : 'false');
  });
  // التشكيل
  let tash = true;
  document.getElementById('tashBtn').addEventListener('click', e => {
    tash = !tash;
    e.currentTarget.setAttribute('aria-pressed', tash ? 'true' : 'false');
    const m = document.getElementById('matnText');
    m.innerHTML = tash ? esc(matn) : esc(matn.replace(/[\u064B-\u0652\u0670\u0640]/g, ''));
    const s = document.querySelector('.isnad');
    if (s) s.textContent = tash ? sanad : sanad.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
  });

  // موضع القراءة
  store.set('lastRead', { book: b.id, num: n, at: Date.now() });
  const read = store.get('read', {}); if (!read[b.id] || read[b.id] < n) { read[b.id] = n; store.set('read', read); }

  // شريط التقدم + السحب
  const bar = document.getElementById('readbar');
  const onScroll = () => {
    const hgt = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = hgt > 0 ? Math.min(100, (window.scrollY / hgt) * 100) + '%' : '0';
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  let tx = 0, ty = 0;
  mainEl.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  mainEl.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 60) return;
    if (dx < 0 && next) go('#/h/' + b.id + '/' + next.n);      // سحب لليسار → التالي
    else if (dx > 0 && prev) go('#/h/' + b.id + '/' + prev.n); // سحب لليمين → السابق
  }, { passive: true });
}

/* ------------------------------- أدوات الحديث ------------------------------- */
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
function bindHadithActions(scope) {
  scope.querySelectorAll('[data-act]').forEach(btn => {
    if (btn._bound) return; btn._bound = true;
    btn.addEventListener('click', async e => {
      const act = btn.dataset.act, book = btn.dataset.book, num = +btn.dataset.num;
      const b = bookOf(book);
      if (act === 'copy') {
        const txt = `${btn.dataset.text || ''}\n\n— ${takhrij(book, num)}\nرواق الحديث`;
        await copyText(txt);
        toast('تم النسخ');
      } else if (act === 'save') {
        const r = toggleSave(book, num);
        if (btn.classList.contains('tool')) {
          btn.classList.toggle('saved', r.saved);
          btn.setAttribute('aria-pressed', r.saved ? 'true' : 'false');
          btn.innerHTML = `${ICON.save} ${r.saved ? 'محفوظ' : 'حفظ'}`;
        }
        toast(r.saved ? 'أُضيف إلى المفضلة' : 'أُزيل من المفضلة', r.saved ? null : { label: 'تراجع', run: () => { toggleSave(book, num); toast('تم التراجع'); route(); } });
      } else if (act === 'share') {
        const txt = `${btn.dataset.text || ''}\n\n— ${takhrij(book, num)}\nرواق الحديث`;
        if (navigator.share) { try { await navigator.share({ title: b.name, text: txt }); } catch (e2) {} }
        else { await copyText(txt); toast('تم النسخ للمشاركة'); }
      }
    });
  });
}

/* ------------------------------- البحث ------------------------------- */
const RECENT = 'recent';
function pushRecent(q) {
  if (!q) return;
  const list = store.get(RECENT, []).filter(x => x !== q);
  list.unshift(q); store.set(RECENT, list.slice(0, 8));
}
function gradeFilter(list, g) {
  if (!g) return list;
  return list.filter(h => h.g.some(x => gradeKind(x.grade) === g));
}

async function viewSearch(params) {
  const query = (params.get('q') || '').trim();
  const bSel = params.get('b') || 'all';
  const gSel = params.get('g') || '';
  setTitle(query ? 'بحث: ' + query : 'البحث');
  const counts = await loadCounts();
  mainEl.innerHTML = `
    <h1 style="margin:var(--s-4) 0 var(--s-3)">البحث في الحديث</h1>
    <form class="search" id="sForm" role="search">
      ${ICON.search}
      <input id="sQ" type="search" value="${esc(query)}" placeholder="ابحث عن كلمة أو جملة…" aria-label="بحث" enterkeyhint="search">
      <button class="go" type="submit">بحث</button>
    </form>
    <div class="filters">
      <select class="select" id="sBook" aria-label="الكتاب">
        <option value="all" ${bSel === 'all' ? 'selected' : ''}>كل الكتب (تحميل تدريجي)</option>
        ${BOOKS.map(b => `<option value="${b.id}" ${bSel === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
      </select>
      <button class="chip ${gSel === '' ? 'on' : ''}" data-g="">الكل</button>
      <button class="chip ${gSel === 'ok' ? 'on' : ''}" data-g="ok">صحيح</button>
      <button class="chip ${gSel === 'warn' ? 'on' : ''}" data-g="warn">حسن</button>
      <button class="chip ${gSel === 'bad' ? 'on' : ''}" data-g="bad">ضعيف</button>
    </div>
    <div id="recentWrap"></div>
    <div id="results" aria-live="polite"></div>`;

  const form = document.getElementById('sForm');
  form.addEventListener('submit', e => {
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
      <h2 style="margin:var(--s-3) 0 var(--s-2)">آخر عمليات البحث</h2>
      <div class="sugg" style="flex-wrap:wrap">${recent.map(r => `<button class="chip" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>` : '';
    document.getElementById('recentWrap').querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => go('#/search?q=' + encodeURIComponent(b.dataset.r))));
    document.getElementById('results').innerHTML = stateEmpty('ابحث في ٦٧٢٨٤ حديثًا', 'اكتب كلمة أو جملة، أو اختر موضوعًا من صفحة الموضوعات للبدء.');
    return;
  }

  pushRecent(query);
  const out = document.getElementById('results');
  out.innerHTML = `<p class="small" id="sProg">جارٍ البحث…</p>${skeletonRows(3)}`;
  const terms = query.split(/\s+/).filter(Boolean);
  const nq = norm(query);
  const books = bSel === 'all' ? BOOKS.map(b => b.id) : [bSel];
  let results = [], done = 0, found = 0;

  const paint = () => {
    const prog = document.getElementById('sProg');
    if (prog) prog.textContent = `تم البحث في ${ar(done)} من ${ar(books.length)} كتب · ${ar(found)} نتيجة`;
    if (!results.length && done === books.length) {
      out.innerHTML = stateEmpty('لا نتائج لهذا البحث', `لم نجد «${query}» في ${bSel === 'all' ? 'الكتب المختارة' : bookOf(bSel).name}. جرّب كلمة أقصر أو بلا تشكيل، أو ابحث في كل الكتب.`,
        `<button class="btn gold" onclick="go('#/search?q=${encodeURIComponent(query)}&b=all')">ابحث في كل الكتب</button>`);
      return;
    }
    out.innerHTML = `<p class="small" id="sProg">تم البحث في ${ar(done)} من ${ar(books.length)} كتب · ${ar(found)} نتيجة${found > 60 ? ' (تُعرض أول ٦٠)' : ''}</p>
      ${results.slice(0, 60).map(r => {
        const b = bookOf(r.book);
        return `<a class="result" href="#/h/${r.book}/${r.num}">
          <div class="r-top">
            <span class="starnum sm">${star8}<span>${ar(r.num)}</span></span>
            <span class="r-book">${esc(b.name)}</span>
            ${r.grade ? `<span class="badge ${gradeKind(r.grade)}">${esc(gradeAr(r.grade))}</span>` : ''}
          </div>
          <div class="r-txt">${highlight(snippet(r.text, terms, 50, 220), terms)}</div>
        </a>`;
      }).join('')}`;
  };

  for (const id of books) {
    try {
      const data = await loadBook(id);
      const list = gradeFilter(data.list, gSel);
      for (const h of list) {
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
      results = results.slice(0, 300);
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
  mainEl.innerHTML = `<h1 style="margin:var(--s-4) 0 var(--s-2)">الموضوعات</h1>
    <p class="lead" style="margin-bottom:var(--s-4)">${ar(TOPICS.length)} موضوعًا بأعداد الأحاديث المطابقة في الكتب التسعة.</p>
    <div class="topic-grid">${TOPICS.map((t, i) => topicCard(i)).join('')}</div>`;
}
async function viewTopic(i) {
  const t = TOPICS[i]; if (!t) return view404();
  setTitle(t[0]);
  const cnt = cache.topics?.[i];
  mainEl.innerHTML = `
    <div class="crumb"><a href="#/topics">الموضوعات</a>${ICON.arrow}<span>${esc(t[0])}</span></div>
    <div class="hadith-head">
      <span class="starnum">${star8}<span>${iconFor(i)}</span></span>
      <div><h1 style="font-size:var(--f-23)">${esc(t[0])}</h1>
      <p class="small" style="margin:2px 0 0">${cnt ? ar(cnt) + ' حديثًا مطابقًا في الكتب التسعة' : ''}</p></div>
    </div>
    <div class="filters">${t[1].map(k => `<span class="chip">${esc(k)}</span>`).join('')}</div>
    <a class="btn gold wide" href="#/search?q=${encodeURIComponent(t[1][0])}">${ICON.search} ابحث عن «${esc(t[1][0])}» في كل الكتب</a>
    <h2 style="margin:var(--s-4) 0 var(--s-3)">نماذج من الأحاديث</h2>
    <div id="topicList">${skeletonRows(3)}</div>`;
  try {
    const data = await loadBook('bukhari');
    const keys = t[1].map(norm);
    const hits = [];
    for (const h of data.list) {
      const nh = h.norm || (h.norm = norm(h.t));
      if (keys.some(k => nh.includes(k))) { hits.push(h); if (hits.length >= 12) break; }
    }
    document.getElementById('topicList').innerHTML = hits.length ? hits.map(h => `
      <a class="result" href="#/h/bukhari/${h.n}">
        <div class="r-top"><span class="starnum sm">${star8}<span>${ar(h.n)}</span></span><span class="r-book">صحيح البخاري</span></div>
        <div class="r-txt">${esc(snippet(h.t, keys.map(k=>k), 40, 220))}</div>
      </a>`).join('') + `<p class="small" style="text-align:center">نماذج من صحيح البخاري — الأعداد الكاملة في البحث.</p>`
      : stateEmpty('لا نماذج في البخاري', 'هذا الموضوع لا يظهر في الكتاب المحمّل. استخدم زر البحث للوصول إلى الكتب كلها.');
  } catch (e) { document.getElementById('topicList').innerHTML = stateError(e); }
}

/* ------------------------------- المفضلة ------------------------------- */
async function viewFavorites() {
  setTitle('المفضلة');
  const list = favList();
  if (!list.length) {
    mainEl.innerHTML = `<h1 style="margin:var(--s-4) 0 var(--s-3)">المفضلة</h1>
      ${stateEmpty('لا محفوظات بعد', 'اضغط «حفظ» في أي حديث ليظهر هنا، وتبقى محفوظة في متصفحك.', `<a class="btn gold" href="#/">اذهب إلى الرئيسية</a>`)}`;
    return;
  }
  const sort = store.get('favSort', 'new');
  const books = [...new Set(list.map(f => f.book))];
  const tab = store.get('favTab', 'all');
  let items = tab === 'all' ? list.slice() : list.filter(f => f.book === tab);
  if (sort === 'new') items.sort((a, b) => b.at - a.at); else items.sort((a, b) => (bookOf(a.book).name).localeCompare(bookOf(b.book).name) || a.num - b.num);
  mainEl.innerHTML = `<h1 style="margin:var(--s-4) 0 var(--s-3)">المفضلة <span class="small">(${ar(list.length)})</span></h1>
    <div class="tabs">
      <button class="chip ${tab === 'all' ? 'on' : ''}" data-tab="all">الكل</button>
      ${books.map(b => `<button class="chip ${tab === b ? 'on' : ''}" data-tab="${b}">${esc(bookOf(b).name)}</button>`).join('')}
      <button class="chip" id="sortBtn">${sort === 'new' ? 'الأحدث أولًا' : 'حسب الكتاب'}</button>
    </div>
    <div class="list" id="favList"></div>`;
  const paint = () => {
    document.getElementById('favList').innerHTML = items.map(f => {
      const b = bookOf(f.book);
      return `<div class="row">
        <div class="grow">
          <a href="#/h/${f.book}/${f.num}" style="color:inherit;text-decoration:none">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px"><span class="starnum sm">${star8}<span>${ar(f.num)}</span></span><span class="r-book">${esc(b.name)}</span></div>
            <span class="small">اضغط لفتح الحديث</span>
          </a>
        </div>
        <button class="iconbtn trash" data-del="${f.book}:${f.num}" aria-label="حذف من المفضلة">${ICON.trash}</button>
      </div>`;
    }).join('');
    document.getElementById('favList').querySelectorAll('[data-del]').forEach(btn => btn.addEventListener('click', () => {
      const [bk, nm] = btn.dataset.del.split(':');
      const removed = toggleSave(bk, +nm);
      toast('أُزيل من المفضلة', { label: 'تراجع', run: () => { toggleSave(bk, +nm); viewFavorites(); } });
      viewFavorites();
    }));
  };
  paint();
  mainEl.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { store.set('favTab', b.dataset.tab); viewFavorites(); }));
  document.getElementById('sortBtn').addEventListener('click', () => { store.set('favSort', sort === 'new' ? 'book' : 'new'); viewFavorites(); });
}

/* ------------------------------- الإشعارات ------------------------------- */
function notifications() {
  const read = store.get('notifRead', []);
  const t = todayCairo();
  const days = ((cache.daily && cache.daily.days) || []).filter(d => d.d <= t);
  return days.slice(-12).reverse().map(d => ({ id: d.d, date: d.d, text: d.t, book: d.b, num: d.n, link: d.l, read: read.includes(d.d) }));
}
async function viewNotifications() {
  setTitle('الإشعارات');
  await loadDaily().catch(() => null);
  const items = notifications();
  mainEl.innerHTML = `<h1 style="margin:var(--s-4) 0 var(--s-3)">الإشعارات</h1>
    <div class="filters"><button class="chip" id="readAll">${ICON.check} تعليم الكل كمقروء</button></div>
    <div class="list">${items.map(n => {
      const b = BOOKS.find(x => x.name === n.book) || BOOKS[0];
      return `<a class="row ${n.read ? '' : 'unread'}" href="#/h/${b.id}/${n.num}" style="text-decoration:none;color:inherit">
        ${n.read ? '' : '<span class="dot" aria-label="غير مقروء"></span>'}
        <span class="grow"><b style="font-size:var(--f-15)">حديث اليوم · ${esc(arDate(n.date))}</b>
        <span class="small" style="display:block;margin-top:2px">${esc(n.book)} — حديث ${ar(n.num)}</span>
        <span style="display:block;font-family:'Amiri',serif;font-size:var(--f-18);line-height:1.9;margin-top:4px">${esc(n.text.slice(0, 150))}…</span></span>
      </a>`;
    }).join('')}</div>`;
  document.getElementById('readAll').addEventListener('click', () => {
    store.set('notifRead', items.map(n => n.id));
    viewNotifications(); setUnreadDot(); toast('تم تعليم الكل كمقروء');
  });
  items.forEach(n => { if (!n.read) { const r = store.get('notifRead', []); if (!r.includes(n.id)) { r.push(n.id); store.set('notifRead', r); } } });
}

/* ------------------------------- القدسي ------------------------------- */
async function viewQudsi() {
  setTitle('الأحاديث القدسية');
  mainEl.innerHTML = `<h1 style="margin:var(--s-4) 0 var(--s-2)">الأحاديث القدسية</h1>
    <p class="lead" style="margin-bottom:var(--s-3)">الأحاديث القدسية كما وردت في نسخة المصدر نفسها المستخدمة في الموقع.</p>
    <div id="qList">${skeletonRows(4)}</div>`;
  try {
    const url = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@df57907be35291c91ad6a6691180e22ca9920784/editions/ara-qudsi.min.json';
    const r = await fetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const list = (j.hadiths || []).slice(0, 40);
    document.getElementById('qList').innerHTML = list.map(h => `
      <div class="card" style="margin-bottom:12px">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><span class="starnum sm">${star8}<span>${ar(h.hadithnumber)}</span></span><span class="small">حديث قدسي</span></div>
        <p class="matn" style="font-size:var(--f-18);line-height:2">${esc(h.text)}</p>
      </div>`).join('') || stateEmpty('لا بيانات', 'لم تُرجع النسخة أحاديث.');
  } catch (e) {
    document.getElementById('qList').innerHTML = stateError(e);
  }
}

/* ------------------------------- صفحات ثابتة ------------------------------- */
function viewPrivacy() {
  setTitle('الخصوصية');
  mainEl.innerHTML = `<h1 style="margin:var(--s-4) 0 var(--s-3)">الخصوصية</h1>
  <div class="prose">
    <p>هذه معاينة تصميم. لا حساب ولا تسجيل، ولا تُرسل بيانات إلى أي جهة من هذه الصفحة.</p>
    <h2>ما يُحفظ في متصفحك</h2>
    <ul>
      <li>المفضلة وما حفظته من أحاديث.</li>
      <li>آخر موضع قراءة، وآخر عمليات البحث.</li>
      <li>الوضع الليلي/النهاري وحجم الخط.</li>
    </ul>
    <p>كل ذلك محفوظ في ذاكرة المتصفح المحلية فقط، ويُمسح بمسح بيانات الموقع.</p>
    <h2>البيانات</h2>
    <p>نصوص الأحاديث والأحكام تُجلب من ملفات الموقع نفسها، وتُعرض كما هي بلا تغيير حرف.</p>
  </div>`;
}

function view404() {
  setTitle('صفحة غير موجودة');
  mainEl.innerHTML = `<div style="padding-top:var(--s-5)">
    <div class="state">
      <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="40"/><path d="M44 46l32 28M76 46 44 74"/></svg>
      <h3>الصفحة غير موجودة</h3>
      <p>الرابط الذي فتحته لا يقابل صفحة في هذا الموقع.</p>
      <a class="btn gold" href="#/">${ICON.back} رجوع إلى الرئيسية</a>
    </div></div>`;
}

/* ------------------------------- تقرير البريف ------------------------------- */
const REPORT = [
  ['الرئيسية', 'رأس بالنقش، بحث كبير، اقتراحات، حديث اليوم (قراءة/نسخ/مشاركة/حفظ)، تابع القراءة، أقسام ٢×٢، أغلفة، موضوعات', 1],
  ['المكتبة', 'شبكة أغلفة: الاسم، المؤلف، سنة الوفاة، عدد الأحاديث، شريط التقدّم', 1],
  ['صفحة الكتاب', 'غلاف علوي، نبذة المصدر، بحث داخل الكتاب، فهرس أبواب مرقّم بعدد الأحاديث، انتقال برقم الحديث', 1],
  ['صفحة الحديث', 'مسار، رقم في نجمة، شارة الدرجة واسم من حكم، سند مموّه ١٨px، متن ٢٣px، شريط أدوات ثابت، شرح قابل للطي، نفس الباب، السابق/التالي بالأزرار والسحب، شريط تقدم', 1],
  ['البحث', 'فلاتر الكتاب والدرجة، عدد النتائج، آخر عمليات البحث، تمييز بلا قطع حروف، هيكل تحميل', 1],
  ['الموضوعات', 'بطاقات بأيقونة ولون وعدد، وصفحة لكل موضوع', 1],
  ['المفضلة', 'تبويب حسب الكتاب، ترتيب، حذف مع تراجع', 1],
  ['الإشعارات', 'تمييز غير المقروء، تعليم الكل كمقروء', 1],
  ['القدسي', 'صفحة أحاديث قدسية من نسخة المصدر', 1],
  ['المنسوخ والضعيف', 'صفحة مستقلة — غير موجودة كبيانات في الموقع', 0],
  ['٤٠٤ وصفحات ثابتة', 'نفس الرأس والنظام، زر رجوع للرئيسية', 1],
  ['التنقل', 'علوي (الاسم، تبديل الوضع، الإشعارات) وسفلي بخمسة تبويبات ومؤشر، وقائمة جانبية على الكمبيوتر', 1],
  ['الحالات', 'تحميل، فارغة برسمة، خطأ مع إعادة المحاولة', 1],
  ['الجودة', 'تركيز كيبورد، تسميات أيقونات، أزرار ٤٤px، بلا تمرير أفقي، بلا محتوى خلف الشريط السفلي', 1]
];
function viewReport() {
  setTitle('تقرير البريف');
  mainEl.innerHTML = `<h1 style="margin:var(--s-4) 0 var(--s-2)">تقرير مطابقة البريف</h1>
    <p class="lead" style="margin-bottom:var(--s-3)">كل بند من بنود البريف وحالته في هذه المعاينة.</p>
    <div style="overflow-x:auto">
    <table class="tbl"><thead><tr><th>الصفحة / البند</th><th>التفاصيل</th><th>الحالة</th></tr></thead>
    <tbody>${REPORT.map(([p, d, ok]) => `<tr><td>${esc(p)}</td><td>${esc(d)}</td><td class="${ok ? 'y' : 'n'}">${ok ? 'مطبّق' : 'غير مطبّق'}</td></tr>`).join('')}</tbody></table>
    </div>
    <p class="small" style="margin-top:var(--s-3)">صفحات SEO الساكنة في الموقع الحي (h/*.html و topic-t*.html و sitemap) لم تُحوَّل بعد إلى هذا النظام؛ البريف طبّقته على مسارات التطبيق.</p>`;
}

/* ------------------------------- التهيئة ------------------------------- */
async function init() {
  theme.init();
  const tp = new URLSearchParams(location.search).get('theme');
  if (tp === 'dark' || tp === 'light') { store.set('theme', tp); theme.apply(tp); }
  document.getElementById('themeBtn').addEventListener('click', () => theme.toggle());
  document.getElementById('notifBtn').addEventListener('click', () => go('#/notifications'));
  window.addEventListener('hashchange', route);
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
      e.preventDefault(); const s = mainEl.querySelector('input[type=search]'); if (s) s.focus();
    }
  });
  try {
    const r = await fetch(ROOT + 'd-topics.json'); if (r.ok) { const j = await r.json(); cache.topics = j.counts || {}; }
  } catch (e) {}
  await route();
}
document.addEventListener('DOMContentLoaded', init);
