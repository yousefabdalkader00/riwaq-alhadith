"use strict";

/* ترحيل مفاتيح التخزين القديمة (rawda_ وmawsua_) إلى riwaq_*:
   ينسخ القديم إلى الجديد فقط إن غاب الجديد، ثم يحذف القديم بعد نجاح
   الترحيل أو وجود الجديد أصلًا (بند ١٦) حتى لا تبقى نسخة ثانية من البيانات. */
(function(){try{
  var K=["theme","smode","saved","notes","lists","favs","bm","prog","goal","lead","font","stats","recent","reader_v1","daily_v1","activity","ios_hint"];
  var PREF=["rawda_","mawsua_"];
  for(var p=0;p<PREF.length;p++)for(var i=0;i<K.length;i++){
    var ok=PREF[p]+K[i], nk="riwaq_"+K[i], v=null;
    try{v=localStorage.getItem(ok);}catch(e){continue;}
    if(v===null)continue;
    var cur=null;try{cur=localStorage.getItem(nk);}catch(e){}
    if(cur!==null&&cur!==""){try{localStorage.removeItem(ok);}catch(e){}continue;}
    try{localStorage.setItem(nk,v);
      if(localStorage.getItem(nk)===v)localStorage.removeItem(ok);
    }catch(e){/* فشل الترحيل: يبقى القديم كما هو لمحاولة لاحقة */}
  }
}catch(e){}})();
/* ==================== المصادر ==================== */
/* مصدر الكتب السبعة مثبّت على كوميت كامل لا على فرع «1» المتحرك (بند ٣):
   الكوميت أدناه هو رأس فرع 1 كما تُحقق منه في 2026-12-24، فمحتواه مطابق
   لما كان يقدّمه @1 وقت التثبيت. عند تحديث المصدر عمدًا: غيّر الكوميت هنا
   وارفع CACHE_VER معًا حتى تصل البيانات الجديدة للزائر العائد. */
const FAWAZ = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@df57907be35291c91ad6a6691180e22ca9920784/editions/";
const ABASE = "https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@v1.2.0/db/by_book/the_9_books/";
const QUDSI_URL = FAWAZ + "ara-qudsi.min.json";
const SHARH_ONE = "https://hadeethenc.com/api/v1/hadeeths/one/?language=ar&id=";
const SRC_FAWAZ = "نسخة إلكترونية مطابقة لبيانات دار السلام";
const SRC_AB = "نسخة إلكترونية من بيانات دار السلام";
const SRC_AHMAD = "المكتبة الشاملة ٢٥٧٩٤ «مسند أحمد — ط الرسالة، تحقيق الأرنؤوط» عبر معالجة آلية لمشروع بيانات أحاديث مفتوحة";
const SRC_DARIMI = "المكتبة الشاملة ٢١٧٩٥ «مسند الدارمي — تحقيق حسين أسد» عبر معالجة آلية لمشروع بيانات أحاديث مفتوحة";

const BOOKS = [
  {id:"bukhari",  name:"صحيح البخاري",  src:"fawaz", url:FAWAZ+"ara-bukhari.min.json"},
  {id:"muslim",   name:"صحيح مسلم",     src:"fawaz", url:FAWAZ+"ara-muslim.min.json"},
  {id:"abudawud", name:"سنن أبي داود",  src:"fawaz", url:FAWAZ+"ara-abudawud.min.json"},
  {id:"tirmidhi", name:"سنن الترمذي",   src:"fawaz", url:FAWAZ+"ara-tirmidhi.min.json"},
  {id:"nasai",    name:"سنن النسائي",   src:"fawaz", url:FAWAZ+"ara-nasai.min.json"},
  {id:"ibnmajah", name:"سنن ابن ماجه",  src:"fawaz", url:FAWAZ+"ara-ibnmajah.min.json"},
  {id:"malik",    name:"موطأ مالك",     src:"fawaz", url:FAWAZ+"ara-malik.min.json"},
  {id:"ahmed",    name:"مسند أحمد",     src:"embed-ahmad", srcLabel:SRC_AHMAD},
  {id:"darimi",   name:"سنن الدارمي",   src:"embed-darimi", srcLabel:SRC_DARIMI},
];
const TOTAL_ROWS = 67284; /* احتياطي فقط: المصدر الواحد للأعداد counts.json (totals.with_text) ويُجلب في loadCounts؛ يبقى هذا الرقم لما يتعذّر الجلب (مثل file://) */
let countsTotal=null,countsByBook=null,countsPromise=null; /* تُملأ من counts.json في loadCounts */
const CACHE_VER = 17; /* ١٧: تغيّر تطبيع الهمزة على الواو والياء، فيلزم إعادة بناء h.norm المخزَّن */ /* سياسة الكاش: يُرفع مع أي تحديث لبيانات الكتب أو ملفات d-*.gz */
const BASE=(typeof window!=="undefined"&&window.__RIWAQ_BASE)||"";
const MATN_REF=/^(بمثله|نحوه|مثله|بمعناه|بنحو|بمثل حديث|بمثل هذا|مثل حديث|نحو حديث)/;

/* ==================== التطبيع (يُحسب مرة واحدة عند التحميل) ==================== */
const DIACRITICS = /[ً-ْٰـ]/g;
function normalize(s){
  return String(s==null?"":s).replace(DIACRITICS,"")
    .replace(/[أإآٱ]/g,"ا").replace(/ء/g,"ا")
    .replace(/[ؤئ]/g,"") /* الهمزة على الواو أو الياء تُطوى: «مسؤول» و«مسئول» تصيران «مسول» */
    .replace(/ة/g,"ه").replace(/ى/g,"ي")
    .replace(/[^ء-غف-ي٠-٩0-9\s]/g," ")
    .replace(/\s+/g," ").trim();
}
/* نسخة مع خريطة: كل حرف مُطبَّع -> موضعه في النص الأصلي (للتظليل الدقيق) */
function normalizeWithMap(s){
  let out="", map=[];
  for(let i=0;i<s.length;i++){
    let c=s[i], code=s.charCodeAt(i);
    if((code>=0x64B&&code<=0x652)||code===0x670||code===0x640) continue; // تشكيل وتطويل
    if(c==="أ"||c==="إ"||c==="آ"||c==="ٱ") c="ا";
    else if(c==="ء") c="ا";
    else if(c==="ؤ"||c==="ئ") continue; // الهمزة على واو/ياء تُطوى مثل normalize تمامًا
    else if(c==="ة") c="ه";
    else if(c==="ى") c="ي";
    if(!/[ء-غف-ي٠-٩0-9\s]/.test(c)) c=" ";
    out+=c; map.push(i);
  }
  return {norm:out, map};
}
/* ==================== مطابقة الموضوعات (حدود الكلمة) ====================
   البحث الحر بالاحتواء يجعل «الرحم» تطابق «الرحمن» و«الحد» تطابق «الحديث».
   هنا نطابق كلمة كاملة مع السماح بحرف عطف/جرّ واحد و«ال» التعريف فقط. */
const TOPIC_RE_CACHE={};
/* مطابقة كلمة واحدة بحدود كلمة:
   «ال» التعريف اختيارية، ولواحق الصرف الشائعة مسموحة للكلمات الطويلة،
   والكلمة القصيرة (٢ حرف) تُطابق كاملة فقط لئلا تطابق «الحد» كلمة «الحديث»،
   والكلمة التي فيها تاء مربوطة تُطابق على نص يحفظ «ة» حتى لا تختلط «العمرة» بـ«عمره». */
function normKeepTa(s){
  return String(s||"").replace(DIACRITICS,"")
    .replace(/[أإآٱ]/g,"ا").replace(/ء/g,"ا").replace(/[ؤئ]/g,"").replace(/ى/g,"ي")
    .replace(/[^ء-غف-ي٠-٩0-9\s]/g," ").replace(/\s+/g," ").trim();
}
const T_SUF4="(?:$|\\s|ا|ه|ات|ين|ون|ان|ها|هم|هن|هما|كم|ك|نا|تين|يه|وا)";
const T_SUF3="(?:$|\\s)";
const T_EXACT="(?:$|\\s)";
const T_POSS="(?:ه|ها|هم|هن|هما|ك|كم|ي|نا)(?:$|\\s)";
function topicRe(term){
  const ta=/ة/.test(term);
  const base=ta?normKeepTa(term):normalize(term);
  if(!base)return null;
  const key=(ta?"T:":"N:")+base;
  if(TOPIC_RE_CACHE[key])return TOPIC_RE_CACHE[key];
  let body=base;
  if(body.startsWith("ال")&&body.length>3)body=body.slice(2);
  const escBody=body.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  const pre=body.length>=3?"(?:^|\\s)[وبكلف]?(?:ال)?":"(?:^|\\s)(?:ال)?";
  let re;
  if(ta){
    const tBody=body.replace(/ة$/,"ت");
    const escT=tBody.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
    re=new RegExp(pre+escBody+T_SUF4+"|"+pre+escT+T_POSS);
  }else{
    const suf=body.length>=4?T_SUF4:(body.length===3?T_SUF3:T_EXACT);
    re=new RegExp(pre+escBody+suf);
  }
  const obj={re:re,ta:ta};
  TOPIC_RE_CACHE[key]=obj;
  return obj;
}
function topicHit(row,terms){
  if(!row)return false;
  const norm=row.norm||"";
  for(const term of terms){
    const r=topicRe(term);
    if(!r)continue;
    if(r.ta){
      const nt=row._ta||(row._ta=normKeepTa(row.t||""));
      if(r.re.test(nt))return true;
    }else if(norm&&r.re.test(norm))return true;
  }
  return false;
}
const AR_DIGITS="٠١٢٣٤٥٦٧٨٩";
/* esc/arNum دفاعيتان: تقبلان أي قيمة (null/رقم/كائن) وتعيدان نصًا مهربًا دائمًا،
   فلا يمر رقم حديث ملوث من مصدر خارجي إلى innerHTML دون تهريب (بند ٤). */
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const arNum=n=>esc(String(n==null?"":n).replace(/\d/g,d=>AR_DIGITS[d]));
/* رقم حديث صالح للعرض والربط فقط: صحيح أو عشري (مسلم ٧٢٨٫٠١) أو «ملحق N» (أحمد) */
const HNUM_RE=/^(?:\d+(?:\.\d+)?|ملحق \d+)$/;
const validHadithNum=n=>HNUM_RE.test(String(n==null?"":n).trim());

/* ==================== ترجمة الأحكام والمحدثين ==================== */
const SCHOLARS_AR={
  "Al-Albani":"الألباني","Ahmad Muhammad Shakir":"أحمد محمد شاكر","Zubair Ali Zai":"زبير علي زائي",
  "Shuaib Al Arnaut":"شعيب الأرناؤوط","Muhammad Muhyi Al-Din Abdul Hamid":"محمد محيي الدين عبد الحميد",
  "Muhammad Fouad Abd al-Baqi":"محمد فؤاد عبد الباقي","Abu Ghuddah":"عبد الفتاح أبو غدة",
  "Salim al-Hilali":"سليم الهلالي","Bashar Awad Maarouf":"بشار عواد معروف","Darussalam":"دار السلام"
};
const scholarAr=n=>SCHOLARS_AR[n]||n;
const GRADE_TOKENS=[
  [/\bVery Daif\b/g,"شديد الضعف"],[/\bSahih\b/g,"صحيح"],[/\bHasan\b/g,"حسن"],[/\bDaif\b|\bDaeef\b/g,"ضعيف"],
  [/\bIsnaad\b|\bSanad\b/g,"الإسناد"],[/\bLighairihi\b/g,"لغيره"],[/\bMunkar\b/g,"منكر"],
  [/\bMaudu\b|\bMawdu\b/g,"موضوع"],[/\bBatil\b/g,"باطل"],[/\bShadh\b/g,"شاذ"],[/\bMalool\b/g,"معلول"],
  [/\bMaqtu\b/g,"مقطوع"],[/\bMauquf\b|\bMuquf\b/g,"موقوف"],[/\bMursal\b/g,"مرسل"],[/\bVery\b/g,"شديد"],
  [/\bAgreed Upon\b/g,"متفق عليه"],[/\bBukhari\b/g,"البخاري"],[/\bMuslim\b/g,"مسلم"],[/\bMukhtasar\b/g,"مختصر"],
  [/\bAfter\b/g,"بعد"],[/\bAnd\b/g,"و"],[/\bMutawatir\b/g,"متواتر"],[/\bMatn\b/g,"المتن"],
  [/\bHadith\b/g,"الحديث"],[/\bWitness\b/g,"شاهد"],[/\bThrough Last\b/g,"حتى"]
];
const GRADE_GLOSS={
 "شاذ":"حديث يخالف فيه الراوي الثقة من هو أوثق منه، فيُردّ المخالف.",
 "منكر":"حديث يخالف فيه الراوي الضعيف الثقات، أو ينفرد به من لا يُحتمل تفرّده.",
 "متروك":"حديث شديد الضعف، لاتهام راويه بالكذب أو كثرة غلطه.",
 "موضوع":"مكذوب على النبي ﷺ، وهو شرّ الضعيف.",
 "ضعيف":"لم تجتمع فيه شروط الصحة ولا الحسن.",
 "حسن لغيره":"ضعيف قويّ بكثرة الطرق، فيُعمل به.",
 "صحيح لغيره":"حسن لذاته يرقى إلى الصحة بكثرة الطرق.",
 "إسناد صحيح":"صحّة السند لا تستلزم صحّة المتن عند غيره.",
 "إسناد حسن":"السند حسن، والحكم على المتن يبقى موضع نظر.",
 "حسن صحيح":"ثبت من طريق حسن ومن طريق صحيح.",
 "صحيح":"اتصل سنده بعدول ضابطين بلا شذوذ ولا علة."
};
function gradeGloss(g){
  const key=String(g||"").replace(/\s+/g," ").trim();
  if(GRADE_GLOSS[key])return GRADE_GLOSS[key];
  for(const k in GRADE_GLOSS){ if(key.includes(k)) return GRADE_GLOSS[k]; }
  return "";
}
function gradeAr(g){
  if(!g||g==="-")return"";
  let out=g;
  /* فصل التخريج عن الدرجة: «Sahih Bukhari (142)» إحالة لموضعه في الصحيح لا درجة */
  out=out.replace(/Sahih\s*-?\s*Bukhari\s+And\s+Muslim/gi,"أخرجه البخاري ومسلم")
         .replace(/Isnaad\s+Sahih\s+Bukhari\s+And\s+Muslim/gi,"إسناده صحيح، أخرجه البخاري ومسلم")
         .replace(/Sahih\s+Bukhari\s*\((\d+)\)/gi,"في صحيح البخاري ($1)")
         .replace(/Sahih\s+Muslim\s*\((\d+)\)/gi,"في صحيح مسلم ($1)")
         .replace(/^Sahih\s+Bukhari$/gi,"أخرجه البخاري")
         .replace(/^Sahih\s+Muslim$/gi,"أخرجه مسلم");
  for(const [re,ar]of GRADE_TOKENS)out=out.replace(re,ar);
  return out;
}
/* التضعيف: أوصاف صريحة بالضعف؛ «شاذ» و«مرسل» لا تُحسب تضعيفًا إذا اقترنت بـ«صحيح/حسن» في نفس الوصف */
const WEAK_RE=/da'?i+f|daeef|batil|maudu|mawdu|munkar|malool|matruk/i;
const isWeakGrade=g=>{
  if(!g)return false;
  if(WEAK_RE.test(g))return true;
  const strong=/sahih|hasan/i.test(g);
  if(/shadh|mursal/i.test(g)&&!strong)return true;
  return false;
};

/* ==================== التخزين المؤقت (IndexedDB) ==================== */
function idbOpen(){
  return new Promise((res,rej)=>{
    let req;
    try{req=indexedDB.open("mawsua-hadith",1);}catch(e){return rej(e);}
    req.onupgradeneeded=()=>{req.result.createObjectStore("books");};
    req.onsuccess=()=>res(req.result);
    req.onerror=()=>rej(req.error);
  });
}
async function idbGet(key){
  try{
    const db=await idbOpen();
    return await new Promise((res,rej)=>{
      const tx=db.transaction("books","readonly").objectStore("books").get(key);
      tx.onsuccess=()=>res(tx.result); tx.onerror=()=>rej(tx.error);
    });
  }catch(e){return null;}
}
async function idbSet(key,val){
  try{
    const db=await idbOpen();
    await new Promise((res,rej)=>{
      const tx=db.transaction("books","readwrite").objectStore("books").put(val,key);
      tx.onsuccess=()=>res(); tx.onerror=()=>rej(tx.error);
    });
  }catch(e){/* بلا كاش — التطبيق يستمر */}
}
async function idbClear(){
  try{
    const db=await idbOpen();
    await new Promise((res,rej)=>{
      const tx=db.transaction("books","readwrite").objectStore("books").clear();
      tx.onsuccess=()=>res(); tx.onerror=()=>rej(tx.error);
    });
  }catch(e){}
}

/* ==================== الجلب بمهلة ونسبة تقدم (بند ٢) ====================
   مهلة خمول ١٠ ثوانٍ: يُلغى الجلب إن لم تصل الترويسات أو توقف تدفق البيانات
   ١٠ ثوانٍ، دون قطع تحميل بطيء لكنه يتقدم (كتاب كامل على اتصال ضعيف). */
const FETCH_TIMEOUT_MS=10000;
function fetchTimed(url,opts){
  const ctl=(typeof AbortController!=="undefined")?new AbortController():null;
  const timer=ctl?setTimeout(()=>{try{ctl.abort();}catch(e){}},FETCH_TIMEOUT_MS):null;
  const p=fetch(url,Object.assign({},opts||{},ctl?{signal:ctl.signal}:{}));
  const done=()=>{if(timer)clearTimeout(timer);};
  p.then(done,done);
  return p;
}
async function fetchWithProgress(url,onP){
  const ctl=(typeof AbortController!=="undefined")?new AbortController():null;
  let timer=null;
  const arm=()=>{if(!ctl)return;if(timer)clearTimeout(timer);
    timer=setTimeout(()=>{try{ctl.abort();}catch(e){}},FETCH_TIMEOUT_MS);};
  const disarm=()=>{if(timer)clearTimeout(timer);timer=null;};
  arm();
  try{
    const res=await fetch(/^https?:/.test(url)?url:BASE+url,ctl?{signal:ctl.signal}:undefined);
    if(!res.ok)throw new Error("HTTP "+res.status);
    const enc=(res.headers.get("content-encoding")||"identity").toLowerCase();
    /* مع gzip/br يكون content-length حجمًا مضغوطًا بينما العدّاد يفكّ الضغط، فتظهر نسبة أكبر من ١٠٠٪ */
    const total=(enc==="identity")?+res.headers.get("content-length")||0:0;
    if(!res.body||!res.body.getReader){
      onP&&onP(0,0);
      return await res.text();
    }
    const reader=res.body.getReader();
    const chunks=[];let got=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      arm(); /* البيانات تتدفق: تُصفَّر مهلة الخمول */
      chunks.push(value);got+=value.length;
      onP&&onP(got,total);
    }
    const buf=new Uint8Array(got);let off=0;
    for(const c of chunks){buf.set(c,off);off+=c.length;}
    return new TextDecoder("utf-8").decode(buf);
  }finally{disarm();}
}

/* ==================== نماذج البيانات ==================== */
/* النموذج الموحد: {n:رقم, t:نص, norm:مُطبَّع, g:[[عالم,حكم_عربي,ضعيف?]], weak:هل ضعّفه أحد} */
const state={browse:false,loadP:{},loading:{},cached:{},direct:null,fBooks:new Set(),fGrade:"",sort:"",fNumFrom:"",fNumTo:"",fChapter:"",tpMode:"all",books:{},failedBooks:{},qudsi:null,qudsiMatch:{},sharhCache:{},currentBook:null,tab:"all",matnOnly:false,matnStyle:2,colorStyle:"a",query:"",scope:"book",page:0,list:[],chapter:null,resumeFrom:null,topic:null,searchMode:"all",view:"home"};
try{const _sm=localStorage.getItem("riwaq_smode");if(_sm&&["all","phrase","any","isnad"].indexOf(_sm)>=0)state.searchMode=_sm;}catch(e){}

/* تضعيف بالأحكام العربية (طبعة الرسالة / تحقيق حسين أسد) */
function isWeakGradeAr(g){
  if(!g)return false;
  if(/ضعيف|موضوع|باطل|منكر|معلول|مترك/.test(g))return true;
  if(/شاذ|مرسل/.test(g)&&!/صحيح|حسن/.test(g))return true;
  return false;
}

/* بديل فك الضغط للمتصفحات القديمة التي لا تدعم DecompressionStream */
let pakoP=null;
function ensurePako(){
  if(window.pako)return Promise.resolve(window.pako);
  if(pakoP)return pakoP;
  pakoP=new Promise((res,rej)=>{
    const s=document.createElement("script");
    s.src="https://cdn.jsdelivr.net/npm/pako@2.1.0/dist/pako_inflate.min.js";s.integrity="sha384-taEjHL+GUvC8IhXeCaTNUxz3O8ItsajGFLDFj4v/VJvM24HU36qP/6sRpuAGGfeT";s.crossOrigin="anonymous";
    s.onload=()=>window.pako?res(window.pako):rej(new Error("pako"));
    s.onerror=()=>{try{s.remove();}catch(e){}pakoP=null;rej(new Error("pako"));};
    document.head.appendChild(s);
  });
  return pakoP;
}
async function gunzipBytes(bytes){
  if(typeof DecompressionStream!=="undefined"){
    const ds=new DecompressionStream("gzip");
    const buf=await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
    return new TextDecoder("utf-8").decode(buf);
  }
  const pako=await ensurePako();
  return pako.ungzip(bytes,{to:"string"});
}
async function fetchGzPart(u){
  /* إعادة محاولة للجزء الفاشل وحده (بند ٨): فشل شريحة من مسند أحمد
     لا يعيد تحميل الشرائح السليمة. رقم النسخة موحد مع نسخة الكاش. */
  const full=BASE+u+(u.indexOf("?")>=0?"&":"?")+"v="+CACHE_VER;
  let lastErr=null;
  for(let attempt=1;attempt<=2;attempt++){
    try{
      const r=await fetchTimed(full);
      if(!r.ok)throw new Error("HTTP "+r.status);
      return await r.blob();
    }catch(e){
      lastErr=e;
      if(attempt<2)await new Promise(res=>setTimeout(res,800));
    }
  }
  throw lastErr||new Error("fetchGz");
}
async function fetchGz(url){
  const urls=Array.isArray(url)?url:[url];
  let bl;
  try{bl=await Promise.all(urls.map(fetchGzPart));}
  catch(e){throw new Error("تعذّر تحميل ملفات الموقع. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.");}
  try{
    return await gunzipBytes(new Uint8Array(await new Blob(bl).arrayBuffer()));
  }catch(e){
    throw new Error("تعذّر فك ضغط ملفات الموقع على هذا المتصفح. حدّث المتصفح (كروم أو سفاري حديث) ثم أعد المحاولة.");
  }
}
let SHARH_MAP=null,SPLIT_MAP=null,CHAPTERS=null,mapsPromise=null,chaptersPromise=null;
/* وعد واحد مشترك لـd-chapters.gz: ensureMaps وensureChapters (اقتراحات البحث)
   يجتمعان على الجلب نفسه فلا يُجلب الملف مرتين، والفشل يصفّر الوعد لإعادة المحاولة. */
function ensureChapters(){
  if(CHAPTERS)return Promise.resolve(CHAPTERS);
  if(chaptersPromise)return chaptersPromise;
  chaptersPromise=fetchGz("d-chapters.gz").then(t=>{if(!CHAPTERS)CHAPTERS=JSON.parse(t);return CHAPTERS;}).catch(()=>{chaptersPromise=null;return null;});
  return chaptersPromise;
}
function ensureMaps(){
  if(mapsPromise)return mapsPromise;
  mapsPromise=(async()=>{
    const [a,c,d]=await Promise.all([
      fetchGz("d-sharhmap.gz"),loadMatn(),ensureChapters()]);
    if(!d)throw new Error("chapters");
    SHARH_MAP=JSON.parse(a);SPLIT_MAP=c;
  })().catch((e)=>{
    /* لا نحتفظ بوعد مرفوض: أي فشل شبكة لازم يسمح بمحاولة جديدة عند الضغط على «إعادة المحاولة».
       CHAPTERS لا تُصفَّر: إن نجح جلبها وحدها تبقى صالحة في الكاش المشترك. */
    mapsPromise=null;SHARH_MAP=null;SPLIT_MAP=null;
    throw e;
  });
  return mapsPromise;
}
let matnDone=false;
async function loadMatn(){
  if(matnDone&&window.MATN)return matnParsed(window.MATN);
  /* الملفات الأربعة مستقلة (كلٌّ يضيف مفاتيحه إلى window.MATN) فتُحمَّل بالتوازي */
  await Promise.all([1,2,3,4].map(i=>new Promise((res,rej)=>{
    const s=document.createElement("script");
    s.src="d-matn-"+i+".js?v=3";
    s.onload=res;
    s.onerror=()=>{try{s.remove();}catch(e){}rej(new Error("matn data "+i));};
    document.head.appendChild(s);
  })));
  matnDone=true;
  return matnParsed(window.MATN||{});
}
/* طبقة الشروح (sharh-patch.js ‏260KB) لا تُحمَّل مع فتح الصفحة (بند ٦):
   تُجلب مرة واحدة عند أول فتح كتاب أو أول بحث شامل، وفشلها لا يعطّل شيئًا
   (تبقى شروح البخاري ومسلم المدمجة في هذا الملف تعمل). */
let sharhPatchP=null;
function ensureSharhPatch(){
  if(sharhPatchP)return sharhPatchP;
  sharhPatchP=new Promise((res,rej)=>{
    if(document.querySelector('script[src*="sharh-patch.js"]')){res();return;}
    const sc=document.createElement("script");
    sc.src="sharh-patch.js?v=34";
    sc.onload=()=>res();
    sc.onerror=()=>{try{sc.remove();}catch(e){}sharhPatchP=null;rej(new Error("sharh-patch"));};
    (document.head||document.documentElement).appendChild(sc);
  });
  return sharhPatchP;
}
function matnParsed(raw){
  const out={};
  for(const b in raw){
    const key=b.split("#")[0]==="ahmad"?"ahmed":b.split("#")[0];
    const o=out[key]||(out[key]={});
    for(const p of raw[b].split(",")){if(!p)continue;const q=p.split(":");o[q[0]]=+q[1];}
    out[key]=o;
  }
  return out;
}
function applySplits(book,list){
  const sm=SPLIT_MAP&&SPLIT_MAP[book.id];
  if(!sm)return;
  for(const k in sm){const it=list[+k];if(it&&typeof sm[k]==="number"&&sm[k]>=0&&sm[k]<it.t.length)it.sp=sm[k];}
}
function parseBook(book,json){
  /* تحقق عند حدود البيانات (بند ٤): رقم غير صالح أو نص غير نصي يُسقَط
     ولا يصل إلى العرض أو الروابط، مهما كان مصدر البيانات. */
  let list=[];
  if(book.src==="embed-ahmad"){
    const titles=(json&&json.titles)||{};
    for(const row of (json&&Array.isArray(json.h)?json.h:[])){
      if(!Array.isArray(row))continue;
      const [n,k,t,g,r]=row;
      if(!validHadithNum(n)||typeof t!=="string")continue;
      const w=isWeakGradeAr(g);
      list.push({n,t,k:typeof titles[k]==="string"?titles[k]:"",g:typeof g==="string"&&g?[["شعيب الأرنؤوط (طبعة الرسالة)",g,w]]:[],weak:w,reason:typeof r==="string"?r:"",rlabel:"حاشية محققي طبعة الرسالة على هذا الحديث"});
    }
  }else if(book.src==="embed-darimi"){
    for(const row of (Array.isArray(json)?json:[])){
      if(!Array.isArray(row))continue;
      const [n,t,g]=row;
      if(!validHadithNum(n)||typeof t!=="string")continue;
      const w=isWeakGradeAr(g);
      list.push({n,t,g:typeof g==="string"&&g?[["حسين سلامة أسد (المحقق)",g,w]]:[],weak:w,reason:typeof g==="string"?g:"",rlabel:"تعليق المحقق حسين أسد على هذا الحديث"});
    }
  }else if(book.src==="fawaz"){
    for(const h of (json&&Array.isArray(json.hadiths)?json.hadiths:[])){
      if(!h||!validHadithNum(h.hadithnumber)||typeof h.text!=="string")continue;
      const grades=[];
      let weak=false;
      for(const g of (Array.isArray(h.grades)?h.grades:[])){
        if(!g||typeof g!=="object")continue;
        const ga=gradeAr(g.grade);
        if(!ga)continue;
        const w=isWeakGrade(g.grade);
        if(w)weak=true;
        grades.push([scholarAr(g.name),ga,w]);
      }
      list.push({n:h.hadithnumber,t:h.text,g:grades,weak});
    }
  }else{
    for(const h of (json&&Array.isArray(json.hadiths)?json.hadiths:[])){
      if(!h||!validHadithNum(h.idInBook)||typeof h.arabic!=="string")continue;
      list.push({n:h.idInBook,t:h.arabic,g:[],weak:false});
    }
  }
  /* التطبيع كسول (normOf): فتح الكتاب لا يطبّع آلاف النصوص دفعة واحدة؛
     يُحسب لكل حديث عند أول بحث يمسّه ويُخزَّن عليه بعدها. */
  return list;
}

function loadBook(book,force,quiet){
  if(state.books[book.id]&&!force)return Promise.resolve(state.books[book.id]);
  if(state.loadP[book.id])return state.loadP[book.id];
  const p=loadBookInner(book,force,quiet).finally(()=>{delete state.loadP[book.id];});
  state.loadP[book.id]=p;return p;
}
async function loadBookInner(book,force,quiet){
  if(state.books[book.id]&&!force)return state.books[book.id];
  state.loading[book.id]=0;updateCards();
  const lbl=(state.cached[book.id]&&!force)?"فتح ":"تحميل ";
  if(!quiet)showOverlay(lbl+book.name,"");else setOverlay(lbl+book.name,"",-1);
  try{
    /* الخرائط المساعدة لا ترهن فتح الكتاب (بند ٧): تُطلب بالتوازي، والكتاب
       المحفوظ يفتح ولو فشلت. عند التحليل الجديد فقط ننتظر استقرارها قبل
       تطبيق تقسيم المتون وحفظ النسخة، حتى لا تُحفظ نسخة بلا تقسيم. */
    const mapsP=ensureMaps().then(()=>true).catch(()=>false);
    let parsed=null;
    if(!force){
      const cached=await idbGet(book.id);
      if(cached&&cached.v===CACHE_VER){
        setOverlay("فتح "+book.name+" من التخزين المؤقت","",-1);
        parsed=cached.data;
      }
    }
    if(!parsed&&(book.src==="embed-ahmad"||book.src==="embed-darimi")){
      setOverlay("فك ضغط "+book.name+" (من ملفات الموقع)","قد يستغرق ثوانٍ لحجم المسند الكامل",-1);
      await tick();
      const txt=await fetchGz(book.src==="embed-ahmad"?["d-ahmad1.gz","d-ahmad2.gz","d-ahmad3.gz"]:"d-darimi.gz");
      setOverlay("تجهيز "+book.name,"",-1);
      await tick();
      parsed=parseBook(book,JSON.parse(txt));
      await mapsP;
      applySplits(book,parsed);
      for(const h of parsed){if(typeof h.t==="string")h.t=h.t.replace(/[\u200e\u200f]+$/,"");}
      idbSet(book.id,{v:CACHE_VER,data:parsed});
    }
    if(!parsed){
      /* احتياطي محلي (P3-4): لو تعطّلت الشبكة الخارجية يُقرأ الكتاب من نسخة
         مضغوطة داخل الموقع، بنفس بيانات المصدر المثبّت أعلاه. المصدر الخارجي
         يبقى الأساس؛ والنسخة المحلية لا تُستخدم إلا عند فشله. */
      let txt=null;
      try{
        txt=await fetchWithProgress(book.url,(got,total)=>{
          if(total){state.loading[book.id]=Math.round(got/total*100);updateCards();setOverlay("تحميل "+book.name,fmtBytes(got)+" من "+fmtBytes(total),Math.round(got/total*100));}
          else setOverlay("تحميل "+book.name,fmtBytes(got),-1);
        });
      }catch(e){
        if(book.src!=="fawaz")throw e;
        setOverlay("تحميل "+book.name,"تعذّر الوصول إلى المصدر الخارجي، نقرأ نسخة الموقع",-1);
        txt=await fetchGz(["d-"+book.id+".gz"]);
      }
      setOverlay("تجهيز "+book.name,"",-1);
      await tick();
      parsed=parseBook(book,JSON.parse(txt));
      await mapsP;
      applySplits(book,parsed);
      for(const h of parsed){if(typeof h.t==="string")h.t=h.t.replace(/[\u200e\u200f]+$/,"");}
      idbSet(book.id,{v:CACHE_VER,data:parsed});
    }else{
      for(const h of parsed){if(typeof h.t==="string")h.t=h.t.replace(/[\u200e\u200f]+$/,"");}
    }
    /* استبعاد ما لا نص له أو رقمه غير صالح (يشمل نسخ الكاش القديمة):
       لا يُعرض ولا يُعدّ ولا يُربط */
    parsed=parsed.filter(h=>h&&validHadithNum(h.n)&&typeof h.t==="string"&&h.t.trim());
    /* إن وصلت الخرائط بعد فتح كتاب محفوظ، تُحدَّث النتائج مرة لإظهار أزرار
       الشرح، بشرط ألا يكون القارئ قد تجاوز الصفحة الأولى حتى لا يفقد موضعه */
    mapsP.then(ok=>{try{
      if(ok&&state.currentBook&&state.currentBook.id===book.id&&state.page<=1&&
         document.querySelector(".h-card")&&!document.querySelector("[data-sharh]"))refreshList();
    }catch(e){}});
    if(!Array.isArray(parsed)||!parsed.length)throw new Error("empty book");
    delete state.failedBooks[book.id];state.books[book.id]=parsed;delete state.loading[book.id];updateCards();
    if(!quiet)hideOverlay();
    return parsed;
  }catch(e){
    delete state.loading[book.id];state.failedBooks[book.id]=true;updateCards();
    if(!quiet)showOverlayError("تعذّر تحميل "+book.name+". تحقق من الاتصال بالإنترنت ثم اضغط إعادة المحاولة.",()=>openBook(book.id,state.pendingDirect));
    throw e;
  }
}
const fmtBytes=b=>b>1048576?(b/1048576).toFixed(1)+" م.ب":Math.round(b/1024)+" ك.ب";
const tick=()=>new Promise(r=>setTimeout(r,10));

/* ==================== الواجهة ==================== */
const app=document.getElementById("app");
const overlay=document.getElementById("overlay"),ovFill=document.getElementById("ovFill"),
      ovTitle=document.getElementById("ovTitle"),ovText=document.getElementById("ovText"),
      ovErr=document.getElementById("ovErr"),ovRetry=document.getElementById("ovRetry"),
      ovSpinner=document.getElementById("ovSpinner");
function showOverlay(title,text){overlay.classList.remove("hidden");ovErr.classList.add("hidden");ovRetry.classList.add("hidden");ovSpinner.classList.remove("hidden");setOverlay(title,text,-1);}
function setOverlay(title,text,pct){
  ovTitle.textContent=title;ovText.textContent=text||"";
  if(pct>=0){ovFill.classList.remove("indet");ovFill.style.width=pct+"%";}
  else{ovFill.classList.add("indet");ovFill.style.width="";}
}
function showOverlayError(msg,retry){
  ovSpinner.classList.add("hidden");
  ovErr.textContent=msg;ovErr.classList.remove("hidden");
  ovRetry.classList.remove("hidden");
  ovRetry.onclick=()=>{showOverlay(ovTitle.textContent,"");retry();};
}
function hideOverlay(){overlay.classList.add("hidden");}

const backBtn=document.getElementById("backBtn");
backBtn.onclick=()=>{ if(state.view==="topic"&&!state.currentBook){state.topic=null;state.query="";hideToast();history.replaceState({sh:1},"",location.pathname);renderTopicsTab();window.scrollTo({top:0,behavior:"smooth"});return;} if((state.currentBook||state.chapter)&&navDepth>0){ try{history.back();}catch(e){} return; } state.currentBook=null;state.query="";state.direct=null;state.directIdx=null;state.browse=false;state.chapter=null;hideToast();history.replaceState({sh:1},"",location.pathname);renderHome(); };

function bookStateInfo(b){
  const n=state.books[b.id];
  if(n)return {cls:"ready",txt:"جاهز · "+arNum(n.length)+" حديثًا"};
  if(b.id in state.loading)return {cls:"loading",txt:"جارٍ التحميل… "+(state.loading[b.id]>0?arNum(state.loading[b.id])+"٪":""),pct:state.loading[b.id]};
  if(state.failedBooks[b.id])return {cls:"fail",txt:"تعذّر التحميل"};
  const cnt=(countsByBook&&countsByBook[b.id])?" · "+arNum(countsByBook[b.id])+" حديثًا":"";
  if(state.cached[b.id])return {cls:"",txt:"محفوظ على جهازك · لم يُفتح بعد"+cnt};
  return {cls:"",txt:"لم يُحمَّل بعد"+cnt};
}
function updateCards(){
  document.querySelectorAll(".book-card[data-id]").forEach(el=>{
    const b=BOOKS.find(x=>x.id===el.dataset.id);
    const i=bookStateInfo(b);
    const st=el.querySelector(".b-state");
    st.className="b-state "+i.cls;st.textContent=i.txt;
    const bar=el.querySelector(".b-bar");
    const open=el.querySelector(".b-open"),rt=el.querySelector(".b-retry");
    if(i.cls==="loading"){bar.classList.remove("hidden");bar.firstChild.style.width=(i.pct>0?i.pct:35)+"%";open.disabled=true;open.setAttribute("aria-busy","true");}
    else{bar.classList.add("hidden");open.disabled=false;open.removeAttribute("aria-busy");}
    rt.classList.toggle("hidden",i.cls!=="fail");
    open.setAttribute("aria-label",b.name+": "+i.txt);
  });
}
async function checkCached(){
  for(const b of BOOKS){
    try{
      const db=await idbOpen();
      const has=await new Promise((res)=>{const r=db.transaction("books","readonly").objectStore("books").count(b.id);r.onsuccess=()=>res(r.result>0);r.onerror=()=>res(false);});
      if(has)state.cached[b.id]=true;
    }catch(e){}
  }
  updateCards();
  /* لا فتح تلقائي لكل الكتب المحفوظة عند الخمول (بند ١٣): عبء ذاكرة على
     الأجهزة الضعيفة بلا حاجة. الكتاب يُفتح عند طلبه أو عند البحث الشامل. */
}
function searchBoxHTML(ph){
  return `<div class="sb-wrap">
    <div class="search-box">
      <input id="q" type="search" enterkeyhint="search" aria-label="ابحث في الأحاديث بكلمة أو جملة" placeholder="${ph}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(state.query||"")}">
      <button class="search-go" id="goBtn" type="button" aria-label="ابدأ البحث">بحث</button>
    </div>
    <div class="sugg hidden" id="sugg" role="listbox" aria-label="اقتراحات البحث"></div>
  </div>
    <div class="q-msg hidden" id="qmsg" role="alert">اكتب كلمة أو جملة للبحث</div>
    <div class="search-hint">اكتب كلمة أو جملة، واختار من الاقتراحات، أو اضغط «بحث».</div>`;
}
function totalRows(){return BOOKS.reduce(function(s,b){return s+((state.books[b.id]||[]).length);},0);}
/* المجموع المعروض: من counts.json (المصدر الواحد)، ولا يُستبدل بمجموع جزئي
   للكتب المحمّلة وحدها؛ بعد تحميل التسعة كلها يطابق مجموعها الفعلي. */
function displayTotal(){
  if(BOOKS.every(function(b){return state.books[b.id];}))return totalRows();
  return countsTotal||TOTAL_ROWS;
}
function loadCounts(){
  if(countsPromise)return countsPromise;
  if(typeof fetch==="undefined")return Promise.resolve(null);
  countsPromise=fetch(BASE+"counts.json?v="+CACHE_VER).then(function(r){return r.ok?r.json():null;}).then(function(d){
    if(!d||!d.totals||!(d.totals.with_text>0))return null;
    countsTotal=d.totals.with_text;
    if(d.books){countsByBook={};for(const b of BOOKS){const v=d.books[b.id]&&d.books[b.id].with_text;if(v>0)countsByBook[b.id]=v;}}
    refreshHomeStats();updateCards();
    return d;
  }).catch(function(){countsPromise=null;return null;});
  return countsPromise;
}
function refreshHomeStats(){try{var e=document.getElementById("hsRows");if(e)e.textContent=arNum(displayTotal());}catch(e){}}
/* ===== هيكلة التبويبات المعتمدة: كل قسم في تبويبه وحده ===== */
function setView(v){
  state.view=v;
  try{document.body.dataset.view=v;}catch(e){}
  try{if(window.__markTab)window.__markTab(v==="topic"?"topics":v);}catch(e){}
}
function resetTabState(){
  state.currentBook=null;state.scope="all";state.direct=null;state.directIdx=null;
  state.chapter=null;state.resumeFrom=null;state.topic=null;state.browse=false;
  state.tab="all";state.tpMode="all";
}
function pageHead(title,sub){
  return `<div class="page-head"><h2>${title}</h2>${sub?`<p>${sub}</p>`:""}<div class="gold-divider" aria-hidden="true"><span>✦</span></div></div>`;
}
function quickGridHTML(){
  const items=[
    ["books","الكتب","الكتب التسعة",'<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 21V5"/><path d="M9 8h6"/>'],
    ["topics","الموضوعات",arNum(TOPICS.length)+" موضوعًا",'<path d="M12 3l2.2 4.9L19.5 9l-3.8 3.6 1 5.2L12 15.2 7.3 17.8l1-5.2L4.5 9l5.3-1.1z"/>'],
    ["search","البحث","في الكتب التسعة",'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'],
    ["fav","المفضلة","محفوظاتك",'<path d="M12 20s-7-4.6-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.4-7 10-7 10z"/>']
  ];
  return `<nav class="quick-grid" aria-label="أقسام الموقع">`+items.map(function(it){
    return `<button type="button" class="quick-card" data-go="${it[0]}"><span class="quick-ico"><svg viewBox="0 0 24 24" aria-hidden="true">${it[3]}</svg></span><span class="quick-txt"><b>${it[1]}</b><small>${it[2]}</small></span></button>`;
  }).join("")+`</nav>`;
}
function bindQuick(root){
  (root||document).querySelectorAll("[data-go]").forEach(function(b){
    b.onclick=function(){goTab(b.dataset.go);};
  });
}
function buildBookGrid(grid,books){
  if(!grid)return;
  grid.innerHTML="";
  for(const b of books){
    const el=document.createElement("div");
    el.className="book-card";el.dataset.id=b.id;
    el.innerHTML=`<button type="button" class="b-open"><div class="b-name">${b.name}</div>
      <div class="b-state"></div><div class="b-bar hidden"><i></i></div>
      ${b.note?'<span class="badge-warn">غير مكتمل في المصدر</span>':""}</button>
      <button type="button" class="b-retry hidden">إعادة المحاولة</button>`;
    el.querySelector(".b-open").onclick=()=>{if(!(b.id in state.loading))openBook(b.id);};
    el.querySelector(".b-retry").onclick=()=>{delete state.failedBooks[b.id];updateCards();openBook(b.id);};
    grid.appendChild(el);
  }
  updateCards();checkCached();loadCounts();
}
function renderHome(){
  if(state.topic){renderTopicView(state.topic);return;}
  if(state.query){renderSearchTab();refreshList();return;}
  backBtn.classList.add("hidden");
  resetTabState();setView("home");
  app.innerHTML=`
    <section class="home-hero masthead">
      <div class="kicker">موسوعة الحديث الشريف</div>
      <h1>رواق الحديث</h1>
      <p>ابحث بالكلمة أو الجملة في الكتب التسعة، مع نسبة كل حديث إلى مصدره.</p>
      <div class="hero-search">${searchBoxHTML("ابحث في الحديث…")}</div>
      <div class="home-stats-line"><b>${arNum(BOOKS.length)}</b> كتب · <b>${arNum(TOPICS.length)}</b> موضوعًا · <b id="hsRows">${arNum(displayTotal())}</b> حديثًا</div>
    </section>
    <div id="dailyCard"></div>
    ${quickGridHTML()}
    <div class="sec-head"><h2>المكتبة</h2><button type="button" class="sec-more" data-go="books">كل الكتب</button></div>
    <div class="books-grid books-preview" id="grid"></div>
`;
  buildBookGrid(document.getElementById("grid"),BOOKS);
  bindSearch(document.getElementById("q"),"all");
  bindQuick(app);
  renderDaily();
}
function renderBooksTab(){
  backBtn.classList.add("hidden");
  resetTabState();state.query="";setView("books");
  app.innerHTML=pageHead("المكتبة",arNum(BOOKS.length)+" كتب · "+arNum(displayTotal())+" حديثًا — اضغط كتابًا لتصفحه")+`
    <div class="books-grid" id="grid"></div>
    <div class="search-hint">البحث يشمل الكتب التسعة. الكتب التي لم تُحمَّل بعد ستُجلب من الإنترنت عند أول بحث، ومنها مسند أحمد والدارمي (يُحمَّلان من ملفات الموقع). الشرح متاح لعدد محدود من الأحاديث، والتفاصيل في «المصادر».</div>
    <div class="lib-row"><a class="mini-btn" href="books.html">فهرس الكتب والموضوعات</a></div>`;
  buildBookGrid(document.getElementById("grid"),BOOKS);
}
function renderTopicsTab(){
  backBtn.classList.add("hidden");
  resetTabState();state.query="";setView("topics");
  app.innerHTML=pageHead("الموضوعات",arNum(TOPICS.length)+" موضوعًا — اختر موضوعًا للبحث عنه في الكتب التسعة")+`
    <div class="topics" id="topics"></div>`;
  renderTopics(true);
  loadTopicCounts();
}
function renderTopicView(t){
  backBtn.classList.remove("hidden");
  state.currentBook=null;state.scope="all";setView("topic");
  app.innerHTML=pageHead("أحاديث "+esc(t[0]),"بحث في الكتب التسعة")+`
    <div class="hero-search">${searchBoxHTML("ابحث في الحديث…")}</div>
    <div class="filters" id="filters"></div>
    <div class="results-meta" id="rmeta" aria-live="polite"></div>
    <div id="list"></div>
    <div id="moreWrap"></div>`;
  bindSearch(document.getElementById("q"),"all");
}
function renderSearchTab(){
  backBtn.classList.add("hidden");
  state.currentBook=null;state.scope="all";state.direct=null;state.directIdx=null;
  state.chapter=null;state.resumeFrom=null;state.topic=null;state.browse=false;
  setView("search");
  let recent=[];
  try{recent=store.get("riwaq_recent",[]).slice(0,6);}catch(e){}
  app.innerHTML=pageHead("البحث","ابحث بالكلمة أو الجملة في الكتب التسعة")+`
    <div class="hero-search">${searchBoxHTML("ابحث في الحديث…")}</div>
    ${recent.length?`<div class="suggest-chips" aria-label="آخر عمليات البحث"><span class="recent-lab">آخر بحث:</span>`+recent.map(function(r){return `<button type="button" class="chip" data-q="${esc(r)}">${esc(r)}</button>`;}).join("")+`</div>`:""}
    <div class="filters" id="filters"></div>
    <div class="results-meta" id="rmeta" aria-live="polite"></div>
    <div id="list"></div>
    <div id="moreWrap"></div>`;
  bindSearch(document.getElementById("q"),"all");
  app.querySelectorAll("[data-q]").forEach(function(b){
    b.onclick=function(){if(window.__goSearch)window.__goSearch(b.dataset.q);};
  });
}
function renderFavTab(){
  backBtn.classList.add("hidden");
  resetTabState();state.query="";setView("fav");
  app.innerHTML=pageHead("المحفوظات","المفضلة والعلامات وقوائم القراءة — تُحفظ في متصفح جهازك فقط")+`
    <div id="statsCard"></div>
    <div id="favSec"></div>
    <div id="libSec"></div>`;
  renderStats();renderFavSection();renderLibSection();
}
function renderSourcesTab(){
  backBtn.classList.add("hidden");
  resetTabState();state.query="";setView("sources");
  app.innerHTML=pageHead("المصادر","مصادر النصوص والأحكام والشروح وحدود التغطية")+`
    <section class="sources-card" id="sourcesCard">${sourcesHTML()}</section>
    <div class="sec-head"><h2>روابط الموقع</h2></div>
    <div class="lib-row">
      <button type="button" class="mini-btn" id="exRandom">حديث عشوائي</button>
      <a class="mini-btn" href="archive.html">أرشيف حديث اليوم</a>
      <a class="mini-btn" href="sitemap.html">خريطة الموقع</a>
      <a class="mini-btn" href="books.html">فهرس الكتب</a>
      <a class="mini-btn" href="privacy.html">سياسة الخصوصية</a>
    </div>`;
  bindSources(document.getElementById("sourcesCard"));
  bindRandom(document.getElementById("exRandom"));
}
function goTab(v){
  hideToast();
  try{history.replaceState({sh:1},"",location.pathname);}catch(e){}
  if(v==="books")renderBooksTab();
  else if(v==="topics")renderTopicsTab();
  else if(v==="search")renderSearchTab();
  else if(v==="fav")renderFavTab();
  else if(v==="sources")renderSourcesTab();
  else{state.query="";state.topic=null;renderHome();}
  window.scrollTo({top:0,behavior:"smooth"});
}
window.RiwaqTabs={go:goTab};

var navInit=false, navPop=false, navDepth=0;
window.addEventListener("popstate",function(){
  navPop=true; navDepth=Math.max(0,navDepth-1);
  var deep=null,matnM=null,topicV=null;
  try{
    var sp=new URLSearchParams(location.search);
    var hv=sp.get("h"), si=sp.get("i"), mv=sp.get("m"), tv=sp.get("t");
    if(tv!=null&&/^[0-9]+$/.test(tv))topicV=+tv-1;
    if(hv){var mm=/^([a-z]+):([0-9]+(?:\.[0-9]+)?)$/.exec(hv);
      if(mm)deep={bid:(mm[1]==="ahmad"?"ahmed":mm[1]),num:mm[2],idx:(si!=null&&/^[0-9]+$/.test(si))?+si:null};}
    else if(mv)matnM=mv;
  }catch(e){}
  if(deep){ setTimeout(function(){navPop=false;},2500); openBook(deep.bid,deep.num,deep.idx); return; }
  if(matnM){ var _mb=(matnM==="ahmad"?"ahmed":matnM);
    setTimeout(function(){navPop=false;},2500);
    if(state.currentBook&&state.currentBook.id===_mb&&state.matnOnly&&state.browse&&state.direct===null)return;
    state.matnOnly=true; state.browse=true;
    try{var _ms=new URLSearchParams(location.search).get("style");if(_ms==="1"||_ms==="2")state.matnStyle=+_ms;}catch(e){}
    openBook(_mb); return; }
  if(topicV!=null && TOPICS[topicV]){ setTimeout(function(){navPop=false;},2500); state.currentBook=null; state.chapter=null; state.browse=false; state.direct=null; state.directIdx=null; state.query=""; runTopic(TOPICS[topicV],true); return; }
  try{
    if(state.topic){ state.topic=null; state.query=""; renderTopicsTab(); return; }
    if(state.chapter){ state.chapter=null; state.browse=false; refreshList(); return; }
    if(state.currentBook){ state.currentBook=null; state.query=""; state.direct=null;state.directIdx=null; state.browse=false; state.chapter=null; hideToast(); renderHome(); return; }
  }finally{ setTimeout(function(){navPop=false;},0); }
});
let openBookFlight=null;
function openBook(id,directN,directI){
  /* طلب الفتح نفسه أثناء تحميله (load/hashchange/نقر مزدوج) لا يفتح مرتين
     ولا يدفع إدخال تاريخ ثانيًا: يرجع الوعد الجاري نفسه. */
  const key=id+":"+(directN==null?"":String(directN))+":"+(directI==null?"":String(directI));
  if(openBookFlight&&openBookFlight.key===key)return openBookFlight.p;
  const p=openBookInner(id,directN,directI);
  openBookFlight={key:key,p:p};
  const clear=()=>{if(openBookFlight&&openBookFlight.p===p)openBookFlight=null;};
  p.then(clear,clear);
  return p;
}
async function openBookInner(id,directN,directI){
  const book=BOOKS.find(b=>b.id===id);state.pendingDirect=directN;
  let list;
  /* أول فتح كتاب هو موعد جلب طبقة الشروح، بالتوازي مع تحميل الكتاب */
  const patchP=ensureSharhPatch().catch(()=>{});
  try{list=await loadBook(book);}catch(e){updateCards();if(directN==null)renderHome();return;}
  await patchP;
  state.currentBook=book;state.tab="all";state.query="";state.scope="book";state.browse=(directN==null);state.chapter=null;state.resumeFrom=null;state.topic=null;state.direct=directN==null?null:String(directN);state.directIdx=(directN!=null&&directI!=null&&directI!=="")?+directI:null;hideToast();
  try{
    const u=state.direct!=null?("?h="+encodeURIComponent(book.id)+":"+encodeURIComponent(state.direct)+(state.directIdx?"&i="+encodeURIComponent(state.directIdx):"")):(state.matnOnly?("?m="+encodeURIComponent(book.id)+"&style="+state.matnStyle):location.pathname);
    /* الرابط الحالي يمثّل الهدف نفسه أصلًا (فتح مباشر ?h= أو #h= أو ?m=):
       replace لا push، وإلا احتاج الرجوع ضغطتين للخروج من الحديث نفسه. */
    const sp=new URLSearchParams(location.search);
    const alias=book.id==="ahmed"?"ahmad":book.id;
    const already=(state.direct!=null&&((sp.get("h")===book.id+":"+state.direct)||(sp.get("h")===alias+":"+state.direct)||location.hash==="#h="+book.id+":"+state.direct||location.hash==="#h="+alias+":"+state.direct))
      ||(state.direct==null&&state.matnOnly&&(sp.get("m")===book.id||sp.get("m")===alias));
    if(navPop||already){ history.replaceState({sh:1},"",u); }
    else { history.pushState({sh:1},"",u); navDepth++; }
    navInit=true;
  }catch(e){}
  renderBookView();
}

function renderBookView(){
  const book=state.currentBook;
  setView("books");
  backBtn.classList.remove("hidden");
  const list=state.books[book.id];
  app.innerHTML=`
    <div class="book-head"><h2>${book.name}</h2></div>
    <div class="book-sub">${arNum(list.length)} حديثًا · المصدر: ${book.srcLabel||(book.src==="fawaz"?SRC_FAWAZ:SRC_AB)}</div>
    ${book.src==="embed-ahmad"?`<div class="src-line" style="text-align:center">استخراج آلي من ملف الشاملة، فُحص ذاتيًا ولم يُقابَل بعد بشاهد مستقل؛ ١٠ أرقام مطبوعة غير مكتوبة في ملف الشاملة نفسه نصُّها مدموج في الأحاديث المجاورة، و٩١ حديث «الملحق المستدرك» مرقمة بأرقام تبدأ بكلمة «ملحق».</div>`:""}
    ${book.note?`<div class="notice"><b>تنبيه عن اكتمال المصدر:</b> ${book.note}</div>`:""}
    ${searchBoxHTML("ابحث بالكلمة أو الجملة…")}
    <div class="book-tools"><button type="button" class="mini-btn" id="chaptersBtn">الأبواب</button><button type="button" class="mini-btn${state.matnOnly?" on":""}" id="matnBtn">${state.matnOnly?"العرض الكامل":"وضع المتون"}</button><span id="resumeWrap" class="resume-chip"></span>${state.matnOnly?`<span class="style-pick" role="group" aria-label="شكل وضع المتون"><button type="button" class="mini-btn${state.matnStyle===1?" on":""}" data-ms="1">شكل ١</button><button type="button" class="mini-btn${state.matnStyle===2?" on":""}" data-ms="2">شكل ٢</button><span class="style-sep"></span><button type="button" class="mini-btn${state.colorStyle==="a"?" on":""}" data-cs="a">ألوان أ</button><button type="button" class="mini-btn${state.colorStyle==="b"?" on":""}" data-cs="b">ألوان ب</button></span>`:""}</div>
    <div id="filters"></div>
    <div class="results-meta" id="rmeta" aria-live="polite"></div>
    <div id="list"></div>
    <div id="moreWrap"></div>`;
  bindSearch(document.getElementById("q"),"book");
  document.getElementById("chaptersBtn").onclick=()=>openChapters(book);
  const mbtn=document.getElementById("matnBtn");
  if(mbtn)mbtn.onclick=()=>{state.matnOnly=!state.matnOnly;state.browse=true;
    try{history.replaceState(null,"",state.matnOnly?("?m="+book.id+"&style="+state.matnStyle):location.pathname);}catch(e){}
    renderBookView();};
  document.querySelectorAll("[data-cs]").forEach(b=>{b.onclick=()=>{state.colorStyle=b.dataset.cs;applyColorStyle();try{history.replaceState(null,"","?m="+book.id+"&style="+state.matnStyle+"&c="+state.colorStyle);}catch(e){}renderBookView();};});
  document.querySelectorAll("[data-ms]").forEach(b=>{b.onclick=()=>{state.matnStyle=+b.dataset.ms;try{history.replaceState(null,"","?m="+book.id+"&style="+state.matnStyle);}catch(e){}renderBookView();};});
  refreshList();
}

/* ==================== البحث ==================== */
let searchTimer=null;
function bindSearch(input,defaultScope){
  const msg=document.getElementById("qmsg");
  const go=(v)=>{
    const val=(v==null?input.value:v).trim();
    if(!val){ // بحث فارغ: رسالة فقط، لا مسح ولا تغيير في الكتاب أو المرشحات
      if(msg){msg.classList.remove("hidden");}
      input.focus();
      return;
    }
    if(msg)msg.classList.add("hidden");
    hideSuggest();
    state.query=val;state.direct=null;state.directIdx=null;state.browse=false;state.chapter=null;state.resumeFrom=null;state.topic=null;
    if(!state.currentBook&&state.view!=="search")renderSearchTab();
    if(state.currentBook)history.replaceState(null,"",location.pathname);
    rememberSearch(val);
    input.blur();runSearch(true);
  };
  window.__goSearch=go;
  input.addEventListener("input",()=>{if(msg&&input.value.trim())msg.classList.add("hidden");ensureChapters();scheduleSuggest(input);});
  input.addEventListener("focus",()=>{showSuggest(input);});
  input.addEventListener("blur",()=>setTimeout(hideSuggest,220));
  input.addEventListener("keydown",e=>{
    if(e.key==="Enter"){
      e.preventDefault();
      const it=(sugIdx>=0)?sugItems[sugIdx]:null;
      if(it){hideSuggest();it.run();return;}
      go();return;
    }
    if(e.key==="ArrowDown"){if(!sugItems.length)return;e.preventDefault();sugIdx=(sugIdx+1)%sugItems.length;paintSuggest();}
    else if(e.key==="ArrowUp"){if(!sugItems.length)return;e.preventDefault();sugIdx=(sugIdx<=0?sugItems.length-1:sugIdx-1);paintSuggest();}
    else if(e.key==="Escape"){hideSuggest();input.blur();}
  });
  const b=document.getElementById("goBtn");if(b)b.onclick=()=>go();
}

/* ==== محرك الاقتراحات (بحث أثناء الكتابة) ==== */
const REC_KEY="riwaq_recent";
let sugTimer=null,sugItems=[],sugIdx=-1;
function rememberSearch(q){
  try{const a=store.get(REC_KEY,[]).filter(x=>x!==q);a.unshift(q);store.set(REC_KEY,a.slice(0,6));}catch(e){}
}
function hideSuggest(){clearTimeout(sugTimer);const el=document.getElementById("sugg");if(el){el.classList.add("hidden");el.innerHTML="";}sugItems=[];sugIdx=-1;}
function scheduleSuggest(input){clearTimeout(sugTimer);sugTimer=setTimeout(()=>showSuggest(input),140);}
function sugSnippet(t,q){
  const nm=normalize(t);const i=nm.indexOf(q);
  if(i<0)return t.slice(0,70)+(t.length>70?" …":"");
  const from=Math.max(0,i-16);const s=t.slice(from,from+78);
  return (from>0?"… ":"")+s+(t.length>from+78?" …":"");
}
function suggestFor(raw){
  const q=normalize((raw||"").trim());
  const out=[];
  if(!q){
    try{for(const r of store.get(REC_KEY,[]).slice(0,3))out.push({kind:"سابق",label:r,sub:"",run:()=>window.__goSearch(r)});}catch(e){}
    for(const t of TOPICS.slice(0,3))out.push({kind:"موضوع",label:t[0],sub:"",run:()=>runTopic(t)});
    return out;
  }
  TOPICS.filter(t=>normalize(t[0]).includes(q)||t[1].some(w=>normalize(w).includes(q))).slice(0,2)
    .forEach(t=>out.push({kind:"موضوع",label:t[0],sub:"بحث في الكتب التسعة",run:()=>runTopic(t)}));
  BOOKS.filter(b=>normalize(b.name).includes(q)).slice(0,2)
    .forEach(b=>out.push({kind:"كتاب",label:b.name,sub:bookStateInfo(b).txt,run:()=>openBook(b.id)}));
  if(CHAPTERS){
    const order=state.currentBook?[state.currentBook].concat(BOOKS.filter(b=>b.id!==state.currentBook.id)):BOOKS;
    let found=0;
    for(const b of order){
      const ch=CHAPTERS[b.id];if(!ch)continue;
      for(let i=0;i<ch.length&&found<2;i++){
        const c=ch[i];
        if(normalize(c[0]).includes(q)){
          const cc={name:c[0],from:c[1],to:c[2]};
          out.push({kind:"باب",label:c[0],sub:b.name,run:()=>{
            openBook(b.id).then(()=>{
              state.chapter=cc;state.browse=false;state.resumeFrom=null;state.query="";state.tab="all";state.direct=null;state.directIdx=null;
              try{history.pushState({sh:1},"",location.pathname+location.search);navDepth++;}catch(e){}
              const inp=document.getElementById("q");if(inp)inp.value="";
              refreshList();
              const l=document.getElementById("list");if(l)l.scrollIntoView({behavior:"smooth",block:"start"});
            }).catch(()=>{});
          }});
          found++;
        }
      }
      if(found>=2)break;
    }
  }
  let hfound=0;
  for(const b of (state.currentBook?[state.currentBook]:BOOKS)){
    const l=state.books[b.id];if(!l)continue;
    for(const h of l){
      if(!normOf(h).includes(q))continue;
      out.push({kind:"حديث "+arNum(h.n),label:sugSnippet(h.t,q),sub:b.name,run:()=>{
        if(state.currentBook&&state.currentBook.id===b.id){
          state.direct=String(h.n);state.directIdx=null;state.query="";state.browse=false;state.chapter=null;state.topic=null;
          const inp=document.getElementById("q");if(inp)inp.value="";
          refreshList();
        }else{openBook(b.id,h.n);}
      }});
      hfound++;
      if(hfound>=2)break;
    }
    if(hfound>=2)break;
  }
  out.push({kind:"بحث",label:"ابحث عن «"+String(raw).trim()+"» في الكتب التسعة",sub:"",run:()=>window.__goSearch(String(raw).trim())});
  return out;
}
function paintSuggest(){
  const el=document.getElementById("sugg");if(!el)return;
  const bs=el.querySelectorAll(".sugg-item");
  bs.forEach((b,i)=>b.classList.toggle("sel",i===sugIdx));
  const sel=el.querySelector(".sugg-item.sel");if(sel&&sel.scrollIntoView)sel.scrollIntoView({block:"nearest"});
}
function showSuggest(input){
  const el=document.getElementById("sugg");if(!el)return;
  const items=suggestFor(input.value).slice(0,7);
  sugItems=items;sugIdx=-1;
  if(!items.length){el.classList.add("hidden");el.innerHTML="";return;}
  el.innerHTML=items.map((it,i)=>`<button type="button" class="sugg-item" role="option" data-si="${i}"><span class="sugg-kind">${esc(it.kind)}</span><span class="sugg-t">${esc(it.label)}</span>${it.sub?`<span class="sugg-h">${esc(it.sub)}</span>`:""}</button>`).join("");
  el.querySelectorAll("[data-si]").forEach(b=>{
    b.addEventListener("mousedown",ev=>ev.preventDefault());
    b.addEventListener("click",()=>{const it=items[+b.dataset.si];hideSuggest();if(it)it.run();});
  });
  el.classList.remove("hidden");
}

let searchSeq=0;
/* حدّ الرسم التقدمي: لا تُعرض نتائج كتاب إلا إذا اكتملت الكتب التي قبله
   بترتيب BOOKS، فتظهر النتائج الجديدة في آخر القائمة فقط ولا تتبدّل
   نتيجة تحت يد القارئ. -1 = بلا حد (السلوك القديم). */
let searchWatermark=-1;
async function runSearch(userGo){
  const my=++searchSeq;
  const q0=state.query,book0=state.currentBook;
  if(state.scope==="all"&&state.query&&state.tab==="all"){
    /* الكتب الناقصة تُستكمل أولًا، والقائمة ما بتترسمش غير مرة واحدة بعد
       ما تتم كل الكتب: مفيش نتائج بتتغيّر تحت إيد القارئ وهو بيتصفح. */
    const missing=BOOKS.filter(b=>!state.books[b.id]);
    if(missing.length){
      /* الأداء: تُرسم النتائج من الكتب المحمّلة فورًا، ثم تُستكمل الكتب
         واحدًا واحدًا مع إعادة الرسم بعد كل كتاب. مطابقة كل كتاب لا تتغيّر،
         والمجموع النهائي هو نفسه؛ الفرق أن أول نتيجة تظهر بعد أول كتاب
         بدل انتظار الكتب التسعة كلها. */
      let wm=0;
      while(wm<BOOKS.length&&state.books[BOOKS[wm].id])wm++;
      searchWatermark=wm;                 /* ما اكتمل قبل البحث فقط */
      searchPending(wm,BOOKS.length);
      await ensureAllBooks((b,done,total)=>{
        if(my!==searchSeq||state.query!==q0||state.currentBook!==book0)return;
        while(wm<BOOKS.length&&(state.books[BOOKS[wm].id]||state.failedBooks[BOOKS[wm].id]))wm++;
        if(wm<=searchWatermark)return;    /* لا رسم قبل اكتمال الكتاب التالي بالترتيب */
        searchWatermark=wm;
        const y=window.scrollY;
        refreshList();
        searchPending(wm,BOOKS.length);
        try{window.scrollTo(0,y);}catch(e){}
      },{quiet:true,onProgress:(done,total)=>{
        if(my!==searchSeq||state.query!==q0||state.currentBook!==book0)return;
        searchPending(done,total);
      }});
      if(my!==searchSeq||state.query!==q0||state.currentBook!==book0)return;
      searchWatermark=-1;
      searchPendingDone();
    }
  }
  if(my!==searchSeq||state.query!==q0||state.currentBook!==book0)return;
  refreshList();
  if(userGo&&state.query){const m=document.getElementById("filters")||document.getElementById("rmeta");if(m)setTimeout(()=>m.scrollIntoView({behavior:"smooth",block:"start"}),250);}
}

/* حالة هادئة داخل مساحة النتائج بدل الطبقة الحاجبة وبدل تعديل الأعداد */
function searchPending(done,total){
  const listEl=document.getElementById("list");
  const cnt=document.getElementById("cnt");
  if(cnt)cnt.textContent="";
  if(!listEl)return;
  let box=document.getElementById("searchPending");
  if(!box){
    listEl.innerHTML='<div class="load-note" id="searchPending" role="status" aria-live="polite">'+
      '<span class="ln-t">بنجهّز البحث في الكتب التسعة…</span>'+
      '<span class="ln-p" id="searchPendingP"></span></div>';
    box=document.getElementById("searchPending");
  }
  const p=document.getElementById("searchPendingP");
  if(p)p.textContent=done?arNum(done)+" من "+arNum(total):"";
}
function searchPendingDone(){
  const box=document.getElementById("searchPending");
  if(box)box.remove();
}

async function ensureAllBooks(onBook,opts){
  /* أول بحث شامل موعد جلب طبقة الشروح أيضًا، بالتوازي مع الكتب.
     onBook اختياري: عند تمريره لا طبقة حاجبة، ويُنادى بعد كل كتاب.
     opts.quiet: بلا طبقة حاجبة وبلا رسم نتائج؛ التقدّم يوصل عبر opts.onProgress
     حتى تبقى مساحة النتائج هادئة أثناء التحميل. */
  const progressive=typeof onBook==="function";
  const quiet=!!(opts&&opts.quiet);
  const blocking=!progressive&&!quiet;
  const patchP=ensureSharhPatch().catch(()=>{});
  const missing=BOOKS.filter(b=>!state.books[b.id]);
  if(!missing.length){await patchP;return;}
  /* تحميل متوازٍ محدود بثلاثة كتب (بند ٢) مع بقاء رسائل التقدم وإعادة
     المحاولة ثلاث مرات لكل كتاب كما كانت */
  let done=0,next=0;
  if(blocking)showOverlay("تجهيز البحث الشامل","جارٍ تجهيز الكتب… ("+arNum(0)+" من "+arNum(missing.length)+")");
  async function worker(){
    while(next<missing.length){
      const b=missing[next++];
      if(blocking)setOverlay("تجهيز البحث الشامل",(state.cached[b.id]?"فتح ":"تحميل ")+b.name+" ("+arNum(done+1)+" من "+arNum(missing.length)+")",-1);
      let ok=false;
      for(let attempt=1;attempt<=3&&!ok;attempt++){
        try{
          await loadBook(b,false,true);ok=true;
        }catch(e){
          if(attempt<3){
            if(blocking)setOverlay("تعذّر تحميل "+b.name+" · إعادة المحاولة تلقائيًا ("+arNum(attempt+1)+" من ٣)","",-1);
            await new Promise(r=>setTimeout(r,1500*attempt));
          }
        }
      }
      if(!ok){state.failedBooks[b.id]=true;updateCards();}
      done++;
      if(progressive){try{onBook(b,done,missing.length);}catch(e){}}
      else if(quiet){if(opts.onProgress){try{opts.onProgress(done,missing.length);}catch(e){}}}
      else setOverlay("تجهيز البحث الشامل","اكتمل "+arNum(done)+" من "+arNum(missing.length)+" كتب",-1);
    }
  }
  await Promise.all(Array.from({length:Math.min(3,missing.length)},()=>worker()));
  await patchP;
  if(blocking)hideOverlay();
  refreshHomeStats();
}

function gradeClass(h){
  const t=(h.g||[]).map(x=>x[1]).join(" ");
  return {sahih:/صحيح/.test(t),hasan:/حسن/.test(t),weak:!!h.weak};
}
function qTerms(q){return String(q||"").split(/\s+/).filter(Boolean);}
const AR2EN=s=>String(s||"").replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
function normOf(h){return h.norm||(h.norm=normalize(h.t));}
function rowScore(norm,q,terms,mode){
  if(!norm)return 0;
  if(mode==="phrase")return norm.includes(q)?3:0;
  if(mode==="any"){for(const t of terms)if(norm.includes(t))return 2;return 0;}
  if(norm.includes(q))return 3;
  if(terms.length>1){for(const t of terms)if(!norm.includes(t))return 0;return 2;}
  return 0;
}
function searchText(h){const n=normOf(h);return state.searchMode==="isnad"?n.slice(0,260):n;}
function isNumQuery(q){return /^[0-9٠-٩]+$/.test(String(q||"").trim());}
let _baseCacheKey="",_baseCacheVal=null;
function baseResults(){
  /* كاش نتيجة الأساس: إعادة الرسم للفلاتر/الفرز لا تعيد مسح ٦٧ ألف حديث */
  const _ck=[state.query,state.scope,state.currentBook?state.currentBook.id:"",state.tab,state.direct,state.directIdx,state.chapter?state.chapter.from+":"+state.chapter.to:"",state.resumeFrom,state.topic?TOPICS.indexOf(state.topic):-1,state.searchMode,state.browse?1:0,searchWatermark,Object.keys(state.books).length].join("|");
  if(_ck===_baseCacheKey&&_baseCacheVal)return _baseCacheVal;
  const _r=baseResultsInner();
  if(!_r.pending){_baseCacheKey=_ck;_baseCacheVal=_r;}
  return _r;
}
function baseResultsInner(){
  const q=normalize(state.query||"");
  const book=state.currentBook;
  const VISIBLE=searchWatermark>=0?BOOKS.slice(0,searchWatermark+1):BOOKS;
  let pool=[];
  if(state.topic&&!state.query){
    const terms=state.topic[1];
    for(const b of VISIBLE){
      const bl=state.books[b.id];if(!bl)continue;
      for(const h of bl){if(topicHit(h,terms))pool.push({book:b,h});}
    }
    return pool;
  }
  const terms=qTerms(q);
  const numeric=isNumQuery(state.query);
  if(!book){
    for(const b of VISIBLE){
      const l=state.books[b.id];
      if(!l)continue;
      for(const h of l){
        const sc=q?rowScore(searchText(h),q,terms,state.searchMode):0;
        if(sc)pool.push({book:b,h,sc});
        else if(numeric&&AR2EN(h.n)===AR2EN(state.query))pool.push({book:b,h,sc:4});
      }
    }
    return pool;
  }
  const l=state.books[book.id]||[];
  if(state.direct!==null){
    const cand=[];
    for(const h of l)if(String(h.n)===state.direct)cand.push({book,h});
    const ix=state.directIdx;
    if(ix!=null&&cand[ix])pool.push(cand[ix]);
    else for(const c of cand)pool.push(c);
    return pool;
  }
  if(state.tab==="qudsi"){
    const match=state.qudsiMatch[book.id];
    if(!match)return{pending:true};
    return match.map(([i,qn])=>({book,h:l[i],qudsiNum:qn}));
  }
  if(state.tab==="weak"){
    for(const h of l)if(h.weak&&(!q||normOf(h).includes(q)))pool.push({book,h});
    return pool;
  }
  if(!q&&!state.browse&&!state.chapter&&!state.resumeFrom)return [];
  if(state.scope==="all"&&q){
    for(const b of VISIBLE){
      const bl=state.books[b.id];if(!bl)continue;
      for(const h of bl){
        const sc=rowScore(searchText(h),q,terms,state.searchMode);
        if(sc)pool.push({book:b,h,sc});
        else if(numeric&&AR2EN(h.n)===AR2EN(state.query))pool.push({book:b,h,sc:4});
      }
    }
  }else{
    let arr=l;
    if(state.chapter)arr=l.slice(state.chapter.from,state.chapter.to+1);
    if(!q&&state.resumeFrom){const ri=arr.findIndex(x=>String(x.n)===String(state.resumeFrom));if(ri>0)arr=arr.slice(ri);}
    for(const h of arr){
      if(!q){pool.push({book,h});continue;}
      const sc=rowScore(searchText(h),q,terms,state.searchMode);
      if(sc)pool.push({book,h,sc});
      else if(numeric&&AR2EN(h.n)===AR2EN(state.query))pool.push({book,h,sc:4});
    }
  }
  for(const it of pool){
    if(it.rc)continue;
    if(it.sc===4)it.rc="مطابقة رقم الحديث";
    else if(it.sc===3)it.rc=(state.searchMode==="phrase")?"العبارة موجودة كما هي":"العبارة موجودة في النص";
    else if(it.sc===2)it.rc=(state.searchMode==="any")?"أي كلمة من البحث":"كل كلمات البحث موجودة";
    else it.rc="";
  }
  return pool;
}
function currentResults(){return baseResults();}

function applyFilters(pool){
  let r=pool;
  if(state.fBooks.size)r=r.filter(x=>state.fBooks.has(x.book.id));
  if(state.fGrade){
    r=r.filter(x=>{const c=gradeClass(x.h);return state.fGrade==="sahih"?c.sahih:state.fGrade==="hasan"?c.hasan:c.weak;});
  }
  const nf=state.fNumFrom!==""?+AR2EN(state.fNumFrom):null,nt=state.fNumTo!==""?+AR2EN(state.fNumTo):null;
  if(nf!==null||nt!==null)r=r.filter(x=>{const n=+AR2EN(x.h.n);return (nf===null||n>=nf)&&(nt===null||n<=nt);});
  if(state.fChapter!==""&&state.currentBook&&CHAPTERS&&CHAPTERS[state.currentBook.id]){
    const ch=CHAPTERS[state.currentBook.id][+state.fChapter],arr=state.books[state.currentBook.id]||[];
    if(ch){const set=new Set();for(let k=ch[1];k<=ch[2]&&k<arr.length;k++)set.add(arr[k]);r=r.filter(x=>set.has(x.h));}
  }
  if(state.topic){
    const ti=TOPICS.indexOf(state.topic);
    if(state.tpMode==="start"){
      const st=tpState(ti);
      r=r.filter(x=>!st[tpKey(x.book,x.h)]);
      r=r.slice().sort((a,b)=>(hasSharh(b.book,b.h)?1:0)-(hasSharh(a.book,a.h)?1:0)||a.h.t.length-b.h.t.length||(+a.h.n-+b.h.n));
    }else if(state.tpMode==="review"){
      const due=new Set(tpDue(ti));
      r=r.filter(x=>due.has(tpKey(x.book,x.h)));
    }
  }
  if(state.sort==="num")r=r.slice().sort((a,b)=>(a.book.id===b.book.id?0:BOOKS.indexOf(a.book)-BOOKS.indexOf(b.book))||(+a.h.n-+b.h.n));
  else if(state.sort==="short")r=r.slice().sort((a,b)=>a.h.t.length-b.h.t.length);
  else if(state.sort==="long")r=r.slice().sort((a,b)=>b.h.t.length-a.h.t.length);
  else r=r.slice().sort((a,b)=>(b.sc||0)-(a.sc||0));
  return r;
}

function seg(id,label,opts,val){
  return `<div class="f-group" role="group" aria-label="${label}"><span class="f-lab">${label}</span><div class="seg">`+
    opts.map(([v,l])=>`<button type="button" class="seg-b${v===val?" on":""}" data-seg="${id}" data-v="${v}" aria-pressed="${v===val}">${v===val?"✓ ":""}${l}</button>`).join("")+`</div></div>`;
}
function filtersActive(){return state.fBooks.size>0||!!state.fGrade||!!state.sort||state.tab!=="all"||state.fNumFrom!==""||state.fNumTo!==""||state.fChapter!=="";}
function renderFilters(pool){
  const el=document.getElementById("filters");
  if(!el)return;
  const book=state.currentBook;
  if(!book&&!state.query&&!state.topic){el.innerHTML="";return;}
  if(state.direct!==null){el.innerHTML="";return;}
  const multiBook=!book||(state.scope==="all"&&state.tab==="all");
  let html=`<section class="fsec" aria-labelledby="fsecT"><h3 id="fsecT"><span>تصفية وترتيب</span>${filtersActive()?`<button type="button" class="f-clear" id="fClear">مسح التصفية</button>`:""}</h3>`;
  if(book){
    html+=seg("scope","نطاق البحث",[["all","في كل الكتب"],["book","في هذا الكتاب"]],state.scope);
    html+=seg("tab","نوع النتائج",[["all","كل الأحاديث"],["qudsi","قدسي"],["weak","ضعيف"]],state.tab);
  }
  if(multiBook&&pool.length){
    const counts={};for(const x of pool)counts[x.book.id]=(counts[x.book.id]||0)+1;
    html+=`<div class="f-group" role="group" aria-label="الكتب"><span class="f-lab">الكتب (اختياري)</span><div class="seg">`+BOOKS.filter(b=>counts[b.id]).map(b=>`<button type="button" class="chip${state.fBooks.has(b.id)?" on":""}" data-fb="${b.id}" aria-pressed="${state.fBooks.has(b.id)}">${state.fBooks.has(b.id)?"✓ ":""}${b.name} (${arNum(counts[b.id])})</button>`).join("")+`</div></div>`;
  }
  if(state.query){
    html+=seg("mode","طريقة البحث",[["all","كل الكلمات"],["phrase","عبارة تامة"],["any","أي كلمة"],["isnad","في الإسناد"]],state.searchMode);
  }
  html+=seg("grade","الحكم",[["","الكل"],["sahih","صحيح"],["hasan","حسن"],["weak","ضعيف"]],state.fGrade);
  html+=`<div class="f-group f-num"><span class="f-lab">رقم الحديث</span><input type="number" inputmode="numeric" min="1" id="fNumFrom" placeholder="من" aria-label="رقم الحديث من" value="${esc(state.fNumFrom)}"><input type="number" inputmode="numeric" min="1" id="fNumTo" placeholder="إلى" aria-label="رقم الحديث إلى" value="${esc(state.fNumTo)}"></div>`;
  if(book&&CHAPTERS&&CHAPTERS[book.id]){
    html+=`<div class="f-group f-sel"><label class="f-lab" for="fChapter">الباب</label><select id="fChapter"><option value="">كل الأبواب</option>`+CHAPTERS[book.id].map((c,i)=>`<option value="${i}"${String(state.fChapter)===String(i)?" selected":""}>${esc(c[0])}</option>`).join("")+`</select></div>`;
  }
  html+=`<div class="f-group f-sel"><label class="f-lab" for="fSort">الترتيب</label><select id="fSort"><option value="">الأكثر صلة</option><option value="num"${state.sort==="num"?" selected":""}>برقم الحديث</option><option value="short"${state.sort==="short"?" selected":""}>الأقصر أولًا</option><option value="long"${state.sort==="long"?" selected":""}>الأطول أولًا</option></select></div>
  <div class="src-links">التصفية بالحكم تعرض فقط الأحاديث التي سجّل مصدر البيانات حكمًا لها؛ التطبيق لا يحكم على أي حديث بنفسه.</div></section>`;
  el.innerHTML=html;
  el.querySelectorAll("[data-fb]").forEach(b=>b.onclick=()=>{const id=b.dataset.fb;state.fBooks.has(id)?state.fBooks.delete(id):state.fBooks.add(id);refreshList();});
  el.querySelectorAll("[data-seg]").forEach(b=>b.onclick=()=>{
    const k=b.dataset.seg,v=b.dataset.v;
    if(k==="mode"){state.searchMode=v;try{localStorage.setItem("riwaq_smode",v);}catch(e){}refreshList();}
    else if(k==="grade"){state.fGrade=v;refreshList();}
    else if(k==="tab"){state.tab=v;refreshList();}
    else if(k==="scope"){state.scope=v;runSearch();}
  });
  const so=document.getElementById("fSort");if(so)so.onchange=()=>{state.sort=so.value;refreshList();};
  const nfEl=document.getElementById("fNumFrom"),ntEl=document.getElementById("fNumTo");
  let numT=null;
  const numGo=()=>{clearTimeout(numT);numT=setTimeout(()=>{state.fNumFrom=nfEl.value;state.fNumTo=ntEl.value;refreshList();},320);};
  if(nfEl)nfEl.oninput=numGo; if(ntEl)ntEl.oninput=numGo;
  const chEl=document.getElementById("fChapter");
  if(chEl)chEl.onchange=()=>{state.fChapter=chEl.value;refreshList();};
  const c=document.getElementById("fClear");if(c)c.onclick=()=>{state.fBooks.clear();state.fGrade="";state.sort="";state.tab="all";state.fNumFrom="";state.fNumTo="";state.fChapter="";refreshList();};
}

const PAGE=20; /* أول رسم أخف على التليفون: ٢٠ بطاقة ثم «تحميل المزيد» */
function refreshList(){
  const listEl=document.getElementById("list"),meta=document.getElementById("rmeta");
  if(!listEl)return;
  renderResumeChip();
  hideToast();
  const grid=document.getElementById("grid");
  const hideAux=!!(state.query||state.topic);
  if(grid)grid.style.display=hideAux?"none":"";
  for(const aid of ["favSec","libSec","topics","statsCard"]){const a=document.getElementById(aid);if(a)a.style.display=hideAux?"none":"";}
  listEl.innerHTML="";state.page=0;
  const mw=document.getElementById("moreWrap");if(mw)mw.innerHTML="";
  const book=state.currentBook,q=state.query;
  if(state.direct===null&&state.tab==="all"&&!q&&!state.browse&&!state.chapter&&!state.resumeFrom&&!state.topic){
    if(!book){state.list=[];renderFilters([]);meta.textContent="";return;}
    /* داخل كتاب: الأحاديث تظهر على طول بلا زر تصفح وسيط */
    state.browse=true;
  }
  const raw=baseResults();
  if(raw.pending){
    meta.textContent="جارٍ مطابقة الأحاديث القدسية…";
    renderFilters([]);
    ensureQudsi(state.currentBook).then(()=>refreshList());
    return;
  }
  renderFilters(raw);
  const res=state.direct===null?applyFilters(raw):raw;
  state.list=res;
  let base="";
  if(state.direct!==null){
    meta.innerHTML=`<div class="direct-bar"><span>حديث واحد من «${esc(book.name)}» عبر رابط مباشر</span><button class="mini-btn" id="showAll">عرض كل الكتاب</button></div><div class="cnt" id="cnt"></div>`;
    document.getElementById("showAll").onclick=()=>{state.direct=null;state.directIdx=null;state.browse=true;history.replaceState(null,"",location.pathname);refreshList();};
  }else{
    if(state.tab==="qudsi")base="أحاديث قدسية مطابقة · المصدر: الأربعون القدسية. التغطية بحسب المصدر وقد لا تكون شاملة.";
    else if(state.tab==="weak")base="أحاديث حكم عليها أحد المحدثين بالضعف في المصدر.";
    else if(state.topic)base="موضوع: "+esc(state.topic[0])+" · البحث في الكتب التسعة";
    if(q&&isNumQuery(state.query))base+=" · بحث برقم الحديث";
    else if(state.chapter&&book)base="باب: "+esc(state.chapter.name)+" · من «"+esc(book.name)+"»";
    else if(q){
      const inAll=(state.scope==="all"||!book);
      base=inAll?"نتائج البحث في الكتب التسعة":"نتائج البحث في هذا الكتاب";
    }else if(state.resumeFrom&&book)base="متابعة القراءة في «"+esc(book.name)+"» من حيث وقفت";
    else if(!state.topic&&book)base="تصفّح كامل لـ"+esc(book.name);
    let extra="";
    if(res.length!==raw.length)extra=`<div>بعد التصفية: ${arNum(res.length)} من أصل ${arNum(raw.length)} قبلها.</div>`;
    const failed=BOOKS.filter(b=>state.failedBooks[b.id]&&!state.books[b.id]);
    if(q&&(state.scope==="all"||!book)&&state.tab==="all"&&failed.length){
      extra+=`<div class="badge-warn">النتائج ناقصة: تعذّر تحميل ${failed.map(b=>b.name).join("، ")} رغم المحاولة ثلاث مرات، فلم يُبحث فيه.</div> <button type="button" class="mini-btn" id="retryFailed">إعادة تحميل ما تعذّر</button>`;
    }
    let banner="";
    if(state.topic){
      const ti=TOPICS.indexOf(state.topic),st=tpState(ti),done=Object.keys(st).length,due=tpDue(ti).length;tpTotal=raw.length;
      banner=`<div class="tp-bar"><span class="tp-p">أتممت ${arNum(done)} من ${arNum(raw.length)}</span>`+
        `<button type="button" class="mini-btn${state.tpMode==="start"?" on":""}" id="tpStart">ابدأ هنا</button>`+
        `<button type="button" class="mini-btn${state.tpMode==="review"?" on":""}" id="tpReview">مراجعة اليوم (${arNum(due)})</button>`+
        (state.tpMode!=="all"?`<button type="button" class="mini-btn" id="tpModeAll">كل الأحاديث</button>`:"")+
        `<button type="button" class="mini-btn" id="tpClear">إلغاء الموضوع</button></div>`+
        `<div class="src-line">«ابدأ هنا» يعرض ما لم تُتمّه، مرتّبًا بما له شرح متاح أولًا ثم الأقصر متنًا. «مراجعة اليوم» تُظهر ما حان موعده (١ ثم ٣ ثم ٧ ثم ٣٠ يومًا). الترتيب للعرض فقط وليس حكمًا على الحديث.</div>`;
    }
    else if(state.chapter)banner=`<button type="button" class="mini-btn" id="chAll">عرض الكتاب كاملًا</button>`;
    else if(state.resumeFrom)banner=`<button type="button" class="mini-btn" id="rsAll">من بداية الكتاب</button>`;
    meta.innerHTML=`<div>${base}</div>${extra}${banner}<div class="cnt" id="cnt"></div>`;
    const tpC=document.getElementById("tpClear");if(tpC)tpC.onclick=()=>{state.topic=null;state.tpMode="all";renderTopicsTab();};
    const tpS=document.getElementById("tpStart");if(tpS)tpS.onclick=()=>{state.tpMode=state.tpMode==="start"?"all":"start";refreshList();};
    const tpR=document.getElementById("tpReview");if(tpR)tpR.onclick=()=>{state.tpMode=state.tpMode==="review"?"all":"review";refreshList();};
    const tpM=document.getElementById("tpModeAll");if(tpM)tpM.onclick=()=>{state.tpMode="all";refreshList();};
    const chA=document.getElementById("chAll");if(chA)chA.onclick=()=>{state.chapter=null;state.browse=true;refreshList();};
    const rsA=document.getElementById("rsAll");if(rsA)rsA.onclick=()=>{state.resumeFrom=null;state.browse=true;refreshList();};
    const rf=document.getElementById("retryFailed");
    if(rf)rf.onclick=()=>{failed.forEach(b=>delete state.failedBooks[b.id]);runSearch();};
  }
  if(!res.length){
    document.getElementById("cnt").textContent="لا توجد نتائج";
    listEl.innerHTML=emptyState(raw,res);
    const cs=document.getElementById("clearSearch");
    if(cs)cs.onclick=clearSearch;
    const bb=document.getElementById("browseBooks");
    if(bb)bb.onclick=()=>{state.query="";state.direct=null;state.directIdx=null;state.browse=false;state.chapter=null;state.topic=null;renderBooksTab();};
    return;
  }
  renderPage();
}

function emptyState(raw,res){
  const book=state.currentBook;
  if(state.direct!==null)return`<div class="empty">هذا الرقم غير موجود في الكتاب، أو موجود في ملف المصدر بلا نص مسجَّل له.</div>`;
  if(state.fGrade&&raw&&raw.length){
    if(!raw.some(x=>x.h.g&&x.h.g.length))
      return`<div class="empty">لا تتضمن بيانات هذه النتائج أحكامًا مسجلة من المحدثين في المصادر التي تحققنا منها، فلا يمكن التصفية بالحكم دون اجتهاد غير موثق. اضغط «مسح التصفية» لرؤية النتائج.</div>`;
    return`<div class="empty">لا توجد نتائج بهذا الحكم ضمن الأحكام المسجلة في المصدر. اضغط «مسح التصفية» لرؤية كل النتائج.</div>`;
  }
  if(state.tab==="qudsi")return`<div class="empty">لم يُعثر على أحاديث قدسية مطابقة لهذا الكتاب في «الأربعون القدسية» (المصدر الآلي المتاح).<br>هذا لا يعني خلو الكتاب منها؛ التغطية محدودة بما ورد في المصدر.</div>`;
  if(state.tab==="weak"){
    if(book&&["bukhari","muslim"].includes(book.id))
      return`<div class="empty">لا تتضمن بيانات هذا الكتاب أحكامًا مفصلة للمحدثين في المصادر التي تحققنا منها، فلا يمكن عرض قائمة بالضعيف منها دون اجتهاد غير موثق.</div>`;
    return`<div class="empty">لا توجد أحاديث حُكم عليها بالضعف مطابقة للبحث الحالي.</div>`;
  }
  return noResultsCard();
}

/* لا توجد نتائج: بطاقة مفيدة بدل سطر واحد — سبب + ما يجرّبه + طريق للخروج */
function noResultsCard(){
  const q=(state.query||"").trim();
  const inBook=!!state.currentBook&&state.scope!=="all";
  const where=inBook?"«"+esc(state.currentBook.name)+"»":"الكتب التسعة";
  const head=q?"لا توجد نتائج لـ«"+esc(q)+"» في "+where:"لا توجد نتائج في "+where;
  return '<div class="empty empty-rich">'+
    '<p class="er-t">'+head+'</p>'+
    '<p class="er-h">جرّب كلمة واحدة من الحديث بدل الجملة كاملة، أو كلمة أقصر منها، أو ابحث بدون تشكيل. البحث يطابق نص الحديث كما ورد فيه.</p>'+
    '<div class="er-acts">'+
      '<button type="button" class="mini-btn" id="clearSearch">مسح البحث</button>'+
      '<button type="button" class="mini-btn" id="browseBooks">تصفّح الكتب التسعة</button>'+
    '</div></div>';
}

/* مسح البحث: رجوع للرئيسية بنفس مسار زر الرجوع في الترويسة */
function clearSearch(){
  state.query="";state.direct=null;state.directIdx=null;state.browse=false;
  state.chapter=null;state.topic=null;state.resumeFrom=null;
  const qi=document.getElementById("q-static");
  if(qi)qi.value="";
  hideToast();
  try{history.replaceState({sh:1},"",location.pathname);}catch(e){}
  if(state.view==="search"||state.view==="topic")renderSearchTab();
  else renderHome();
}

function renderPage(){
  const listEl=document.getElementById("list");
  if(!listEl||!state.list)return;
  const start=state.page*PAGE;
  if(start<state.list.length){
    const slice=state.list.slice(start,start+PAGE);
    const q=normalize(state.query||"");
    const frag=document.createDocumentFragment();
    for(const item of slice){
      frag.appendChild(hadithCard(item.book,item.h,q,item.qudsiNum,item.rc));
    }
    listEl.appendChild(frag);
    state.page++;
  }
  const cnt=document.getElementById("cnt");
  if(cnt)cnt.textContent="يعرض "+arNum(Math.min(state.page*PAGE,state.list.length))+" من أصل "+arNum(state.list.length)+" نتيجة";
  const mw=document.getElementById("moreWrap");
  if(!mw)return;
  const left=state.list.length-state.page*PAGE;
  if(left>0){
    mw.innerHTML=`<button type="button" class="load-more-btn" id="loadMoreBtn">تحميل المزيد (${arNum(left)} متبقية)</button>`;
    document.getElementById("loadMoreBtn").onclick=renderPage;
  }else mw.innerHTML="";
}

function highlightHTML(h,q){
  if(!q)return esc(h.t);
  const {norm,map}=normalizeWithMap(h.t);
  const ranges=[];
  for(const t of qTerms(q)){
    let idx=0;
    for(;;){
      const i=norm.indexOf(t,idx);
      if(i<0)break;
      ranges.push([map[i],map[Math.min(i+t.length-1,map.length-1)]+1]);
      idx=i+t.length;
    }
  }
  if(!ranges.length)return esc(h.t);
  // دمج المتداخلات
  ranges.sort((a,b)=>a[0]-b[0]);
  const merged=[ranges[0]];
  for(let k=1;k<ranges.length;k++){
    const last=merged[merged.length-1],r=ranges[k];
    if(r[0]<=last[1])last[1]=Math.max(last[1],r[1]);else merged.push(r);
  }
  let out="",pos=0;
  for(const [a,b] of merged){
    out+=esc(h.t.slice(pos,a))+"<mark>"+esc(h.t.slice(a,b))+"</mark>";
    pos=b;
  }
  out+=esc(h.t.slice(pos));
  return out;
}

const SRC_LINKS={fawaz:["نسخة دار السلام الإلكترونية","https://github.com/fawazahmed0/hadith-api"],ab:["نسخة دار السلام الإلكترونية","https://github.com/AhmedBaset/hadith-json"],ahmed:["الشاملة ٢٥٧٩٤ · ط الرسالة","https://shamela.ws/book/25794"],darimi:["الشاملة ٢١٧٩٥ · ت حسين أسد","https://shamela.ws/book/21795"]};
function srcInfo(book){
  if(book.id==="ahmed")return SRC_LINKS.ahmed;
  if(book.id==="darimi")return SRC_LINKS.darimi;
  return book.src==="fawaz"?SRC_LINKS.fawaz:SRC_LINKS.ab;
}
function hadithLink(book,h){return location.origin+location.pathname+"?h="+encodeURIComponent(book.id)+":"+encodeURIComponent(String(h.n));}
var BAD_DEEP=false;
function parseDeepLink(){
  let v=null,ix=null;
  try{const sp=new URLSearchParams(location.search);v=sp.get("h")||sp.get("hadith");const si=sp.get("i");if(si!=null&&/^[0-9]+$/.test(si))ix=+si;}catch(e){}
  if(!v){const hm=/^#h=([a-z]+):([0-9]+(?:\.[0-9]+)?)$/.exec(location.hash||"");if(hm)v=hm[1]+":"+hm[2];}
  if(!v)return null;
  let raw=String(v).trim().replace(/^mulhaq-(\d+)$/,"ملحق $1").replace(/^(\d+)-(\d+)$/,"$1.$2");
  const m=/^([a-z]+):(\d+(?:\.\d+)?|ملحق \d+)$/.exec(raw);
  if(!m){BAD_DEEP=true;return null;}
  const bid=(m[1]==="ahmad")?"ahmed":m[1];
  if(!BOOKS.some(b=>b.id===bid)){BAD_DEEP=true;return null;}
  return [bid,m[2],ix];
}
const sharhKey=book=>book.id==="ahmed"?"ahmad":book.id;
function hasSharh(book,h){return !!(SHARH_MAP&&SHARH_MAP[sharhKey(book)]&&SHARH_MAP[sharhKey(book)][String(h.n)]);}
let toastT=null;
function toast(msg,ms){
  let t=document.getElementById("toast");
  if(!t){t=document.createElement("div");t.id="toast";t.className="toast";t.setAttribute("role","status");t.setAttribute("aria-live","polite");document.body.appendChild(t);}
  t.textContent=msg;t.classList.add("show");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("show"),ms||2600);
}
function hideToast(){clearTimeout(toastT);const t=document.getElementById("toast");if(t){t.classList.remove("show");t.textContent="";}}
function toastUndo(msg,onUndo){
  let t=document.getElementById("toast");
  if(!t){t=document.createElement("div");t.id="toast";t.className="toast";t.setAttribute("role","status");t.setAttribute("aria-live","polite");document.body.appendChild(t);}
  t.innerHTML="";
  const sp=document.createElement("span");sp.textContent=msg;t.appendChild(sp);
  const b=document.createElement("button");b.type="button";b.className="toast-undo";b.textContent="تراجع";
  b.onclick=function(){hideToast();if(onUndo)onUndo();};
  t.appendChild(b);
  t.classList.add("show");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("show"),6000);
}
async function copyText(txt){
  try{await navigator.clipboard.writeText(txt);return true;}catch(e){}
  try{
    const ta=document.createElement("textarea");ta.value=txt;ta.style.cssText="position:fixed;opacity:0;top:0";
    document.body.appendChild(ta);ta.select();const ok=document.execCommand("copy");ta.remove();return ok;
  }catch(e){return false;}
}
function shareBody(book,h){
  const [sn]=srcInfo(book);
  return h.t.trim()+"\n\n— "+book.name+"، حديث رقم "+arNum(h.n)+"\nالمصدر: "+sn;
}

function matnOf(h){
  if(!h||!h.sp)return "";
  let m=h.t.slice(h.sp);
  const nm=normalizeWithMap(m);
  if(/^(علي|في|من|عند|بعد|قبل)\s/.test(nm.norm)){
    const pi=nm.norm.search(/رسول الله|النبي|نبي الله/);
    if(pi>0&&pi<170){
      const vi=nm.norm.slice(pi).search(/قال|يقول|قالت|تقول/);
      if(vi>=0){
        let cut=nm.map[pi+vi];
        m=m.slice(cut);
        m=m.replace(/^\s*(قَالَ|يَقُولُ|قَالَتْ|تَقُولُ|قال|يقول|قالت|تقول)\s*:?\s*/,"");
      }
    }
  }
  m=m.replace(/^[\s\u200f"«]+/,"").replace(/[»"]+\s*$/,"").trim();
  return m;
}
function hadithCard(book,h,q,qudsiNum,rc){
  const el=document.createElement("article");
  if(state.matnOnly){
    const mt=matnOf(h);
    const ok=!!(mt&&mt.length>=25);
    const st=state.matnStyle===2?2:1;
    el.className="h-card matn-only mo"+st;
    const bookName=(state.scope==="all"||!state.currentBook)?book.name:"";
    const link=hadithLink(book,h);
    const babTxt=h.k?esc(h.k):"";
    const isnadTxt=(h.sp&&h.sp>0)?h.t.slice(0,h.sp).trim():"";
    const isnadHTML=isnadTxt?`<div class="isnad-text hidden">${esc(isnadTxt)}</div>`:"";
    const isnadBtn=isnadTxt?`<button type="button" class="mini-btn" data-isnad-toggle>السند</button>`:"";
    if(st===1){
      const meta=`<div class="mo1-top"><span class="h-num">حديث ${arNum(h.n)}</span>${bookName?`<span class="mo1-book">${esc(bookName)}</span>`:""}${babTxt?`<span class="mo1-bab">· ${babTxt}</span>`:""}</div>`;
      el.innerHTML=meta+isnadHTML+(ok
        ?`<div class="mo1-box"><div class="mo1-t">${esc(mt)}</div></div><div class="mo1-bar"><button type="button" class="mini-btn" data-copy-matn>نسخ المتن</button>${isnadBtn}<a class="mini-btn" href="${link}" data-full>الحديث كاملًا</a></div>`
        :`<div class="matn-none">لا يوجد متن منفصل لهذا الحديث. <a href="${link}">اعرض نصه كاملًا</a></div>`);
    }else{
      const meta=`<div class="mo2-meta">${bookName?esc(bookName)+" · ":""}${babTxt?babTxt+" · ":""}حديث ${arNum(h.n)}</div>`;
      el.innerHTML=`<div class="mo2-side"><span class="mo2-n">${arNum(h.n)}</span></div><div class="mo2-body">${meta}${isnadHTML}`+(ok
        ?`<div class="mo2-t">${esc(mt)}</div><div class="mo2-bar"><button type="button" class="mini-btn" data-copy-matn>نسخ المتن</button>${isnadBtn}<a class="mini-btn" href="${link}" data-full>الحديث كاملًا</a></div>`
        :`<div class="matn-none">لا يوجد متن منفصل لهذا الحديث. <a href="${link}">اعرض نصه كاملًا</a></div>`)+`</div>`;
    }
    const c0=el.querySelector("[data-copy-matn]");
    if(c0)c0.onclick=async()=>{toast(await copyText(mt)?"تم نسخ المتن":"تعذّر النسخ",3000);};
    const ib=el.querySelector("[data-isnad-toggle]");
    if(ib)ib.onclick=()=>{const d=el.querySelector(".isnad-text");if(!d)return;const nowHidden=d.classList.toggle("hidden");ib.textContent=nowHidden?"السند":"إخفاء السند";};
    return el;
  }
  el.className="h-card";
  const tpI=state.topic?TOPICS.indexOf(state.topic):-1;
  const tpDone=tpI>=0&&!!tpState(tpI)[tpKey(book,h)];
  const whyTxt=rc||(!q?"":(isNumQuery(state.query)?"مطابقة رقم الحديث"
    :state.searchMode==="phrase"?"العبارة موجودة كما هي"
    :state.searchMode==="any"?"أي كلمة من البحث"
    :"كل كلمات البحث موجودة"));
  const whyHTML=whyTxt?`<div class="h-why">سبب الظهور: ${esc(whyTxt)}</div>`:"";
  const [srcName,srcUrl]=srcInfo(book);
  let gradesHTML="";
  if(h.g&&h.g.length){
    const seen={};
    gradesHTML=`<div class="grades">`+h.g.map(([s,g,w])=>{
      const gl=gradeGloss(g); if(gl)seen[String(g).trim()]=gl;
      return `<span class="grade-chip${w?" weak":""}"${gl?` title="${esc(gl)}"`:""}>${esc(s)}: ${esc(g)}</span>`;
    }).join("")+`</div>`+
    (Object.keys(seen).length?`<div class="grade-gloss" style="font-size:12px;line-height:1.7;color:#6b7280;padding:2px 2px 6px">`+
      Object.keys(seen).map(k=>`<b>${esc(k)}</b>: ${esc(seen[k])}`).join(" · ")+`</div>`:"")+
    `<div class="src-line">التخريج: أحكام المحدثين كما وردت في المصدر (${book.srcLabel||(book.src==="fawaz"?SRC_FAWAZ:SRC_AB)}) — الحكم على السند عند من سمّاه، وقد يختلف العلماء في الحديث الواحد.</div>`;
  }
  let weakHTML="";
  if(state.tab==="weak"){
    const who=(h.g||[]).filter(x=>x[2]).map(x=>x[0]);
    weakHTML=`<div class="weak-reason">${h.reason
      ?`${esc(h.rlabel||"تعليق المحقق")}: ${esc(h.reason)}`
      :"سبب الضعف: السبب غير متوفر في المصدر."}
      ${who.length?`<br>ضعّفه: ${who.map(esc).join("، ")}`:""}</div>`;
  }
  let qudsiHTML="";
  if(state.tab==="qudsi"){
    qudsiHTML=`<div class="src-line">مطابقة نصية (متن متصل بعد السند)${qudsiNum?` مع الحديث القدسي رقم ${arNum(qudsiNum)}`:""} من «الأربعون القدسية» — المصدر: ${SRC_FAWAZ}</div>`;
  }
  let textHTML="";
  const longTxt=h.t.length>(q?1500:450);
  if(!h.sp){
    textHTML=`<div class="h-text${longTxt?" clamp":""}" data-clamp>${highlightHTML(h,q)}</div>`;
  }else{
    const isnad=h.t.slice(0,h.sp).trim();
    let matn=h.t.slice(h.sp);
    /* تنضيف بداية المتن: لو التقسيم ساب ذيل السند (صلاة/سلام/فعل قول) نزيله */
    {
      const SAL0=new Set(["صلي","الله","عليه","وسلم","وبارك","علي","اله","وصحبه","اجمعين","ﷺ","صلى","وسلم","وسلم،"]);
      const VERB0=new Set(["قال","يقول","قالت","تقول","فقال","وقال","ويقول"]);
      const w=matn.trim().split(/\s+/);
      let k=0;
      while(k<w.length&&(SAL0.has(normalize(w[k]).replace(/[،.]/g,""))||!normalize(w[k]).trim()))k++;
      if(k>0){
        if(k<w.length&&VERB0.has(normalize(w[k]).replace(/[،.]/g,"")))k++;
        while(k<w.length&&!normalize(w[k]).trim())k++;
        matn=w.slice(k).join(" ");
      }
    }
    const SAL=new Set(["صلي","الله","عليه","وسلم","وبارك","علي","اله","وصحبه","اجمعين","ﷺ","صلى","وسلم"]);
    const VERB=new Set(["قال","يقول","قالت","تقول","فقال","وقال","ويقول"]);
    let mw=matn.trim().split(/\s+/);
    let s0=0;
    const punct=w=>!normalize(w).trim();
    while(s0<mw.length&&(SAL.has(normalize(mw[s0]))||punct(mw[s0])))s0++;
    if(s0<mw.length&&VERB.has(normalize(mw[s0])))s0++;
    while(s0<mw.length&&punct(mw[s0]))s0++;
    const mw2=mw.slice(s0);
    const ex=mw2.slice(0,12).join(" ")+(mw2.length>12?" …":"");
    const isnadHit=!!q&&normalize(isnad).includes(q)&&!normalize(matn).includes(q);
    textHTML=`
    <div class="h-excerpt">${esc(ex)}</div>
    <button class="mini-btn isnad-btn" data-isnad>${isnadHit?"إخفاء السند":"السند"}</button>
    <div class="isnad-text${isnadHit?"":" hidden"}">${q?highlightHTML({t:isnad},q):esc(isnad)}</div>
    <div class="h-text${matn.length>450?" clamp":""}" data-clamp>${q?highlightHTML({t:matn},q):esc(matn)}</div>`;
  }
  const emptyRec=!h.t||!h.t.trim();
  const mt=emptyRec?"":matnOf(h);
  if(emptyRec)textHTML=`<div class="src-line" style="padding:6px 0">هذا الرقم سجل فارغ في مصدر البيانات (لا نص مسجلًا له) — يُعرض كما هو دون تكميل من عندنا.</div>`;
  const sharh=!emptyRec&&hasSharh(book,h);
  const fbc=!emptyRec?fbOf(book,h):null,fbOK=!!fbc;
  const hdOK=!emptyRec&&(book.id==="ahmed"||book.id==="darimi");
  const hdBtn="شرح الحديث ⌄";
  const fav=isFav(book.id,h.n);
  el.innerHTML=`
    <div class="h-top">
      <span class="h-num">حديث ${arNum(h.n)}</span>
      ${state.scope==="all"||!state.currentBook?`<span class="h-bookname">${book.name}</span>`:""}
    </div>
    ${whyHTML}
    ${h.k?`<div class="h-bab">${esc(h.k)}</div>`:""}
    ${textHTML}
    <button class="mini-btn hidden" data-more style="margin-top:6px">عرض النص كاملًا</button>
    ${qudsiHTML}${gradesHTML}${weakHTML}
    <div class="src-links">${esc(book.name)} · حديث رقم ${arNum(h.n)} · <a href="${srcUrl}" target="_blank" rel="noopener">رابط المصدر ↗</a></div>
    ${emptyRec?"":`${(sharh||fbOK||hdOK)?`<div class="sharh-actions">
      ${fbOK?`<button type="button" class="sharh-btn" data-fb aria-expanded="false">${fbc.btn} ⌄</button>`:""}
      ${sharh?`<button type="button" class="sharh-btn" data-sharh aria-expanded="false">الشرح المختصر ⌄</button>`:""}
      ${hdOK?`<button type="button" class="sharh-btn" data-hdith aria-expanded="false">${hdBtn}</button>`:""}
    </div>`:(state.direct!==null?`<div class="no-sharh-note">${["bukhari","muslim","abudawud","tirmidhi","nasai","ibnmajah","malik"].includes(book.id)?"لا شرح متاح لهذا الحديث في مصدر الشرح الحالي؛ التغطية جزئية وتشمل أحاديث أخرى من هذا الكتاب.":"لا شرح متاح لهذا الكتاب في مصادر الموقع الحالية."}</div>`:"")}
    <div class="h-actions h-actions-main h-actions-compact">
      <button type="button" class="mini-btn" data-copy aria-label="نسخ نص الحديث ورابطه">نسخ</button>
      <button type="button" class="mini-btn fav-star${fav?" on":""}" data-fav aria-pressed="${fav}">${fav?"★ مفضلة":"☆ مفضلة"}</button>
      <button type="button" class="mini-btn" data-share aria-label="مشاركة الحديث">مشاركة</button>
      <button type="button" class="mini-btn" data-img aria-label="مشاركة الحديث كصورة">صورة</button>
      <button type="button" class="mini-btn nav-btn" data-prev aria-label="الحديث السابق">‹ السابق</button>
      <button type="button" class="mini-btn nav-btn" data-next aria-label="الحديث التالي">التالي ›</button>
    </div>
    ${sharh?`<div class="sharh-box hidden"></div>`:""}
    ${fbOK?`<div class="sharh-box fb-box hidden"></div>`:""}
    ${hdOK?`<div class="sharh-box hd-box hidden"></div>`:""}`}`;
  const cmb=el.querySelector("[data-copy-matn]");
  if(cmb)cmb.onclick=async()=>{toast(await copyText(mt)?"تم نسخ المتن":"تعذّر النسخ",3000);};
  const tdb=el.querySelector("[data-tpdone]");
  if(tdb)tdb.onclick=()=>{
    const was=!!tpState(tpI)[tpKey(book,h)];
    const on=tpMark(tpI,book,h,!was);
    tdb.textContent=on?"تم ✓":"تم";tdb.classList.toggle("on",on);tdb.setAttribute("aria-pressed",String(on));
    toast(on?"سُجّل في المسار":"أُزيل من المسار",2200);
    const pc=document.querySelector(".tp-p");
    if(pc)pc.textContent="أتممت "+arNum(Object.keys(tpState(tpI)).length)+" من "+arNum(tpTotal);
    if(state.tpMode!=="all")refreshList();
  };
  const ib=el.querySelector("[data-isnad]");
  if(ib)ib.onclick=()=>{
    const box=el.querySelector(".isnad-text");
    const hid=box.classList.toggle("hidden");
    ib.textContent=hid?"إظهار الإسناد":"إخفاء الإسناد";
  };
  const ct=el.querySelector("[data-clamp]"),mb=el.querySelector("[data-more]");
  if(ct&&ct.classList.contains("clamp")){
    mb.classList.remove("hidden");
    mb.onclick=()=>{const c=ct.classList.toggle("clamp");mb.textContent=c?"عرض النص كاملًا":"طيّ النص";};
  }
  const sb=el.querySelector("[data-sharh]");
  if(sb)sb.onclick=ev=>toggleSharh(ev.currentTarget,book,h,el.querySelector(".sharh-box:not(.fb-box)"));
  const fbb=el.querySelector("[data-fb]");
  if(fbb)fbb.onclick=ev=>toggleFB(ev.currentTarget,book,h,el.querySelector(".fb-box"));
  const hdb=el.querySelector("[data-hdith]");
  if(hdb){hdb.onclick=ev=>toggleHdith(ev.currentTarget,book,h,el.querySelector(".hd-box"));
    if(!window.__hdAuto&&state.direct===String(h.n)&&new URLSearchParams(location.search).get("sharh")==="1"){
      window.__hdAuto=1;setTimeout(()=>hdb.click(),350);}}
  const pv=el.querySelector("[data-prev]"),nx=el.querySelector("[data-next]");
  const step=async(d)=>{
    const arr=state.books[book.id]||[];const i=arr.findIndex(x=>String(x.n)===String(h.n));
    const j=i+d;if(i<0||j<0||j>=arr.length){toast(d<0?"هذا أول حديث في الكتاب":"هذا آخر حديث في الكتاب");return;}
    await openBook(book.id,arr[j].n);
  };
  if(pv)pv.onclick=()=>step(-1);
  if(nx)nx.onclick=()=>step(1);
  const nb=el.querySelector("[data-note]");
  if(nb)nb.onclick=()=>openNote(book,h);
  const bb=el.querySelector("[data-bm]");
  if(bb)bb.onclick=()=>openBm(book,h);
  const alb=el.querySelector("[data-addlist]");
  if(alb)alb.onclick=()=>openAddToList(book,h);
  const fv=el.querySelector("[data-fav]");
  if(fv)fv.onclick=ev=>toggleFav(book,h,ev.currentTarget);
  const im=el.querySelector("[data-img]");
  if(im)im.onclick=ev=>shareImage(book,h,ev.currentTarget);
  if(!emptyRec)observeCard(el,book,h);
  const cb=el.querySelector("[data-copy]");
  if(cb)cb.onclick=async()=>{toast(await copyText(shareBody(book,h)+"\n"+hadithLink(book,h))?"تم نسخ الحديث ورابطه":"تعذّر النسخ، انسخ النص يدويًا");};
  const lb=el.querySelector("[data-link]");
  if(lb)lb.onclick=async()=>{toast(await copyText(hadithLink(book,h))?"تم نسخ رابط الحديث":"تعذّر النسخ");};
  const shb=el.querySelector("[data-share]");
  if(shb)shb.onclick=async()=>{
    const data={title:book.name+" · حديث "+arNum(h.n),text:shareBody(book,h),url:hadithLink(book,h)};
    if(navigator.share){
      try{await navigator.share(data);return;}catch(e){if(e&&e.name==="AbortError")return;}
    }
    const txt=data.text+"\n"+data.url;
    const ok=await copyText(txt);
    try{window.open("https://wa.me/?text="+encodeURIComponent(txt),"_blank","noopener");}catch(e){}
    toast(ok?"فتح واتساب للمشاركة، والنص منسوخ كمان":"فتح واتساب للمشاركة");
  };
  return el;
}

/* ==================== الأحاديث القدسية ==================== */
async function loadQudsi(){
  if(state.qudsi)return state.qudsi;
  let cached=await idbGet("__qudsi__");
  let texts;
  if(cached&&cached.v===CACHE_VER){texts=cached.data;}
  else{
    const txt=await fetchWithProgress(QUDSI_URL);
    const j=JSON.parse(txt);
    texts=j.hadiths.map(h=>({n:h.hadithnumber,t:h.text}));
    idbSet("__qudsi__",{v:CACHE_VER,data:texts});
  }
  state.qudsi=texts.map(q=>({n:q.n,t:q.t,norm:normalize(q.t)}));
  return state.qudsi;
}

async function ensureQudsi(book){
  if(state.qudsiMatch[book.id])return;
  const list=state.books[book.id];
  if(!list){state.qudsiMatch[book.id]=[];return;}
  await loadQudsi();
  // نص الكتاب كاملًا مُطبَّعًا مع فواصل، مع مواضع بدايات الأحاديث
  const offs=[];let big="";
  for(let i=0;i<list.length;i++){offs.push(big.length);big+=normOf(list[i])+"";}
  const GENERIC=new Set("قال رسول الله صلي عليه وسلم عن ابن ان الي في ما لا هو كان ثم عز وجل تعالى يا ايها الناس".split(" "));
  const matched=new Map(); // موضع الحديث -> رقم الحديث القدسي في «الأربعون القدسية»
  outer:
  for(const q of state.qudsi){
    const words=normOf(q).split(" ");
    if(words.length<10)continue;
    // ابدأ بعد ذكر الصلاة على النبي لتجنّب السند والعبارات العامة
    let start=words.indexOf("وسلم");
    start=(start>=0&&start+11<words.length)?start+1:Math.floor(words.length*0.35);
    const wins=[];
    for(let s0=start;s0+10<=words.length&&wins.length<4;s0+=8){
      const w=words.slice(s0,s0+10);
      const nonGeneric=w.filter(x=>!GENERIC.has(x)).length;
      if(nonGeneric>=3)wins.push(w.join(" "));
    }
    for(const key of wins){
      let from=0;
      for(;;){
        const p=big.indexOf(key,from);
        if(p<0)break;
        from=p+1;
        let lo=0,hi=offs.length-1,ans=0;
        while(lo<=hi){const mid=(lo+hi)>>1;if(offs[mid]<=p){ans=mid;lo=mid+1;}else hi=mid-1;}
        // ارفض المطابقة إن وقعت في منطقة سند الحديث نفسه (قبل «وسلم» الأولى فيه)
        const local=p-offs[ans];
        const wslm=normOf(list[ans]).indexOf("وسلم");
        if(wslm>=0&&local<=wslm)continue;
        if(!matched.has(ans))matched.set(ans,q.n);
        if(matched.size>400)break outer;
      }
    }
  }
  state.qudsiMatch[book.id]=[...matched.entries()].sort((a,b)=>list[a[0]].n-list[b[0]].n);
}

/* ==================== شروح الأئمة (ابن حجر والنووي) — يُجلب نصها حرفيًا من OpenITI عند الضغط ==================== */
const FB_CFG={
  bukhari:{idx:{"3":[83667,112771],"5":[118069,124116],"6":[124116,130118],"7":[130118,197975],"8":[217165,223391],"9":[225656,235361],"10":[235675,241932],"11":[242011,246073],"12":[246073,250475],"13":[251135,256583],"14":[256948,258582],"16":[266428,278664],"18":[286504,312942],"19":[313382,316557],"20":[321051,326624],"22":[327386,330314],"23":[331459,333197],"27":[357666,371102],"28":[371346,376382],"32":[395492,403489],"33":[404285,411440],"39":[423920,430715],"40":[433084,445893],"41":[445893,454373],"42":[454373,466210],"45":[475472,478886],"46":[478886,489959],"47":[490409,495176],"48":[506067,512213],"49":[512213,516279],"50":[521558,576438],"52":[578400,593688],"55":[628800,629896],"57":[638501,640653],"58":[640653,651708],"59":[655259,658961],"61":[666916,679001],"63":[688255,706645],"66":[716684,722928],"67":[724625,732214],"68":[743363,747889],"73":[760498,766903],"74":[769719,773667],"76":[781652,785518],"78":[799199,800516],"79":[800690,811208],"80":[812664,814901],"81":[814901,820066],"84":[825151,826794],"85":[826794,829069],"86":[829069,832546],"88":[835081,836743],"89":[836860,839748],"92":[842276,845321],"93":[845521,846102],"95":[851154,852035],"96":[852035,852628],"97":[852951,865851],"99":[869211,872162],"100":[874546,877640],"103":[881406,884738],"104":[885369,889943],"105":[889943,891668],"107":[894950,899667],"108":[899667,901529],"110":[903072,911979],"111":[912546,919168],"112":[919168,923757],"113":[923757,931206],"114":[931206,940095],"115":[940366,945812],"116":[946292,949688],"117":[949688,955986],"118":[957021,961099],"119":[961099,968186],"120":[968186,970392],"123":[991551,992620],"126":[998129,1000924],"127":[1001255,1003705],"128":[1003705,1009384],"129":[1011217,1016866],"130":[1018154,1020428],"133":[1021891,1022830],"136":[1042954,1050625],"139":[1062301,1064611],"140":[1065290,1069520],"142":[1076387,1081402],"143":[1081606,1082963],"145":[1092282,1100193],"146":[1101071,1106506],"149":[1106733,1107449],"150":[1108257,1111285],"152":[1115046,1117749],"154":[1124411,1126965],"155":[1127253,1132559],"156":[1132650,1141884],"159":[1143903,1148282],"161":[1156343,1160224],"162":[1160774,1171332],"163":[1171332,1176623],"164":[1177428,1179231],"165":[1179231,1180593],"166":[1184233,1187380],"168":[1188109,1194409],"169":[1195362,1198652],"170":[1205815,1206875],"172":[1210204,1227876],"173":[1227876,1229492],"174":[1229492,1233841],"175":[1233841,1235968],"176":[1246205,1247782],"177":[1247782,1248389],"178":[1248389,1248967],"179":[1248967,1250559],"180":[1250559,1256264],"182":[1258869,1266441],"183":[1266441,1270437],"185":[1273926,1293604],"186":[1294231,1295600],"187":[1297499,1298867],"190":[1301073,1304193],"191":[1304448,1305809],"192":[1305888,1309741],"193":[1313351,1320763],"195":[1322711,1324276],"198":[1325598,1328767],"199":[1329202,1330128],"202":[1337995,1342101],"203":[1342101,1348131],"207":[1359815,1360521],"209":[1364358,1366927],"217":[1406996,1407864],"218":[1408181,1409474],"223":[1424733,1431937],"224":[1433282,1437216],"227":[1445050,1448768],"229":[1455316,1457403],"232":[1461878,1462329],"233":[1467119,1493982],"237":[1506284,1511238],"238":[1511550,1524296],"240":[1528548,1545801],"248":[1572512,1579482],"250":[1589060,1593098],"251":[1593888,1597517],"252":[1597517,1600699],"253":[1600699,1602962],"254":[1603087,1605149],"257":[1609535,1610689],"259":[1624509,1625805],"261":[1629020,1631491],"263":[1632860,1633763],"264":[1633763,1635142],"265":[1636614,1637098],"266":[1637714,1640004],"267":[1642266,1644570],"268":[1644570,1653736],"269":[1654143,1663020],"272":[1664793,1666104],"274":[1666104,1669674],"275":[1670723,1672812],"276":[1672974,1673778],"277":[1673925,1675828],"278":[1679458,1681654],"279":[1681654,1682908],"280":[1683076,1683494],"282":[1685129,1692729],"283":[1693226,1699144],"290":[1706858,1712781],"292":[1719479,1726744],"293":[1726744,1732221],"297":[1740420,1741673],"302":[1747409,1752051],"303":[1752051,1753440],"304":[1753935,1761421],"306":[1768950,1774273],"308":[1774273,1775802],"309":[1775878,1785420],"314":[1791425,1799959],"316":[1800851,1803267],"319":[1809156,1809587],"321":[1816993,1820711],"324":[1822119,1827030],"326":[1833308,1834695],"327":[1834851,1841809],"328":[1841937,1842958],"329":[1842958,1843358],"332":[1846233,1848963],"333":[1849335,1852630],"335":[1874576,1892543],"336":[1895666,1898302],"337":[1901820,1907249],"338":[1908251,1910820],"344":[1924752,1955455],"345":[1958587,1959725],"346":[1959725,1960874],"347":[1961126,1967425],"348":[1967425,1972179],"349":[1975706,1994760],"352":[2009314,2013208],"354":[2014620,2017151],"357":[2017554,2021725],"359":[2024052,2024477],"362":[2029905,2031602],"365":[2038850,2042884],"366":[2042884,2044023],"369":[2047879,2048430],"371":[2054645,2063395],"372":[2064373,2065754],"373":[2065990,2071195],"375":[2074632,2075947],"376":[2077198,2077545],"379":[2085602,2086974],"386":[2110338,2111745],"387":[2111975,2114440],"388":[2114440,2115030],"391":[2118125,2119384],"392":[2119384,2123503],"395":[2129095,2130499],"397":[2130499,2136850],"398":[2136850,2139512],"399":[2139512,2144906],"401":[2145606,2148604],"403":[2154443,2162100],"404":[2162100,2162622],"405":[2163168,2167018],"408":[2169153,2169522],"413":[2173693,2174197],"416":[2178823,2182348],"418":[2186071,2188596],"421":[2192296,2197760],"424":[2201331,2202442],"425":[2202730,2220985],"427":[2225493,2233664],"434":[2257449,2257910],"435":[2258329,2259804],"439":[2261992,2267768],"440":[2268846,2269575],"441":[2269575,2271979],"443":[2274034,2275444],"444":[2275608,2278772],"446":[2286297,2289135],"447":[2289941,2299766],"448":[2301123,2301620],"449":[2301620,2303593],"450":[2303674,2313722],"453":[2319265,2324876],"454":[2325489,2328606],"456":[2330188,2334992],"458":[2339294,2343782],"459":[2344372,2344965],"460":[2345764,2346127],"461":[2346315,2348957],"463":[2353890,2355254],"466":[2358655,2362503],"467":[2362503,2362624],"468":[2363153,2364119],"470":[2365945,2368215],"473":[2369491,2371402],"474":[2371402,2371920],"476":[2375473,2376594],"482":[2384827,2386018],"493":[2399117,2404358],"495":[2407322,2410645],"499":[2415757,2417500],"502":[2421502,2422489],"503":[2422489,2423533],"504":[2424924,2426538],"505":[2426538,2429955],"506":[2430356,2431087],"509":[2439538,2450234],"510":[2452432,2461347],"511":[2462307,2463840],"514":[2467820,2473186],"515":[2473186,2476209],"516":[2476692,2487081],"518":[2487786,2489258],"519":[2489547,2490071],"520":[2490520,2496572],"521":[2496572,2513422],"526":[2516676,2517589],"527":[2518480,2526976],"528":[2527422,2536584],"530":[2538913,2542603],"532":[2545003,2545674],"533":[2546513,2557520],"535":[2557520,2559118],"536":[2559118,2563773],"539":[2566445,2570773],"540":[2572240,2572881],"541":[2572881,2576820],"543":[2579839,2585395],"547":[2590789,2596529],"548":[2596529,2597931],"549":[2597931,2598933],"550":[2599094,2603081],"551":[2603081,2606591],"553":[2614868,2621044],"554":[2621379,2625562],"555":[2625562,2643843],"557":[2646800,2655677],"560":[2658367,2666406],"563":[2667736,2672677],"564":[2680633,2683341],"566":[2684432,2685674],"567":[2685674,2690797],"569":[2692920,2694895],"570":[2694895,2698812],"572":[2700354,2702054],"574":[2703054,2704945],"576":[2709205,2712062],"580":[2720300,2723129],"586":[2735901,2737776],"587":[2737776,2739700],"589":[2744980,2750237],"595":[2758518,2764846],"596":[2765236,2775578],"597":[2778267,2783824],"599":[2786504,2787326],"600":[2787806,2791896],"601":[2791896,2794861],"602":[2796065,2797890],"603":[2810500,2814676],"604":[2814676,2825191],"605":[2825908,2829889],"606":[2829889,2831257],"608":[2836228,2849566],"609":[2850803,2858838],"611":[2862492,2872813],"614":[2878923,2887378],"615":[2888884,2893212],"616":[2895252,2901925],"617":[2902576,2910340],"618":[2911345,2913859],"620":[2914972,2921328],"621":[2923746,2927607],"622":[2927607,2932549],"624":[2933886,2938382],"625":[2938382,2946745],"626":[2947790,2950132],"630":[2955869,2958757],"632":[2958757,2963043],"636":[2977334,2989557],"637":[2990020,2994845],"638":[2995872,2996986],"639":[2997994,3003411],"640":[3003784,3004846],"641":[3006847,3007781],"642":[3008012,3010861],"644":[3031749,3040830],"645":[3043050,3060274],"647":[3060274,3069528],"648":[3070272,3071695],"650":[3071695,3074409],"651":[3074409,3076741],"655":[3078674,3085516],"657":[3086034,3087995],"658":[3088880,3090265],"659":[3090505,3093195],"661":[3115798,3116482],"662":[3117048,3117869],"663":[3122089,3132733],"664":[3134158,3152428],"665":[3152428,3157893],"670":[3161442,3163938],"672":[3168228,3169679],"676":[3178778,3181190],"682":[3185832,3189184],"683":[3189360,3190306],"684":[3191178,3205745],"686":[3215620,3216051],"687":[3219348,3239089],"688":[3239089,3244303],"689":[3244303,3254754],"690":[3255350,3263206],"691":[3263650,3271170],"692":[3277848,3280227],"693":[3280227,3283644],"694":[3283813,3288081],"695":[3288651,3296652],"696":[3296652,3297457],"699":[3304410,3304783],"701":[3307415,3331317],"702":[3334206,3339429],"705":[3342108,3344598],"707":[3346123,3347368],"708":[3347368,3348433],"712":[3351624,3352610],"713":[3356120,3357156],"717":[3361904,3364939],"719":[3366054,3366936],"722":[3369091,3369587],"724":[3374668,3376361],"727":[3381188,3385347],"729":[3387772,3389723],"731":[3392111,3396513],"732":[3399388,3401995],"733":[3401995,3403182],"735":[3405849,3409319],"738":[3418258,3418766],"739":[3419859,3428338],"740":[3428658,3434470],"743":[3441548,3451428],"744":[3451428,3460585],"745":[3461908,3462880],"750":[3467235,3470695],"753":[3476374,3477999],"755":[3479120,3498852],"756":[3498852,3509573],"757":[3509573,3512236],"763":[3521966,3529414],"765":[3529759,3540475],"766":[3540716,3542462],"772":[3545620,3549501],"773":[3553360,3557090],"775":[3573501,3581017],"776":[3581486,3582827],"780":[3592014,3605723],"782":[3607257,3612040],"783":[3613771,3619834],"784":[3621731,3625526],"786":[3625688,3627818],"787":[3627818,3629341],"789":[3630724,3633650],"790":[3634036,3640449],"791":[3640912,3643530],"792":[3646173,3648409],"795":[3676485,3679973],"796":[3683707,3683910],"799":[3690020,3699888],"801":[3702302,3707622],"803":[3713627,3715128],"805":[3715785,3718258],"806":[3718420,3719277],"807":[3719475,3724675],"809":[3725975,3733373],"814":[3736508,3736808],"817":[3737991,3743182],"818":[3743540,3745519],"822":[3747008,3748483],"824":[3752455,3753507],"827":[3760670,3764475],"828":[3764475,3780683],"829":[3783574,3784987],"831":[3786397,3817913],"832":[3821031,3828157],"834":[3828157,3832494],"840":[3843298,3847999],"849":[3896503,3900798],"851":[3901067,3903580],"852":[3904971,3908777],"855":[3919350,3926537],"856":[3926537,3933164],"865":[3944063,3955535],"876":[3966980,3977683],"878":[3991792,3999944],"879":[3999944,4015628],"880":[4015946,4024369],"881":[4024904,4044947],"882":[4045683,4046264],"883":[4046428,4056304],"884":[4056304,4059617],"887":[4063333,4071985],"891":[4076073,4085514],"892":[4086691,4089215],"901":[4102006,4104515],"902":[4108550,4111087],"906":[4121146,4125352],"907":[4131108,4133353],"909":[4133353,4135491],"912":[4138867,4148263],"914":[4150328,4151304],"917":[4152847,4166672],"918":[4166672,4169171],"919":[4169171,4169476],"925":[4181242,4185313],"928":[4185742,4188706],"930":[4189645,4215729],"932":[4217861,4219100],"935":[4228872,4265240],"936":[4267715,4280970],"938":[4288301,4290479],"942":[4297934,4305568],"943":[4306347,4312529],"944":[4313167,4315985],"948":[4334722,4337375],"951":[4367911,4368468],"953":[4368577,4374580],"956":[4379229,4387648],"959":[4396228,4397154],"965":[4399065,4402102],"966":[4404100,4406942],"967":[4406942,4408784],"969":[4417384,4431779],"975":[4443440,4444414],"977":[4448594,4450300],"978":[4450442,4453241],"979":[4453241,4461198],"986":[4472572,4481890],"987":[4483965,4488785],"990":[4495652,4507521],"995":[4538099,4539771],"999":[4544353,4546170],"1002":[4551741,4554353],"1006":[4560022,4562839],"1007":[4562839,4563752],"1008":[4574473,4575787],"1010":[4575787,4578537],"1012":[4584198,4593518],"1013":[4596125,4626482],"1020":[4632188,4641767],"1022":[4644995,4647365],"1025":[4648679,4649160],"1027":[4650113,4651834],"1028":[4651996,4653753],"1029":[4654021,4657306],"1038":[4678581,4686610],"1040":[4691831,4697027],"1041":[4697027,4700092],"1043":[4701160,4703229],"1044":[4704039,4720204],"1046":[4725168,4728739],"1048":[4732045,4739056],"1049":[4739633,4740931],"1051":[4742258,4746366],"1052":[4748507,4760871],"1053":[4761532,4762585],"1059":[4766616,4771055],"1064":[4777169,4779010],"1065":[4779132,4784736],"1067":[4786776,4790156],"1077":[4812397,4816981],"1079":[4819009,4821286],"1080":[4823212,4826507],"1081":[4826507,4830135],"1083":[4832422,4835818],"1084":[4835818,4838981],"1086":[4849921,4852122],"1088":[4852122,4856422],"1090":[4860990,4869610],"1091":[4870213,4874247],"1093":[4875050,4876475],"1100":[4884302,4888521],"1101":[4890711,4890886],"1104":[4895600,4895897],"1107":[4900551,4901643],"1108":[4901643,4902570],"1109":[4903907,4906700],"1111":[4907537,4909015],"1115":[4915861,4923758],"1117":[4928217,4934272],"1119":[4938666,4942477],"1121":[4953749,4959948],"1123":[4960703,4960889],"1124":[4960964,4963374],"1129":[4976570,4990412],"1130":[4992114,4997120],"1131":[4997423,5002377],"1133":[5005660,5007900],"1134":[5008184,5008562],"1135":[5009457,5013857],"1142":[5031786,5049259],"1144":[5050135,5053346],"1145":[5056947,5066615],"1146":[5067349,5069749],"1148":[5070724,5072380],"1149":[5072968,5081864],"1151":[5086289,5088732],"1152":[5088896,5092366],"1154":[5097190,5102686],"1155":[5102686,5107022],"1156":[5107022,5108072],"1159":[5108239,5110645],"1161":[5114522,5117062],"1172":[5135993,5139479],"1176":[5147254,5160435],"1178":[5165680,5170157],"1179":[5170157,5171330],"1182":[5173285,5174982],"1183":[5175538,5177092],"1184":[5177092,5179287],"1185":[5180041,5185081],"1187":[5185404,5185657],"1188":[5186695,5202319],"1190":[5202319,5211666],"1191":[5212556,5213166],"1197":[5217035,5218694],"1198":[5222237,5223040],"1200":[5227130,5236443],"1205":[5243939,5244650],"1206":[5244913,5247246],"1210":[5253221,5255001],"1211":[5255304,5263525],"1212":[5263525,5266190],"1214":[5269230,5274455],"1215":[5277003,5277311],"1217":[5277861,5279894],"1223":[5290633,5294778],"1224":[5296224,5302700],"1226":[5308520,5315372],"1227":[5316230,5321832],"1228":[5323350,5324210],"1231":[5348956,5351679],"1234":[5363150,5366289],"1238":[5374077,5380636],"1240":[5383490,5384624],"1244":[5392149,5392815],"1248":[5406815,5414499],"1249":[5414499,5423826],"1253":[5444709,5458140],"1255":[5458973,5459986],"1265":[5475586,5477484],"1266":[5477929,5480862],"1269":[5487971,5490487],"1277":[5500683,5507698],"1278":[5508521,5512171],"1280":[5514365,5517141],"1281":[5517141,5521944],"1283":[5526072,5533776],"1284":[5554104,5567554],"1286":[5572599,5576801],"1291":[5584392,5588112],"1292":[5588112,5589360],"1293":[5589743,5591255],"1294":[5591624,5594990],"1296":[5598276,5600948],"1301":[5614176,5624391],"1303":[5630018,5638972],"1304":[5639399,5642717],"1305":[5642972,5643574],"1306":[5643574,5647651],"1308":[5649353,5649971],"1312":[5657780,5665198],"1314":[5667758,5668471],"1316":[5677743,5682479],"1320":[5687842,5697776],"1322":[5706589,5710228],"1323":[5714860,5728699],"1330":[5746091,5748226],"1334":[5755480,5757059],"1336":[5762616,5763714],"1343":[5780820,5783997],"1344":[5783997,5787341],"1349":[5795253,5797092],"1350":[5798675,5800424],"1351":[5800424,5809501],"1353":[5810875,5811823],"1354":[5817004,5820474],"1356":[5820474,5823476],"1367":[5845304,5848512],"1369":[5862496,5866108],"1370":[5866108,5866806],"1372":[5872677,5881864],"1374":[5881864,5900603],"1375":[5901090,5904267],"1379":[5907292,5910654],"1382":[5915163,5916413],"1387":[5947424,5956094],"1392":[5966227,5967990],"1393":[5971273,5973655],"1396":[5983524,5992083],"1397":[5992083,5996029],"1398":[5996029,5997079],"1402":[6004751,6011746],"1403":[6011746,6018435],"1404":[6022138,6026609],"1405":[6026609,6028311],"1406":[6028311,6035626],"1407":[6035626,6045069],"1411":[6060825,6061643],"1416":[6067893,6071365],"1419":[6073007,6075475],"1420":[6076600,6095122],"1421":[6095230,6100504],"1422":[6101365,6108162],"1423":[6108413,6109472],"1429":[6123444,6132178],"1436":[6140592,6143436],"1442":[6150686,6153301],"1443":[6153641,6162548],"1445":[6162801,6170202],"1446":[6171456,6172148],"1447":[6172544,6179276],"1452":[6196505,6197553],"1454":[6202438,6217581],"1456":[6219874,6221008],"1459":[6223035,6225075],"1460":[6228775,6230519],"1466":[6243200,6251685],"1468":[6258825,6270681],"1469":[6270895,6272804],"1470":[6272804,6274013],"1472":[6274013,6278315],"1474":[6285038,6290316],"1476":[6296239,6298166],"1478":[6299598,6303195],"1481":[6306138,6319370],"1483":[6325337,6333213],"1485":[6335093,6336115],"1490":[6341873,6344563],"1491":[6348534,6352045],"1493":[6354857,6355357],"1494":[6355525,6357924],"1496":[6359787,6377886],"1497":[6379704,6381734],"1499":[6394050,6396344],"1501":[6399361,6399777],"1503":[6405215,6412268],"1506":[6421044,6421240],"1507":[6421383,6424379],"1508":[6425239,6435856],"1511":[6439228,6443601],"1518":[6458574,6458922],"1521":[6461351,6464934],"1523":[6467848,6470477],"1524":[6472386,6484122],"1525":[6484759,6485500],"1531":[6487108,6496912],"1533":[6499623,6499922],"1534":[6501189,6503348],"1535":[6503348,6504381],"1536":[6504565,6516677],"1539":[6526883,6536594],"1545":[6563653,6567566],"1546":[6568478,6569634],"1548":[6570061,6572041],"1549":[6572171,6587241],"1553":[6590761,6596072],"1556":[6601739,6603412],"1559":[6607428,6616312],"1560":[6622082,6623614],"1561":[6625701,6633473],"1563":[6633473,6639481],"1564":[6639481,6664874],"1566":[6664874,6665350],"1568":[6667586,6672969],"1571":[6673760,6679088],"1572":[6680064,6686995],"1573":[6687709,6688277],"1582":[6701761,6713039],"1584":[6713039,6722886],"1586":[6722886,6747589],"1588":[6755610,6760856],"1589":[6761266,6764752],"1594":[6771285,6795075],"1595":[6795893,6798251],"1597":[6802038,6808746],"1598":[6811349,6827760],"1600":[6829233,6830996],"1604":[6841286,6843321],"1605":[6843321,6847791],"1607":[6849129,6850782],"1611":[6860374,6863314],"1613":[6864524,6865061],"1614":[6867530,6876344],"1618":[6876519,6884253],"1619":[6884253,6885676],"1620":[6886740,6891288],"1628":[6914231,6915935],"1630":[6915935,6916806],"1635":[6922243,6926649],"1636":[6928881,6929310],"1637":[6929310,6939324],"1640":[6940356,6941655],"1641":[6942386,6944260],"1643":[6947602,6963022],"1644":[6964881,6967266],"1653":[6982127,6983982],"1655":[6991009,6991408],"1659":[6993218,6995069],"1665":[7021256,7024408],"1666":[7024489,7029696],"1667":[7029845,7030854],"1669":[7033112,7042040],"1671":[7042178,7044780],"1673":[7045432,7048845],"1675":[7048982,7057810],"1676":[7058730,7061919],"1679":[7063468,7072518],"1681":[7074292,7075980],"1683":[7076573,7078729],"1684":[7078838,7083764],"1688":[7090238,7097325],"1691":[7112801,7122685],"1694":[7125425,7125608],"1696":[7125608,7129014],"1700":[7135206,7144856],"1702":[7146816,7148127],"1705":[7148322,7149178],"1709":[7157953,7161692],"1710":[7163370,7164430],"1711":[7164430,7164899],"1713":[7165598,7169317],"1714":[7170367,7172941],"1716":[7173186,7177044],"1717":[7177544,7180316],"1722":[7186487,7188822],"1727":[7194746,7197981],"1730":[7210605,7220295],"1731":[7220405,7220859],"1732":[7223191,7224134],"1733":[7224134,7225508],"1736":[7229384,7229801],"1739":[7249627,7253170],"1741":[7254323,7257934],"1742":[7257934,7267079],"1745":[7268188,7272621],"1746":[7273907,7275377],"1747":[7275891,7277109],"1750":[7278594,7283404],"1751":[7284045,7286182],"1753":[7287309,7290199],"1758":[7299393,7304452],"1760":[7304452,7306730],"1766":[7315461,7317951],"1767":[7318502,7319073],"1768":[7319073,7320775],"1769":[7321558,7323240],"1770":[7323738,7331205],"1773":[7339919,7344166],"1775":[7348870,7352712],"1777":[7352712,7353371],"1778":[7353371,7353979],"1779":[7353979,7356574],"1781":[7356574,7360255],"1782":[7361466,7372280],"1784":[7376386,7381792],"1785":[7381792,7388109],"1786":[7389182,7395036],"1787":[7395170,7400439],"1789":[7409177,7410331],"1790":[7410331,7411380],"1792":[7412376,7413813],"1793":[7413813,7416503],"1795":[7416503,7417215],"1802":[7429034,7431647],"1803":[7431787,7438096],"1806":[7452178,7460522],"1807":[7460522,7464213],"1813":[7486104,7486697],"1814":[7488751,7503624],"1816":[7505908,7511889],"1819":[7520850,7522661],"1823":[7549479,7556206],"1824":[7557788,7569819],"1825":[7570163,7583602],"1826":[7583908,7586826],"1829":[7588776,7613991],"1830":[7613991,7616083],"1831":[7616083,7617234],"1832":[7617547,7639234],"1833":[7639765,7641847],"1834":[7642469,7657769],"1836":[7662254,7665153],"1838":[7669141,7675096],"1839":[7675096,7681168],"1840":[7683070,7688465],"1846":[7698554,7713455],"1852":[7718688,7725268],"1853":[7725784,7730086],"1855":[7730198,7746790],"1858":[7749493,7750347],"1860":[7751757,7758753],"1861":[7758753,7762725],"1862":[7762725,7778422],"1863":[7778422,7780808],"1864":[7780808,7781487],"1865":[7781880,7785719],"1866":[7785719,7790855],"1867":[7792641,7806514],"1871":[7819270,7827083],"1874":[7831307,7840199],"1875":[7840199,7849030],"1876":[7849409,7851568],"1878":[7854380,7855426],"1880":[7855851,7858053],"1883":[7858538,7861102],"1888":[7870748,7874108],"1889":[7874108,7876555],"1894":[7883856,7920279],"1896":[7923148,7925281],"1897":[7925281,7927086],"1898":[7929662,7930420],"1900":[7937205,7938548],"1901":[7940269,7942701],"1903":[7944040,7951246],"1906":[7960727,7961437],"1907":[7961437,7976159],"1910":[7976473,7976878],"1912":[7977478,7989374],"1913":[7989699,7994307],"1914":[7994429,8000911],"1915":[8001712,8012432],"1916":[8013573,8019234],"1917":[8019234,8031425],"1920":[8037744,8040782],"1921":[8041106,8044510],"1924":[8055922,8062721],"1925":[8063014,8093125],"1927":[8093942,8107460],"1928":[8107539,8111998],"1935":[8151353,8154527],"1936":[8154909,8207020],"1937":[8207609,8208919],"1938":[8226946,8231560],"1940":[8231560,8233598],"1943":[8236658,8237965],"1944":[8239127,8246969],"1945":[8247510,8250170],"1946":[8261447,8267520],"1947":[8267954,8269329],"1950":[8285008,8289978],"1951":[8293126,8293380],"1952":[8294642,8301616],"1954":[8309462,8313408],"1956":[8318087,8319476],"1957":[8319891,8323027],"1958":[8323027,8323224],"1959":[8323727,8326811],"1960":[8329377,8333164],"1961":[8337724,8339855],"1962":[8339855,8340767],"1964":[8340767,8350418],"1965":[8350951,8353654],"1968":[8368129,8386389],"1969":[8386817,8387265],"1973":[8397988,8401735],"1974":[8402045,8404496],"1975":[8404780,8415526],"1976":[8416226,8418094],"1977":[8418577,8433708],"1982":[8449834,8458910],"1984":[8469037,8474191],"1985":[8474191,8476860],"1986":[8476860,8485388],"1988":[8491692,8499776],"1994":[8506666,8510912],"1997":[8514426,8518001],"2000":[8525698,8529515],"2003":[8529515,8532462],"2004":[8532462,8541194],"2008":[8547363,8551212],"2009":[8551212,8553207],"2010":[8553207,8561660],"2014":[8567139,8567941],"2022":[8589901,8623028],"2023":[8623749,8629212],"2029":[8643271,8645736],"2032":[8646096,8650538],"2033":[8651418,8661271],"2035":[8662954,8674785],"2036":[8675609,8676311],"2040":[8681226,8682298],"2044":[8684065,8687314],"2047":[8694790,8696595],"2051":[8702938,8705438],"2052":[8709449,8710085],"2053":[8710085,8711324],"2054":[8711324,8711536],"2059":[8722629,8724068],"2062":[8727935,8730348],"2067":[8738001,8741276],"2068":[8742030,8743581],"2070":[8746226,8752384],"2072":[8753861,8757596],"2076":[8758550,8760570],"2077":[8761449,8765767],"2078":[8766908,8768011],"2079":[8775392,8776887],"2086":[8787792,8789665],"2088":[8793197,8793746],"2095":[8798467,8798881],"2099":[8803981,8808129],"2101":[8812636,8815204],"2104":[8816841,8818900],"2107":[8822823,8824863],"2108":[8824863,8826691],"2110":[8832586,8835294],"2112":[8851919,8855919],"2116":[8866029,8869619],"2117":[8869946,8876236],"2119":[8884319,8884880],"2120":[8884880,8885677],"2122":[8885677,8892698],"2125":[8893506,8896228],"2134":[8913661,8915485],"2137":[8925360,8925887],"2139":[8933753,8937545],"2141":[8940110,8941084],"2143":[8952487,8958624],"2148":[8971037,9003519],"2151":[9006009,9008479],"2158":[9014649,9018144],"2159":[9018339,9019922],"2163":[9026852,9029175],"2165":[9030011,9030643],"2166":[9032145,9033840],"2174":[9035716,9042527],"2175":[9042901,9043164],"2178":[9049489,9055299],"2183":[9062763,9067813],"2186":[9069159,9070974],"2188":[9071447,9073040],"2190":[9075720,9082026],"2191":[9082026,9086559],"2192":[9100771,9103953],"2193":[9105237,9114382],"2194":[9114382,9115844],"2197":[9120870,9121921],"2201":[9127916,9135950],"2204":[9140084,9144705],"2207":[9146848,9149359],"2214":[9159578,9161475],"2215":[9164275,9165178],"2221":[9177664,9177931],"2223":[9179480,9186198],"2227":[9191682,9196132],"2228":[9202103,9202915],"2230":[9204774,9214293],"2236":[9218289,9226652],"2242":[9240377,9243276],"2244":[9244127,9245209],"2246":[9248264,9249389],"2247":[9249472,9252036],"2253":[9259034,9259534],"2257":[9261046,9264607],"2258":[9265226,9269851],"2259":[9271399,9273542],"2262":[9279677,9283696],"2265":[9289945,9292083],"2268":[9296975,9300560],"2269":[9300847,9302701],"2271":[9303506,9309033],"2272":[9310224,9311392],"2273":[9311610,9313011],"2280":[9348434,9349076],"2281":[9349351,9352625],"2284":[9358699,9359364],"2287":[9367444,9376090],"2289":[9378437,9383162],"2291":[9387816,9395212],"2296":[9405014,9407265],"2300":[9417396,9418762],"2301":[9418962,9422106],"2302":[9423297,9425052],"2304":[9426243,9427364],"2307":[9430938,9433160],"2309":[9433761,9438292],"2314":[9459760,9460068],"2318":[9462936,9464718],"2320":[9467049,9472624],"2321":[9472975,9475816],"2322":[9476302,9486393],"2323":[9486393,9487248],"2324":[9487579,9488479],"2327":[9493523,9494844],"2330":[9511938,9515895],"2334":[9522740,9525009],"2335":[9532167,9535174],"2338":[9538244,9540841],"2340":[9544375,9546682],"2341":[9546682,9547288],"2344":[9547922,9550122],"2346":[9553373,9558571],"2348":[9559412,9561665],"2349":[9561913,9562234],"2350":[9562234,9564071],"2351":[9570358,9570715],"2353":[9573654,9580053],"2359":[9583693,9601870],"2362":[9604484,9611712],"2363":[9611807,9619403],"2367":[9620422,9623055],"2369":[9623055,9623845],"2370":[9624986,9630307],"2375":[9632431,9632756],"2376":[9634111,9638441],"2379":[9643150,9653512],"2387":[9656677,9660022],"2388":[9662390,9663936],"2389":[9663936,9665277],"2390":[9665403,9674203],"2402":[9688029,9699185],"2405":[9704107,9708615],"2410":[9711568,9712962],"2416":[9718711,9719345],"2422":[9722892,9723074],"2426":[9730713,9738087],"2429":[9757150,9762094],"2434":[9768946,9774111],"2435":[9774336,9786009],"2440":[9800550,9801911],"2443":[9806342,9807011],"2449":[9816128,9819053],"2452":[9821585,9830770],"2453":[9830770,9831594],"2455":[9833732,9834120],"2462":[9843957,9844876],"2463":[9845958,9854197],"2464":[9854405,9855287],"2465":[9856547,9859185],"2466":[9859881,9860089],"2468":[9864172,9866448],"2473":[9870735,9874034],"2474":[9875511,9877704],"2481":[9892536,9903247],"2482":[9904744,9905652],"2483":[9910897,9911905],"2486":[9913013,9913921],"2497":[9921470,9923170],"2501":[9926424,9930310],"2508":[9937695,9945039],"2509":[9945124,9947297],"2510":[9949491,9949763],"2511":[9951297,9956598],"2515":[9958155,9959056],"2517":[9960899,9966965],"2518":[9967036,9976275],"2519":[9977287,9977737],"2520":[9977737,9978458],"2521":[9981190,9991873],"2524":[9991873,9995493],"2525":[9995493,10001460],"2526":[10002614,10021703],"2528":[10025583,10028395],"2533":[10041753,10042865],"2534":[10043145,10049507],"2538":[10056452,10057920],"2543":[10064653,10071868],"2545":[10074503,10078619],"2548":[10080050,10085714],"2552":[10093707,10101303],"2554":[10101303,10101916],"2557":[10102031,10102707],"2558":[10103248,10104361],"2560":[10127466,10128436],"2561":[10130861,10138634],"2563":[10139297,10160565],"2564":[10166211,10166452],"2566":[10170130,10175804],"2567":[10175804,10180981],"2569":[10183046,10183914],"2572":[10188467,10189914],"2577":[10192609,10195003],"2579":[10195003,10197584],"2580":[10197748,10199401],"2581":[10199401,10212409],"2583":[10215055,10216303],"2585":[10216303,10218527],"2586":[10222719,10244108],"2590":[10249212,10250264],"2595":[10256300,10257329],"2601":[10271581,10271979],"2613":[10282057,10285612],"2614":[10285612,10285889],"2617":[10292182,10293090],"2618":[10293090,10296109],"2619":[10297287,10298027],"2620":[10298027,10304852],"2621":[10305709,10306995],"2622":[10306995,10309758],"2623":[10309758,10316486],"2624":[10316848,10320346],"2626":[10326640,10331711],"2627":[10334194,10335495],"2628":[10335742,10338944],"2629":[10339755,10341956],"2630":[10341956,10346429],"2631":[10346429,10350005],"2633":[10350005,10351197],"2634":[10351197,10351288],"2637":[10359626,10360482],"2641":[10367177,10369219],"2642":[10369484,10371599],"2647":[10374215,10375191],"2650":[10390682,10392037],"2651":[10392037,10399181],"2653":[10404478,10406435],"2654":[10406435,10412006],"2655":[10417042,10419880],"2658":[10424217,10425046],"2660":[10433556,10436554],"2662":[10452676,10453174],"2663":[10453520,10453988],"2669":[10484387,10485452],"2678":[10498984,10499394],"2684":[10507243,10510905],"2685":[10513579,10514634],"2686":[10521539,10528131],"2691":[10529947,10536172],"2692":[10536579,10540680],"2697":[10542731,10551335],"2698":[10552299,10553218],"2700":[10554946,10557291],"2702":[10557291,10557486],"2703":[10557805,10558567],"2705":[10560497,10566654],"2706":[10566654,10567138],"2711":[10573654,10575833],"2718":[10578848,10617623],"2727":[10621716,10625377],"2733":[10734810,10741157],"2735":[10742153,10743425],"2738":[10751666,10767169],"2739":[10767169,10770104],"2740":[10770104,10776034],"2741":[10776034,10783511],"2743":[10818168,10820226],"2748":[10832338,10835906],"2752":[10865123,10866014],"2753":[10868195,10868397],"2756":[10878416,10880343],"2757":[10881329,10882180],"2758":[10883001,10888039],"2760":[10889222,10892186],"2761":[10892186,10896249],"2763":[10897439,10897940],"2769":[10913208,10923564],"2771":[10925954,10926255],"2772":[10926979,10952044],"2776":[10956989,10958715],"2778":[10960427,10970484],"2780":[10973847,10989347],"2781":[10989559,10992586],"2785":[10998014,11003194],"2786":[11004011,11007075],"2787":[11007075,11023346],"2790":[11026737,11035649],"2792":[11036642,11038746],"2793":[11038746,11039213],"2795":[11041113,11043906],"2798":[11050287,11051293],"2801":[11054860,11057494],"2805":[11062861,11071414],"2807":[11071414,11073221],"2809":[11080456,11089045],"2810":[11089212,11096510],"2815":[11103969,11104798],"2817":[11107645,11108247],"2818":[11112564,11113813],"2821":[11115019,11116817],"2824":[11119212,11120525],"2825":[11126713,11130875],"2826":[11131957,11135690],"2827":[11135690,11140201],"2828":[11140435,11142926],"2840":[11159676,11161584],"2842":[11163690,11164764],"2844":[11169074,11171659],"2845":[11171846,11176962],"2849":[11182129,11182606],"2853":[11194892,11198430],"2855":[11199164,11200909],"2856":[11200909,11205623],"2858":[11206202,11221708],"2859":[11221708,11222562],"2860":[11224638,11230806],"2861":[11230917,11232011],"2863":[11235353,11245443],"2867":[11249246,11249979],"2872":[11259330,11263301],"2881":[11278880,11282676],"2885":[11285631,11289722],"2886":[11289722,11295214],"2888":[11295501,11297547],"2890":[11297547,11299404],"2892":[11303656,11305008],"2893":[11306609,11307911],"2896":[11310236,11313408],"2899":[11320548,11324499],"2903":[11329176,11329649],"2904":[11329649,11330257],"2909":[11333203,11336540],"2910":[11336811,11336950],"2915":[11344729,11345495],"2916":[11345495,11347107],"2924":[11352050,11355256],"2929":[11359839,11360936],"2942":[11371895,11374765],"2946":[11374765,11375063],"2956":[11383906,11385528],"2958":[11387032,11388844],"2959":[11388844,11393067],"2964":[11393518,11397520],"2982":[11426938,11429682],"2983":[11429906,11430068],"2989":[11431552,11434807],"2991":[11440480,11440906],"2996":[11444434,11449931],"2997":[11450822,11450965],"2998":[11450965,11453502],"3004":[11456027,11460877],"3008":[11470831,11471571],"3009":[11471754,11472017],"3012":[11478377,11486038],"3016":[11486480,11495100],"3017":[11495100,11497842],"3024":[11511451,11516110],"3025":[11516110,11516526],"3026":[11516526,11517325],"3035":[11530038,11530756],"3051":[11541084,11546785],"3052":[11546979,11547846],"3053":[11549374,11552655],"3055":[11553685,11563262],"3056":[11563262,11565047],"3057":[11565047,11566425],"3058":[11567536,11570379],"3059":[11570379,11577758],"3060":[11578047,11583668],"3065":[11588097,11589948],"3067":[11592373,11594794],"3068":[11594794,11595381],"3070":[11597723,11599045],"3073":[11603935,11609674],"3074":[11612426,11614210],"3076":[11617253,11617705],"3081":[11620223,11622334],"3082":[11622415,11626618],"3089":[11631228,11635069],"3091":[11636577,11651969],"3092":[11651969,11660044],"3094":[11660044,11690031],"3109":[11701601,11704974],"3111":[11705218,11709177],"3115":[11718416,11719171],"3116":[11719171,11719334],"3117":[11719334,11719862],"3118":[11719862,11723308],"3120":[11724790,11725666],"3124":[11725802,11743829],"3125":[11744123,11751270],"3127":[11753104,11754825],"3129":[11757854,11792335],"3133":[11798174,11799967],"3134":[11799967,11814303],"3140":[11825756,11835436],"3142":[11845119,11848324],"3145":[11855597,11858494],"3152":[11862062,11863433],"3155":[11871361,11871602],"3156":[11880516,11889073],"3158":[11889073,11895374],"3159":[11895374,11913471],"3162":[11916761,11918198],"3167":[11927968,11931218],"3176":[11948080,11954642],"3179":[11956290,11956450],"3180":[11956450,11959117],"3186":[11964306,11969109],"3189":[11969109,11972330],"3190":[11978155,11980811],"3191":[11980811,11989410],"3192":[11989410,11994919],"3193":[11994919,11995582],"3194":[11995582,11999655],"3197":[12007282,12009113],"3206":[12031720,12033765],"3207":[12045316,12050392],"3209":[12050977,12051362],"3214":[12056122,12058509],"3227":[12064578,12065806],"3231":[12066603,12071397],"3237":[12073570,12074938],"3239":[12074938,12076671],"3241":[12092361,12092819],"3242":[12092819,12094786],"3245":[12094786,12106289],"3251":[12108464,12111025],"3256":[12111025,12118684],"3258":[12133750,12134530],"3265":[12134530,12136264],"3267":[12136264,12136591],"3268":[12140997,12142111],"3272":[12142111,12143569],"3276":[12143569,12147812],"3280":[12147812,12150299],"3284":[12150597,12151955],"3287":[12152713,12157194],"3297":[12178396,12187204],"3301":[12187204,12189887],"3303":[12192038,12195209],"3305":[12195209,12198266],"3306":[12198266,12200440],"3310":[12200752,12204070],"3317":[12208628,12211216],"3318":[12211216,12213780],"3319":[12213780,12224078],"3326":[12238901,12241459],"3330":[12242663,12245755],"3331":[12245755,12249348],"3334":[12249348,12251906],"3336":[12252187,12256418],"3340":[12259961,12262369],"3344":[12275061,12276207],"3378":[12280704,12283041],"3354":[12314047,12314424],"3355":[12314424,12315756],"3356":[12315756,12317899],"3359":[12337293,12339495],"3362":[12344077,12349960],"3364":[12349960,12382474],"3365":[12382474,12382892],"3366":[12382892,12390743],"3368":[12390743,12391697],"3371":[12392909,12395554],"3373":[12408912,12409332],"3374":[12411624,12414006],"3375":[12415642,12417649],"3384":[12421542,12422815],"3394":[12458743,12460455],"3395":[12460455,12461787],"3406":[12490280,12495602],"3407":[12500603,12508345],"3408":[12508345,12525030],"3411":[12526103,12532539],"3417":[12556257,12558223],"3423":[12567927,12571334],"3424":[12571334,12584933],"3425":[12584933,12586290],"3426":[12586290,12599730],"3431":[12614498,12617072],"3432":[12619022,12622120],"3434":[12626605,12631437],"3435":[12632905,12638965],"3436":[12644041,12668335],"3438":[12669731,12674453],"3439":[12674453,12678975],"3441":[12678975,12691816],"3442":[12691816,12695026],"3446":[12699206,12700523],"3447":[12700523,12701241],"3449":[12713714,12717647],"3450":[12718020,12721405],"3455":[12722111,12724959],"3458":[12726829,12727315],"3460":[12727315,12727796],"3461":[12727796,12732573],"3462":[12732573,12734393],"3463":[12734393,12740265],"3465":[12759536,12786175],"3470":[12791262,12799193],"3471":[12799193,12802335],"3477":[12813585,12818132],"3478":[12818132,12819285],"3479":[12819285,12821574],"3481":[12821574,12827752],"3483":[12827752,12829828],"3485":[12829828,12830450],"3488":[12830450,12832338],"3489":[12840028,12842923],"3491":[12842923,12847052],"3493":[12848521,12853237],"3502":[12871366,12871880],"3503":[12871880,12873465],"3504":[12873465,12877822],"3505":[12877822,12880603],"3508":[12892504,12895934],"3509":[12895934,12900660],"3512":[12905164,12906246],"3515":[12909289,12910694],"3532":[12943087,12957754],"3534":[12960366,12963127],"3539":[12966460,12967080],"3541":[12972604,12979456],"3542":[12979765,12982546],"3544":[12982546,12984722],"3545":[12984722,12985642],"3546":[12985642,12987891],"3547":[12987891,12999978],"3549":[12999978,13005352],"3551":[13005352,13007682],"3553":[13011301,13014512],"3558":[13016263,13019281],"3559":[13019281,13022111],"3560":[13022111,13026236],"3561":[13026236,13029758],"3562":[13029758,13033206],"3563":[13033206,13034001],"3566":[13035832,13036845],"3567":[13036845,13037555],"3570":[13041721,13043485],"3576":[13069394,13070141],"3578":[13070608,13086887],"3579":[13086887,13094339],"3581":[13106696,13138839],"3582":[13138839,13141719],"3583":[13144019,13150784],"3586":[13150784,13162968],"3590":[13164349,13168758],"3591":[13168758,13177743],"3593":[13177743,13180139],"3595":[13180139,13185511],"3596":[13185511,13188528],"3602":[13190800,13193155],"3610":[13202605,13206589],"3612":[13207440,13208227],"3613":[13208345,13216715],"3615":[13217131,13224655],"3617":[13226414,13227434],"3618":[13227549,13233402],"3642":[13242618,13250460],"3649":[13261722,13264099],"3650":[13264099,13276695],"3652":[13282278,13289454],"3653":[13289454,13293304],"3654":[13293627,13313311],"3656":[13321779,13322194],"3660":[13327358,13330514],"3662":[13339176,13343067],"3663":[13343067,13349005],"3666":[13349305,13356296],"3667":[13356296,13376313],"3671":[13376313,13381593],"3673":[13381593,13393364],"3674":[13393364,13403449],"3675":[13403449,13405680],"3676":[13405680,13411779],"3677":[13411779,13413328],"3679":[13416558,13421319],"3680":[13421319,13423432],"3681":[13423432,13427380],"3682":[13427380,13431007],"3683":[13431007,13436525],"3684":[13436525,13440140],"3685":[13440140,13442549],"3686":[13442549,13443712],"3689":[13447079,13455023],"3691":[13455023,13456563],"3692":[13456563,13460669],"3695":[13464502,13467652],"3696":[13467652,13480561],"3697":[13480561,13484284],"3698":[13484284,13490064],"3700":[13490253,13531484],"3703":[13536033,13538809],"3704":[13538809,13542024],"3708":[13550720,13556040],"3717":[13566329,13568474],"3719":[13568474,13568756],"3720":[13568756,13571939],"3721":[13571939,13573791],"3725":[13578037,13578788],"3727":[13578788,13581103],"3728":[13581103,13583241],"3729":[13586716,13589856],"3730":[13591462,13592998],"3736":[13595052,13598056],"3742":[13601897,13608988],"3744":[13610981,13612593],"3745":[13612593,13614860],"3750":[13620016,13622315],"3752":[13622315,13630778],"3754":[13634335,13634836],"3758":[13643469,13644189],"3764":[13647390,13649746],"3766":[13649746,13651686],"3771":[13660667,13661212],"3776":[13669801,13671054],"3777":[13671054,13673961],"3778":[13673961,13674217],"3782":[13676655,13677081],"3785":[13677965,13678771],"3787":[13679151,13680971],"3789":[13681048,13685292],"3792":[13688139,13690434],"3798":[13693452,13699062],"3799":[13699242,13702258],"3800":[13702258,13705727],"3802":[13706094,13706638],"3803":[13706638,13713536],"3804":[13713536,13714402],"3805":[13715225,13716984],"3809":[13721160,13723273],"3812":[13726965,13733057],"3813":[13733057,13735326],"3814":[13735326,13736837],"3822":[13737603,13739331],"3816":[13751175,13754452],"3817":[13754452,13755385],"3818":[13755385,13761172],"3819":[13761172,13766265],"3820":[13766265,13772212],"3826":[13785185,13791431],"3827":[13791431,13794607],"3828":[13794607,13796726],"3830":[13802388,13804206],"3833":[13806109,13807677],"3834":[13807677,13815664],"3835":[13815664,13816390],"3837":[13816390,13818766],"3839":[13818766,13820230],"3841":[13820230,13828836],"3845":[13833281,13843120],"3848":[13845343,13849699],"3849":[13849699,13857208],"3850":[13857208,13862999],"3851":[13871090,13872682],"3852":[13875331,13883051],"3859":[13902482,13903158],"3860":[13903158,13904830],"3861":[13905131,13917102],"3862":[13917405,13919658],"3865":[13921452,13924307],"3866":[13924307,13939471],"3868":[13939796,13944286],"3874":[13972260,13972745],"3875":[13972745,13973821],"3877":[13976374,13976600],"3882":[13981946,13983200],"3883":[13984966,13989431],"3884":[13989431,13992503],"3885":[13992503,13995840],"3886":[14009218,14019698],"3895":[14129121,14129570],"3899":[14142940,14143919],"3900":[14143919,14148638],"3901":[14148638,14150204],"3905":[14151440,14183916],"3906":[14183916,14196197],"3909":[14224058,14229071],"3910":[14229071,14229771],"3915":[14246536,14249599],"3916":[14249652,14253424],"3917":[14253424,14254637],"3919":[14254690,14256551],"3921":[14256551,14263078],"3922":[14263078,14264196],"3925":[14271057,14275322],"3927":[14280074,14281366],"3929":[14281366,14282264],"3930":[14282264,14283338],"3932":[14283374,14288021],"3933":[14288138,14292152],"3934":[14293895,14298569],"3935":[14298569,14299439],"3936":[14299886,14301227],"3938":[14310765,14317130],"3942":[14323453,14324160],"3943":[14324160,14326828],"3946":[14328297,14329820],"3951":[14365407,14366609],"3952":[14367171,14373836],"3957":[14390394,14391833],"3961":[14393886,14396266],"3966":[14407963,14411508],"3967":[14411508,14412558],"3969":[14412970,14413271],"3976":[14420067,14425838],"3977":[14425838,14434034],"3982":[14434272,14436784],"3983":[14436784,14439054],"3984":[14439324,14442098],"3989":[14449013,14450673],"3991":[14454543,14456074],"3992":[14457068,14458435],"3996":[14463016,14463819],"3998":[14464198,14465640],"4000":[14465640,14467706],"4004":[14469788,14470810],"4011":[14477860,14479956],"4012":[14479956,14480603],"4014":[14480603,14481330],"4015":[14481330,14481817],"4019":[14486782,14487997],"4024":[14489515,14493149],"4028":[14522803,14526504],"4030":[14526824,14527679],"4031":[14527679,14534831],"4037":[14538120,14552287],"4039":[14556008,14562972],"4042":[14585027,14587486],"4045":[14605138,14608543],"4048":[14609803,14613532],"4050":[14614273,14617298],"4051":[14617726,14618359],"4054":[14619533,14621012],"4062":[14628075,14628905],"4064":[14630915,14635555],"4065":[14635555,14638247],"4066":[14640270,14640403],"4069":[14646254,14647948],"4072":[14648869,14668503],"4073":[14669371,14670574],"4078":[14676720,14680707],"4079":[14680707,14682177],"4080":[14682177,14683179],"4081":[14683179,14686576],"4086":[14693998,14718279],"4088":[14719162,14723016],"4090":[14723016,14724260],"4096":[14740526,14743535],"4097":[14748963,14750252],"4099":[14753601,14755262],"4101":[14756598,14768987],"4102":[14768987,14772028],"4104":[14777235,14781911],"4108":[14786450,14795248],"4109":[14795248,14797404],"4113":[14799133,14801449],"4114":[14801449,14802431],"4119":[14805689,14818342],"4120":[14818342,14821423],"4122":[14825855,14842148],"4125":[14854142,14864965],"4128":[14864965,14866256],"4129":[14866256,14869775],"4142":[14911074,14914795],"4150":[14925743,14928580],"4152":[14933177,14935520],"4153":[14935520,14936079],"4154":[14936079,14939990],"4155":[14939990,14941315],"4156":[14941351,14944244],"4160":[14944867,14949688],"4162":[14949688,14950269],"4164":[14951261,14951751],"4165":[14951751,14953257],"4170":[14961038,14962292],"4172":[14963597,14964137],"4173":[14964175,14967215],"4175":[14967215,14967764],"4176":[14967764,14969411],"4180":[14972117,14974510],"4182":[14974563,14975879],"4186":[14976109,14977490],"4187":[14977490,14979971],"4192":[14981889,14985977],"4193":[14985977,14988522],"4194":[14992223,15005503],"4196":[15009938,15020653],"4197":[15020653,15024501],"4200":[15026154,15031263],"4205":[15031339,15032463],"4207":[15032712,15049041],"4208":[15049739,15051830],"4209":[15051991,15059862],"4210":[15059862,15063918],"4211":[15064049,15069856],"4213":[15071198,15071498],"4220":[15074940,15077256],"4226":[15078893,15079494],"4227":[15079494,15080263],"4229":[15080968,15081393],"4230":[15081471,15090104],"4232":[15090104,15092740],"4234":[15093747,15104695],"4235":[15104793,15107988],"4237":[15108068,15114683],"4240":[15116680,15125789],"4242":[15125842,15126518],"4243":[15126518,15127658],"4244":[15127818,15129017],"4251":[15150252,15180807],"4252":[15180807,15182894],"4255":[15183364,15184931],"4256":[15184931,15187690],"4260":[15190381,15192144],"4261":[15192144,15196808],"4262":[15196860,15204195],"4263":[15204195,15210337],"4264":[15210373,15212589],"4266":[15212749,15213607],"4267":[15213769,15216142],"4269":[15217050,15221313],"4274":[15227628,15231069],"4276":[15234288,15239702],"4280":[15239937,15278676],"4281":[15278676,15280281],"4282":[15280281,15284167],"4284":[15284167,15284959],"4286":[15286293,15289449],"4287":[15289449,15292160],"4288":[15292160,15295441],"4289":[15295816,15299578],"4290":[15299578,15300582],"4294":[15302692,15303158],"4295":[15303158,15304411],"4300":[15307509,15307959],"4301":[15307959,15308574],"4302":[15308610,15313364],"4304":[15315811,15316536],"4313":[15318168,15319657],"4314":[15323002,15323743],"4315":[15323743,15342232],"4318":[15347454,15354433],"4322":[15383090,15385355],"4323":[15386286,15394415],"4324":[15394415,15395664],"4325":[15397772,15400274],"4328":[15403343,15405022],"4330":[15405150,15405373],"4332":[15433564,15435212],"4333":[15435212,15435301],"4336":[15437246,15440705],"4339":[15443567,15449010],"4340":[15453127,15458586],"4341":[15459650,15466570],"4347":[15470693,15473151],"4348":[15473187,15474684],"4349":[15475668,15477730],"4350":[15477786,15483087],"4351":[15483148,15492822],"4355":[15494267,15501501],"4357":[15503666,15507947],"4358":[15513468,15517035],"4359":[15518096,15523666],"4360":[15525436,15537686],"4361":[15537686,15540021],"4365":[15548298,15550443],"4366":[15550443,15551460],"4368":[15554875,15555495],"4371":[15556084,15556336],"4372":[15557851,15564548],"4376":[15570368,15573986],"4378":[15573986,15582054],"4380":[15582054,15588499],"4384":[15593760,15597439],"4385":[15597475,15598555],"4386":[15598709,15599078],"4390":[15601987,15604769],"4391":[15604805,15609435],"4394":[15613937,15616252],"4400":[15621612,15622985],"4402":[15623021,15625750],"4404":[15625872,15627411],"4405":[15627465,15628199],"4415":[15632463,15640199],"4421":[15685958,15687285],"4425":[15694267,15697756],"4426":[15697756,15699905],"4433":[15726495,15731441],"4435":[15733018,15739269],"4438":[15739343,15746914],"4442":[15748407,15753106],"4447":[15753915,15757287],"4448":[15757346,15758941],"4449":[15758984,15759818],"4452":[15760156,15766633],"4458":[15767821,15772997],"4462":[15774202,15778242],"4474":[15803661,15816649],"4480":[15838113,15842576],"4481":[15843086,15847029],"4485":[15855257,15856405],"4487":[15858410,15862827],"4492":[15865547,15865872],"4498":[15868670,15868780],"4499":[15868780,15870136],"4503":[15872258,15875372],"4506":[15883063,15883444],"4508":[15884555,15887906],"4513":[15889011,15892527],"4521":[15898314,15900103],"4523":[15901556,15902547],"4526":[15903254,15916625],"4530":[15920413,15924259],"4531":[15924259,15925648],"4533":[15926163,15943835],"4538":[15953662,15955824],"4540":[15960764,15961150],"4544":[15963059,15966119],"4545":[15966301,15970929],"4546":[15971975,15973157],"4547":[15984398,15993222],"4553":[16001900,16039278],"4556":[16042154,16042433],"4557":[16042809,16046164],"4559":[16046647,16047854],"4560":[16047854,16053404],"4563":[16057967,16061025],"4566":[16063868,16071647],"4573":[16089768,16092405],"4574":[16092405,16098128],"4575":[16100611,16101911],"4576":[16102072,16106765],"4577":[16106962,16114012],"4578":[16114187,16116204],"4579":[16121214,16125538],"4580":[16127754,16134199],"4584":[16147544,16151654],"4587":[16153158,16157331],"4589":[16158281,16162133],"4590":[16162797,16163671],"4591":[16164234,16168797],"4592":[16169271,16175395],"4594":[16175395,16177968],"4595":[16177968,16182238],"4596":[16182492,16186806],"4602":[16194821,16197141],"4603":[16197461,16197989],"4605":[16200304,16201943],"4606":[16209369,16215782],"4609":[16220141,16221125],"4613":[16225926,16227157],"4614":[16227157,16227766],"4616":[16233361,16234884],"4620":[16235241,16242678],"4621":[16243786,16252148],"4622":[16252148,16253926],"4623":[16255857,16265994],"4628":[16288148,16298598],"4632":[16299564,16300944],"4638":[16327883,16328267],"4641":[16330442,16333307],"4645":[16338308,16341846],"4649":[16345756,16348649],"4650":[16348941,16353588],"4652":[16354515,16357349],"4653":[16357529,16362257],"4655":[16376102,16377507],"4656":[16377705,16391598],"4658":[16400765,16405284],"4659":[16405380,16406282],"4661":[16406282,16406431],"4662":[16407211,16412149],"4664":[16412518,16427986],"4666":[16427986,16429559],"4668":[16431102,16442680],"4670":[16442900,16452265],"4671":[16452265,16462183],"4672":[16463416,16476016],"4677":[16480356,16482624],"4679":[16483233,16486409],"4681":[16503187,16505163],"4683":[16505163,16507476],"4684":[16507476,16514605],"4685":[16515549,16518319],"4686":[16520430,16521852],"4687":[16523494,16532854],"4692":[16555937,16564726],"4697":[16604246,16604894],"4698":[16614317,16615574],"4705":[16629550,16632457],"4708":[16650520,16652303],"4718":[16689853,16690951],"4719":[16690951,16691233],"4721":[16693103,16711073],"4722":[16711190,16713237],"4723":[16713237,16716248],"4726":[16729256,16782194],"4727":[16782467,16788928],"4729":[16793113,16794375],"4731":[16801479,16803894],"4732":[16804267,16807626],"4733":[16808054,16808226],"4741":[16847077,16850495],"4742":[16850495,16853864],"4743":[16854189,16855209],"4747":[16872323,16880018],"4748":[16880136,16881249],"4749":[16881608,16882835],"4750":[16896498,17026018],"4753":[17029309,17036604],"4755":[17036747,17038718],"4757":[17045410,17045915],"4758":[17046063,17047865],"4759":[17047865,17049180],"4761":[17057991,17061772],"4762":[17061772,17063137],"4763":[17063137,17064065],"4765":[17064420,17066892],"4769":[17081445,17092161],"4770":[17092322,17100584],"4771":[17100584,17102874],"4772":[17111187,17127879],"4778":[17139128,17144613],"4779":[17147427,17148740],"4782":[17152918,17153832],"4784":[17155573,17160561],"4786":[17163696,17176722],"4787":[17176969,17185006],"4788":[17185956,17191029],"4791":[17196085,17201514],"4793":[17201514,17205629],"4797":[17212059,17215716],"4798":[17215716,17219359],"4802":[17245014,17248482],"4808":[17264754,17266198],"4811":[17278258,17279668],"4813":[17280547,17282010],"4814":[17282010,17287789],"4817":[17322361,17324309],"4819":[17345988,17350127],"4821":[17358305,17360191],"4827":[17372686,17379219],"4828":[17379632,17384008],"4830":[17386398,17392761],"4837":[17404004,17407011],"4838":[17407096,17412511],"4841":[17413314,17415573],"4844":[17416237,17419994],"4845":[17423584,17432102],"4846":[17432102,17432656],"4848":[17442618,17450660],"4849":[17450660,17451449],"4850":[17451449,17453167],"4855":[17489449,17506663],"4856":[17508329,17509556],"4857":[17509826,17510956],"4858":[17511343,17513309],"4860":[17517173,17519481],"4861":[17519713,17522263],"4862":[17522388,17524885],"4863":[17524885,17528103],"4878":[17555273,17556444],"4879":[17556444,17557622],"4882":[17571558,17572554],"4883":[17572554,17572793],"4886":[17574250,17576943],"4890":[17586690,17595235],"4891":[17595626,17600863],"4892":[17601025,17608082],"4893":[17608082,17609836],"4894":[17609836,17611539],"4895":[17611539,17613095],"4897":[17617046,17623757],"4899":[17624512,17626294],"4900":[17626576,17635486],"4902":[17636127,17637142],"4905":[17640505,17649083],"4909":[17658045,17668252],"4917":[17688102,17689547],"4918":[17689547,17692635],"4922":[17749942,17750255],"4923":[17750255,17751743],"4924":[17751924,17755532],"4928":[17766352,17767089],"4929":[17767415,17774680],"4932":[17790718,17792597],"4937":[17808974,17810331],"4938":[17821597,17822090],"4940":[17826681,17829170],"4942":[17855937,17859918],"4944":[17861629,17864969],"4950":[17866298,17866887],"4953":[17887059,17916514],"4954":[17916514,17924352],"4965":[17953745,17957890],"4970":[17963659,17974815],"4971":[17974815,17975194],"4974":[17980703,17981479],"4975":[17982242,17986437],"4976":[17987602,17991447],"4977":[17991447,18005970],"4980":[18012045,18017134],"4981":[18017134,18027208],"4982":[18027208,18028238],"4985":[18034193,18037055],"4986":[18037472,18063110],"4991":[18097457,18102748],"4992":[18102748,18175210],"4993":[18175363,18194637],"4997":[18195566,18207171],"4998":[18207171,18210624],"4999":[18211191,18213975],"5000":[18213975,18221067],"5001":[18221067,18227766],"5002":[18227766,18229357],"5003":[18229357,18241987],"5005":[18244316,18245878],"5007":[18247251,18247924],"5008":[18248021,18254721],"5013":[18263762,18267503],"5015":[18267503,18276888],"5016":[18277918,18279487],"5018":[18280320,18287685],"5019":[18289192,18292164],"5020":[18294245,18298754],"5024":[18302844,18322235],"5025":[18323291,18324863],"5026":[18324863,18327103],"5028":[18342017,18344194],"5029":[18344194,18344521],"5031":[18347646,18349680],"5032":[18349680,18359931],"5035":[18368405,18372961],"5037":[18374920,18376707],"5038":[18376707,18382271],"5043":[18389578,18394340],"5048":[18402521,18407420],"5052":[18410871,18421027],"5054":[18422188,18424723],"5055":[18426311,18429651],"5060":[18434844,18436421],"5061":[18436421,18439421],"5062":[18439421,18443270],"5063":[18447462,18457257],"5069":[18495651,18500864],"5073":[18509399,18512971],"5075":[18512971,18515860],"5076":[18515860,18521564],"5077":[18522021,18523966],"5079":[18524744,18533805],"5081":[18533894,18539141],"5082":[18540077,18544506],"5083":[18546085,18551618],"5088":[18580072,18589170],"5090":[18590604,18597405],"5091":[18597405,18599651],"5096":[18608401,18610909],"5100":[18621997,18626289],"5101":[18626289,18644295],"5103":[18664483,18676843],"5104":[18677354,18679554],"5110":[18716451,18717881],"5112":[18717961,18726887],"5113":[18728269,18731943],"5115":[18740640,18762681],"5116":[18762681,18765433],"5117":[18765433,18780060],"5120":[18780533,18782494],"5122":[18782709,18794378],"5125":[18805674,18809493],"5127":[18814617,18822457],"5130":[18822907,18832445],"5137":[18849533,18858512],"5138":[18859316,18872340],"5140":[18874096,18874518],"5142":[18877396,18878427],"5143":[18878427,18888037],"5145":[18889696,18890271],"5147":[18894304,18899749],"5148":[18902242,18903269],"5149":[18906173,18965422],"5151":[18968619,18976242],"5152":[18977019,18984861],"5162":[19005751,19009956],"5163":[19010048,19014174],"5165":[19016109,19022465],"5172":[19062404,19072462],"5176":[19090357,19090878],"5177":[19093728,19096322],"5178":[19096752,19099949],"5179":[19100598,19107957],"5182":[19120657,19123595],"5184":[19125273,19126657],"5185":[19126868,19132011],"5189":[19135210,19250490],"5191":[19251188,19325527],"5193":[19326548,19333535],"5195":[19333716,19345712],"5202":[19356270,19357506],"5203":[19357506,19360775],"5204":[19361852,19367761],"5205":[19368352,19368619],"5207":[19369660,19375429],"5210":[19375429,19397603],"5211":[19398170,19406799],"5213":[19412744,19413393],"5214":[19413499,19423272],"5219":[19426832,19433749],"5221":[19440372,19441263],"5224":[19444774,19456114],"5227":[19458494,19460432],"5230":[19465603,19480799],"5231":[19481806,19483294],"5232":[19484404,19492685],"5234":[19493788,19496107],"5235":[19496291,19511253],"5240":[19516331,19519146],"5243":[19522712,19527460],"5245":[19528133,19530082],"5246":[19530082,19533553],"5248":[19533984,19536946],"5251":[19548122,19571215],"5252":[19571516,19594475],"5254":[19595254,19599671],"5255":[19599671,19613710],"5256":[19613710,19618642],"5262":[19648924,19649993],"5263":[19649993,19657024],"5266":[19679823,19690924],"5267":[19690924,19698428],"5268":[19698428,19709923],"5270":[19771676,19773395],"5273":[19787673,19803418],"5276":[19803418,19815439],"5279":[19822810,19831329],"5282":[19837636,19838652],"5283":[19839432,19844901],"5286":[19884653,19895136],"5288":[19917100,19921866],"5289":[19928424,19931124],"5292":[19948499,19953700],"5294":[19971595,19973967],"5297":[19973967,19974542],"5298":[19974542,19975639],"5300":[19989705,19990058],"5301":[19990058,19992138],"5305":[19993601,20003252],"5307":[20007316,20011074],"5308":[20014214,20041826],"5309":[20042071,20046772],"5310":[20046956,20056166],"5311":[20056663,20061690],"5312":[20062980,20065748],"5315":[20072077,20076538],"5316":[20077020,20091478],"5319":[20126015,20138082],"5320":[20138082,20152038],"5321":[20158396,20161354],"5323":[20161354,20162863],"5325":[20162863,20175285],"5334":[20186002,20212435],"5341":[20213429,20218200],"5342":[20218462,20220596],"5344":[20220808,20223398],"5351":[20236108,20239781],"5352":[20239781,20242131],"5353":[20242131,20244575],"5354":[20244575,20245816],"5355":[20248062,20253153],"5357":[20253909,20258142],"5361":[20265608,20266529],"5363":[20269537,20270400],"5365":[20291230,20295461],"5366":[20297128,20298361],"5374":[20317391,20318807],"5375":[20318807,20326446],"5376":[20328139,20339865],"5377":[20341079,20342486],"5379":[20345577,20351409],"5380":[20352292,20352764],"5385":[20365358,20368779],"5386":[20368779,20374047],"5388":[20374722,20380692],"5393":[20388346,20389894],"5395":[20391255,20392041],"5398":[20407588,20414411],"5401":[20417796,20421146],"5409":[20432574,20434485],"5412":[20437808,20439014],"5414":[20439553,20440361],"5420":[20442891,20443319],"5423":[20445508,20449828],"5425":[20450226,20451044],"5432":[20461937,20467304],"5434":[20468308,20482805],"5446":[20509711,20523131],"5449":[20523992,20528847],"5450":[20529072,20532055],"5456":[20541050,20550677],"5457":[20550781,20552136],"5458":[20552372,20558745],"5460":[20559112,20564268],"5462":[20572342,20573273],"5467":[20584218,20587415],"5471":[20591744,20606178],"5474":[20623227,20632257],"5475":[20636436,20655062],"5478":[20661746,20668576],"5479":[20668862,20674409],"5484":[20680314,20686188],"5492":[20688413,20690489],"5493":[20710670,20718881],"5498":[20736302,20762632],"5503":[20767571,20768944],"5506":[20776727,20777667],"5507":[20777871,20788916],"5509":[20795453,20804737],"5513":[20815082,20816998],"5514":[20816998,20819556],"5517":[20825239,20828493],"5518":[20828493,20840316],"5519":[20840518,20843652],"5520":[20843652,20863684],"5528":[20869359,20870301],"5530":[20880563,20883909],"5531":[20884100,20890733],"5532":[20890733,20893800],"5533":[20896860,20898773],"5535":[20899644,20905514],"5536":[20906585,20908210],"5537":[20908210,20930877],"5538":[20931313,20934528],"5540":[20937158,20942532],"5542":[20947964,20949675],"5549":[20970383,20976432],"5550":[20980025,20981395],"5553":[20986093,20986662],"5554":[20986662,20991737],"5556":[20997136,21022720],"5557":[21022720,21025138],"5558":[21025604,21027388],"5562":[21031893,21035051],"5563":[21035051,21042111],"5566":[21042772,21044360],"5568":[21045391,21049488],"5569":[21049488,21052427],"5574":[21067840,21071185],"5575":[21078056,21084178],"5578":[21090734,21092664],"5579":[21096900,21098598],"5582":[21101263,21111235],"5583":[21111235,21114410],"5584":[21114410,21123558],"5590":[21175698,21197160],"5591":[21197691,21202746],"5592":[21205997,21208361],"5596":[21220460,21223706],"5598":[21239929,21245082],"5600":[21250068,21251440],"5603":[21263170,21264940],"5605":[21264940,21268865],"5610":[21270727,21276518],"5611":[21279706,21280538],"5616":[21308597,21326477],"5617":[21326477,21329022],"5620":[21332281,21338956],"5625":[21340841,21344515],"5627":[21344970,21346787],"5630":[21354104,21354991],"5632":[21365150,21369799],"5633":[21369916,21370921],"5634":[21370921,21376174],"5635":[21376174,21379717],"5637":[21382948,21384997],"5638":[21384997,21393252],"5639":[21393453,21398100],"5640":[21402162,21408943],"5641":[21408943,21414026],"5644":[21417512,21421783],"5645":[21421783,21432571],"5647":[21433734,21434085],"5648":[21435786,21439766],"5652":[21447695,21452895],"5653":[21453500,21459036],"5656":[21462728,21465951],"5657":[21466686,21466908],"5659":[21468121,21469815],"5666":[21478613,21484552],"5668":[21484854,21485183],"5671":[21488055,21491965],"5672":[21491965,21497671],"5673":[21497671,21505690],"5678":[21517532,21524708],"5680":[21526108,21538776],"5683":[21542276,21545865],"5685":[21545971,21551255],"5686":[21551698,21552646],"5687":[21552763,21562055],"5688":[21562055,21565226],"5689":[21566218,21572640],"5692":[21574997,21579770],"5696":[21585702,21588586],"5697":[21588586,21590001],"5698":[21592670,21594314],"5702":[21598422,21599328],"5704":[21603744,21604661],"5705":[21604661,21609171],"5707":[21614268,21638605],"5708":[21639245,21654599],"5715":[21657550,21660496],"5716":[21660664,21672552],"5718":[21677469,21677963],"5719":[21677963,21682997],"5723":[21688515,21702080],"5724":[21702080,21702967],"5725":[21702967,21703749],"5728":[21716996,21725425],"5729":[21725425,21736604],"5730":[21736604,21766999],"5734":[21769774,21782683],"5735":[21794314,21797775],"5737":[21800981,21803356],"5739":[21812520,21820798],"5742":[21835159,21837140],"5743":[21837140,21839651],"5745":[21840388,21845002],"5748":[21847100,21849653],"5752":[21850689,21855867],"5753":[21860564,21861477],"5755":[21861601,21868858],"5758":[21874293,21877749],"5759":[21877749,21880982],"5762":[21880982,21894040],"5763":[21916017,21947616],"5764":[21947712,21950170],"5765":[21958391,21964341],"5766":[21964820,21967911],"5770":[21989040,21998218],"5772":[21998344,22000007],"5773":[22000007,22001806],"5777":[22003053,22013827],"5778":[22017031,22019263],"5779":[22019263,22020102],"5780":[22020242,22022790],"5782":[22023537,22035788],"5784":[22045463,22047847],"5785":[22047847,22049262],"5787":[22053455,22057919],"5788":[22058741,22067186],"5789":[22067186,22073591],"5790":[22073591,22073978],"5791":[22076137,22090735],"5795":[22094827,22097903],"5797":[22098632,22102624],"5800":[22105373,22109816],"5801":[22109816,22116201],"5807":[22123034,22126074],"5809":[22128219,22130041],"5817":[22132897,22133097],"5823":[22135994,22141789],"5825":[22146086,22149508],"5827":[22150444,22153488],"5828":[22157313,22161894],"5830":[22163560,22170353],"5832":[22172122,22173583],"5833":[22173583,22175460],"5834":[22175460,22180147],"5835":[22180147,22185335],"5837":[22188368,22191098],"5840":[22209521,22217330],"5841":[22217330,22236168],"5843":[22237031,22238851],"5844":[22238851,22240725],"5845":[22242610,22243289],"5846":[22243490,22247169],"5848":[22249193,22256359],"5851":[22262584,22265910],"5858":[22278738,22281346],"5859":[22281749,22283153],"5860":[22283153,22284438],"5861":[22285907,22286875],"5862":[22286952,22288634],"5864":[22293564,22301297],"5865":[22301297,22301900],"5866":[22302011,22306389],"5867":[22306389,22306910],"5868":[22306910,22317485],"5870":[22318505,22321895],"5872":[22324292,22326087],"5874":[22326630,22327056],"5876":[22331549,22341566],"5878":[22344808,22350935],"5880":[22351388,22352573],"5885":[22357637,22362029],"5887":[22364593,22365566],"5888":[22368036,22374502],"5889":[22374502,22441952],"5892":[22444259,22451500],"5896":[22455966,22460784],"5899":[22464107,22471986],"5900":[22472345,22473324],"5901":[22473324,22478608],"5917":[22490131,22497968],"5920":[22500385,22509637],"5924":[22513693,22517072],"5925":[22517798,22518221],"5927":[22520456,22525555],"5929":[22529270,22531427],"5930":[22531979,22533193],"5933":[22547167,22548283],"5934":[22548283,22550800],"5935":[22550800,22551994],"5942":[22559136,22561240],"5945":[22562609,22563039],"5946":[22563162,22564810],"5950":[22574745,22583964],"5953":[22588129,22592586],"5955":[22596209,22603229],"5957":[22603395,22607288],"5958":[22607288,22611406],"5963":[22618870,22627927],"5965":[22631399,22633534],"5966":[22636171,22638061],"5968":[22639467,22642189],"5970":[22648067,22649049],"5971":[22649209,22658063],"5973":[22659058,22661680],"5975":[22665429,22681553],"5976":[22681553,22698443],"5977":[22698443,22701736],"5984":[22705685,22707834],"5985":[22707947,22713873],"5987":[22713957,22718639],"5988":[22718639,22722382],"5990":[22722576,22743433],"5991":[22743531,22746896],"5992":[22747364,22751098],"5993":[22752072,22754364],"5994":[22755346,22759052],"5995":[22759052,22766907],"5996":[22766907,22768301],"5997":[22768301,22770795],"5999":[22773376,22779551],"6000":[22779794,22788122],"6003":[22789247,22793910],"6004":[22794733,22797626],"6005":[22797722,22802333],"6008":[22803863,22806169],"6010":[22806169,22807270],"6013":[22811917,22814571],"6014":[22816913,22822096],"6016":[22824813,22833242],"6018":[22835785,22841311],"6022":[22844926,22847660],"6026":[22850959,22858383],"6032":[22864045,22874117],"6033":[22879265,22879794],"6034":[22879794,22884512],"6038":[22891074,22897532],"6040":[22901306,22907013],"6042":[22909357,22911156],"6045":[22912498,22919822],"6048":[22919822,22923804],"6050":[22923804,22924836],"6056":[22942803,22945840],"6058":[22950281,22955300],"6060":[22958514,22960429],"6061":[22960429,22968339],"6063":[22976173,22976948],"6064":[22977568,22992823],"6067":[22998469,22999804],"6069":[22999940,23008430],"6070":[23008430,23015261],"6072":[23017957,23025152],"6073":[23027325,23041718],"6077":[23041718,23050134],"6083":[23067569,23071789],"6086":[23074792,23075445],"6088":[23077622,23081403],"6091":[23081403,23081656],"6097":[23094799,23099449],"6098":[23099449,23101637],"6100":[23104018,23107789],"6101":[23107887,23113538],"6103":[23113786,23117990],"6107":[23119073,23121403],"6114":[23126297,23127623],"6116":[23127623,23136325],"6117":[23136963,23140740],"6118":[23140740,23143611],"6120":[23144579,23146722],"6127":[23151479,23152568],"6130":[23155393,23159227],"6132":[23164997,23165743],"6135":[23176518,23184507],"6139":[23184794,23185515],"6145":[23196638,23202950],"6146":[23202950,23212754],"6159":[23252349,23253229],"6164":[23254128,23256229],"6165":[23256229,23257283],"6166":[23257283,23258302],"6167":[23258302,23269285],"6168":[23271868,23273615],"6169":[23273615,23275182],"6170":[23275182,23281404],"6173":[23285525,23286389],"6176":[23288157,23289299],"6181":[23295683,23299262],"6182":[23299262,23303815],"6186":[23319634,23325503],"6190":[23337922,23340175],"6191":[23343194,23345358],"6192":[23345358,23347654],"6197":[23358428,23358834],"6198":[23358834,23359479],"6199":[23359479,23361128],"6203":[23372097,23394657],"6204":[23395275,23401102],"6206":[23403193,23412711],"6207":[23413357,23420695],"6214":[23430271,23430454],"6215":[23430454,23431125],"6221":[23445959,23454847],"6223":[23476169,23479903],"6224":[23480018,23490324],"6226":[23496765,23504710],"6227":[23506084,23526890],"6232":[23559033,23560730],"6234":[23562386,23570848],"6235":[23572130,23586431],"6236":[23587459,23591416],"6238":[23592292,23592936],"6239":[23592936,23594009],"6241":[23597823,23600578],"6243":[23603730,23606205],"6245":[23608653,23629336],"6248":[23638988,23641856],"6250":[23644911,23649890],"6251":[23653739,23656772],"6256":[23671817,23678070],"6257":[23678070,23693247],"6261":[23699886,23702070],"6265":[23736751,23742598],"6266":[23742905,23758179],"6268":[23758993,23760074],"6270":[23763261,23772069],"6272":[23775764,23779616],"6277":[23785217,23787067],"6278":[23787067,23790047],"6280":[23791702,23791936],"6281":[23792615,23798068],"6282":[23798068,23833569],"6284":[23835919,23836486],"6288":[23842528,23843558],"6289":[23843627,23846788],"6290":[23847480,23856587],"6292":[23857325,23857502],"6299":[23877813,23881574],"6302":[23889548,23891506],"6303":[23891506,23894935],"6304":[23904908,23909917],"6306":[23916019,23925360],"6307":[23925660,23932168],"6309":[23959712,23963799],"6311":[23965767,23984794],"6312":[23984918,23991537],"6316":[23994078,24006281],"6318":[24006780,24037426],"6320":[24041311,24055054],"6326":[24061987,24067281],"6329":[24072976,24079161],"6330":[24079161,24080328],"6331":[24084562,24086234],"6333":[24086709,24088753],"6336":[24089405,24090013],"6337":[24090411,24093603],"6338":[24093892,24097612],"6340":[24097802,24101901],"6345":[24117397,24129246],"6353":[24139752,24139982],"6356":[24142562,24143515],"6357":[24145823,24214846],"6358":[24214846,24234533],"6361":[24245879,24250283],"6363":[24251397,24253257],"6366":[24258637,24260807],"6368":[24263038,24268928],"6370":[24270854,24272718],"6378":[24279103,24282031],"6382":[24282703,24302244],"6384":[24302911,24304915],"6385":[24307388,24313720],"6387":[24314462,24316006],"6391":[24322704,24323546],"6396":[24329115,24331270],"6398":[24333140,24335946],"6399":[24335946,24343870],"6403":[24350007,24353639],"6404":[24353639,24374185],"6405":[24375156,24383263],"6406":[24383263,24385111],"6407":[24392305,24395998],"6408":[24395998,24409096],"6410":[24409588,24483759],"6411":[24484144,24488534],"6412":[24489939,24496727],"6413":[24496727,24498130],"6414":[24498130,24499841],"6416":[24507819,24516902],"6417":[24523877,24526848],"6419":[24531884,24536797],"6421":[24538306,24541649],"6422":[24543731,24545335],"6424":[24545335,24549179],"6427":[24554472,24571738],"6428":[24571738,24572564],"6434":[24582390,24588048],"6436":[24596106,24601978],"6438":[24602553,24603641],"6439":[24603641,24611623],"6441":[24616979,24618688],"6442":[24618851,24620735],"6443":[24624752,24634261],"6444":[24634550,24653699],"6445":[24653699,24670939],"6446":[24673675,24679383],"6447":[24695419,24701902],"6448":[24701902,24710313],"6449":[24710313,24711310],"6450":[24711310,24712646],"6451":[24712646,24719060],"6452":[24719353,24752796],"6453":[24752796,24761884],"6455":[24768107,24769641],"6459":[24772224,24775516],"6463":[24779209,24793499],"6467":[24800420,24805594],"6468":[24805594,24806966],"6469":[24810314,24816162],"6470":[24819326,24825590],"6473":[24834322,24838842],"6474":[24842198,24846324],"6478":[24853133,24854983],"6481":[24862108,24872782],"6482":[24872989,24880025],"6487":[24890484,24896011],"6489":[24897737,24900312],"6494":[24942994,24946749],"6496":[24950654,24952915],"6497":[24952915,24960787],"6499":[24961609,24968612],"6500":[24971516,24983296],"6502":[24985539,25018259],"6503":[25020570,25023512],"6505":[25025398,25041825],"6507":[25067679,25084650],"6510":[25086821,25089406],"6511":[25089406,25096567],"6512":[25096567,25100046],"6514":[25103250,25105121],"6515":[25105121,25109684],"6518":[25131628,25132225],"6520":[25135205,25145628],"6521":[25145628,25156220],"6522":[25160105,25178484],"6523":[25178484,25180424],"6526":[25183339,25199959],"6527":[25199959,25203557],"6528":[25203557,25209392],"6530":[25211369,25229164],"6533":[25245984,25248893],"6534":[25248893,25257149],"6536":[25265097,25269615],"6537":[25269615,25278814],"6539":[25283215,25290220],"6541":[25290689,25325699],"6543":[25328740,25331681],"6544":[25331681,25333578],"6545":[25333578,25334377],"6546":[25336781,25338372],"6548":[25339275,25349784],"6549":[25349784,25352838],"6550":[25352838,25354776],"6551":[25354776,25359970],"6552":[25359970,25364520],"6555":[25364520,25368160],"6558":[25368160,25389743],"6559":[25389743,25391858],"6561":[25394996,25396219],"6562":[25396219,25403941],"6565":[25403941,25454093],"6568":[25455048,25459442],"6572":[25468686,25470118],"6573":[25470551,25561716],"6577":[25581569,25582975],"6578":[25582975,25584686],"6579":[25584686,25598659],"6585":[25602523,25603596],"6587":[25607316,25609889],"6591":[25610868,25613299],"6593":[25613299,25617129],"6594":[25621212,25691148],"6596":[25696825,25701680],"6605":[25710131,25722617],"6612":[25739240,25744380],"6614":[25748512,25787824],"6620":[25795980,25796985],"6621":[25799342,25801063],"6622":[25801063,25802150],"6625":[25802477,25808602],"6626":[25808602,25817859],"6629":[25833356,25833754],"6632":[25834648,25837553],"6633":[25837553,25837925],"6635":[25837925,25839169],"6641":[25842442,25843549],"6645":[25844338,25845215],"6647":[25851436,25874583],"6652":[25882824,25891021],"6653":[25891525,25896766],"6657":[25905315,25906847],"6658":[25909446,25910564],"6661":[25917588,25919048],"6664":[25932894,25938841],"6665":[25938841,25940613],"6667":[25940613,25941353],"6671":[25944213,25945965],"6672":[25945965,25948667],"6673":[25948667,25952952],"6674":[25952952,25953486],"6675":[25955743,25963315],"6676":[25968674,25995558],"6686":[26016217,26018070],"6690":[26028655,26035018],"6691":[26037872,26039671],"6692":[26040917,26058301],"6694":[26058301,26064850],"6696":[26066757,26069643],"6704":[26106808,26109933],"6713":[26135061,26139814],"6715":[26142303,26143397],"6718":[26159433,26171820],"6720":[26171820,26180339],"6721":[26189945,26211022],"6722":[26211022,26233416],"6729":[26240901,26251411],"6732":[26258772,26275649],"6733":[26280993,26282181],"6735":[26283445,26284396],"6739":[26314210,26316098],"6741":[26319313,26321260],"6742":[26321260,26322148],"6743":[26322320,26323615],"6745":[26333787,26335348],"6747":[26335947,26344237],"6748":[26344668,26349237],"6753":[26393067,26395807],"6754":[26395807,26396172],"6755":[26398390,26403642],"6760":[26423664,26427139],"6762":[26427998,26430212],"6764":[26436790,26442739],"6766":[26450717,26453734],"6768":[26453734,26456709],"6772":[26470192,26493496],"6773":[26493864,26499180],"6777":[26506242,26510265],"6778":[26510265,26513773],"6779":[26513773,26552543],"6780":[26557695,26580558],"6781":[26580558,26581394],"6783":[26584453,26593588],"6784":[26593638,26598200],"6785":[26599204,26601588],"6786":[26601715,26603034],"6788":[26606152,26654897],"6789":[26668871,26686466],"6792":[26686466,26692213],"6795":[26692213,26692823],"6798":[26693226,26710872],"6803":[26721265,26721549],"6804":[26721949,26724265],"6811":[26734290,26743842],"6812":[26751030,26759098],"6813":[26759098,26760564],"6815":[26766723,26796196],"6821":[26816809,26816990],"6822":[26816990,26819805],"6823":[26820083,26826965],"6824":[26827270,26830546],"6825":[26830670,26832561],"6827":[26833065,26862506],"6829":[26862506,26868641],"6830":[26871021,26925468],"6831":[26932245,26938579],"6837":[26950152,26965311],"6839":[26967487,26970231],"6841":[26973506,27000577],"6845":[27005578,27006189],"6848":[27013804,27025719],"6851":[27025719,27028171],"6852":[27028171,27029587],"6854":[27031055,27032348],"6856":[27032535,27034442],"6858":[27052495,27054801],"6861":[27060077,27060610],"6862":[27060610,27062788],"6863":[27062788,27064908],"6864":[27064908,27066911],"6867":[27079019,27083785],"6868":[27083785,27086576],"6869":[27086576,27087243],"6872":[27088468,27100265],"6873":[27100265,27101590],"6874":[27101590,27102684],"6876":[27107132,27115169],"6878":[27118476,27136576],"6880":[27138696,27152378],"6881":[27152378,27162168],"6883":[27168528,27170470],"6886":[27183271,27185080],"6888":[27186635,27189312],"6889":[27189312,27192699],"6891":[27196389,27200580],"6892":[27200750,27210861],"6893":[27210861,27221249],"6894":[27222726,27228977],"6895":[27229068,27235166],"6898":[27254116,27293993],"6899":[27293993,27313060],"6901":[27315955,27316848],"6903":[27326120,27327922],"6904":[27328418,27343305],"6905":[27343305,27346211],"6907":[27346211,27354987],"6911":[27359631,27362855],"6912":[27363250,27372427],"6913":[27377508,27384978],"6915":[27392773,27403302],"6918":[27409602,27413054],"6922":[27437281,27447918],"6923":[27447918,27458690],"6924":[27462133,27483135],"6929":[27490169,27492379],"6930":[27508276,27521218],"6931":[27521218,27528173],"6932":[27528173,27529589],"6933":[27529834,27590681],"6939":[27602290,27631076],"6944":[27661715,27664214],"6946":[27666818,27668530],"6953":[27699466,27707878],"6956":[27712897,27718666],"6959":[27723100,27725642],"6960":[27727666,27730623],"6961":[27730623,27732119],"6965":[27741687,27742449],"6967":[27748703,27750195],"6968":[27750827,27751405],"6970":[27754850,27755516],"6971":[27755516,27763060],"6972":[27764276,27767384],"6974":[27768284,27768963],"6976":[27772054,27774551],"6977":[27774551,27780541],"6978":[27780541,27781539],"6980":[27784736,27793224],"6982":[27806723,27844112],"6983":[27846190,27883018],"6984":[27883562,27886772],"6985":[27886772,27903759],"6986":[27904222,27907568],"6990":[27912720,27922859],"6991":[27932825,27935009],"6994":[27974916,27976255],"6998":[27980129,27981553],"6999":[27981553,27981890],"7000":[27981890,27984133],"7006":[27989624,27994729],"7008":[27995116,27997352],"7010":[28003479,28014434],"7012":[28015110,28018811],"7015":[28029968,28034924],"7017":[28035956,28064647],"7018":[28065240,28070221],"7020":[28083074,28084347],"7023":[28085725,28089326],"7026":[28090752,28091064],"7028":[28092004,28097285],"7033":[28099002,28103211],"7037":[28111172,28119658],"7038":[28120537,28124933],"7042":[28128713,28139460],"7043":[28139460,28142126],"7044":[28142441,28144280],"7045":[28144280,28144672],"7046":[28150915,28177957],"7047":[28179455,28214737],"7052":[28222327,28226732],"7053":[28226732,28229004],"7058":[28240817,28249001],"7059":[28249664,28255464],"7060":[28255464,28259198],"7061":[28259335,28279764],"7062":[28279764,28288317],"7068":[28288489,28297582],"7069":[28297582,28305596],"7072":[28308397,28313033],"7075":[28314318,28315603],"7076":[28315834,28317308],"7077":[28317308,28319705],"7078":[28319705,28330119],"7079":[28330119,28331126],"7081":[28332342,28339354],"7084":[28355802,28365953],"7085":[28366500,28369020],"7086":[28371990,28378513],"7087":[28379698,28387311],"7088":[28387311,28391994],"7089":[28392924,28398805],"7092":[28399285,28402104],"7094":[28402104,28405748],"7095":[28405748,28408632],"7096":[28414689,28418178],"7097":[28418178,28421647],"7098":[28421647,28432429],"7099":[28432774,28446693],"7101":[28457631,28459706],"7102":[28459706,28462937],"7108":[28463075,28470463],"7109":[28471565,28499997],"7110":[28499997,28505910],"7111":[28510958,28520717],"7112":[28520717,28530670],"7113":[28530670,28532739],"7114":[28532739,28535495],"7115":[28535893,28541458],"7116":[28541606,28549096],"7118":[28554730,28561495],"7119":[28561495,28567845],"7120":[28570832,28586491],"7121":[28586491,28608380],"7124":[28622006,28625129],"7125":[28625129,28631463],"7128":[28637440,28651092],"7130":[28651092,28654884],"7131":[28654884,28662967],"7135":[28690180,28706264],"7139":[28724052,28738314],"7140":[28738314,28752392],"7141":[28755378,28760043],"7142":[28760440,28763895],"7144":[28764356,28765952],"7145":[28765952,28768306],"7147":[28768693,28772627],"7148":[28772817,28778327],"7150":[28780433,28783328],"7151":[28783328,28788536],"7152":[28788801,28798849],"7153":[28800934,28804304],"7154":[28804733,28810688],"7155":[28810974,28820246],"7156":[28820246,28820874],"7158":[28823155,28830940],"7161":[28834679,28838467],"7162":[28856054,28864373],"7163":[28888348,28905113],"7166":[28909716,28913636],"7170":[28922827,28934015],"7171":[28934015,28936575],"7172":[28937058,28941279],"7174":[28944032,28960599],"7175":[28960784,28964616],"7176":[28965144,28970577],"7178":[28971164,28975395],"7179":[28975395,28976796],"7181":[28981349,29006802],"7187":[29014002,29015408],"7189":[29020083,29022175],"7190":[29022333,29024656],"7196":[29039387,29047037],"7198":[29049010,29061217],"7201":[29062047,29063093],"7203":[29063093,29063786],"7207":[29069408,29088667],"7208":[29088758,29091568],"7210":[29095590,29096409],"7214":[29107380,29110225],"7217":[29112289,29113501],"7218":[29113501,29123792],"7219":[29123792,29129888],"7221":[29129888,29136400],"7222":[29136632,29159527],"7226":[29163710,29164773],"7231":[29167395,29170438],"7232":[29170846,29171411],"7235":[29175283,29180985],"7236":[29181560,29186513],"7239":[29204336,29207080],"7244":[29210709,29214350],"7247":[29234027,29240711],"7254":[29240711,29241421],"7257":[29242223,29245757],"7261":[29246043,29249703],"7264":[29255883,29258497],"7266":[29258995,29260131],"7267":[29260337,29265462],"7268":[29266931,29269925],"7269":[29269925,29271186],"7271":[29271186,29273115],"7273":[29274025,29276876],"7274":[29276876,29280155],"7275":[29285378,29287608],"7277":[29287608,29298334],"7281":[29299771,29313376],"7282":[29313376,29315936],"7287":[29326593,29326970],"7291":[29369144,29375025],"7293":[29375867,29383337],"7296":[29383337,29393945],"7298":[29396981,29398710],"7300":[29402553,29404363],"7301":[29404363,29407560],"7302":[29407560,29412053],"7306":[29416699,29419245],"7307":[29423081,29450425],"7308":[29450425,29460231],"7311":[29476494,29480602],"7312":[29480602,29486714],"7317":[29498265,29501657],"7319":[29502071,29504215],"7320":[29504215,29509723],"7327":[29522254,29523322],"7328":[29523322,29527048],"7329":[29527048,29529111],"7330":[29529111,29530706],"7333":[29531957,29532813],"7338":[29537808,29540017],"7343":[29544312,29545358],"7344":[29545358,29546363],"7345":[29546363,29548586],"7346":[29549620,29552046],"7349":[29565157,29566476],"7352":[29573524,29581996],"7354":[29588560,29594374],"7355":[29596347,29624779],"7359":[29632668,29635750],"7360":[29635750,29639595],"7362":[29646863,29647631],"7363":[29647631,29648536],"7365":[29649771,29650726],"7366":[29650726,29650983],"7367":[29654399,29658993],"7368":[29658993,29660425],"7370":[29678854,29683720],"7371":[29699332,29739258],"7373":[29739258,29740112],"7375":[29742105,29752592],"7378":[29762579,29767488],"7383":[29808437,29810738],"7384":[29810738,29813581],"7385":[29815912,29816229],"7386":[29826413,29829899],"7389":[29829899,29830952],"7393":[29844142,29847221],"7403":[29863960,29866552],"7404":[29866552,29868970],"7405":[29868970,29884731],"7407":[29888452,29894257],"7409":[29898056,29899989],"7411":[29906369,29912837],"7412":[29912837,29917571],"7414":[29917571,29929611],"7416":[29929829,29943337],"7418":[29968086,29980333],"7420":[29980333,29988207],"7423":[29992063,29997557],"7427":[29998791,30001384],"7430":[30005558,30010402],"7433":[30015488,30016413],"7434":[30029213,30033071],"7439":[30033741,30044206],"7440":[30044206,30045909],"7441":[30045909,30048447],"7442":[30048447,30050352],"7443":[30050352,30052755],"7444":[30052755,30064331],"7445":[30064331,30065140],"7447":[30066083,30067477],"7449":[30072312,30083234],"7454":[30094136,30095374],"7456":[30096063,30096724],"7459":[30099478,30100225],"7462":[30101102,30106730],"7468":[30126136,30127560],"7476":[30129330,30130306],"7481":[30157602,30165124],"7483":[30166068,30169675],"7485":[30171932,30174470],"7487":[30175179,30175910],"7489":[30177905,30178637],"7494":[30185143,30190865],"7496":[30190865,30192022],"7497":[30192022,30195227],"7504":[30198413,30199003],"7505":[30199003,30199648],"7506":[30199648,30199983],"7508":[30208720,30211354],"7511":[30220671,30222483],"7514":[30224079,30225878],"7515":[30228457,30230745],"7517":[30230745,30270685],"7519":[30274422,30275926],"7520":[30299982,30307381],"7522":[30322273,30324440],"7523":[30324440,30324855],"7524":[30327977,30329572],"7529":[30336292,30337413],"7530":[30351214,30352316],"7531":[30352316,30354962],"7533":[30368398,30369807],"7536":[30376872,30381285],"7537":[30381285,30390966],"7540":[30390966,30394583],"7544":[30407786,30408540],"7546":[30409472,30409887],"7553":[30437963,30438859],"7554":[30438859,30440442],"7555":[30472659,30473273],"7556":[30473273,30476373],"7562":[30483441,30487679],"7563":[30500218,30536105]},
    raw:"https://raw.githubusercontent.com/OpenITI/0875AH/a6d5dbe523674b445cacc956ceb76d1539d8c81b/data/0852IbnHajarCasqalani/0852IbnHajarCasqalani.FathBari/0852IbnHajarCasqalani.FathBari.JK000166-ara1",
    blob:"https://github.com/OpenITI/0875AH/blob/a6d5dbe523674b445cacc956ceb76d1539d8c81b/data/0852IbnHajarCasqalani/0852IbnHajarCasqalani.FathBari/0852IbnHajarCasqalani.FathBari.JK000166-ara1",
    btn:"شرح فتح الباري",hide:"إخفاء شرح فتح الباري",title:"شرح فتح الباري، ابن حجر العسقلاني",
    srcText:"«فتح الباري بشرح صحيح البخاري» لابن حجر العسقلاني، طبعة دار المعرفة (بيروت) بتحقيق محب الدين الخطيب، النص الرقمي من مشروع",ver:"JK000166"},
  muslim:{idx:{"93":[413781,455001],"94":[413781,455001],"95":[413781,455001],"96":[413781,455001],"97":[413781,455001],"99":[455006,456486],"106":[476508,476771],"107":[476508,476771],"108":[476774,479930],"109":[476774,479930],"110":[476774,479930],"118":[519480,536916],"119":[519480,536916],"120":[519480,536916],"138":[609176,623652],"139":[609176,623652],"140":[623655,625902],"141":[623655,625902],"142":[625907,674202],"152":[676318,690542],"153":[676318,690542],"159":[690598,693041],"160":[693124,702733],"168":[706897,709574],"169":[706897,709574],"170":[709730,711419],"171":[709730,711419],"177":[720844,738955],"178":[720844,738955],"179":[738958,745961],"180":[738958,745961],"181":[746060,758585],"194":[758783,761669],"195":[758783,761669],"196":[761730,769735],"197":[761730,769735],"198":[761730,769735],"199":[769738,773659],"200":[769738,773659],"201":[769738,773659],"202":[773822,784472],"203":[773822,784472],"204":[773822,784472],"205":[773822,784472],"206":[773822,784472],"207":[773822,784472],"208":[773822,784472],"218":[797852,803555],"223":[806428,806561],"227":[811131,811747],"228":[811808,812193],"229":[812196,812827],"230":[812830,816738],"244":[840485,840802],"245":[840485,840802],"246":[840805,847249],"247":[840805,847249],"257":[867038,872659],"258":[867038,872659],"259":[872710,873194],"280":[941483,941619],"281":[941622,943154],"285":[944323,944732],"286":[944323,944732],"287":[944736,948832],"288":[944736,948832],"289":[944736,948832],"290":[948896,952400],"291":[948896,952400],"292":[948896,952400],"293":[952707,953197],"294":[952707,953197],"295":[952707,953197],"296":[953208,953299],"302":[962207,969369],"303":[962207,969369],"304":[962207,969369],"305":[969373,971053],"306":[971057,973249],"6741":[971057,973249],"307":[973253,981828],"308":[973253,981828],"310":[983416,988828],"311":[988907,992217],"312":[992356,994677],"314":[995720,997975],"315":[995720,997975],"316":[995720,997975],"317":[995720,997975],"321":[1000461,1006043],"322":[1006047,1006874],"323":[1006957,1012899],"324":[1006957,1012899],"325":[1006957,1012899],"326":[1006957,1012899],"327":[1012958,1017087],"328":[1012958,1017087],"334":[1027520,1033630],"335":[1027520,1033630],"340":[1033730,1034083],"341":[1033730,1034083],"342":[1034089,1034203],"343":[1034207,1040102],"344":[1034207,1040102],"345":[1034207,1040102],"346":[1034207,1040102],"353":[1040198,1040518],"354":[1040198,1040518],"355":[1040522,1041250],"356":[1040522,1041250],"357":[1040522,1041250],"358":[1041254,1052569],"359":[1041254,1052569],"361":[1055297,1057153],"362":[1055297,1057153],"367":[1060951,1069119],"368":[1060951,1069119],"372":[1082295,1082554],"374":[1082558,1087240],"378":[1092817,1098148],"379":[1092817,1098148],"380":[1092817,1098148],"381":[1092817,1098148],"2433":[1092817,1098148],"2434":[1092817,1098148],"2435":[1092817,1098148],"385":[1107635,1107957],"386":[1107961,1109507],"387":[1109511,1115189],"388":[1109511,1115189],"389":[1115597,1124283],"390":[1115597,1124283],"391":[1115597,1124283],"392":[1115597,1124283],"393":[1115597,1124283],"394":[1115597,1124283],"395":[1124287,1124765],"398":[1125199,1125736],"399":[1125740,1127059],"400":[1125740,1127059],"401":[1125740,1127059],"402":[1125740,1127059],"403":[1127158,1148747],"404":[1127158,1148747],"405":[1127158,1148747],"406":[1148751,1157276],"407":[1148751,1157276],"408":[1148751,1157276],"409":[1148751,1157276],"410":[1148751,1157276],"415":[1176341,1188102],"416":[1188106,1193405],"417":[1188106,1193405],"418":[1193411,1199123],"419":[1193411,1199123],"420":[1199129,1205968],"421":[1199129,1205968],"422":[1199129,1205968],"423":[1205972,1207452],"428":[1219910,1220280],"429":[1220284,1220576],"430":[1220580,1222818],"431":[1222822,1225676],"432":[1234252,1237746],"433":[1234252,1237746],"434":[1234252,1237746],"435":[1237750,1247845],"443":[1247849,1256369],"444":[1247849,1256369],"451":[1262033,1280258],"452":[1262033,1280258],"453":[1262033,1280258],"454":[1280262,1301332],"455":[1280262,1301332],"456":[1280262,1301332],"457":[1304976,1307110],"458":[1304976,1307110],"459":[1307114,1311491],"460":[1307114,1311491],"461":[1311495,1317937],"462":[1311495,1317937],"463":[1317941,1319741],"464":[1319745,1321449],"465":[1321453,1326631],"466":[1321453,1326631],"467":[1326635,1326745],"468":[1326635,1326745],"469":[1326749,1337451],"470":[1326749,1337451],"471":[1326749,1337451],"472":[1326749,1337451],"473":[1326749,1337451],"474":[1337455,1338098],"475":[1338102,1375924],"476":[1338102,1375924],"477":[1338102,1375924],"478":[1338102,1375924],"479":[1338102,1375924],"482":[1375928,1387470],"2166":[2951078,2958763],"2167":[2951078,2958763],"3740":[2951078,2958763],"3741":[2951078,2958763],"3742":[2951078,2958763],"2177":[2958769,2961984],"2178":[2958769,2961984],"2179":[2961988,2967330],"2180":[2961988,2967330],"2181":[2961988,2967330],"2182":[2961988,2967330],"2183":[2967334,2968048],"2184":[2967334,2968048],"2185":[2968052,2971723],"2186":[2971727,2973433],"2187":[2971727,2973433],"2188":[2971727,2973433],"2189":[2973437,2979483],"2190":[2973437,2979483],"2191":[2973437,2979483],"2192":[2973437,2979483],"2193":[2973437,2979483],"2194":[2973437,2979483],"2195":[2973437,2979483],"2198":[2979487,2981551],"2200":[2982621,2986976],"2201":[2982621,2986976],"2204":[2986984,2988794],"2205":[2986984,2988794],"2206":[2986984,2988794],"2207":[2988798,2993012],"2208":[2988798,2993012],"2209":[2988798,2993012],"2211":[2993016,2994412],"2212":[2993016,2994412],"2213":[2993016,2994412],"2215":[2994418,2997581],"2217":[2997585,2999320],"2218":[2997585,2999320],"2219":[2997585,2999320],"2235":[2999324,3001688],"2236":[2999324,3001688],"2237":[2999324,3001688],"2240":[3001692,3002669],"2241":[3002673,3005580],"2242":[3005584,3008489],"2244":[3008493,3010478],"2250":[3010484,3010984],"2251":[3010484,3010984],"2252":[3010988,3025014],"2253":[3010988,3025014],"2254":[3010988,3025014],"2260":[3026466,3027436],"2261":[3026466,3027436],"5114":[3026466,3027436],"5115":[3026466,3027436],"5209":[3026466,3027436],"2262":[3027440,3029867],"2271":[3038853,3044193],"2272":[3044197,3046196],"2273":[3046202,3047987],"2274":[3046202,3047987],"2275":[3046202,3047987],"2276":[3046202,3047987],"2277":[3047991,3051752],"2283":[3062385,3063606],"2284":[3062385,3063606],"2285":[3062385,3063606],"2286":[3062385,3063606],"2287":[3062385,3063606],"2288":[3063610,3063947],"2289":[3063610,3063947],"2296":[3073708,3078166],"2297":[3073708,3078166],"2306":[3082324,3087279],"2307":[3082324,3087279],"2308":[3087370,3092122],"2309":[3087370,3092122],"2311":[3092699,3093051],"2312":[3093055,3093527],"2315":[3095510,3100292],"2316":[3095510,3100292],"2317":[3100296,3101212],"2318":[3101217,3103629],"2319":[3101217,3103629],"2322":[3103634,3104530],"2323":[3103634,3104530],"2324":[3104535,3105694],"2325":[3104535,3105694],"2328":[3107972,3108288],"2329":[3108295,3112939],"2330":[3112944,3115402],"2331":[3112944,3115402],"2332":[3112944,3115402],"2335":[3115409,3115983],"2336":[3115988,3116512],"2337":[3116517,3117643],"2338":[3117648,3120763],"2341":[3120768,3121581],"2342":[3121586,3124264],"2343":[3121586,3124264],"2344":[3121586,3124264],"2345":[3121586,3124264],"2346":[3124269,3125720],"2347":[3125860,3127537],"2348":[3125860,3127537],"2349":[3125860,3127537],"2350":[3125860,3127537],"2357":[3132986,3134336],"2358":[3134341,3135952],"2359":[3136018,3142937],"2360":[3136018,3142937],"2361":[3136018,3142937],"2364":[3143535,3150936],"2365":[3143535,3150936],"2366":[3143535,3150936],"2367":[3143535,3150936],"2368":[3150941,3153602],"2369":[3150941,3153602],"2370":[3153607,3154071],"2371":[3154168,3158162],"2372":[3154168,3158162],"2373":[3154168,3158162],"2375":[3158245,3160476],"2376":[3158245,3160476],"2377":[3158245,3160476],"2378":[3158245,3160476],"2379":[3163375,3170386],"2380":[3163375,3170386],"2382":[3170481,3172763],"2383":[3170481,3172763],"2384":[3170481,3172763],"2385":[3172949,3174213],"2386":[3174218,3176008],"2387":[3176013,3178009],"2388":[3178014,3179088],"2389":[3179690,3181513],"2392":[3179690,3181513],"4955":[3179690,3181513],"4956":[3179690,3181513],"2390":[3181518,3181766],"2391":[3181518,3181766],"2393":[3181771,3182849],"2394":[3181771,3182849],"2395":[3181771,3182849],"2396":[3182854,3183658],"2397":[3182854,3183658],"2398":[3182854,3183658],"2399":[3183663,3184048],"2400":[3184053,3184771],"2401":[3184053,3184771],"2402":[3184053,3184771],"2403":[3184776,3186557],"2404":[3186613,3189112],"2405":[3189190,3196996],"2406":[3189190,3196996],"2407":[3189190,3196996],"2408":[3189190,3196996],"2409":[3189190,3196996],"2410":[3197062,3197441],"2411":[3197062,3197441],"2412":[3197446,3198416],"2413":[3197446,3198416],"2414":[3197446,3198416],"2420":[3198724,3199230],"2421":[3199340,3206973],"2422":[3199340,3206973],"2423":[3199340,3206973],"2424":[3207077,3207502],"2425":[3207077,3207502],"2426":[3207507,3208432],"2428":[3208632,3209213],"2429":[3209218,3210645],"2430":[3209218,3210645],"2431":[3210650,3215112],"2432":[3210650,3215112],"2436":[3215117,3220008],"2437":[3215117,3220008],"2438":[3215117,3220008],"2439":[3215117,3220008],"2440":[3215117,3220008],"2441":[3215117,3220008],"2442":[3215117,3220008],"2443":[3220013,3222417],"2444":[3220013,3222417],"2445":[3220013,3222417],"2446":[3222422,3222843],"2447":[3222848,3224921],"2448":[3222848,3224921],"2449":[3224926,3229257],"2450":[3224926,3229257],"2451":[3229262,3242574],"2452":[3229262,3242574],"2453":[3229262,3242574],"2454":[3229262,3242574],"2455":[3229262,3242574],"2456":[3229262,3242574],"2462":[3242579,3249682],"2463":[3242579,3249682],"2464":[3242579,3249682],"2465":[3242579,3249682],"2466":[3242579,3249682],"2467":[3242579,3249682],"2468":[3242579,3249682],"2473":[3249873,3252830],"2474":[3249873,3252830],"2475":[3249873,3252830],"2476":[3252835,3254394],"2477":[3252835,3254394],"2481":[3254399,3261330],"2482":[3254399,3261330],"2483":[3261724,3262487],"2484":[3261724,3262487],"2486":[3262492,3263908],"2487":[3262492,3263908],"2488":[3262492,3263908],"2489":[3262492,3263908],"2490":[3263913,3264460],"2495":[3270850,3275048],"2496":[3270850,3275048],"2497":[3270850,3275048],"2498":[3275272,3280905],"2499":[3275272,3280905],"2500":[3275272,3280905],"2501":[3275272,3280905],"2502":[3275272,3280905],"2503":[3275272,3280905],"2504":[3275272,3280905],"2505":[3275272,3280905],"2506":[3275272,3280905],"2507":[3275272,3280905],"2508":[3275272,3280905],"2509":[3275272,3280905],"2510":[3275272,3280905],"2511":[3275272,3280905],"2512":[3275272,3280905],"2513":[3275272,3280905],"2518":[3280912,3282091],"2519":[3280912,3282091],"2520":[3282096,3283170],"2528":[3284066,3284163],"2529":[3284449,3286071],"2530":[3284449,3286071],"2536":[3292674,3297470],"2537":[3292674,3297470],"2538":[3292674,3297470],"2539":[3292674,3297470],"2540":[3292674,3297470],"2549":[3297879,3298851],"2550":[3298856,3299837],"2551":[3298856,3299837],"2552":[3299842,3300193],"2553":[3299842,3300193],"2554":[3300198,3300675],"2555":[3300198,3300675],"2558":[3300763,3301536],"2559":[3301541,3304172],"2560":[3301541,3304172],"2561":[3301541,3304172],"2562":[3301541,3304172],"2566":[3306401,3307351],"2567":[3306401,3307351],"2568":[3306401,3307351],"2569":[3306401,3307351],"2570":[3307356,3309066],"2571":[3307356,3309066],"2573":[3311649,3315582],"2574":[3311649,3315582],"2575":[3311649,3315582],"2576":[3311649,3315582],"2577":[3311649,3315582],"2578":[3311649,3315582],"2579":[3311649,3315582],"2580":[3311649,3315582],"2581":[3311649,3315582],"2582":[3311649,3315582],"2583":[3311649,3315582],"2584":[3311649,3315582],"2585":[3311649,3315582],"2586":[3315587,3315851],"2587":[3315587,3315851],"2588":[3315856,3316869],"2589":[3316957,3324852],"2590":[3316957,3324852],"2591":[3316957,3324852],"2592":[3316957,3324852],"2594":[3316957,3324852],"2595":[3328417,3331780],"2596":[3328417,3331780],"2597":[3328417,3331780],"2598":[3328417,3331780],"2599":[3328417,3331780],"2600":[3328417,3331780],"2601":[3331785,3333203],"2602":[3331785,3333203],"2603":[3331785,3333203],"2604":[3335943,3339926],"2605":[3335943,3339926],"2606":[3335943,3339926],"2607":[3335943,3339926],"2608":[3335943,3339926],"2609":[3335943,3339926],"2610":[3339931,3344310],"2611":[3339931,3344310],"2632":[3345496,3347907],"2633":[3345496,3347907],"2634":[3345496,3347907],"2635":[3345496,3347907],"2637":[3349444,3350942],"2638":[3349444,3350942],"2639":[3349444,3350942],"2640":[3349444,3350942],"2641":[3349444,3350942],"2653":[3350947,3351721],"2654":[3350947,3351721],"2655":[3350947,3351721],"2656":[3351726,3354898],"2657":[3351726,3354898],"2658":[3351726,3354898],"2659":[3351726,3354898],"2668":[3357378,3359151],"2669":[3359156,3360283],"2670":[3359156,3360283],"2671":[3361095,3361671],"2675":[3361676,3362940],"2677":[3363085,3364556],"2678":[3363085,3364556],"2681":[3364658,3369329],"2682":[3364658,3369329],"2687":[3372215,3375788],"2688":[3372215,3375788],"2689":[3372215,3375788],"2690":[3372215,3375788],"2691":[3372215,3375788],"2692":[3375848,3375950],"2693":[3375955,3376628],"2694":[3375955,3376628],"2695":[3375955,3376628],"2696":[3375955,3376628],"2702":[3382529,3382669],"2703":[3382674,3385784],"2704":[3382674,3385784],"2705":[3382674,3385784],"2706":[3382674,3385784],"2707":[3382674,3385784],"2708":[3382674,3385784],"2709":[3382674,3385784],"2710":[3391751,3392765],"2729":[3404278,3411685],"2730":[3404278,3411685],"2731":[3404278,3411685],"2732":[3404278,3411685],"2733":[3404278,3411685],"2734":[3404278,3411685],"2735":[3404278,3411685],"2736":[3404278,3411685],"2737":[3404278,3411685],"2738":[3404278,3411685],"2739":[3404278,3411685],"2740":[3404278,3411685],"2741":[3404278,3411685],"2742":[3404278,3411685],"2743":[3404278,3411685],"2758":[3424086,3426237],"2759":[3424086,3426237],"2760":[3424086,3426237],"2761":[3429664,3430693],"2762":[3429664,3430693],"2763":[3429664,3430693],"2764":[3429664,3430693],"2765":[3429664,3430693],"2766":[3429664,3430693],"2767":[3429664,3430693],"2768":[3430698,3430940],"2779":[3436193,3437289],"2789":[3446493,3448507],"2790":[3446493,3448507],"2798":[3457922,3464092],"2799":[3457922,3464092],"2800":[3457922,3464092],"2801":[3457922,3464092],"2802":[3457922,3464092],"2803":[3470487,3478029],"2804":[3470487,3478029],"2811":[3480294,3483347],"2812":[3480294,3483347],"2813":[3480294,3483347],"2814":[3480294,3483347],"2815":[3483352,3487381],"2816":[3487492,3491822],"2817":[3487492,3491822],"2818":[3491984,3502155],"2819":[3491984,3502155],"2820":[3491984,3502155],"2821":[3491984,3502155],"2822":[3491984,3502155],"2824":[3502160,3502700],"2825":[3502160,3502700],"2826":[3502160,3502700],"2827":[3502160,3502700],"2828":[3502160,3502700],"2829":[3502160,3502700],"2830":[3502160,3502700],"2831":[3502160,3502700],"2832":[3507181,3507344],"2833":[3507181,3507344],"2834":[3507181,3507344],"2835":[3507181,3507344],"2836":[3507181,3507344],"2837":[3507181,3507344],"2838":[3507181,3507344],"2839":[3507181,3507344],"2840":[3507181,3507344],"2842":[3507349,3508724],"2843":[3507349,3508724],"2844":[3507349,3508724],"2845":[3508882,3515167],"2846":[3508882,3515167],"2847":[3508882,3515167],"2851":[3515172,3524226],"2852":[3515172,3524226],"2853":[3515172,3524226],"2854":[3515172,3524226],"2855":[3515172,3524226],"2856":[3515172,3524226],"2857":[3515172,3524226],"2858":[3515172,3524226],"2859":[3515172,3524226],"2860":[3524233,3524338],"2868":[3528376,3530929],"2872":[3528376,3530929],"2873":[3528376,3530929],"2874":[3528376,3530929],"2875":[3528376,3530929],"2876":[3528376,3530929],"2877":[3531079,3537002],"2878":[3531079,3537002],"2879":[3531079,3537002],"2880":[3531079,3537002],"2881":[3531079,3537002],"2882":[3531079,3537002],"2883":[3531079,3537002],"2884":[3531079,3537002],"2886":[3537063,3539293],"2887":[3539363,3541083],"2888":[3539363,3541083],"2891":[3543555,3549362],"2894":[3543555,3549362],"2895":[3543555,3549362],"2896":[3543555,3549362],"2897":[3543555,3549362],"2898":[3543555,3549362],"2899":[3543555,3549362],"2900":[3543555,3549362],"2901":[3543555,3549362],"2908":[3551862,3553850],"2937":[3605936,3613062],"2938":[3605936,3613062],"2939":[3605936,3613062],"2940":[3605936,3613062],"2941":[3613069,3614709],"2942":[3614714,3616019],"2943":[3616024,3627351],"2944":[3616024,3627351],"2945":[3616024,3627351],"2946":[3616024,3627351],"2949":[3616024,3627351],"2950":[3632551,3707601],"2951":[3632551,3707601],"2952":[3632551,3707601],"2953":[3632551,3707601],"2954":[3707606,3708781],"2955":[3707606,3708781],"2957":[3709592,3713757],"2958":[3709592,3713757],"2959":[3709592,3713757],"2960":[3709592,3713757],"2962":[3714139,3717290],"2963":[3714139,3717290],"2964":[3714139,3717290],"2969":[3717295,3719758],"2970":[3717295,3719758],"2971":[3717295,3719758],"2972":[3719763,3723251],"2973":[3719763,3723251],"2974":[3719763,3723251],"2975":[3719763,3723251],"2976":[3719763,3723251],"2977":[3719763,3723251],"2980":[3719763,3723251],"2981":[3719763,3723251],"2984":[3731576,3733050],"2985":[3731576,3733050],"2986":[3731576,3733050],"2987":[3731576,3733050],"2988":[3731576,3733050],"2989":[3733213,3735847],"2990":[3733213,3735847],"2991":[3733213,3735847],"2992":[3733213,3735847],"2993":[3733213,3735847],"2994":[3735906,3736526],"2995":[3736531,3737357],"2996":[3736531,3737357],"2997":[3737458,3740395],"2998":[3737458,3740395],"3001":[3741623,3749232],"3009":[3750019,3753277],"3010":[3750019,3753277],"3011":[3750019,3753277],"3012":[3750019,3753277],"3013":[3750019,3753277],"3021":[3760780,3763629],"3022":[3760780,3763629],"3033":[3766422,3770482],"3034":[3766422,3770482],"3035":[3770487,3771625],"4692":[3770487,3771625],"4693":[3770487,3771625],"3042":[3775110,3776340],"3043":[3775110,3776340],"3044":[3776505,3778139],"3045":[3776505,3778139],"3046":[3776505,3778139],"3047":[3778144,3778597],"3051":[3784108,3786422],"3052":[3784108,3786422],"3055":[3786427,3789814],"3056":[3786427,3789814],"3057":[3786427,3789814],"3058":[3789819,3791206],"3059":[3791211,3791894],"3060":[3791211,3791894],"3061":[3792047,3795914],"3062":[3792047,3795914],"3063":[3792047,3795914],"3064":[3795919,3796759],"3065":[3795919,3796759],"3067":[3796851,3799959],"3068":[3796851,3799959],"3069":[3796851,3799959],"3070":[3796851,3799959],"3071":[3799966,3800324],"3072":[3799966,3800324],"3074":[3802056,3804004],"3075":[3802056,3804004],"3079":[3805703,3810063],"3080":[3805703,3810063],"3081":[3805703,3810063],"3082":[3805703,3810063],"3083":[3805703,3810063],"3085":[3810126,3810762],"3086":[3810126,3810762],"3088":[3814334,3815374],"3089":[3815379,3817162],"3090":[3815379,3817162],"3091":[3817167,3819008],"3094":[3817167,3819008],"3095":[3819133,3819307],"3096":[3819133,3819307],"3105":[3825545,3826639],"3106":[3825545,3826639],"3107":[3825545,3826639],"3111":[3826644,3828266],"3112":[3826644,3828266],"3113":[3826644,3828266],"3114":[3826644,3828266],"3115":[3826644,3828266],"3116":[3828459,3831583],"3117":[3828459,3831583],"3118":[3831866,3834098],"3119":[3831866,3834098],"3120":[3831866,3834098],"3121":[3831866,3834098],"3122":[3834103,3835104],"3123":[3834103,3835104],"3126":[3835109,3835284],"3127":[3835109,3835284],"3128":[3835109,3835284],"3130":[3835291,3836233],"3137":[3840878,3843197],"3138":[3843202,3847119],"3139":[3843202,3847119],"3143":[3850049,3851195],"3156":[3860376,3865069],"3157":[3860376,3865069],"3158":[3860376,3865069],"3159":[3860376,3865069],"3160":[3860376,3865069],"3161":[3860376,3865069],"3162":[3860376,3865069],"3163":[3860376,3865069],"3173":[3868067,3869518],"3174":[3869523,3871149],"3175":[3869523,3871149],"3176":[3869523,3871149],"3179":[3874329,3875268],"3185":[3879690,3884083],"3186":[3879690,3884083],"3187":[3879690,3884083],"3188":[3879690,3884083],"3189":[3879690,3884083],"3190":[3879690,3884083],"3193":[3884164,3885252],"3216":[3891887,3898685],"3217":[3891887,3898685],"3219":[3898771,3899357],"3230":[3903214,3911063],"3231":[3903214,3911063],"3232":[3903214,3911063],"3233":[3903214,3911063],"3234":[3903214,3911063],"3235":[3903214,3911063],"3236":[3903214,3911063],"3237":[3911070,3912627],"3239":[3912632,3913286],"3253":[3932758,3936178],"3254":[3932758,3936178],"3255":[3932758,3936178],"3256":[3932758,3936178],"3257":[3936241,3942110],"6113":[3936241,3942110],"6114":[3936241,3942110],"6115":[3936241,3942110],"3272":[3956134,3959692],"3273":[3956134,3959692],"3274":[3956134,3959692],"3275":[3959860,3960912],"3287":[3967027,3969637],"3288":[3969684,3971564],"3289":[3971619,3974395],"3290":[3971619,3974395],"3291":[3974400,3975407],"3292":[3974400,3975407],"3293":[3974400,3975407],"3294":[3975484,3977471],"3295":[3975484,3977471],"3296":[3975484,3977471],"3297":[3977635,3980841],"3298":[3977635,3980841],"3299":[3977635,3980841],"3300":[3977635,3980841],"3301":[3977635,3980841],"3304":[3992884,3996022],"3305":[3996027,3998846],"3306":[3996027,3998846],"3307":[3998936,4000029],"3308":[4000098,4004707],"3309":[4004712,4005158],"3310":[4004712,4005158],"3311":[4005163,4006414],"3312":[4005163,4006414],"3317":[4009743,4010164],"3318":[4010169,4015544],"3319":[4010169,4015544],"3323":[4019911,4023878],"3325":[4023883,4025828],"3327":[4025833,4030163],"3328":[4025833,4030163],"3329":[4025833,4030163],"3794":[4025833,4030163],"3332":[4030168,4030396],"3333":[4030168,4030396],"3334":[4030401,4031431],"3335":[4030401,4031431],"3336":[4031436,4038440],"3337":[4031436,4038440],"3338":[4031436,4038440],"3339":[4031436,4038440],"3340":[4031436,4038440],"3353":[4043158,4045799],"3354":[4043158,4045799],"3357":[4047982,4048719],"3358":[4048846,4049712],"3359":[4048846,4049712],"3360":[4048846,4049712],"3361":[4049717,4050303],"3362":[4049717,4050303],"3363":[4049717,4050303],"3364":[4050407,4052506],"3365":[4050407,4052506],"3366":[4052642,4055924],"3367":[4052642,4055924],"3368":[4056044,4056755],"3369":[4056044,4056755],"3370":[4056760,4057297],"3372":[4057335,4057725],"3373":[4057335,4057725],"3374":[4057804,4061608],"3375":[4057804,4061608],"3376":[4057804,4061608],"3377":[4057804,4061608],"3378":[4057804,4061608],"3383":[4061613,4065790],"3384":[4065851,4067452],"3385":[4065851,4067452],"3386":[4065851,4067452],"3387":[4067620,4068292],"3388":[4067620,4068292],"3398":[4072660,4081517],"3399":[4072660,4081517],"3400":[4072660,4081517],"3401":[4072660,4081517],"3402":[4072660,4081517],"3404":[4081522,4083418],"3405":[4081522,4083418],"3406":[4081522,4083418],"3410":[4097372,4098844],"3411":[4097372,4098844],"3412":[4097372,4098844],"3413":[4098849,4100825],"3414":[4098849,4100825],"3415":[4098849,4100825],"3416":[4098849,4100825],"3417":[4098849,4100825],"3418":[4098849,4100825],"3419":[4100830,4105281],"3420":[4100830,4105281],"3421":[4100830,4105281],"3422":[4100830,4105281],"3423":[4100830,4105281],"3424":[4100830,4105281],"3425":[4100830,4105281],"3426":[4100830,4105281],"3427":[4100830,4105281],"3428":[4100830,4105281],"3429":[4100830,4105281],"3430":[4100830,4105281],"3436":[4106214,4111484],"3437":[4106214,4111484],"3438":[4106214,4111484],"3439":[4106214,4111484],"3440":[4106214,4111484],"3441":[4106214,4111484],"3442":[4106214,4111484],"3443":[4106214,4111484],"3444":[4106214,4111484],"3445":[4106214,4111484],"3446":[4111565,4117685],"3447":[4111565,4117685],"3448":[4111565,4117685],"3449":[4111565,4117685],"3450":[4111565,4117685],"3458":[4119813,4121826],"3459":[4119813,4121826],"3460":[4119813,4121826],"3461":[4119813,4121826],"3462":[4119813,4121826],"3473":[4125250,4132761],"3474":[4125250,4132761],"3479":[4132840,4139855],"3480":[4132840,4139855],"3481":[4132840,4139855],"3482":[4132840,4139855],"3487":[4144396,4154099],"3488":[4144396,4154099],"3526":[4190654,4193966],"3527":[4190654,4193966],"3528":[4190654,4193966],"3529":[4190654,4193966],"3530":[4190654,4193966],"3531":[4190654,4193966],"3532":[4190654,4193966],"3533":[4194042,4194684],"3534":[4194042,4194684],"3538":[4196663,4197401],"3539":[4196663,4197401],"3540":[4196663,4197401],"3541":[4196663,4197401],"3542":[4197460,4199024],"3543":[4197460,4199024],"3544":[4200546,4202509],"3545":[4200546,4202509],"3546":[4200546,4202509],"3547":[4200546,4202509],"3548":[4200546,4202509],"3549":[4200546,4202509],"3550":[4200546,4202509],"3551":[4200546,4202509],"3552":[4200546,4202509],"3553":[4200546,4202509],"3554":[4200546,4202509],"3555":[4200546,4202509],"3556":[4202516,4203336],"3557":[4202516,4203336],"3558":[4202516,4203336],"3562":[4203406,4206062],"3563":[4203406,4206062],"3564":[4206159,4210137],"3565":[4206159,4210137],"3566":[4206159,4210137],"3567":[4210142,4210738],"3568":[4211291,4214498],"3569":[4211291,4214498],"3570":[4211291,4214498],"3571":[4214503,4217816],"3572":[4214503,4217816],"3573":[4214503,4217816],"3574":[4214503,4217816],"3575":[4214503,4217816],"3576":[4214503,4217816],"3577":[4214503,4217816],"3578":[4214503,4217816],"3579":[4214503,4217816],"3580":[4214503,4217816],"3583":[4217821,4219182],"3584":[4217821,4219182],"3585":[4219189,4220436],"3586":[4220441,4225171],"3587":[4220441,4225171],"3588":[4220441,4225171],"3589":[4220441,4225171],"3597":[4225176,4230545],"3598":[4225176,4230545],"3599":[4225176,4230545],"3600":[4230550,4231827],"3601":[4230550,4231827],"3602":[4230550,4231827],"3603":[4230550,4231827],"3604":[4230550,4231827],"3608":[4231976,4236350],"3609":[4231976,4236350],"3610":[4231976,4236350],"3611":[4231976,4236350],"3612":[4231976,4236350],"3613":[4236424,4245027],"3614":[4236424,4245027],"3621":[4250210,4257251],"3622":[4250210,4257251],"3623":[4250210,4257251],"3624":[4250210,4257251],"3625":[4250210,4257251],"3629":[4262964,4265743],"3630":[4262964,4265743],"3633":[4267168,4269208],"3634":[4267168,4269208],"3635":[4269274,4270192],"3650":[4279337,4280718],"3651":[4279337,4280718],"3652":[4286919,4296286],"3653":[4286919,4296286],"3654":[4286919,4296286],"3655":[4286919,4296286],"3656":[4286919,4296286],"3657":[4286919,4296286],"3658":[4286919,4296286],"3659":[4286919,4296286],"3660":[4286919,4296286],"3661":[4286919,4296286],"3662":[4286919,4296286],"3663":[4286919,4296286],"3664":[4286919,4296286],"3665":[4286919,4296286],"3666":[4286919,4296286],"3667":[4286919,4296286],"3668":[4286919,4296286],"3669":[4286919,4296286],"3670":[4286919,4296286],"3671":[4286919,4296286],"3672":[4286919,4296286],"3673":[4296332,4303965],"3674":[4296332,4303965],"3675":[4296332,4303965],"3676":[4304071,4308798],"3677":[4304071,4308798],"3678":[4308803,4315389],"3679":[4308803,4315389],"3680":[4308803,4315389],"3682":[4316713,4317480],"3683":[4316713,4317480],"3684":[4317485,4318596],"3685":[4317485,4318596],"3686":[4317485,4318596],"3687":[4317485,4318596],"3688":[4317485,4318596],"3689":[4317485,4318596],"3690":[4318601,4319374],"3721":[4357177,4358138],"3722":[4361073,4361930],"3723":[4361935,4362257],"3724":[4361935,4362257],"3746":[4388498,4391653],"3747":[4388498,4391653],"3748":[4388498,4391653],"3749":[4388498,4391653],"3750":[4388498,4391653],"3751":[4388498,4391653],"3757":[4391780,4393536],"3758":[4393541,4394210],"3759":[4393541,4394210],"3760":[4393541,4394210],"3764":[4395441,4398340],"3765":[4395441,4398340],"3766":[4398345,4400412],"3767":[4398345,4400412],"3768":[4398345,4400412],"3769":[4398345,4400412],"3773":[4404162,4411327],"3774":[4404162,4411327],"3775":[4404162,4411327],"4332":[4404162,4411327],"4333":[4404162,4411327],"4334":[4404162,4411327],"3776":[4411558,4426762],"3777":[4411558,4426762],"3778":[4411558,4426762],"3779":[4411558,4426762],"3780":[4411558,4426762],"3781":[4411558,4426762],"3782":[4411558,4426762],"3783":[4411558,4426762],"3784":[4411558,4426762],"3785":[4411558,4426762],"3786":[4411558,4426762],"3790":[4428634,4429276],"3799":[4432578,4434201],"3800":[4432578,4434201],"3801":[4435499,4437254],"3802":[4435499,4437254],"3803":[4435499,4437254],"3804":[4435499,4437254],"3805":[4435499,4437254],"3830":[4457289,4462502],"3831":[4457289,4462502],"3832":[4457289,4462502],"3833":[4457289,4462502],"3834":[4457289,4462502],"3835":[4457289,4462502],"3837":[4462575,4468273],"3838":[4462575,4468273],"3839":[4462575,4468273],"3853":[4469171,4474458],"3854":[4469171,4474458],"3855":[4469171,4474458],"3856":[4469171,4474458],"3857":[4469171,4474458],"3858":[4474463,4474961],"3859":[4474463,4474961],"3860":[4475015,4477861],"3861":[4475015,4477861],"3862":[4477975,4479362],"3863":[4477975,4479362],"3865":[4477975,4479362],"3866":[4477975,4479362],"3867":[4477975,4479362],"3868":[4477975,4479362],"3869":[4477975,4479362],"3870":[4477975,4479362],"3875":[4477975,4479362],"3864":[4479369,4480964],"3873":[4482886,4488656],"3892":[4495136,4499116],"3935":[4517877,4520360],"3936":[4517877,4520360],"3937":[4517877,4520360],"3938":[4517877,4520360],"3939":[4517877,4520360],"3940":[4517877,4520360],"3941":[4517877,4520360],"3942":[4517877,4520360],"3943":[4517877,4520360],"3944":[4517877,4520360],"3951":[4517877,4520360],"3952":[4517877,4520360],"3953":[4517877,4520360],"3954":[4517877,4520360],"3957":[4520365,4520805],"3958":[4520365,4520805],"3959":[4520365,4520805],"3960":[4520365,4520805],"3961":[4520365,4520805],"3968":[4530413,4533804],"3969":[4530413,4533804],"3970":[4530413,4533804],"3971":[4530413,4533804],"3972":[4530413,4533804],"3984":[4544637,4545954],"3985":[4544637,4545954],"3986":[4544637,4545954],"3987":[4546071,4549819],"3988":[4546071,4549819],"3989":[4546071,4549819],"3990":[4546071,4549819],"3991":[4546071,4549819],"3992":[4546071,4549819],"3993":[4549952,4553036],"3994":[4549952,4553036],"3995":[4549952,4553036],"3996":[4549952,4553036],"4002":[4553179,4555795],"4003":[4553179,4555795],"4020":[4575471,4576370],"4021":[4576375,4581339],"4022":[4576375,4581339],"4038":[4582348,4582921],"4039":[4582348,4582921],"4040":[4582348,4582921],"5750":[4582348,4582921],"4043":[4582974,4587042],"4044":[4587049,4589925],"4045":[4587049,4589925],"4054":[4600740,4603121],"4055":[4600740,4603121],"4056":[4600740,4603121],"4057":[4600740,4603121],"4064":[4600740,4603121],"4065":[4600740,4603121],"4061":[4605628,4607882],"4062":[4605628,4607882],"4063":[4605628,4607882],"4066":[4607887,4608367],"4067":[4607887,4608367],"4068":[4607887,4608367],"4069":[4607887,4608367],"4070":[4607887,4608367],"4108":[4642502,4647026],"4109":[4642502,4647026],"4110":[4647033,4647714],"4111":[4647033,4647714],"4112":[4647033,4647714],"4113":[4647815,4649388],"4122":[4655515,4658109],"4123":[4655515,4658109],"4124":[4655515,4658109],"4125":[4658176,4658280],"4130":[4663819,4666057],"4131":[4663819,4666057],"4132":[4666136,4668384],"4133":[4666136,4668384],"4134":[4666136,4668384],"4135":[4666136,4668384],"4137":[4668389,4668912],"4138":[4668389,4668912],"4140":[4671533,4673944],"4141":[4673951,4678903],"4142":[4673951,4678903],"4143":[4673951,4678903],"4144":[4673951,4678903],"4145":[4678910,4681233],"4146":[4678910,4681233],"4147":[4678910,4681233],"4148":[4678910,4681233],"4149":[4678910,4681233],"4157":[4687399,4690115],"4158":[4687399,4690115],"4159":[4687399,4690115],"4160":[4687399,4690115],"4161":[4687399,4690115],"4162":[4687399,4690115],"4163":[4690263,4691335],"4164":[4690263,4691335],"4165":[4690263,4691335],"4166":[4690263,4691335],"4170":[4691536,4692235],"4171":[4691536,4692235],"4172":[4691536,4692235],"4173":[4691536,4692235],"4174":[4691536,4692235],"4175":[4691536,4692235],"4176":[4691536,4692235],"4177":[4692319,4696172],"4178":[4692319,4696172],"4179":[4692319,4696172],"4180":[4692319,4696172],"4181":[4692319,4696172],"4182":[4692319,4696172],"4183":[4692319,4696172],"4184":[4692319,4696172],"4185":[4692319,4696172],"4186":[4692319,4696172],"4188":[4696457,4700811],"4189":[4696457,4700811],"4190":[4696457,4700811],"4191":[4696457,4700811],"4192":[4696457,4700811],"4193":[4696457,4700811],"4194":[4696457,4700811],"4195":[4696457,4700811],"4196":[4696457,4700811],"4197":[4696457,4700811],"4198":[4696457,4700811],"4199":[4696457,4700811],"4200":[4696457,4700811],"4201":[4696457,4700811],"4204":[4701929,4718119],"4205":[4701929,4718119],"4206":[4701929,4718119],"4207":[4701929,4718119],"4208":[4701929,4718119],"4219":[4719816,4721884],"4223":[4721973,4723917],"4227":[4726569,4726910],"4228":[4726569,4726910],"4232":[4729195,4747523],"4233":[4729195,4747523],"4234":[4729195,4747523],"4245":[4752646,4757626],"4246":[4752646,4757626],"4253":[4759250,4760238],"4254":[4760354,4762097],"4255":[4760354,4762097],"4256":[4760354,4762097],"4257":[4760354,4762097],"4258":[4760354,4762097],"4259":[4760354,4762097],"4260":[4762102,4764615],"4261":[4762102,4764615],"4263":[4766183,4773291],"4264":[4766183,4773291],"4265":[4766183,4773291],"4266":[4766183,4773291],"4267":[4766183,4773291],"4268":[4766183,4773291],"4269":[4766183,4773291],"4270":[4766183,4773291],"4283":[4774718,4778267],"4284":[4774718,4778267],"4285":[4778341,4790271],"4286":[4778341,4790271],"4287":[4778341,4790271],"4288":[4778341,4790271],"4289":[4778341,4790271],"4290":[4778341,4790271],"4291":[4790422,4792178],"4298":[4795161,4798216],"4299":[4795161,4798216],"4300":[4795161,4798216],"4301":[4798223,4800396],"4302":[4798223,4800396],"4303":[4798223,4800396],"4304":[4798223,4800396],"4305":[4798223,4800396],"4306":[4800401,4801551],"4307":[4800401,4801551],"4308":[4800401,4801551],"4309":[4800401,4801551],"4310":[4800401,4801551],"4313":[4802671,4806021],"4314":[4802671,4806021],"4315":[4802671,4806021],"4316":[4806026,4806489],"4317":[4806494,4807520],"4320":[4807934,4808884],"4321":[4807934,4808884],"4324":[4809526,4811536],"4342":[4818127,4839124],"4343":[4818127,4839124],"4344":[4818127,4839124],"4345":[4818127,4839124],"4346":[4818127,4839124],"4347":[4818127,4839124],"4348":[4818127,4839124],"4349":[4818127,4839124],"4379":[4861606,4862588],"4380":[4861606,4862588],"4381":[4862746,4863384],"4382":[4862746,4863384],"4387":[4872558,4878898],"4388":[4872558,4878898],"4389":[4879044,4887284],"4390":[4879044,4887284],"4391":[4879044,4887284],"4392":[4879044,4887284],"4393":[4887291,4887849],"4394":[4887291,4887849],"4395":[4887291,4887849],"4396":[4887291,4887849],"4404":[4896718,4897327],"4405":[4896718,4897327],"4408":[4897332,4899477],"4409":[4897332,4899477],"4410":[4900510,4902533],"4411":[4900510,4902533],"4412":[4900510,4902533],"4414":[4902573,4909023],"4415":[4902573,4909023],"4416":[4902573,4909023],"4417":[4902573,4909023],"4418":[4909028,4919938],"4419":[4909028,4919938],"4420":[4909028,4919938],"4421":[4909028,4919938],"4422":[4909028,4919938],"4423":[4909028,4919938],"4427":[4919945,4921090],"4428":[4921095,4924913],"4429":[4921095,4924913],"4430":[4921095,4924913],"4431":[4924920,4937332],"4432":[4924920,4937332],"4433":[4937339,4939324],"4434":[4937339,4939324],"4445":[4946944,4952647],"4446":[4946944,4952647],"4447":[4946944,4952647],"4452":[4953354,4955129],"4453":[4953354,4955129],"4454":[4953354,4955129],"4455":[4953354,4955129],"4456":[4953354,4955129],"4457":[4955136,4967669],"4458":[4955136,4967669],"4459":[4955136,4967669],"4460":[4967726,4971187],"4470":[4979940,4983206],"4471":[4979940,4983206],"4472":[4983272,4984904],"4473":[4984985,4991350],"4474":[4984985,4991350],"4475":[4984985,4991350],"4476":[4984985,4991350],"4477":[4991390,4997491],"4478":[4991390,4997491],"4479":[4991390,4997491],"4480":[4991390,4997491],"4487":[5004990,5007659],"4488":[5004990,5007659],"4489":[5004990,5007659],"4490":[5007734,5008585],"4491":[5007734,5008585],"4492":[5008679,5010057],"4493":[5008679,5010057],"4498":[5017850,5030307],"4499":[5017850,5030307],"4500":[5017850,5030307],"4501":[5017850,5030307],"4502":[5017850,5030307],"4503":[5017850,5030307],"4509":[5031470,5032939],"4516":[5039908,5041633],"4518":[5043392,5047400],"4519":[5047618,5050385],"4520":[5047618,5050385],"4525":[5058156,5058251],"4528":[5058529,5061313],"4533":[5061359,5061507],"4534":[5061359,5061507],"4535":[5061359,5061507],"4542":[5064781,5068828],"4543":[5064781,5068828],"4544":[5064781,5068828],"4545":[5064781,5068828],"4552":[5073196,5074599],"4553":[5073196,5074599],"4554":[5073196,5074599],"4555":[5074678,5078168],"4558":[5080947,5085000],"4559":[5080947,5085000],"4560":[5080947,5085000],"4561":[5080947,5085000],"4562":[5080947,5085000],"4566":[5085072,5097182],"4567":[5085072,5097182],"4568":[5085072,5097182],"4569":[5097187,5101943],"4570":[5101950,5105637],"4571":[5101950,5105637],"4572":[5105642,5109498],"4573":[5109589,5111987],"4574":[5112038,5113186],"4575":[5113193,5128344],"4576":[5113193,5128344],"4577":[5113193,5128344],"4578":[5113193,5128344],"4580":[5128351,5134505],"4581":[5128351,5134505],"4582":[5128351,5134505],"4583":[5134510,5138998],"4584":[5134510,5138998],"4586":[5139092,5142027],"4587":[5139092,5142027],"4588":[5142145,5147203],"4589":[5147298,5152636],"4590":[5147298,5152636],"4591":[5152718,5153616],"4596":[5155210,5159949],"4597":[5155210,5159949],"4598":[5159954,5164461],"4599":[5159954,5164461],"4600":[5159954,5164461],"4601":[5159954,5164461],"4603":[5168147,5173677],"4604":[5168147,5173677],"4605":[5173780,5176694],"4606":[5173780,5176694],"4607":[5177188,5197491],"4608":[5177188,5197491],"4612":[5199681,5210019],"4613":[5199681,5210019],"4614":[5199681,5210019],"4615":[5210024,5221072],"4616":[5210024,5221072],"4617":[5210024,5221072],"4618":[5210024,5221072],"4621":[5224985,5229119],"4622":[5229168,5244010],"4623":[5229168,5244010],"4624":[5229168,5244010],"4627":[5244015,5245768],"4628":[5244015,5245768],"4629":[5245980,5256021],"4630":[5245980,5256021],"4631":[5245980,5256021],"4632":[5256028,5265403],"4640":[5267998,5271452],"4641":[5271492,5274114],"4642":[5274121,5276133],"4643":[5274121,5276133],"4644":[5274121,5276133],"4646":[5276140,5276984],"4647":[5276140,5276984],"4648":[5277121,5277448],"4649":[5277595,5283613],"4650":[5277595,5283613],"4651":[5277595,5283613],"4652":[5277595,5283613],"4653":[5283620,5287157],"4659":[5287164,5289759],"4660":[5287164,5289759],"4661":[5289764,5290203],"4662":[5290295,5291721],"4663":[5290295,5291721],"4670":[5313668,5314209],"4671":[5313668,5314209],"4672":[5314214,5314386],"4677":[5314457,5316411],"4678":[5316418,5334673],"4682":[5337204,5337653],"4683":[5337658,5339150],"4684":[5339309,5346443],"4685":[5339309,5346443],"4686":[5339309,5346443],"4687":[5339309,5346443],"4688":[5339309,5346443],"4689":[5339309,5346443],"4690":[5339309,5346443],"4691":[5339309,5346443],"4699":[5350038,5351153],"4700":[5351312,5352872],"4705":[5356347,5359658],"4706":[5356347,5359658],"4707":[5356347,5359658],"4708":[5356347,5359658],"4709":[5356347,5359658],"4710":[5356347,5359658],"4711":[5359665,5360900],"4712":[5359665,5360900],"4719":[5368879,5369888],"4720":[5369895,5372540],"4721":[5372730,5375862],"4722":[5375867,5376965],"4723":[5375867,5376965],"4733":[5379009,5380135],"4738":[5383853,5388642],"4739":[5383853,5388642],"4740":[5383853,5388642],"4741":[5383853,5388642],"4742":[5383853,5388642],"4743":[5388647,5389015],"4744":[5388647,5389015],"4745":[5388647,5389015],"4749":[5389915,5390348],"4750":[5389915,5390348],"4751":[5389915,5390348],"4752":[5389915,5390348],"4753":[5389915,5390348],"4754":[5390357,5391643],"4755":[5391650,5397179],"4756":[5391650,5397179],"4757":[5391650,5397179],"4773":[5399699,5402359],"4774":[5399699,5402359],"4775":[5402368,5403227],"4776":[5403236,5407500],"4777":[5403236,5407500],"4778":[5403236,5407500],"4784":[5407999,5410373],"4785":[5407999,5410373],"4786":[5410378,5412339],"4787":[5410378,5412339],"4788":[5410378,5412339],"4789":[5410378,5412339],"4793":[5412346,5412577],"4794":[5412346,5412577],"4795":[5412346,5412577],"4796":[5412664,5413748],"4797":[5412664,5413748],"4798":[5412664,5413748],"4799":[5413850,5414219],"4800":[5414383,5416189],"4801":[5414383,5416189],"4802":[5414383,5416189],"4803":[5414383,5416189],"4804":[5416268,5417951],"4805":[5416268,5417951],"4806":[5416268,5417951],"4807":[5418126,5418231],"4808":[5418126,5418231],"4809":[5418126,5418231],"4810":[5418126,5418231],"4811":[5418126,5418231],"4812":[5418126,5418231],"4813":[5418126,5418231],"4814":[5418126,5418231],"4817":[5418929,5422047],"4818":[5418929,5422047],"4825":[5422603,5424616],"4831":[5426429,5427840],"4832":[5427847,5428954],"4833":[5427847,5428954],"4834":[5429010,5430931],"4835":[5429010,5430931],"4836":[5431029,5431791],"4837":[5431997,5433213],"4838":[5431997,5433213],"4843":[5436255,5438912],"4844":[5436255,5438912],"4845":[5439004,5440223],"4846":[5439004,5440223],"4847":[5440228,5440443],"4848":[5440228,5440443],"4849":[5440448,5440901],"4850":[5440448,5440901],"4851":[5440448,5440901],"4852":[5440448,5440901],"4853":[5440448,5440901],"4859":[5442728,5448937],"4860":[5442728,5448937],"4861":[5442728,5448937],"4862":[5442728,5448937],"4863":[5442728,5448937],"4864":[5442728,5448937],"4865":[5442728,5448937],"4866":[5442728,5448937],"4867":[5449017,5451248],"4868":[5449017,5451248],"4869":[5451253,5452321],"4870":[5451253,5452321],"4873":[5452869,5454324],"4876":[5454329,5454798],"4879":[5454916,5456045],"4880":[5456248,5457752],"4881":[5456248,5457752],"4882":[5456248,5457752],"4883":[5457757,5458351],"4884":[5457757,5458351],"4885":[5458489,5466735],"4886":[5466794,5468605],"4887":[5466794,5468605],"4888":[5466794,5468605],"4889":[5468610,5469828],"4890":[5468610,5469828],"4891":[5468610,5469828],"4892":[5469933,5471103],"4893":[5469933,5471103],"4894":[5469933,5471103],"4895":[5471162,5473508],"4896":[5471162,5473508],"4897":[5473603,5474304],"4898":[5473603,5474304],"4899":[5474446,5475390],"4900":[5474446,5475390],"4901":[5475395,5475948],"4902":[5475955,5476536],"4903":[5475955,5476536],"4904":[5476543,5478503],"4907":[5476543,5478503],"4908":[5478643,5479478],"4909":[5478643,5479478],"4910":[5478643,5479478],"4911":[5479555,5481407],"4912":[5479555,5481407],"4914":[5481775,5482344],"4915":[5482349,5485805],"4918":[5488280,5489721],"4919":[5489836,5490792],"4920":[5489836,5490792],"4921":[5489836,5490792],"4922":[5489836,5490792],"4923":[5490880,5492197],"4924":[5490880,5492197],"4925":[5492288,5496734],"4926":[5492288,5496734],"4929":[5501241,5501362],"4931":[5501941,5503373],"4932":[5503462,5504135],"4933":[5503462,5504135],"4938":[5510721,5512245],"4939":[5510721,5512245],"4941":[5513129,5516358],"4942":[5513129,5516358],"4943":[5513129,5516358],"4946":[5516455,5517364],"4947":[5517369,5517781],"4948":[5517369,5517781],"4949":[5517786,5518413],"4950":[5518584,5520959],"4959":[5521672,5523947],"4960":[5521672,5523947],"4961":[5524095,5524843],"4972":[5527601,5541063],"4973":[5527601,5541063],"4974":[5527601,5541063],"4975":[5527601,5541063],"4976":[5527601,5541063],"4977":[5527601,5541063],"4978":[5527601,5541063],"4979":[5527601,5541063],"4980":[5527601,5541063],"4981":[5527601,5541063],"4982":[5527601,5541063],"4983":[5541068,5543379],"4984":[5541068,5543379],"4985":[5543386,5544372],"4986":[5543386,5544372],"4987":[5543386,5544372],"4988":[5544486,5545673],"4989":[5544486,5545673],"4990":[5544486,5545673],"4991":[5544486,5545673],"4992":[5545678,5545782],"4993":[5545678,5545782],"4994":[5545787,5546018],"4995":[5545787,5546018],"4996":[5545787,5546018],"4997":[5545787,5546018],"5039":[5571932,5572420],"5040":[5572425,5572964],"5043":[5572969,5573671],"5044":[5572969,5573671],"5045":[5573719,5574797],"5046":[5573719,5574797],"5047":[5573719,5574797],"5048":[5574845,5575679],"5049":[5574845,5575679],"5050":[5575820,5577899],"5051":[5575820,5577899],"5052":[5575820,5577899],"5053":[5575820,5577899],"5054":[5575820,5577899],"5055":[5577997,5579365],"5056":[5577997,5579365],"5061":[5580074,5581175],"5062":[5580074,5581175],"5064":[5581910,5587805],"5065":[5581910,5587805],"5066":[5581910,5587805],"5067":[5581910,5587805],"5068":[5581910,5587805],"5069":[5587810,5592087],"5070":[5587810,5592087],"5071":[5587810,5592087],"5072":[5587810,5592087],"5073":[5587810,5592087],"5074":[5587810,5592087],"5075":[5587810,5592087],"5076":[5587810,5592087],"5077":[5587810,5592087],"5078":[5587810,5592087],"5079":[5592092,5593745],"5080":[5592092,5593745],"5081":[5592092,5593745],"5082":[5593796,5597214],"5083":[5597219,5597834],"5084":[5597839,5599655],"5085":[5597839,5599655],"5086":[5597839,5599655],"5087":[5599785,5604214],"5088":[5599785,5604214],"5089":[5599785,5604214],"5090":[5599785,5604214],"5091":[5604219,5606607],"5092":[5606732,5622180],"5093":[5606732,5622180],"5094":[5606732,5622180],"5095":[5606732,5622180],"5096":[5606732,5622180],"5097":[5622371,5623744],"5098":[5622371,5623744],"5099":[5622371,5623744],"5108":[5629394,5631384],"5109":[5631391,5631992],"5124":[5646656,5649571],"5125":[5646656,5649571],"5126":[5646656,5649571],"5127":[5649784,5659257],"5128":[5649784,5659257],"5129":[5649784,5659257],"5130":[5649784,5659257],"5140":[5664808,5666146],"5141":[5666249,5667102],"5142":[5667226,5668351],"5143":[5667226,5668351],"5144":[5667226,5668351],"5145":[5668440,5668978],"5146":[5668440,5668978],"5147":[5668440,5668978],"5148":[5668440,5668978],"5162":[5671208,5671328],"5163":[5671208,5671328],"5182":[5676142,5682209],"5183":[5676142,5682209],"5184":[5676142,5682209],"5185":[5676142,5682209],"5226":[5685947,5688787],"5227":[5685947,5688787],"5228":[5685947,5688787],"5229":[5685947,5688787],"5230":[5685947,5688787],"5231":[5688792,5690088],"5232":[5688792,5690088],"5236":[5692617,5695524],"5242":[5700420,5703989],"5243":[5700420,5703989],"5246":[5703994,5707334],"5247":[5703994,5707334],"5248":[5703994,5707334],"5249":[5703994,5707334],"5250":[5703994,5707334],"5251":[5703994,5707334],"5252":[5703994,5707334],"5253":[5707341,5708017],"5254":[5707341,5708017],"5255":[5708022,5708909],"5256":[5708022,5708909],"5257":[5708914,5709752],"5259":[5709960,5716599],"5260":[5709960,5716599],"5261":[5709960,5716599],"5264":[5717246,5717373],"5268":[5718166,5719498],"5269":[5719503,5722708],"5270":[5719503,5722708],"5274":[5722759,5723045],"5275":[5722759,5723045],"5276":[5722759,5723045],"5286":[5731163,5732177],"5287":[5731163,5732177],"5288":[5731163,5732177],"5300":[5740309,5745310],"5301":[5740309,5745310],"5302":[5740309,5745310],"5303":[5740309,5745310],"5304":[5740309,5745310],"5305":[5740309,5745310],"5306":[5745317,5745607],"5307":[5745612,5746133],"5308":[5745612,5746133],"5313":[5750338,5765553],"5314":[5750338,5765553],"5315":[5765558,5772768],"5316":[5772775,5777259],"5317":[5772775,5777259],"5318":[5772775,5777259],"5319":[5772775,5777259],"5320":[5772775,5777259],"5321":[5772775,5777259],"5322":[5772775,5777259],"5323":[5772775,5777259],"5324":[5772775,5777259],"5330":[5783704,5784409],"5331":[5784490,5786290],"5332":[5784490,5786290],"5338":[5790732,5790898],"5339":[5790732,5790898],"5340":[5790732,5790898],"5342":[5792984,5795074],"5343":[5792984,5795074],"5344":[5792984,5795074],"5345":[5792984,5795074],"5346":[5792984,5795074],"5347":[5792984,5795074],"5348":[5792984,5795074],"5350":[5796297,5796504],"5351":[5796297,5796504],"5352":[5796509,5800845],"5353":[5796509,5800845],"5354":[5796509,5800845],"5355":[5796509,5800845],"5356":[5800997,5805963],"5357":[5800997,5805963],"5358":[5800997,5805963],"5359":[5806031,5809147],"5360":[5806031,5809147],"5361":[5806031,5809147],"5362":[5809152,5813390],"5363":[5809152,5813390],"5364":[5813395,5814661],"5365":[5814666,5826625],"5366":[5814666,5826625],"5367":[5826781,5826928],"5375":[5827483,5827671],"5376":[5827483,5827671],"5380":[5830260,5831624],"5381":[5830260,5831624],"5382":[5830260,5831624],"5383":[5830260,5831624],"5385":[5831822,5840173],"5386":[5831822,5840173],"5387":[5831822,5840173],"5394":[5851090,5854794],"5395":[5851090,5854794],"5396":[5851090,5854794],"5397":[5851090,5854794],"5398":[5851090,5854794],"5399":[5851090,5854794],"5400":[5851090,5854794],"5401":[5854799,5860683],"5402":[5854799,5860683],"5403":[5854799,5860683],"5404":[5854799,5860683],"5405":[5854799,5860683],"5406":[5854799,5860683],"5407":[5854799,5860683],"5408":[5854799,5860683],"5409":[5860688,5881050],"5410":[5860688,5881050],"5411":[5860688,5881050],"5412":[5860688,5881050],"5413":[5860688,5881050],"5414":[5860688,5881050],"5415":[5860688,5881050],"5416":[5860688,5881050],"5417":[5860688,5881050],"5418":[5860688,5881050],"5427":[5881057,5882119],"5428":[5881057,5882119],"5440":[5888210,5888882],"5441":[5888210,5888882],"5442":[5889574,5890032],"5443":[5889574,5890032],"5444":[5889574,5890032],"5445":[5890037,5891092],"5446":[5891097,5891529],"5447":[5891097,5891529],"5448":[5891097,5891529],"5449":[5891588,5892774],"5450":[5891588,5892774],"5451":[5891588,5892774],"5452":[5892873,5894927],"5453":[5895057,5895256],"5454":[5895057,5895256],"5455":[5895057,5895256],"5456":[5895057,5895256],"5457":[5895057,5895256],"5458":[5895057,5895256],"5459":[5895057,5895256],"5460":[5895057,5895256],"5461":[5895057,5895256],"5465":[5898133,5898914],"5466":[5898133,5898914],"5467":[5898133,5898914],"5468":[5898133,5898914],"5469":[5898133,5898914],"5472":[5899944,5901381],"5473":[5901386,5901930],"5474":[5901386,5901930],"5475":[5901386,5901930],"5476":[5901386,5901930],"5477":[5901386,5901930],"5478":[5901935,5905720],"5479":[5901935,5905720],"5480":[5901935,5905720],"5481":[5901935,5905720],"5482":[5901935,5905720],"5486":[5907653,5908488],"5487":[5907653,5908488],"5488":[5907653,5908488],"5494":[5911456,5912038],"5495":[5912213,5912567],"5496":[5912213,5912567],"5497":[5912572,5916593],"5498":[5912572,5916593],"5499":[5916824,5918865],"5500":[5916824,5918865],"5501":[5916824,5918865],"5502":[5916824,5918865],"5503":[5916824,5918865],"5504":[5918872,5921260],"5505":[5918872,5921260],"5508":[5921786,5922044],"5509":[5921786,5922044],"5513":[5928852,5931498],"5514":[5931505,5934659],"5515":[5931505,5934659],"5516":[5931505,5934659],"5517":[5931505,5934659],"5518":[5931505,5934659],"5520":[5934664,5939437],"5523":[5934664,5939437],"5524":[5934664,5939437],"5525":[5934664,5939437],"5526":[5934664,5939437],"5527":[5934664,5939437],"5528":[5934664,5939437],"5529":[5934664,5939437],"5530":[5934664,5939437],"5531":[5934664,5939437],"5532":[5934664,5939437],"5533":[5934664,5939437],"5534":[5934664,5939437],"5549":[5944817,5946724],"5552":[5946972,5947157],"5553":[5947164,5950295],"5559":[5957322,5958726],"5560":[5957322,5958726],"5561":[5957322,5958726],"5562":[5957322,5958726],"5565":[5960048,5960421],"5566":[5960048,5960421],"5567":[5960048,5960421],"5573":[5965464,5970551],"5574":[5965464,5970551],"5575":[5965464,5970551],"5576":[5965464,5970551],"5578":[5970556,5971902],"5579":[5970556,5971902],"5580":[5970556,5971902],"5581":[5970556,5971902],"5583":[5973500,5975147],"5587":[5980104,5980935],"5598":[5982582,5983271],"5599":[5983377,5983548],"5600":[5983377,5983548],"5610":[5987600,5991287],"5611":[5987600,5991287],"5615":[5997708,5998494],"5616":[5998499,6000672],"5617":[5998499,6000672],"5618":[5998499,6000672],"5621":[6000677,6002050],"5624":[6004842,6005256],"5625":[6004842,6005256],"5626":[6005344,6011043],"5627":[6005344,6011043],"5628":[6005344,6011043],"5629":[6005344,6011043],"5630":[6005344,6011043],"5631":[6005344,6011043],"5632":[6005344,6011043],"5634":[6011146,6012224],"5635":[6011146,6012224],"5636":[6011146,6012224],"5638":[6012302,6014854],"5639":[6012302,6014854],"5640":[6012302,6014854],"5641":[6014861,6015372],"5642":[6015381,6015986],"5643":[6015381,6015986],"5644":[6016048,6017428],"5645":[6016048,6017428],"5647":[6021345,6024140],"5650":[6024263,6024981],"5651":[6024263,6024981],"5652":[6025141,6025350],"5653":[6025141,6025350],"5663":[6032979,6035099],"5664":[6032979,6035099],"5665":[6032979,6035099],"5666":[6035213,6036555],"5667":[6035213,6036555],"5668":[6036662,6040103],"5671":[6036662,6040103],"5672":[6036662,6040103],"5673":[6040248,6042576],"5677":[6045319,6046433],"5681":[6050279,6054691],"5682":[6050279,6054691],"5683":[6054851,6055173],"5684":[6054851,6055173],"5685":[6054851,6055173],"5686":[6054851,6055173],"5687":[6054851,6055173],"5689":[6056769,6057840],"5692":[6061567,6067050],"5693":[6061567,6067050],"5699":[6068656,6073111],"5700":[6073118,6073920],"5703":[6084723,6096579],"5704":[6084723,6096579],"5714":[6100828,6104260],"5715":[6100828,6104260],"5716":[6100828,6104260],"5723":[6104945,6105365],"5724":[6104945,6105365],"5725":[6105372,6106305],"5733":[6106616,6109621],"5734":[6106616,6109621],"5735":[6106616,6109621],"5736":[6106616,6109621],"5741":[6111190,6115780],"5745":[6115785,6127394],"5746":[6115785,6127394],"5747":[6115785,6127394],"5761":[6127403,6128467],"5763":[6128474,6131241],"5766":[6131248,6131721],"5767":[6131248,6131721],"5768":[6131248,6131721],"5769":[6131728,6132363],"5770":[6132370,6133594],"5771":[6132370,6133594],"5772":[6133743,6140513],"5773":[6133743,6140513],"5774":[6133743,6140513],"5775":[6133743,6140513],"5776":[6133743,6140513],"5777":[6133743,6140513],"5778":[6133743,6140513],"5779":[6133743,6140513],"5780":[6133743,6140513],"5781":[6133743,6140513],"5782":[6133743,6140513],"5783":[6133743,6140513],"5784":[6140520,6149836],"5785":[6140520,6149836],"5786":[6140520,6149836],"5787":[6140520,6149836],"5795":[6155638,6159694],"5796":[6155638,6159694],"5797":[6155638,6159694],"5804":[6163266,6163425],"5805":[6163266,6163425],"5806":[6163266,6163425],"5807":[6163266,6163425],"5808":[6163266,6163425],"5809":[6163266,6163425],"5816":[6168417,6171163],"5817":[6168417,6171163],"5818":[6168417,6171163],"5819":[6171170,6172312],"5820":[6171170,6172312],"5821":[6172319,6173565],"5822":[6173639,6176358],"5825":[6176462,6182835],"5828":[6176462,6182835],"5829":[6176462,6182835],"5830":[6176462,6182835],"5831":[6176462,6182835],"5832":[6176462,6182835],"5833":[6176462,6182835],"5834":[6176462,6182835],"5837":[6182842,6183036],"5839":[6183043,6184322],"5840":[6183043,6184322],"5841":[6183043,6184322],"5842":[6184392,6184578],"5843":[6184392,6184578],"5846":[6184583,6187578],"5847":[6184583,6187578],"5848":[6184583,6187578],"5849":[6187681,6189476],"5850":[6187681,6189476],"5851":[6187681,6189476],"5855":[6189534,6191262],"5856":[6189534,6191262],"5857":[6189534,6191262],"5858":[6189534,6191262],"5859":[6191394,6192993],"5860":[6193000,6193814],"5861":[6193000,6193814],"5862":[6193972,6196419],"5863":[6193972,6196419],"5864":[6193972,6196419],"5865":[6193972,6196419],"5866":[6193972,6196419],"5867":[6196529,6196756],"5868":[6196529,6196756],"5869":[6196529,6196756],"5870":[6196529,6196756],"5871":[6196529,6196756],"5874":[6198596,6202853],"5875":[6198596,6202853],"5876":[6198596,6202853],"5877":[6198596,6202853],"5880":[6202978,6203858],"5881":[6204031,6205252],"5882":[6204031,6205252],"5883":[6205261,6206684],"5884":[6206691,6208214],"5888":[6210564,6211244],"5889":[6210564,6211244],"5890":[6210564,6211244],"5891":[6210564,6211244],"5892":[6210564,6211244],"5894":[6211251,6211353],"5896":[6214680,6215610],"5897":[6215659,6222766],"5898":[6215659,6222766],"5899":[6215659,6222766],"5900":[6215659,6222766],"5901":[6215659,6222766],"5902":[6215659,6222766],"5903":[6215659,6222766],"5919":[6228863,6229175],"5920":[6228863,6229175],"5923":[6231244,6235504],"5924":[6231244,6235504],"5925":[6231244,6235504],"5926":[6231244,6235504],"5927":[6231244,6235504],"5928":[6235513,6240225],"5929":[6235513,6240225],"5930":[6235513,6240225],"5931":[6235513,6240225],"5932":[6240232,6240667],"5934":[6240676,6244677],"5936":[6246809,6248826],"5937":[6248833,6250309],"5938":[6250484,6250928],"5939":[6250935,6251837],"5940":[6251993,6255161],"5941":[6256100,6258539],"5942":[6256100,6258539],"5943":[6256100,6258539],"5944":[6256100,6258539],"5954":[6273361,6275511],"5965":[6278536,6279236],"5969":[6282732,6283397],"5970":[6282732,6283397],"5993":[6297961,6298281],"5994":[6297961,6298281],"6018":[6307102,6307892],"6019":[6307102,6307892],"6020":[6307899,6309508],"6021":[6307899,6309508],"6023":[6309515,6310224],"6024":[6309515,6310224],"6026":[6311742,6313658],"6028":[6313667,6313958],"6029":[6313667,6313958],"6032":[6314047,6314830],"6033":[6314837,6316282],"6034":[6314837,6316282],"6035":[6316382,6317279],"6043":[6320762,6320967],"6044":[6320974,6322674],"6045":[6322892,6324006],"6046":[6322892,6324006],"6047":[6322892,6324006],"6048":[6322892,6324006],"6049":[6322892,6324006],"6050":[6324011,6325408],"6051":[6324011,6325408],"6053":[6326818,6327921],"6054":[6326818,6327921],"6055":[6328025,6328925],"6056":[6328025,6328925],"6057":[6328932,6331319],"6060":[6331326,6331929],"6062":[6332508,6335348],"6063":[6332508,6335348],"6064":[6335355,6337746],"6065":[6335355,6337746],"6066":[6335355,6337746],"6067":[6337753,6337976],"6068":[6337753,6337976],"6069":[6337753,6337976],"6071":[6339401,6339654],"6072":[6339401,6339654],"6073":[6339732,6340302],"6074":[6339732,6340302],"6075":[6339732,6340302],"6076":[6339732,6340302],"6077":[6339732,6340302],"6078":[6339732,6340302],"6079":[6339732,6340302],"6105":[6354189,6355685],"6106":[6354189,6355685],"6107":[6354189,6355685],"6112":[6358569,6362831],"6116":[6364554,6366011],"6117":[6364554,6366011],"6118":[6364554,6366011],"6119":[6366018,6372436],"6120":[6366018,6372436],"6121":[6366018,6372436],"6122":[6366018,6372436],"6123":[6366018,6372436],"6124":[6366018,6372436],"6126":[6372705,6372979],"6130":[6377570,6378879],"6131":[6377570,6378879],"6132":[6377570,6378879],"6136":[6379275,6379551],"6137":[6379560,6380105],"6138":[6380218,6382259],"6139":[6380218,6382259],"6140":[6380218,6382259],"6151":[6396240,6398822],"6152":[6396240,6398822],"6153":[6396240,6398822],"6154":[6396240,6398822],"6163":[6407815,6427937],"6164":[6407815,6427937],"6165":[6407815,6427937],"6166":[6407815,6427937],"6167":[6407815,6427937],"6168":[6407815,6427937],"6169":[6433352,6434248],"6170":[6434255,6435807],"6171":[6434255,6435807],"6177":[6439765,6440991],"6183":[6445742,6448052],"6184":[6445742,6448052],"6185":[6445742,6448052],"6186":[6445742,6448052],"6187":[6448132,6448808],"6188":[6448132,6448808],"6189":[6448815,6448970],"6192":[6449793,6454164],"6193":[6449793,6454164],"6194":[6449793,6454164],"6195":[6449793,6454164],"6196":[6454173,6456073],"6197":[6454173,6456073],"6203":[6456520,6459083],"6206":[6460219,6461220],"6207":[6461227,6462719],"6208":[6461227,6462719],"6209":[6462820,6464819],"6210":[6464826,6465503],"6211":[6464826,6465503],"6212":[6465512,6468734],"6213":[6465512,6468734],"6214":[6465512,6468734],"6215":[6465512,6468734],"6216":[6465512,6468734],"6217":[6468836,6473064],"6218":[6468836,6473064],"6219":[6468836,6473064],"6220":[6468836,6473064],"6221":[6468836,6473064],"6223":[6476506,6477586],"6225":[6477593,6480116],"6226":[6477593,6480116],"6227":[6477593,6480116],"6228":[6477593,6480116],"6230":[6480518,6481829],"6231":[6480518,6481829],"6232":[6480518,6481829],"6233":[6481836,6482110],"6234":[6481836,6482110],"6242":[6486786,6487046],"6243":[6487148,6487679],"6244":[6487148,6487679],"6245":[6487686,6491017],"6246":[6487686,6491017],"6252":[6491161,6491799],"6253":[6491161,6491799],"6254":[6491806,6492041],"6255":[6491806,6492041],"6256":[6492190,6494633],"6257":[6492190,6494633],"6260":[6495073,6495481],"6261":[6495488,6496183],"6262":[6496306,6497035],"6263":[6496306,6497035],"6266":[6497999,6498879],"6267":[6497999,6498879],"6271":[6498970,6499663],"6272":[6499670,6501744],"6277":[6503873,6504360],"6278":[6503873,6504360],"6279":[6503873,6504360],"6280":[6503873,6504360],"6282":[6504367,6505336],"6283":[6505474,6506899],"6284":[6505474,6506899],"6285":[6506906,6509305],"6286":[6506906,6509305],"6287":[6509312,6510602],"6288":[6509312,6510602],"6290":[6510609,6515198],"6291":[6510609,6515198],"6292":[6515205,6515558],"6293":[6515565,6518764],"6294":[6515565,6518764],"6295":[6515565,6518764],"6296":[6515565,6518764],"6297":[6515565,6518764],"6301":[6518771,6519995],"6302":[6518771,6519995],"6303":[6518771,6519995],"6304":[6518771,6519995],"6305":[6520038,6551348],"6306":[6520038,6551348],"6307":[6551469,6554668],"6308":[6551469,6554668],"6309":[6551469,6554668],"6310":[6551469,6554668],"6311":[6551469,6554668],"6312":[6554675,6555838],"6313":[6554675,6555838],"6314":[6554675,6555838],"6315":[6555944,6557737],"6316":[6557846,6559025],"6317":[6559115,6560381],"6318":[6560390,6561236],"6319":[6561360,6562952],"6320":[6562959,6563813],"6326":[6566207,6567188],"6327":[6566207,6567188],"6328":[6566207,6567188],"6332":[6567197,6568241],"6334":[6570980,6571767],"6335":[6570980,6571767],"6336":[6570980,6571767],"6337":[6570980,6571767],"6338":[6570980,6571767],"6339":[6570980,6571767],"6348":[6579715,6580964],"6349":[6579715,6580964],"6350":[6579715,6580964],"6353":[6581991,6582399],"6354":[6582535,6584394],"6355":[6582535,6584394],"6356":[6582535,6584394],"6357":[6582535,6584394],"6358":[6584504,6584840],"6359":[6584926,6593003],"6360":[6584926,6593003],"6361":[6584926,6593003],"6362":[6593010,6594829],"6363":[6594933,6595397],"6364":[6594933,6595397],"6365":[6595404,6598342],"6366":[6595404,6598342],"6367":[6595404,6598342],"6368":[6598450,6599684],"6369":[6599774,6600098],"6370":[6600105,6601323],"6371":[6600105,6601323],"6372":[6601514,6602962],"6373":[6601514,6602962],"6374":[6601514,6602962],"6381":[6603936,6606044],"6382":[6603936,6606044],"6383":[6603936,6606044],"6384":[6606387,6606674],"6385":[6606387,6606674],"6386":[6606387,6606674],"6389":[6607087,6607197],"6390":[6607087,6607197],"6391":[6607204,6607922],"6392":[6607204,6607922],"6395":[6610083,6616226],"6396":[6616318,6616772],"6401":[6618303,6621866],"6402":[6618303,6621866],"6403":[6621875,6622690],"6404":[6622854,6623866],"6406":[6624294,6625943],"6407":[6626072,6627719],"6408":[6627726,6628519],"6409":[6628629,6633471],"6411":[6634159,6634761],"6412":[6634870,6636083],"6417":[6636263,6637132],"6418":[6637139,6637526],"6419":[6637139,6637526],"6420":[6637533,6638466],"6427":[6638473,6640034],"6441":[6641705,6641873],"6442":[6641705,6641873],"6443":[6641705,6641873],"6444":[6641889,6643026],"6445":[6641889,6643026],"6446":[6641889,6643026],"6447":[6641889,6643026],"6448":[6641889,6643026],"6449":[6643035,6643350],"6454":[6643439,6645190],"6455":[6643439,6645190],"6630":[6643439,6645190],"6631":[6643439,6645190],"6632":[6643439,6645190],"6456":[6645292,6646613],"6457":[6645292,6646613],"6458":[6645292,6646613],"6459":[6645292,6646613],"6460":[6645292,6646613],"6461":[6645292,6646613],"6465":[6647962,6648124],"6466":[6648329,6649543],"6467":[6649692,6650159],"6468":[6649692,6650159],"6469":[6650166,6653795],"6470":[6650166,6653795],"6471":[6650166,6653795],"6472":[6650166,6653795],"6473":[6653802,6656259],"6474":[6653802,6656259],"6475":[6656266,6657792],"6476":[6656266,6657792],"6477":[6656266,6657792],"6478":[6657799,6658185],"6487":[6661077,6663114],"6488":[6663121,6665238],"6489":[6663121,6665238],"6490":[6665333,6668601],"6491":[6665333,6668601],"6492":[6665333,6668601],"6493":[6668706,6670385],"6494":[6668706,6670385],"6496":[6670834,6675202],"6500":[6676922,6679331],"6501":[6676922,6679331],"6502":[6676922,6679331],"6503":[6676922,6679331],"6504":[6679340,6680417],"6507":[6679340,6680417],"6508":[6680517,6685800],"6509":[6680517,6685800],"6510":[6685807,6686565],"6511":[6685807,6686565],"6512":[6685807,6686565],"6513":[6686662,6687721],"6514":[6686662,6687721],"6515":[6686662,6687721],"6516":[6687789,6690061],"6517":[6687789,6690061],"6518":[6690176,6690404],"6523":[6694174,6695932],"6524":[6694174,6695932],"6525":[6695939,6697077],"6526":[6695939,6697077],"6536":[6701864,6704851],"6537":[6701864,6704851],"6538":[6701864,6704851],"6539":[6701864,6704851],"6540":[6701864,6704851],"6541":[6704975,6707208],"6542":[6704975,6707208],"6543":[6704975,6707208],"6546":[6707308,6708365],"6547":[6707308,6708365],"6548":[6708475,6709922],"6549":[6709929,6710917],"6550":[6709929,6710917],"6551":[6711017,6711863],"6552":[6711017,6711863],"6553":[6711017,6711863],"6554":[6711017,6711863],"6555":[6711017,6711863],"6556":[6711870,6712557],"6557":[6712713,6712941],"6558":[6712713,6712941],"6559":[6712948,6713266],"6560":[6712948,6713266],"6561":[6713273,6715963],"6562":[6713273,6715963],"6563":[6713273,6715963],"6564":[6713273,6715963],"6565":[6713273,6715963],"6566":[6713273,6715963],"6567":[6713273,6715963],"6568":[6715970,6716747],"6569":[6716754,6717711],"6572":[6718440,6722008],"6573":[6718440,6722008],"6574":[6718440,6722008],"6575":[6718440,6722008],"6577":[6722017,6723419],"6578":[6723426,6725716],"6579":[6725723,6728575],"6581":[6728582,6729005],"6582":[6729085,6732521],"6583":[6729085,6732521],"6584":[6729085,6732521],"6585":[6732652,6732755],"6591":[6733524,6735280],"6592":[6735392,6736849],"6593":[6736942,6740055],"6594":[6740238,6740904],"6595":[6740238,6740904],"6604":[6746092,6746176],"6605":[6746092,6746176],"6610":[6750400,6750915],"6611":[6750400,6750915],"6612":[6750400,6750915],"6633":[6760176,6762877],"6634":[6760176,6762877],"6635":[6760176,6762877],"6636":[6763062,6763795],"6637":[6763913,6766823],"6638":[6763913,6766823],"6639":[6763913,6766823],"6640":[6763913,6766823],"6646":[6768876,6770329],"6647":[6768876,6770329],"6648":[6768876,6770329],"6649":[6770454,6771038],"6650":[6770454,6771038],"6651":[6771141,6775839],"6652":[6771141,6775839],"6653":[6771141,6775839],"6654":[6771141,6775839],"6655":[6771141,6775839],"6656":[6771141,6775839],"6657":[6775973,6777305],"6658":[6775973,6777305],"6659":[6775973,6777305],"6660":[6775973,6777305],"6666":[6778301,6779343],"6667":[6778301,6779343],"6679":[6782461,6782991],"6982":[6782461,6782991],"6680":[6783081,6784273],"6681":[6784418,6785316],"6682":[6785426,6786165],"6683":[6786275,6787931],"6684":[6786275,6787931],"6690":[6788358,6788677],"6693":[6791367,6791627],"6694":[6791634,6792039],"6695":[6792046,6792401],"6696":[6792518,6793618],"6697":[6792518,6793618],"6698":[6792518,6793618],"6700":[6793911,6794050],"6703":[6794739,6795823],"6704":[6794739,6795823],"6705":[6796044,6796946],"6706":[6796044,6796946],"6707":[6796044,6796946],"6708":[6797050,6798033],"6709":[6797050,6798033],"6721":[6800123,6800710],"6722":[6800123,6800710],"6723":[6800902,6809374],"6724":[6800902,6809374],"6725":[6809381,6809717],"6726":[6809724,6810450],"6727":[6809724,6810450],"6728":[6809724,6810450],"6729":[6809724,6810450],"6731":[6810457,6813242],"6732":[6810457,6813242],"6733":[6810457,6813242],"6734":[6810457,6813242],"6735":[6813249,6813875],"6736":[6813249,6813875],"6739":[6813882,6814172],"6742":[6814312,6818939],"6743":[6814312,6818939],"6744":[6814312,6818939],"6745":[6814312,6818939],"6746":[6814312,6818939],"6747":[6814312,6818939],"6748":[6818946,6819408],"6749":[6818946,6819408],"6770":[6834373,6838320],"6771":[6834373,6838320],"6772":[6834373,6838320],"6773":[6834373,6838320],"6774":[6838437,6842347],"6775":[6842556,6846615],"6776":[6846622,6847968],"6780":[6847975,6848476],"6781":[6848483,6850559],"6782":[6848483,6850559],"6783":[6848483,6850559],"6785":[6850840,6852320],"6786":[6850840,6852320],"6787":[6850840,6852320],"6901":[6907848,6908728],"6902":[6907848,6908728],"6904":[6908733,6909058],"6905":[6908733,6909058],"6906":[6909063,6910772],"6910":[6910777,6911128],"6911":[6911133,6912165],"6912":[6911133,6912165],"6913":[6912243,6913221],"6914":[6912243,6913221],"6915":[6913226,6913921],"6916":[6913226,6913921],"6917":[6913226,6913921],"6920":[6913999,6914420],"6925":[6915837,6916808],"6926":[6915837,6916808],"6927":[6916889,6919089],"6928":[6916889,6919089],"6930":[6916889,6919089],"6931":[6916889,6919089],"6932":[6919185,6919865],"6933":[6919185,6919865],"6934":[6919998,6920835],"6935":[6919998,6920835],"6936":[6919998,6920835],"6937":[6921020,6921783],"6944":[6921788,6922613],"6948":[6922618,6923680],"6958":[6933771,6934415],"6959":[6934420,6936116],"6963":[6936192,6937356],"6964":[6936192,6937356],"6966":[6937553,6940377],"6967":[6937553,6940377],"6968":[6937553,6940377],"6969":[6940468,6941152],"6970":[6940468,6941152],"6971":[6940468,6941152],"6972":[6941157,6942078],"6973":[6941157,6942078],"6974":[6941157,6942078],"6978":[6942083,6942513],"6984":[6947741,6952244],"6985":[6947741,6952244],"6995":[6955269,6955588],"6997":[6955269,6955588],"6999":[6955269,6955588],"7000":[6955269,6955588],"7001":[6955677,6957411],"7002":[6955677,6957411],"7003":[6955677,6957411],"7004":[6955677,6957411],"7005":[6955677,6957411],"7006":[6957416,6958513],"7008":[6958591,6962873],"7009":[6958591,6962873],"7010":[6958591,6962873],"7011":[6963011,6966219],"7012":[6963011,6966219],"7013":[6963011,6966219],"7014":[6963011,6966219],"7015":[6966224,6966640],"7019":[6966718,6991461],"7021":[6991543,7022257],"7022":[6991543,7022257],"7029":[7024727,7025529],"7030":[7024727,7025529],"7035":[7025534,7027515],"7036":[7025534,7027515],"7037":[7025534,7027515],"7038":[7027520,7028580],"7039":[7027520,7028580],"7041":[7028585,7028789],"7042":[7028794,7029140],"7043":[7029145,7029657],"7044":[7029145,7029657],"7046":[7030021,7031919],"7047":[7030021,7031919],"7048":[7030021,7031919],"7049":[7030021,7031919],"7051":[7031924,7035978],"7052":[7031924,7035978],"7053":[7031924,7035978],"7054":[7036070,7037139],"7057":[7038004,7040965],"7058":[7040972,7041196],"7059":[7041369,7044831],"7060":[7041369,7044831],"7061":[7041369,7044831],"7065":[7044930,7045727],"7066":[7045763,7047784],"7067":[7045763,7047784],"7068":[7045763,7047784],"7069":[7045763,7047784],"7082":[7050194,7051098],"7088":[7054042,7054245],"7092":[7056520,7059455],"7093":[7056520,7059455],"7098":[7059519,7064535],"7099":[7059519,7064535],"7100":[7059519,7064535],"7101":[7059519,7064535],"7102":[7059519,7064535],"7103":[7064671,7065141],"7104":[7064671,7065141],"7105":[7065146,7065754],"7106":[7065146,7065754],"7107":[7065146,7065754],"7108":[7065759,7067196],"7109":[7065759,7067196],"7113":[7067748,7070749],"7114":[7067748,7070749],"7115":[7067748,7070749],"7116":[7067748,7070749],"7117":[7067748,7070749],"7120":[7067748,7070749],"7124":[7070833,7071910],"7125":[7070833,7071910],"7127":[7071970,7073062],"7128":[7071970,7073062],"7129":[7071970,7073062],"7132":[7074764,7076509],"7133":[7074764,7076509],"7134":[7074764,7076509],"7140":[7076514,7078640],"7146":[7078645,7080081],"7147":[7080088,7082926],"7148":[7080088,7082926],"7149":[7080088,7082926],"7150":[7080088,7082926],"7151":[7080088,7082926],"7152":[7082933,7083860],"7153":[7082933,7083860],"7154":[7082933,7083860],"7155":[7082933,7083860],"7156":[7083865,7084274],"7158":[7084279,7085211],"7159":[7084279,7085211],"7160":[7084279,7085211],"7161":[7085216,7087844],"7162":[7087849,7089792],"7163":[7089797,7091108],"7164":[7091171,7091691],"7167":[7091696,7092143],"7168":[7091696,7092143],"7169":[7092148,7098878],"7170":[7092148,7098878],"7171":[7092148,7098878],"7181":[7098883,7100004],"7182":[7098883,7100004],"7187":[7100339,7102528],"7188":[7100339,7102528],"7189":[7100339,7102528],"7197":[7109424,7110847],"7198":[7110852,7111962],"7199":[7110852,7111962],"7203":[7113195,7113652],"7204":[7113195,7113652],"7207":[7113770,7120258],"7208":[7113770,7120258],"7209":[7113770,7120258],"7210":[7113770,7120258],"7211":[7123714,7123836],"7212":[7123714,7123836],"7221":[7125240,7126068],"7222":[7126073,7127224],"7223":[7127229,7128222],"7225":[7128270,7129631],"7226":[7128270,7129631],"7227":[7128270,7129631],"7228":[7128270,7129631],"7229":[7129723,7131147],"7230":[7129723,7131147],"7231":[7129723,7131147],"7235":[7132235,7133804],"7236":[7132235,7133804],"7237":[7132235,7133804],"7238":[7132235,7133804],"7240":[7133809,7135577],"7241":[7133809,7135577],"7242":[7135582,7136012],"7243":[7135582,7136012],"7244":[7136017,7137513],"7245":[7137518,7138339],"7246":[7137518,7138339],"7247":[7138346,7139819],"7248":[7138346,7139819],"7249":[7138346,7139819],"7250":[7139824,7145691],"7251":[7139824,7145691],"7258":[7145696,7147212],"7259":[7145696,7147212],"7260":[7147217,7147407],"7261":[7147217,7147407],"7271":[7147946,7149155],"7276":[7149160,7149747],"7277":[7149752,7153918],"7284":[7158358,7158851],"7285":[7158856,7163618],"7286":[7158856,7163618],"7287":[7158856,7163618],"7288":[7158856,7163618],"7290":[7163623,7164117],"7299":[7165693,7165970],"7300":[7165693,7165970],"7303":[7165977,7167668],"7304":[7165977,7167668],"7305":[7167673,7168162],"7306":[7167673,7168162],"7307":[7167673,7168162],"7309":[7168167,7168387],"7310":[7168392,7170940],"7311":[7168392,7170940],"7312":[7168392,7170940],"7313":[7168392,7170940],"7314":[7168392,7170940],"7315":[7170945,7172459],"7316":[7170945,7172459],"7320":[7172464,7174388],"7321":[7172464,7174388],"7326":[7174393,7174805],"7327":[7174810,7176294],"7328":[7174810,7176294],"7344":[7177795,7186319],"7345":[7177795,7186319],"7348":[7186600,7187392],"7349":[7186600,7187392],"7350":[7186600,7187392],"7353":[7187963,7188467],"7363":[7199124,7200080],"7364":[7199124,7200080],"7365":[7199124,7200080],"7366":[7200085,7201217],"7367":[7200085,7201217],"7373":[7201222,7218000],"7374":[7201222,7218000],"7375":[7218005,7221642],"7376":[7218005,7221642],"7377":[7218005,7221642],"7378":[7221647,7222542],"7379":[7221647,7222542],"7380":[7221647,7222542],"7381":[7222547,7225368],"7382":[7222547,7225368],"7386":[7225413,7232073],"7387":[7225413,7232073],"7388":[7225413,7232073],"7389":[7225413,7232073],"7392":[7232141,7232666],"7395":[7232671,7232872],"7396":[7232671,7232872],"7397":[7232877,7234583],"7398":[7232877,7234583],"7399":[7232877,7234583],"7400":[7234644,7234981],"7401":[7234644,7234981],"7403":[7235036,7235527],"7413":[7236328,7236627],"7414":[7236679,7237779],"7415":[7236679,7237779],"7416":[7236679,7237779],"7417":[7237816,7238483],"7422":[7238834,7239154],"7423":[7238834,7239154],"7427":[7239159,7241175],"7431":[7241180,7243589],"7432":[7243594,7244728],"7433":[7244733,7246237],"7434":[7244733,7246237],"7435":[7246242,7247166],"7436":[7246242,7247166],"7437":[7246242,7247166],"7438":[7247171,7248891],"7464":[7251011,7252269],"7465":[7251011,7252269],"7468":[7253505,7254068],"7473":[7255169,7256094],"7474":[7255169,7256094],"7475":[7256141,7256658],"7476":[7256663,7257350],"7477":[7257355,7257584],"7478":[7257355,7257584],"7479":[7257355,7257584],"7480":[7257355,7257584],"7483":[7258578,7259803],"7484":[7258578,7259803],"7485":[7259880,7261077],"7490":[7264435,7266220],"7495":[7266281,7266473],"7496":[7266478,7267450],"7497":[7266478,7267450],"7501":[7269703,7270358],"7502":[7269703,7270358],"7503":[7269703,7270358],"7504":[7270363,7270491],"7510":[7271941,7273738],"7511":[7273839,7275909],"7525":[7304368,7305202],"7526":[7304368,7305202],"7527":[7304368,7305202],"7528":[7305207,7306010],"7529":[7305207,7306010],"7530":[7305207,7306010],"7531":[7305207,7306010],"7532":[7305207,7306010],"7533":[7306017,7306875],"7534":[7306017,7306875],"7535":[7306017,7306875],"7539":[7306880,7308870],"7540":[7306880,7308870],"7541":[7308875,7310059],"7542":[7308875,7310059],"7543":[7308875,7310059],"7544":[7308875,7310059],"7545":[7308875,7310059],"7546":[7310064,7311080],"7547":[7310064,7311080],"7551":[7311085,7311746],"7552":[7311751,7313384],"7553":[7311751,7313384],"7562":[7313546,7315281],"7563":[7313546,7315281]},
    raw:"https://raw.githubusercontent.com/OpenITI/0700AH/6dca5e250b9e4405b93c4a5e73cfffdef5d7fef7/data/0676Nawawi/0676Nawawi.MinhajFiSharhMuslim/0676Nawawi.MinhajFiSharhMuslim.JK000137-ara1",
    blob:"https://github.com/OpenITI/0700AH/blob/6dca5e250b9e4405b93c4a5e73cfffdef5d7fef7/data/0676Nawawi/0676Nawawi.MinhajFiSharhMuslim/0676Nawawi.MinhajFiSharhMuslim.JK000137-ara1",
    btn:"شرح النووي",hide:"إخفاء شرح النووي",title:"شرح النووي على صحيح مسلم",
    srcText:"«المنهاج شرح صحيح مسلم بن الحجاج» للإمام النووي، طبعة دار إحياء التراث العربي (بيروت)، النص الرقمي من مشروع",ver:"JK000137"}
};
const fbCache={};
function fbOf(book,h){const c=FB_CFG[book.id];return c&&c.idx[String(h.n)]?c:null;}
function fbClean(raw){
  const paras=[];let cur="";
  for(const line of raw.split("\n")){
    if(/^# /.test(line)){if(cur.trim())paras.push(cur);cur=line.replace(/^# (\d+ )?/,"");}
    else cur+=" "+line.replace(/^~~/,"");
  }
  if(cur.trim())paras.push(cur);
  return paras.map(p=>p.replace(/\bms\d+\b/g," ").replace(/PageV\d+P\d+/g," ").replace(/\s+/g," ").trim()).filter(Boolean);
}
/* شرح أحمد والدارمي الحي من hdith.com: وحدة منفصلة تُحمَّل عند أول ضغطة */
let hdithP=null;
function loadHdith(){
  if(window.RiwaqHdithSharh)return Promise.resolve();
  if(hdithP)return hdithP;
  hdithP=new Promise((res,rej)=>{
    const sc=document.createElement("script");
    sc.src="hdith-sharh.js?v=86";
    sc.onload=()=>res();
    sc.onerror=()=>{try{sc.remove();}catch(e){}hdithP=null;rej(new Error("hdith-sharh"));};
    document.head.appendChild(sc);
  });
  return hdithP;
}
async function toggleHdith(btn,book,h,box){
  try{await loadHdith();}catch(e){
    box.classList.remove("hidden");
    box.innerHTML=`<div>تعذّر تحميل وحدة الشرح الآن؛ تحقق من الاتصال ثم أعد المحاولة.</div>`;
    return;
  }
  window.RiwaqHdithSharh.toggle(btn,book.id,h.n,matnOf(h)||h.t,box);
}
async function toggleFB(btn,book,h,box){
  const c=FB_CFG[book.id];
  if(!box.classList.contains("hidden")){box.classList.add("hidden");btn.textContent=c.btn;btn.setAttribute("aria-expanded","false");return;}
  btn.textContent=c.hide;btn.setAttribute("aria-expanded","true");
  box.classList.remove("hidden");
  const rg=c.idx[String(h.n)],ck=book.id+"|"+h.n;
  if(fbCache[ck]){renderFB(box,c,fbCache[ck]);return;}
  box.innerHTML=`<div class="sh-loading" role="status">جارٍ جلب الشرح…</div>`;
  let paras=null;
  try{
    const ctl=new AbortController();
    const res=await fetch(c.raw,{headers:{Range:"bytes="+rg[0]+"-"+(rg[1]-1)},signal:ctl.signal});
    if(res.status===206){paras=fbClean(await res.text());}else{ctl.abort();}
  }catch(e){}
  if(!paras||!paras.length){
    box.innerHTML=`<div>تعذّر جلب الشرح الآن. يُجلب من الإنترنت؛ تحقق من الاتصال ثم أعد المحاولة.</div><button type="button" class="mini-btn retry-fb">إعادة المحاولة</button>`;
    box.querySelector(".retry-fb").onclick=()=>{box.classList.add("hidden");toggleFB(btn,book,h,box);};
    return;
  }
  fbCache[ck]=paras;renderFB(box,c,paras);
}
function renderFB(box,c,paras){
  box.innerHTML=`<h4>${c.title}</h4>
    <div class="fb-text">${paras.map(p=>`<p>${esc(p)}</p>`).join("")}</div>
    <div class="fb-note">النص كما هو في المصدر دون تلخيص أو تعديل، وقد يتناول الشرح ألفاظًا من الأحاديث المجاورة أو من عدة روايات للحديث. ربط الشرح بهذا الحديث آلي بالرقم ومطابقة الإسناد والمتن، والتغطية جزئية.<br>
    المصدر: ${c.srcText} <a href="https://github.com/OpenITI" target="_blank" rel="noopener">OpenITI</a> (نسخة ${c.ver}) · <a href="${c.blob}" target="_blank" rel="noopener">الملف المصدر ↗</a></div>`;
}
/* ==================== الشرح (كسول، من موسوعة الحديث النبوية المترجمة) ==================== */
async function toggleSharh(btn,book,h,box){
  if(!box.classList.contains("hidden")){box.classList.add("hidden");btn.textContent="الشرح";btn.setAttribute("aria-expanded","false");return;}
  btn.textContent="إخفاء الشرح";btn.setAttribute("aria-expanded","true");
  box.classList.remove("hidden");
  const key=book.id+"|"+h.n+"|"+h.t.length;
  if(state.sharhCache[key]!==undefined&&state.sharhCache[key]!==null){renderSharhFull(box,state.sharhCache[key],h);return;}
  box.innerHTML=`<div class="sh-loading" role="status">جارٍ جلب الشرح…</div>`;
  const exactRaw=(SHARH_MAP&&SHARH_MAP[sharhKey(book)]||{})[String(h.n)]||null;
  /* معرّف الشرح لا يُستخدم في رابط إلا إن كان رقميًا خالصًا (بند ٤) */
  const exact=(exactRaw!=null&&/^\d+$/.test(String(exactRaw)))?String(exactRaw):null;
  if(!exact){renderSharhFull(box,null,h);return;}
  let d=null,netFail=false;
  try{
    const res=await fetchTimed(SHARH_ONE+encodeURIComponent(exact));
    if(res.ok){const j=await res.json();if(j&&j.explanation)d=j;}else netFail=true;
  }catch(e){netFail=true;}
  if(!d){
    if(netFail){
      box.innerHTML=`<div>تعذّر جلب الشرح الآن. الشرح يُجلب من الإنترنت (hadeethenc.com)؛ تحقق من الاتصال ثم أعد المحاولة.</div><button type="button" class="mini-btn retry-sharh">إعادة المحاولة</button>`;
      box.querySelector(".retry-sharh").onclick=()=>{box.classList.add("hidden");toggleSharh(btn,book,h,box);};
      return;
    }
    renderSharhFull(box,null,h);return;
  }
  state.sharhCache[key]={d};
  renderSharhFull(box,state.sharhCache[key],h);
}
function renderSharhFull(box,s,h){
  if(!s||!s.d){
    box.innerHTML=`<div>لا يوجد شرح لهذا الحديث بعد.</div>
      <div class="src-line">الشرح المبسط متاح لعدد محدود من الأحاديث حيث يتطابق النص حرفيًا بالكامل (حدود التغطية في صفحة «المصادر»).</div>`;
    return;
  }
  const d=s.d;
  let hints="";
  if(d.hints&&d.hints.length)hints=`<h4>فوائد</h4><ul>${d.hints.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`;
  let words="";
  if(d.words_meanings&&d.words_meanings.length)words=`<h4>معاني الكلمات</h4><ul>${d.words_meanings.map(x=>`<li>${esc(x.word||"")}: ${esc(x.meaning||"")}</li>`).join("")}</ul>`;
  box.innerHTML=`
    ${d.attribution?`<div class="src-line">التخريج: ${esc(d.attribution)}${d.grade?` · الحكم: ${esc(d.grade)}`:""}</div>`:""}
    <h4>الشرح</h4>
    <div>${esc(d.explanation)}</div>
    ${hints}${words}
    ${/^\d+$/.test(String(d.id))?`<div class="src-line">المصدر: <a href="https://hadeethenc.com/ar/hadeeth/${encodeURIComponent(String(d.id))}/" target="_blank" rel="noopener">موسوعة الحديث النبوية المترجمة (hadeethenc.com)</a></div>`:""}`;
}

/* ==================== نافذة المصادر ==================== */
const modalBack=document.getElementById("modalBack"),modalBody=document.getElementById("modalBody");
(function(){const b=document.getElementById("myToolsBtn");if(b)b.onclick=openMyTools;})();
function sourcesHTML(){
  return `
    <p>كل البيانات من مصادر منشورة موثوقة، ولا تضيف الموسوعة أي حديث أو حكم من عندها:</p>
    <h4>نصوص الأحاديث</h4>
    ${BOOKS.map(b=>`<div class="src-row"><span class="s-name">${b.name}</span><span class="s-val">${b.src==="fawaz"?"نسخة إلكترونية مطابقة لبيانات دار السلام":b.src==="embed-ahmad"?"الشاملة ٢٥٧٩٤ — ط الرسالة":b.src==="embed-darimi"?"الشاملة ٢١٧٩٥ — ت حسين أسد":"نسخة إلكترونية من بيانات دار السلام"}</span></div>`).join("")}
    <ul>
      <li>الكتب السبعة الأولى: نصوصها من نسخة إلكترونية مطابقة لبيانات دار السلام، ورخصتها الملك العام.</li>
      <li>مسند أحمد (٢٧٬٧٦٨ سجلًا): «مسند أحمد — طبعة مؤسسة الرسالة، تحقيق شعيب الأرنؤوط وعادل مرشد وآخرين، 1421هـ» من المكتبة الشاملة (الكتاب ٢٥٧٩٤، ترقيم موافق للمطبوع)، عبر معالجة آلية لمشروع بيانات أحاديث مفتوحة (رخصة المشاع الإبداعي: نَسب المُصنَّف ٤.٠). <b>تنبيه:</b> الاستخراج آلي من الملف الإلكتروني وفُحص ذاتيًا فقط ولم يُقابَل بعد بشاهد مستقل؛ ١٠ أرقام مطبوعة غير مكتوبة في ملف الشاملة نصُّها مدموج في الأحاديث المجاورة (عيب في الملف الأصلي)، وأحاديث «الملحق المستدرك» الـ٩١ مرقمة بأرقام تبدأ بكلمة «ملحق».</li>
      <li>سنن الدارمي كاملًا (٣٬٥٤٥ حديثًا): «مسند الدارمي — تحقيق حسين سلامة أسد» من المكتبة الشاملة (الكتاب ٢١٧٩٥)، عبر المعالجة نفسها.</li>
      <li>حديث «من أحب أن تسره صحيفته فليكثر فيها من الاستغفار» (يظهر في الإشعار اليومي): نصه من «المعجم الأوسط للطبراني» رقم ٨٣٩ عبر النسخة الرقمية لمبادرة النصوص الإسلامية المفتوحة، والحكم إحالة فقط دون نقل نص الكتاب: صححه الألباني في صحيح الجامع 5955.</li>
    </ul>
    <h4>أحكام التخريج (صحيح/حسن/ضعيف…)</h4>
    <p class="note-fatwa">الأحكام هنا منقولة كما سجّلها أصحابها، وليست فتوى ولا حكمًا شرعيًا جديدًا؛ والرجوع في الفتوى إلى أهل العلم.</p>
    <p>من أحكام المحدثين المسجلة في مصدر البيانات نفسه: الألباني وأحمد شاكر وزبير علي زائي ومحيي الدين عبد الحميد وغيرهم للكتب الخمسة (من نسخة دار السلام الإلكترونية)، وأحكام محققي طبعة الرسالة (الأرنؤوط وفريقه) لمسند أحمد (٩٧٪ من أحاديثه)، وحكم المحقق حسين سلامة أسد للدارمي. صحيحا البخاري ومسلم لا تتضمن بياناتهما أحكامًا مفصلة، لذلك لا يعرض تبويب «ضعيف» فيهما شيئًا بدلًا من اجتهاد غير موثق.</p>
    <p>أسباب الضعف: لمسند أحمد تُعرض حاشية التحقيق الحاملة للحكم (تتضمن التخريج والتعليل)، وللدارمي يُعرض تعليق المحقق كاملًا؛ في الكتب الخمسة الأخرى لا تتضمن البيانات سببًا نصيًا فتظهر «السبب غير متوفر».</p>
    <h4>الأحاديث القدسية</h4>
    <p>مطابقة نصية آلية مع «الأربعون القدسية» من النسخة الإلكترونية لدار السلام. التغطية بحسب هذا المصدر وقد لا تكون شاملة.</p>
    <h4>الشروح</h4>
    <p>الشروح من كتب الأئمة، والنص منقول زي ما هو من غير تلخيص ولا تعديل:</p>
    <ul>
      <li>فتح الباري لابن حجر العسقلاني.</li>
      <li>المنهاج شرح صحيح مسلم للنووي.</li>
      <li>عون المعبود على سنن أبي داود.</li>
      <li>تحفة الأحوذي على سنن الترمذي.</li>
      <li>حاشية السندي على النسائي وحاشية السندي على ابن ماجه.</li>
      <li>شرح الزرقاني على الموطأ.</li>
    </ul>
    <p>المصدر الرقمي: مبادرة النصوص الإسلامية المفتوحة، بترخيص المشاع الإبداعي: نَسب المُصنَّف — غير تجاري — الترخيص بالمثل ٤.٠.</p>
    <p>تحت كل شرح اسم الشارح والكتاب.</p>
    <p>التغطية جزئية: الشرح بيظهر في الأحاديث اللي عندنا شرح متحقق منها، والباقي مكتوب فيه «لا يوجد شرح لهذا الحديث بعد».</p>
    <h4>فصل المتن عن الإسناد (زر «إظهار الإسناد»)</h4>
    <p>الفصل من معالجة آلية لمشروع بيانات أحاديث مفتوحة (المشاع الإبداعي: نَسب المُصنَّف ٤.٠): يُعتمد فقط الفصل الموثّق من بنية المصدر أو الآلي عالي الثقة (٢٦٬٨٢٤ حديثًا)، وأي حديث دون ذلك يُعرض نصُّه كاملًا كما في المصدر دون إخفاء أي جزء. النص الكامل محفوظ دائمًا ولا يُحذف منه شيء، ويظهر كاملًا عند البحث.</p>
    <h4>النسخ</h4>
    <p>لم نعثر على مصدر آلي موثوق للنسخ ضمن المصادر التي تحققنا منها، لذلك لا تُعرض أحكام نسخ آليًا.</p>
    <h4>التخزين المؤقت والعمل دون إنترنت</h4>
    <p>مسند أحمد وسنن الدارمي يُحمَّلان من ملفات الموقع نفسه عند أول فتح أو بحث. بقية الكتب و«الأربعون القدسية» تُجلب من مصادرها عبر الإنترنت عند أول فتح ثم تُخزَّن على جهازك (IndexedDB) للفتح الفوري لاحقًا؛ الشروح تُجلب من مبادرة النصوص الإسلامية المفتوحة وقت الفتح وتحتاج اتصالًا.</p>
    <h4>الخصوصية</h4>
    <p>لا حسابات ولا تسجيل دخول، ولا نرسل أي شيء تكتبه إلى خادم. المفضلة والملاحظات ومواضع القراءة والإحصاءات تُحفظ في متصفح جهازك فقط، ويمكنك تصديرها أو مسحها في أي وقت من «بياناتي». لا إعلانات ولا بكسلات تتبّع؛ يُستخدم عدّاد زيارات بسيط بلا كوكيز لتقدير عدد القراء.</p>
    <h4>تخزين الجهاز</h4>
    <p>الكتب المحفوظة على جهازك تُفتح أسرع. يمكنك مسحها، وستُجلب من الإنترنت مرة أخرى عند الحاجة.</p>
    <p id="storeEst" class="src-line">جارٍ حساب المساحة المستخدمة على جهازك…</p>
    <h4>الترخيص ونسبة المصادر</h4>
    <p>كل النصوص والأحكام والشروح في الموقع مصدرها المكتبات والدور المذكورة أعلاه. بيانات المعالجة الآلية مرخّصة برخصة المشاع الإبداعي: نَسب المُصنَّف ٤.٠، وشروح مبادرة النصوص الإسلامية المفتوحة مرخّصة برخصة المشاع الإبداعي: نَسب المُصنَّف — غير تجاري — الترخيص بالمثل ٤.٠، ونصوص الكتب السبعة الأولى في الملك العام. ولا ينسب الموقع إلى نفسه شيئًا من هذا المحتوى.</p>
    <div class="danger-box"><div id="clearAsk"><button type="button" class="danger-btn" id="clearCache">مسح الكتب المحفوظة على جهازي…</button></div></div>`;
}
function bindSources(root){
  if(!root)return;
  (function(){
    const kids=[...root.children];const out=[];let cur=null;
    for(const k of kids){
      if(k.tagName==="H4"){cur=document.createElement("details");cur.className="src-sec";const sm=document.createElement("summary");sm.textContent=k.textContent;cur.appendChild(sm);out.push(cur);}
      else if(cur&&k.tagName!=="BUTTON"){cur.appendChild(k);}
      else out.push(k);
    }
    root.replaceChildren(...out);
    const first=root.querySelector("details");if(first)first.open=true;const licSec=[...root.querySelectorAll("details")].find(d=>/الترخيص/.test((d.querySelector("summary")||{}).textContent||""));if(licSec)licSec.open=true;
  })();
  const askBox=root.querySelector("#clearAsk");
  const showBtn=()=>{askBox.innerHTML=`<button type="button" class="danger-btn" id="clearCache">مسح الكتب المحفوظة على جهازي…</button>`;askBox.querySelector("#clearCache").onclick=showAsk;};
  const showAsk=()=>{
    askBox.innerHTML=`<p><b>تأكيد:</b> سيُمسح ما حُفظ من الكتب على جهازك، ولن يُمسح أي شيء آخر. هل تريد المتابعة؟</p><button type="button" class="mini-btn" id="clearNo">تراجع</button> <button type="button" class="danger-btn" id="clearYes">نعم، امسح</button>`;
    askBox.querySelector("#clearNo").onclick=showBtn;
    askBox.querySelector("#clearYes").onclick=async()=>{await idbClear();state.cached={};updateCards();askBox.innerHTML=`<p role="status">تم مسح الكتب المحفوظة.</p>`;};
    askBox.querySelector("#clearNo").focus();
  };
  askBox.querySelector("#clearCache").onclick=showAsk;
  try{
    if(navigator.storage&&navigator.storage.estimate){
      navigator.storage.estimate().then(e=>{
        const el=root.querySelector("#storeEst");if(!el)return;
        const used=((e.usage||0)/1048576),quota=((e.quota||0)/1048576);
        el.textContent="المساحة المستخدمة على جهازك: "+arNum(used.toFixed(1))+" م.ب"+(quota?(" من أصل "+arNum(Math.round(quota))+" م.ب متاحة"):"");
      }).catch(()=>{});
    }else{
      const el=root.querySelector("#storeEst");
      if(el)el.textContent="متصفحك لا يوضّح المساحة المستخدمة.";
    }
  }catch(e){}
}
function openSources(){
  modalBody.innerHTML=`<div class="modal-head"><h3 id="modalTitle">المصادر وحدود التغطية</h3><button type="button" class="modal-close" id="closeModal" aria-label="إغلاق نافذة المصادر">إغلاق ✕</button></div>`+sourcesHTML();
  bindSources(modalBody);
  modalBack.classList.remove("hidden");
  modalBody.setAttribute("role","dialog");modalBody.setAttribute("aria-modal","true");modalBody.setAttribute("aria-labelledby","modalTitle");
  modalBody.scrollTop=0;
  lastFocus=document.activeElement;
  document.getElementById("closeModal").focus();
  document.getElementById("closeModal").onclick=closeModal;
}
document.getElementById("srcBtn").onclick=openSources;
/* ---- ملاحظاتي على الحديث (تُحفظ على الجهاز فقط) ---- */
const NOTES_KEY="riwaq_notes";
let notes=null;
function notesMap(){if(!notes){try{notes=store.get(NOTES_KEY,{})||{};}catch(e){notes={};}if(typeof notes!=="object")notes={};}return notes;}
const noteKey=(book,h)=>book.id+":"+h.n;
function hasNote(book,h){return !!notesMap()[noteKey(book,h)];}
function saveNote(book,h,txt){
  const m=notesMap(),k=noteKey(book,h);
  if(txt&&txt.trim())m[k]=txt.trim(); else delete m[k];
  store.set(NOTES_KEY,m);
  if(txt&&txt.trim())logAct("note",book,h,"");
}
function openNote(book,h){
  lastFocus=document.activeElement;
  const k=noteKey(book,h), cur=notesMap()[k]||"";
  modalBody.innerHTML=`<h3>ملاحظتي على حديث ${arNum(h.n)} — ${esc(book.name)}</h3>
    <p class="src-line" style="margin:6px 0 10px">تُحفظ على جهازك فقط، ولا تُرسل لأي مكان.</p>
    <textarea id="noteBox" rows="5" style="width:100%;font-family:var(--ui);font-size:15px;line-height:1.9;border-radius:12px;border:1px solid var(--line);background:var(--field);color:var(--ink);padding:10px" placeholder="اكتب ملاحظتك هنا…">${esc(cur)}</textarea>
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
      <button type="button" class="mini-btn" id="noteSave">حفظ الملاحظة</button>
      ${cur?'<button type="button" class="mini-btn" id="noteDel">حذف الملاحظة</button>':""}
      <button type="button" class="mini-btn" id="noteClose">إغلاق</button>
    </div>`;
  modalBack.classList.remove("hidden");
  const box=document.getElementById("noteBox");if(box)box.focus();
  document.getElementById("noteSave").onclick=()=>{
    saveNote(book,h,box.value);closeModal();toast(hasNote(book,h)?"تم حفظ الملاحظة":"حُذفت الملاحظة");
    refreshList();
  };
  const dl=document.getElementById("noteDel");
  if(dl)dl.onclick=()=>{saveNote(book,h,"");closeModal();toast("حُذفت الملاحظة");refreshList();};
  document.getElementById("noteClose").onclick=closeModal;
}
let lastFocus=null;
function closeModal(){modalBack.classList.add("hidden");if(lastFocus&&lastFocus.focus)lastFocus.focus();}
modalBack.onclick=e=>{if(e.target===modalBack)closeModal();};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!modalBack.classList.contains("hidden"))closeModal();});

document.addEventListener("click",async(e)=>{
  const t=e.target&&e.target.closest?e.target.closest("#dlSelf"):null;
  if(!t)return;
  e.preventDefault();
  let htmlText=null;
  try{const r=await fetch(location.href.split("#")[0]);if(r.ok)htmlText=await r.text();}catch(_){}
  if(!htmlText||htmlText.length<100000)htmlText="<!DOCTYPE html>\n"+document.documentElement.outerHTML;
  const blob=new Blob([htmlText],{type:"text/html;charset=utf-8"});
  const a=document.createElement("a");
  a.download="mawsuat-alhadith.html";
  a.href=URL.createObjectURL(blob);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
});


/* ==================== الميزات الجديدة ==================== */
const store={
  get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
};

/* ---- ١) المفضلة ---- */
const FAV_KEY="riwaq_favs";
let favs=store.get(FAV_KEY,[]);
if(!Array.isArray(favs))favs=[];
const isFav=(b,n)=>favs.some(f=>f.b===b&&String(f.n)===String(n));
function toggleFav(book,h,btn){
  const was=isFav(book.id,h.n);
  if(was){favs=favs.filter(f=>!(f.b===book.id&&String(f.n)===String(h.n)));toast("أُزيل من المفضلة");logAct("unfav",book,h,"");}
  else{favs.unshift({b:book.id,n:h.n,s:h.t.replace(/\s+/g," ").slice(0,90),ts:Date.now()});toast("أُضيف إلى المفضلة");logAct("fav",book,h,"");}
  store.set(FAV_KEY,favs);
  if(btn){const on=!was;btn.classList.toggle("on",on);btn.textContent=on?"★ في المفضلة":"☆ مفضلة";btn.setAttribute("aria-pressed",String(on));}
  renderFavSection();
}
function myData(){
  return {app:"riwaq-alhadith", v:3, exported:new Date().toISOString(),
    favorites:favs, notes:notesMap(), progress:prog, stats:stats,
    bookmarks:bms, lists:lists, goal:goal, activity:acts};
}
/* مخطط تحقق صارم لاستيراد النسخة الاحتياطية (بند ٤): كل حقل يُعاد بناؤه
   من الصفر بأنواع وأطوال وحدود معلومة، والعنصر الفاسد يُسقَط وحده، والحقل
   ذو النوع الخاطئ يُتجاهل فلا يمسح البيانات الحالية. */
function sanitizeImport(d){
  if(!d||typeof d!=="object"||Array.isArray(d))return null;
  const bookIds=new Set(BOOKS.map(b=>b.id));
  const str=(v,max)=>typeof v==="string"?v.slice(0,max):null;
  const ts=v=>(typeof v==="number"&&isFinite(v)&&v>=0)?v:0;
  const ref=(x,withLabel)=>{
    if(!x||typeof x!=="object"||Array.isArray(x))return null;
    if(!bookIds.has(x.b)||!validHadithNum(x.n))return null;
    const o={b:x.b,n:String(x.n),s:str(x.s,200)||"",ts:ts(x.ts)};
    if(withLabel)o.label=str(x.label,60)||"";
    return o;
  };
  const refList=(v,max,withLabel)=>Array.isArray(v)?v.slice(0,max).map(x=>ref(x,withLabel)).filter(Boolean):undefined;
  const out={};
  const favsIn=refList(d.favorites,2000,false);if(favsIn)out.favorites=favsIn;
  const bmsIn=refList(d.bookmarks,2000,true);if(bmsIn)out.bookmarks=bmsIn;
  if(d.notes&&typeof d.notes==="object"&&!Array.isArray(d.notes)){
    const notes={};let cnt=0;
    for(const k of Object.keys(d.notes)){
      if(cnt>=2000)break;
      const i=k.indexOf(":");
      if(i<0)continue;
      const b=k.slice(0,i),n=k.slice(i+1);
      const v=str(d.notes[k],5000);
      if(!bookIds.has(b)||!validHadithNum(n)||v===null)continue;
      notes[b+":"+n]=v;cnt++;
    }
    out.notes=notes;
  }
  if(d.progress&&typeof d.progress==="object"&&!Array.isArray(d.progress)){
    const prog={};
    for(const b of Object.keys(d.progress)){
      if(bookIds.has(b)&&validHadithNum(d.progress[b]))prog[b]=String(d.progress[b]);
    }
    out.progress=prog;
  }
  if(d.stats&&typeof d.stats==="object"&&!Array.isArray(d.stats)){
    const num=v=>(typeof v==="number"&&isFinite(v)&&v>=0)?Math.min(Math.floor(v),1000000):0;
    const days={},read={};
    if(d.stats.days&&typeof d.stats.days==="object"&&!Array.isArray(d.stats.days)){
      for(const k of Object.keys(d.stats.days).slice(0,5000)){
        if(/^\d{4}-\d{2}-\d{2}$/.test(k)&&num(d.stats.days[k])>0)days[k]=num(d.stats.days[k]);
      }
    }
    if(d.stats.read&&typeof d.stats.read==="object"&&!Array.isArray(d.stats.read)){
      let cnt=0;
      for(const k of Object.keys(d.stats.read)){
        if(cnt>=100000)break;
        const i=k.indexOf(":");
        if(i<0)continue;
        const b=k.slice(0,i),n=k.slice(i+1),v=d.stats.read[k];
        if(!bookIds.has(b)||!validHadithNum(n))continue;
        if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))continue;
        read[b+":"+n]=v;cnt++;
      }
    }
    out.stats={total:num(d.stats.total),days,read};
  }
  if(Array.isArray(d.lists)){
    out.lists=d.lists.slice(0,200).map(l=>{
      if(!l||typeof l!=="object"||Array.isArray(l))return null;
      const name=str(l.name,50);
      if(name===null)return null;
      return {id:str(l.id,40)||("l"+Math.random().toString(36).slice(2,10)),
        name,ts:ts(l.ts),items:refList(l.items,2000,false)||[]};
    }).filter(Boolean);
  }
  if(d.goal&&typeof d.goal==="object"&&!Array.isArray(d.goal)){
    const daily=parseInt(d.goal.daily,10);
    out.goal={daily:isFinite(daily)?Math.max(0,Math.min(200,daily)):0,ts:ts(d.goal.ts)};
  }
  if(Array.isArray(d.activity)){
    const types=new Set(["read","fav","unfav","note","bm","list"]);
    out.activity=d.activity.slice(0,300).map(a=>{
      if(!a||typeof a!=="object"||Array.isArray(a))return null;
      if(!types.has(a.type))return null;
      const b=(a.b===""||bookIds.has(a.b))?a.b:null;
      const n=(a.n===""||validHadithNum(a.n))?String(a.n):null;
      if(b===null||n===null||typeof a.t!=="number"||!isFinite(a.t))return null;
      return {t:a.t,type:a.type,b,n,label:str(a.label,100)||""};
    }).filter(Boolean);
  }
  return out;
}
function openMyData(){
  lastFocus=document.activeElement;
  const nf=favs.length, nn=Object.keys(notesMap()).length, np=Object.keys(prog||{}).length, nr=(stats&&stats.total)||0;
  modalBody.innerHTML=`<h3>بياناتي على هذا الجهاز</h3>
    <p class="src-line" style="margin:6px 0 12px">المفضلة: ${arNum(nf)} · العلامات: ${arNum(bms.length)} · القوائم: ${arNum(lists.length)} · الملاحظات: ${arNum(nn)} · مواضع القراءة: ${arNum(np)} · أحاديث مقروءة: ${arNum(nr)}</p>
    <p class="src-line" style="margin:0 0 12px">كل هذه البيانات محفوظة على جهازك فقط. يمكنك تصديرها كملف، أو استيراد ملف صدّرته سابقًا.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button type="button" class="mini-btn" id="expBtn">تصدير بياناتي</button>
      <button type="button" class="mini-btn" id="impBtn">استيراد ملف</button>
      <button type="button" class="mini-btn" id="dataClose">إغلاق</button>
    </div>
    <input type="file" id="impFile" aria-label="استيراد نسخة احتياطية" accept="application/json,.json" style="display:none">`;
  modalBack.classList.remove("hidden");
  document.getElementById("dataClose").onclick=closeModal;
  document.getElementById("expBtn").onclick=()=>{
    const blob=new Blob([JSON.stringify(myData(),null,1)],{type:"application/json"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);
    a.download="riwaq-my-data-"+new Date().toISOString().slice(0,10)+".json";
    document.body.appendChild(a);a.click();a.remove();
    toast("تم تصدير ملف بياناتك");
  };
  const fi=document.getElementById("impFile");
  document.getElementById("impBtn").onclick=()=>fi.click();
  fi.onchange=()=>{
    const f=fi.files&&fi.files[0];if(!f)return;
    const rd=new FileReader();
    rd.onload=()=>{
      try{
        const d=sanitizeImport(JSON.parse(rd.result));
        if(!d)throw new Error("bad backup");
        if(d.favorites){favs=d.favorites;store.set(FAV_KEY,favs);}
        if(d.notes){notes=d.notes;store.set(NOTES_KEY,notes);}
        if(d.progress){prog=d.progress;store.set(PROG_KEY,prog);}
        if(d.stats){stats=d.stats;store.set(STATS_KEY,stats);}
        if(d.bookmarks){bms=d.bookmarks;store.set(BM_KEY,bms);}
        if(d.lists){lists=d.lists;store.set(LISTS_KEY,lists);}
        if(d.goal){goal=d.goal;store.set(GOAL_KEY,goal);}
        if(d.activity){acts=d.activity;store.set(ACT_KEY,acts);}
        closeModal();renderFavSection();renderLibSection();renderStats();toast("تم استيراد بياناتك");
      }catch(e){toast("الملف غير صالح");}
    };
    rd.readAsText(f);
  };
}
function renderFavSection(){
  const el=document.getElementById("favSec");if(!el)return;
  if(!favs.length){el.innerHTML=`<div class="mydata-row"><button type="button" class="mini-btn" id="myDataBtn">بياناتي (تصدير/استيراد)</button></div>`;const b=document.getElementById("myDataBtn");if(b)b.onclick=openMyData;return;}
  el.innerHTML=`<div class="mydata-row"><button type="button" class="mini-btn" id="myDataBtn">بياناتي (تصدير/استيراد)</button></div><section class="fav-sec"><h3>المفضلة (${arNum(favs.length)})</h3>`+
    favs.slice(0,50).map((f,i)=>{
      const b=BOOKS.find(x=>x.id===f.b);
      return `<div class="fav-item"><button type="button" class="fav-open" data-fi="${i}"><span class="fav-book">${b?esc(b.name):esc(f.b)} · حديث ${arNum(f.n)}</span><span class="fav-snip">${esc(f.s||"")}</span></button><button type="button" class="fav-del" data-del="${i}" aria-label="إزالة من المفضلة">×</button></div>`;
    }).join("")+`</section>`;
  el.querySelectorAll("[data-fi]").forEach(b=>b.onclick=()=>{const f=favs[+b.dataset.fi];if(f)openBook(f.b,f.n);});
  el.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{const i=+b.dataset.del;const removed=favs.splice(i,1)[0];store.set(FAV_KEY,favs);renderFavSection();toastUndo("أُزيل من المفضلة",()=>{favs.splice(Math.min(i,favs.length),0,removed);store.set(FAV_KEY,favs);renderFavSection();});});
  const mdb=document.getElementById("myDataBtn");if(mdb)mdb.onclick=openMyData;
}

/* ---- أدواتي: نافذة واحدة تجمع المفضلة والعلامات والقوائم والهدف والسجل والإحصاءات ---- */
function openFavList(){
  lastFocus=document.activeElement;
  const body=favs.length?favs.map((f,i)=>{
    const b=BOOKS.find(x=>x.id===f.b);
    return `<div class="bm-item"><button type="button" class="bm-open" data-fv="${i}"><span class="bm-book">${b?esc(b.name):esc(f.b)} · حديث ${arNum(f.n)}</span><span class="bm-snip">${esc(f.s||"")}</span></button><button type="button" class="bm-del" data-fvd="${i}" aria-label="إزالة من المفضلة">×</button></div>`;
  }).join(""):`<p class="src-line">لا توجد أحاديث في المفضلة بعد. افتح أي حديث واضغط «مفضلة».</p>`;
  modalBody.innerHTML=`<div class="modal-head"><h3 id="modalTitle">المفضلة (${arNum(favs.length)})</h3><button type="button" class="modal-close" id="closeModal" aria-label="إغلاق">إغلاق ✕</button></div>${body}
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button type="button" class="mini-btn" id="fvBack">رجوع لأدواتي</button></div>`;
  modalBack.classList.remove("hidden");
  document.getElementById("closeModal").onclick=closeModal;
  document.getElementById("fvBack").onclick=openMyTools;
  modalBody.querySelectorAll("[data-fv]").forEach(b=>b.onclick=()=>{const f=favs[+b.dataset.fv];if(f){closeModal();openBook(f.b,f.n);}});
  modalBody.querySelectorAll("[data-fvd]").forEach(b=>b.onclick=()=>{const i=+b.dataset.fvd;favs.splice(i,1);store.set(FAV_KEY,favs);toast("أُزيل من المفضلة");openFavList();});
}
function openMyTools(){
  lastFocus=document.activeElement;
  const nf=favs.length,nb=bms.length,nl=lists.length;
  const gd=(goal&&goal.daily)?goal.daily:0;
  let td=0,tot=0,st=0;
  try{td=(stats&&stats.days&&stats.days[dayStr(new Date())])||0;tot=(stats&&stats.total)||0;st=streak();}catch(e){}
  const goalTxt=gd>0?`هدف اليوم: ${arNum(td)} من ${arNum(gd)}${td>=gd?" — تم ✓":""}`:"ضع هدف قراءة يومي";
  modalBody.innerHTML=`<div class="modal-head"><h3 id="modalTitle">أدواتي وبياناتي</h3><button type="button" class="modal-close" id="closeModal" aria-label="إغلاق نافذة أدواتي">إغلاق ✕</button></div>
    <p class="src-line" style="margin:6px 0 4px">كل شيء يُحفظ في متصفح جهازك فقط.</p>
    <p class="src-line" style="margin:0 0 12px">قرأت <b>${arNum(tot)}</b> حديثًا · اليوم <b>${arNum(td)}</b> · أيام متتالية <b>${arNum(st)}</b></p>
    <div class="lib-row" style="flex-wrap:wrap;gap:8px">
      <button type="button" class="mini-btn" id="mtFav">المفضلة (${arNum(nf)})</button>
      <button type="button" class="mini-btn" id="mtBm">علاماتي (${arNum(nb)})</button>
      <button type="button" class="mini-btn" id="mtLists">قوائم القراءة (${arNum(nl)})</button>
      <button type="button" class="mini-btn" id="mtGoal">${goalTxt}</button>
      <button type="button" class="mini-btn" id="mtAct">سجل النشاط</button>
      <button type="button" class="mini-btn" id="mtData">بياناتي (تصدير/استيراد)</button>
    </div>`;
  modalBack.classList.remove("hidden");
  document.getElementById("closeModal").onclick=closeModal;
  document.getElementById("mtFav").onclick=openFavList;
  document.getElementById("mtBm").onclick=openBmList;
  document.getElementById("mtLists").onclick=()=>openLists();
  document.getElementById("mtGoal").onclick=openGoal;
  document.getElementById("mtAct").onclick=()=>openActivity();
  document.getElementById("mtData").onclick=openMyData;
}

/* ---- ٦) المكتبة الشخصية: علامات مرجعية، قوائم قراءة، هدف، سجل نشاط ---- */
const BM_KEY="riwaq_bm", LISTS_KEY="riwaq_lists", GOAL_KEY="riwaq_goal", ACT_KEY="riwaq_activity";
let bms=store.get(BM_KEY,[]); if(!Array.isArray(bms))bms=[];
let lists=store.get(LISTS_KEY,[]); if(!Array.isArray(lists))lists=[];
let goal=store.get(GOAL_KEY,null); if(!goal||typeof goal!=="object")goal={daily:0};
let acts=store.get(ACT_KEY,[]); if(!Array.isArray(acts))acts=[];
const ACT_NAMES={read:"قراءة حديث",fav:"إضافة إلى المفضلة",unfav:"إزالة من المفضلة",note:"ملاحظة على حديث",bm:"علامة مرجعية",list:"إضافة إلى قائمة قراءة"};
function logAct(type,book,h,label){
  const rec={t:Date.now(),type:type,b:book?book.id:"",n:h?String(h.n):"",label:label||""};
  acts.unshift(rec);
  if(acts.length>300)acts.length=300;
  store.set(ACT_KEY,acts);
}
const bmOf=(b,n)=>bms.find(x=>x.b===b&&String(x.n)===String(n));
const isBm=(b,n)=>!!bmOf(b,n);
/* ---- حديث اليوم على الرئيسية (نفس مصدر التنبيه اليومي) ---- */
function cairoToday(){
  try{return new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}
  catch(e){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
}
function staticHadithHref(l){
  const m=/^([a-z]+):([0-9]+)$/.exec(String(l||"").trim());
  if(!m)return "#";
  return "h/"+(m[1]==="ahmad"?"ahmed":m[1])+"/"+m[2]+".html";
}
function bindRandom(r){
  if(r)r.onclick=async function(){
    const loaded=BOOKS.filter(b=>state.books[b.id]);
    let b=loaded.length?loaded[Math.floor(Math.random()*loaded.length)]:null;
    try{
      if(!b)b=BOOKS[Math.floor(Math.random()*BOOKS.length)];
      const list=await loadBook(b);
      if(!list||!list.length)return;
      const h=list[Math.floor(Math.random()*list.length)];
      const url="h/"+b.id+"/"+h.n+".html";
      location.href=url;
    }catch(e){toast("تعذّر فتح حديث عشوائي الآن — حاول تاني",5000);}
  };
}
async function renderDaily(){
  const el=document.getElementById("dailyCard");if(!el)return;
  const today=cairoToday();
  let it=null;
  try{const c=JSON.parse(localStorage.getItem("riwaq_daily_v1")||"null");if(c&&c.k===today&&c.i&&c.i.t)it=c.i;}catch(e){}
  if(!it){
    try{
      const w=await (await fetch("d-daily.json",{cache:"force-cache"})).json();
      const row=(w&&w.days||[]).find(x=>x&&x.d===today);
      if(row&&row.t)it={t:row.t,b:row.b,n:row.n,l:row.l};
    }catch(e){}
  }
  if(!it){el.innerHTML="";return;}
  const long=(it.t||"").length>230;
  el.innerHTML=`<section class="daily-card" aria-label="حديث اليوم">
    <div class="dc-k">حديث اليوم</div>
    <p class="dc-t${long?" dc-long":""}">«${esc(it.t)}»</p>
    <div class="dc-s">${esc(it.b)} · حديث ${arNum(it.n)}${it.l?` · <a href="${staticHadithHref(it.l)}">اقرأ الحديث كاملًا</a>`:""}</div>
    <div class="dc-acts">
      <button type="button" class="mini-btn" id="dcImg">صورة</button>
      <button type="button" class="mini-btn" id="dcCopy">نسخ</button>
    </div>
  </section>`;
  const dcBookId=(String(it.l||"").split(":")[0]||"").replace("ahmad","ahmed");
  const dcBook=BOOKS.find(b=>b.id===dcBookId)||{id:dcBookId||"daily",name:it.b,src:""};
  const dcImg=document.getElementById("dcImg");
  if(dcImg)dcImg.onclick=()=>shareImage(dcBook,{t:it.t,n:it.n},dcImg);
  const dcCopy=document.getElementById("dcCopy");
  if(dcCopy)dcCopy.onclick=async()=>{
    const txt=it.t+"\n\n"+it.b+" — حديث "+arNum(it.n);
    try{await navigator.clipboard.writeText(txt);toast("تم النسخ");}
    catch(e){toast("تعذّر النسخ — حدّد النص يدويًا");}
  };

}
function renderLibSection(){
  const el=document.getElementById("libSec");if(!el)return;
  let today=0;
  try{today=(stats&&stats.days&&stats.days[dayStr(new Date())])||0;}catch(e){}
  const gTxt=goal&&goal.daily>0?`هدف اليوم: ${arNum(today)} من ${arNum(goal.daily)}`:"ضع هدف قراءة يومي";
  el.innerHTML=`<div class="lib-row">
    <button type="button" class="mini-btn" id="libBm">علاماتي (${arNum(bms.length)})</button>
    <button type="button" class="mini-btn" id="libLists">قوائم القراءة (${arNum(lists.length)})</button>
    <button type="button" class="mini-btn" id="libGoal">${gTxt}</button>
    <button type="button" class="mini-btn" id="libAct">سجل النشاط</button>
  </div>`;
  document.getElementById("libBm").onclick=openBmList;
  document.getElementById("libLists").onclick=openLists;
  document.getElementById("libGoal").onclick=openGoal;
  document.getElementById("libAct").onclick=openActivity;
}
function openBm(book,h){
  lastFocus=document.activeElement;
  const cur=bmOf(book.id,h.n);
  modalBody.innerHTML=`<h3>علامة مرجعية — حديث ${arNum(h.n)} · ${esc(book.name)}</h3>
    <p class="src-line" style="margin:6px 0 10px">الوسم يساعدك على إيجاد الحديث لاحقًا (مثل: «مراجعة» أو «للخطبة»). اختياري، وكل شيء يُحفظ على جهازك فقط.</p>
    <input id="bmLabel" type="text" maxlength="60" value="${cur?esc(cur.label||""):""}" placeholder="وسم اختياري" aria-label="وسم العلامة" style="width:100%;font-family:var(--ui);font-size:15px;border-radius:12px;border:1px solid var(--line);background:var(--field);color:var(--ink);padding:10px">
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
      <button type="button" class="mini-btn" id="bmSave">${cur?"حفظ الوسم":"إضافة العلامة"}</button>
      ${cur?'<button type="button" class="mini-btn" id="bmDel">حذف العلامة</button>':""}
      <button type="button" class="mini-btn" id="bmClose">إغلاق</button>
    </div>`;
  modalBack.classList.remove("hidden");
  const box=document.getElementById("bmLabel");if(box)box.focus();
  document.getElementById("bmClose").onclick=closeModal;
  document.getElementById("bmSave").onclick=()=>{
    const label=(box.value||"").trim();
    const ex=bmOf(book.id,h.n);
    if(ex){ex.label=label;ex.ts=Date.now();}
    else{bms.unshift({b:book.id,n:String(h.n),s:(h.t||"").replace(/\s+/g," ").slice(0,90),label:label,ts:Date.now()});logAct("bm",book,h,label);}
    store.set(BM_KEY,bms);closeModal();renderLibSection();refreshList();toast(ex?"حُفظ الوسم":"أُضيفت العلامة المرجعية");
  };
  const dl=document.getElementById("bmDel");
  if(dl)dl.onclick=()=>{
    bms=bms.filter(x=>!(x.b===book.id&&String(x.n)===String(h.n)));
    store.set(BM_KEY,bms);closeModal();renderLibSection();refreshList();toast("حُذفت العلامة");
  };
}
function openBmList(){
  lastFocus=document.activeElement;
  const body=bms.length?bms.map((f,i)=>{
    const b=BOOKS.find(x=>x.id===f.b);
    return `<div class="bm-item"><button type="button" class="bm-open" data-bi="${i}"><span class="bm-book">${b?esc(b.name):esc(f.b)} · حديث ${arNum(f.n)}</span>${f.label?`<span class="bm-label">${esc(f.label)}</span>`:""}<span class="bm-snip">${esc(f.s||"")}</span></button><button type="button" class="bm-del" data-bd="${i}" aria-label="حذف العلامة">×</button></div>`;
  }).join(""):`<p class="src-line">لا توجد علامات بعد. افتح أي حديث واضغط «علامة».</p>`;
  modalBody.innerHTML=`<h3>علاماتي المرجعية (${arNum(bms.length)})</h3>${body}
    <div style="display:flex;gap:8px;margin-top:12px"><button type="button" class="mini-btn" id="bmListClose">إغلاق</button></div>`;
  modalBack.classList.remove("hidden");
  document.getElementById("bmListClose").onclick=closeModal;
  modalBody.querySelectorAll("[data-bi]").forEach(btn=>btn.onclick=()=>{const f=bms[+btn.dataset.bi];if(f){closeModal();openBook(f.b,Number(f.n));}});
  modalBody.querySelectorAll("[data-bd]").forEach(btn=>btn.onclick=()=>{bms.splice(+btn.dataset.bd,1);store.set(BM_KEY,bms);renderLibSection();openBmList();toast("حُذفت العلامة");});
}
function openLists(renameIdx,delIdx){
  lastFocus=document.activeElement;
  const rows=lists.length?lists.map((l,i)=>{
    const head=(i===renameIdx)
      ?`<div class="list-head"><input id="renameIn" type="text" maxlength="50" value="${esc(l.name)}" aria-label="اسم القائمة" style="flex:1;min-width:120px;font-family:var(--ui);font-size:14.5px;border-radius:10px;border:1px solid var(--line);background:var(--field);color:var(--ink);padding:8px"><button type="button" class="mini-btn" data-lrsave="${i}">حفظ</button><button type="button" class="mini-btn" data-lrcancel="${i}">إلغاء</button></div>`
      :`<div class="list-head"><b>${esc(l.name)}</b><span class="list-count">${arNum(l.items.length)} حديث</span></div>`;
    const items=l.items.length?l.items.map((it,j)=>{const b=BOOKS.find(x=>x.id===it.b);return `<div class="bm-item"><button type="button" class="bm-open" data-lo="${i}:${j}"><span class="bm-book">${b?esc(b.name):esc(it.b)} · حديث ${arNum(it.n)}</span><span class="bm-snip">${esc(it.s||"")}</span></button><button type="button" class="bm-del" data-lr="${i}:${j}" aria-label="إزالة من القائمة">×</button></div>`;}).join(""):`<p class="src-line">القائمة فاضية. من أي حديث اضغط «قائمة» لتضيفه.</p>`;
    const acts=(i===delIdx)
      ?`<div class="list-acts"><span class="src-line">تأكيد حذف القائمة «${esc(l.name)}»؟ الأحاديث نفسها لا تُحذف.</span><button type="button" class="mini-btn danger-btn" data-ldelyes="${i}">نعم، احذف</button><button type="button" class="mini-btn" data-ldelno="${i}">تراجع</button></div>`
      :`<div class="list-acts"><button type="button" class="mini-btn" data-lrn="${i}">تغيير الاسم</button><button type="button" class="mini-btn" data-ldel="${i}">حذف القائمة</button></div>`;
    return `<div class="list-box">${head}${items}${acts}</div>`;
  }).join(""):`<p class="src-line">لا توجد قوائم بعد. أنشئ قائمة ثم أضف إليها أحاديث.</p>`;
  modalBody.innerHTML=`<h3>قوائم القراءة</h3>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><input id="listNew" type="text" maxlength="50" placeholder="اسم قائمة جديدة" aria-label="اسم قائمة جديدة" style="flex:1;min-width:150px;font-family:var(--ui);font-size:15px;border-radius:12px;border:1px solid var(--line);background:var(--field);color:var(--ink);padding:10px"><button type="button" class="mini-btn" id="listAdd">إنشاء</button></div>
    ${rows}
    <div style="display:flex;gap:8px;margin-top:12px"><button type="button" class="mini-btn" id="listsClose">إغلاق</button></div>`;
  modalBack.classList.remove("hidden");
  document.getElementById("listsClose").onclick=closeModal;
  const ni=document.getElementById("listNew");
  document.getElementById("listAdd").onclick=()=>{
    const nm=(ni.value||"").trim();
    if(!nm){toast("اكتب اسم القائمة");return;}
    lists.push({id:"l"+Date.now().toString(36),name:nm,ts:Date.now(),items:[]});
    store.set(LISTS_KEY,lists);renderLibSection();openLists();toast("أُنشئت القائمة");
  };
  modalBody.querySelectorAll("[data-lo]").forEach(btn=>btn.onclick=()=>{const[i,j]=btn.dataset.lo.split(":").map(Number);const it=lists[i]&&lists[i].items[j];if(it){closeModal();openBook(it.b,Number(it.n));}});
  modalBody.querySelectorAll("[data-lr]").forEach(btn=>btn.onclick=()=>{const[i,j]=btn.dataset.lr.split(":").map(Number);if(lists[i])lists[i].items.splice(j,1);store.set(LISTS_KEY,lists);renderLibSection();openLists();toast("أُزيل من القائمة");});
  modalBody.querySelectorAll("[data-lrn]").forEach(btn=>btn.onclick=()=>openLists(+btn.dataset.lrn,-1));
  modalBody.querySelectorAll("[data-lrcancel]").forEach(btn=>btn.onclick=()=>openLists(-1,-1));
  modalBody.querySelectorAll("[data-lrsave]").forEach(btn=>btn.onclick=()=>{
    const i=+btn.dataset.lrsave,l=lists[i],inp=document.getElementById("renameIn");
    const nm=inp?(inp.value||"").trim():"";
    if(l&&nm){l.name=nm.slice(0,50);store.set(LISTS_KEY,lists);renderLibSection();toast("تم تغيير الاسم");}
    openLists(-1,-1);
  });
  modalBody.querySelectorAll("[data-ldel]").forEach(btn=>btn.onclick=()=>openLists(-1,+btn.dataset.ldel));
  modalBody.querySelectorAll("[data-ldelno]").forEach(btn=>btn.onclick=()=>openLists(-1,-1));
  modalBody.querySelectorAll("[data-ldelyes]").forEach(btn=>btn.onclick=()=>{lists.splice(+btn.dataset.ldelyes,1);store.set(LISTS_KEY,lists);renderLibSection();openLists();toast("حُذفت القائمة");});
}
function openAddToList(book,h){
  lastFocus=document.activeElement;
  const rows=lists.length?lists.map((l,i)=>`<div class="list-pick"><span>${esc(l.name)}</span><button type="button" class="mini-btn${inList(l,book.id,h.n)?" on":""}" data-pick="${i}">${inList(l,book.id,h.n)?"موجود ✓":"أضف"}</button></div>`).join(""):`<p class="src-line">لا توجد قوائم بعد. أنشئ واحدة من هنا.</p>`;
  modalBody.innerHTML=`<h3>أضف حديث ${arNum(h.n)} إلى قائمة</h3>${rows}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><input id="listNew2" type="text" maxlength="50" placeholder="اسم قائمة جديدة" aria-label="اسم قائمة جديدة" style="flex:1;min-width:140px;font-family:var(--ui);font-size:15px;border-radius:12px;border:1px solid var(--line);background:var(--field);color:var(--ink);padding:10px"><button type="button" class="mini-btn" id="listAdd2">إنشاء وإضافة</button></div>
    <div style="display:flex;gap:8px;margin-top:12px"><button type="button" class="mini-btn" id="pickClose">إغلاق</button></div>`;
  modalBack.classList.remove("hidden");
  document.getElementById("pickClose").onclick=closeModal;
  const ni=document.getElementById("listNew2");
  document.getElementById("listAdd2").onclick=()=>{
    const nm=(ni.value||"").trim();
    if(!nm){toast("اكتب اسم القائمة");return;}
    lists.push({id:"l"+Date.now().toString(36),name:nm,ts:Date.now(),items:[{b:book.id,n:String(h.n),s:(h.t||"").replace(/\s+/g," ").slice(0,90),ts:Date.now()}]});
    store.set(LISTS_KEY,lists);logAct("list",book,h,nm);closeModal();renderLibSection();refreshList();toast("أُضيف إلى «"+nm+"»");
  };
  modalBody.querySelectorAll("[data-pick]").forEach(btn=>btn.onclick=()=>{
    const l=lists[+btn.dataset.pick];if(!l)return;
    if(inList(l,book.id,h.n)){l.items=l.items.filter(x=>!(x.b===book.id&&String(x.n)===String(h.n)));toast("أُزيل من «"+l.name+"»");}
    else{l.items.push({b:book.id,n:String(h.n),s:(h.t||"").replace(/\s+/g," ").slice(0,90),ts:Date.now()});logAct("list",book,h,l.name);toast("أُضيف إلى «"+l.name+"»");}
    store.set(LISTS_KEY,lists);renderLibSection();refreshList();openAddToList(book,h);
  });
}
function openGoal(){
  lastFocus=document.activeElement;
  const cur=goal&&goal.daily?goal.daily:0;
  modalBody.innerHTML=`<h3>هدف القراءة اليومي</h3>
    <p class="src-line" style="margin:6px 0 10px">عدد الأحاديث التي تريد المرور عليها كل يوم. يُحسب من قراءتك الفعلية داخل الموقع، ويظهر في شريط إحصاءاتك.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">${[0,3,5,10,20].map(n=>`<button type="button" class="mini-btn${cur===n?" on":""}" data-gv="${n}">${n===0?"بلا هدف":arNum(n)}</button>`).join("")}</div>
    <input id="goalIn" type="number" min="0" max="200" inputmode="numeric" value="${cur}" aria-label="هدف القراءة اليومي" style="width:120px;font-family:var(--ui);font-size:15px;border-radius:12px;border:1px solid var(--line);background:var(--field);color:var(--ink);padding:10px">
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button type="button" class="mini-btn" id="goalSave">حفظ الهدف</button><button type="button" class="mini-btn" id="goalClose">إغلاق</button></div>`;
  modalBack.classList.remove("hidden");
  const inp=document.getElementById("goalIn");
  modalBody.querySelectorAll("[data-gv]").forEach(b=>b.onclick=()=>{inp.value=b.dataset.gv;});
  document.getElementById("goalClose").onclick=closeModal;
  document.getElementById("goalSave").onclick=()=>{
    let n=parseInt(inp.value,10);if(!(n>=0))n=0;if(n>200)n=200;
    goal={daily:n,ts:Date.now()};store.set(GOAL_KEY,goal);
    closeModal();renderStats();renderLibSection();toast(n?("هدفك اليومي: "+arNum(n)+" حديثًا"):"أُلغي الهدف اليومي");
  };
}
function openActivity(askClear){
  lastFocus=document.activeElement;
  const day=dayStr(new Date());
  const cnt={};for(const a of acts){cnt[a.type]=(cnt[a.type]||0)+1;}
  const todayN=acts.filter(a=>dayStr(new Date(a.t))===day).length;
  const rows=acts.slice(0,30).map(a=>{
    const b=BOOKS.find(x=>x.id===a.b);
    const d=new Date(a.t);
    const hh=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
    const nm=ACT_NAMES[a.type]||a.type;
    return `<div class="act-item"><span class="act-when">${esc(dayStr(d))} ${hh}</span><span class="act-what">${esc(nm)}${a.n?` — حديث ${arNum(a.n)}${b?" · "+esc(b.name):""}`:""}${a.label?" · "+esc(a.label):""}</span></div>`;
  }).join("");
  const summary=Object.keys(ACT_NAMES).map(k=>cnt[k]?`${ACT_NAMES[k]}: ${arNum(cnt[k])}`:"").filter(Boolean).join(" · ");
  modalBody.innerHTML=`<h3>سجل النشاط</h3>
    <p class="src-line" style="margin:6px 0 10px">نشاطك على هذا الجهاز فقط. آخر ${arNum(Math.min(acts.length,30))} من ${arNum(acts.length)} حركة. اليوم: ${arNum(todayN)} حركة.</p>
    ${summary?`<p class="src-line" style="margin:0 0 10px">${esc(summary)}</p>`:""}
    ${rows||`<p class="src-line">لا نشاط مسجل بعد.</p>`}
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">${askClear?`<span class="src-line">تأكيد مسح سجل النشاط؟ لا يؤثر على المفضلة ولا الملاحظات ولا الإحصاءات.</span><button type="button" class="mini-btn danger-btn" id="actYes">نعم، امسح</button><button type="button" class="mini-btn" id="actNo">تراجع</button>`:`<button type="button" class="mini-btn danger-btn" id="actClear">مسح السجل</button>`}<button type="button" class="mini-btn" id="actClose">إغلاق</button></div>`;
  modalBack.classList.remove("hidden");
  document.getElementById("actClose").onclick=closeModal;
  const ac=document.getElementById("actClear");
  if(ac)ac.onclick=()=>openActivity(true);
  const an=document.getElementById("actNo");
  if(an)an.onclick=()=>openActivity(false);
  const ay=document.getElementById("actYes");
  if(ay)ay.onclick=()=>{acts=[];store.set(ACT_KEY,acts);renderLibSection();openActivity(false);toast("مُسح السجل");};
}
function inList(l,b,n){return l.items.some(x=>x.b===b&&String(x.n)===String(n));}

/* ---- ٢) المتابعة من حيث توقفت ---- */
const PROG_KEY="riwaq_prog";
let prog=store.get(PROG_KEY,{});
if(!prog||typeof prog!=="object")prog={};
function saveProg(bookId,n){
  n=String(n);
  if(prog[bookId]===n)return;
  prog[bookId]=n;store.set(PROG_KEY,prog);
}
function renderResumeChip(){
  const w=document.getElementById("resumeWrap");if(!w)return;
  const book=state.currentBook;
  const p=book?prog[book.id]:null;
  const show=!!(p&&state.direct===null&&!state.query&&!state.chapter&&!state.resumeFrom&&state.tab==="all"&&state.books[book.id]);
  if(!show){w.innerHTML="";return;}
  w.innerHTML=`<button type="button" class="mini-btn" id="resumeBtn">كمّل من حيث وقفت: حديث ${arNum(p)}</button>`;
  document.getElementById("resumeBtn").onclick=()=>{state.resumeFrom=prog[book.id];refreshList();};
}

/* ---- ٣) حجم الخط ---- */
const FONT_KEY="riwaq_font";
const FONT_STEPS=[15.5,16.5,18,20,22.5];
const FONT_NAMES=["صغير جدًا","صغير","عادي","كبير","كبير جدًا"];
let fontIdx=store.get(FONT_KEY,2);
if(!(fontIdx>=0&&fontIdx<FONT_STEPS.length))fontIdx=2;
function applyFont(){document.documentElement.style.setProperty("--hsize",FONT_STEPS[fontIdx]+"px");}
/* ---- تباعد الأسطر ---- */
const LEAD_KEY="riwaq_lead", LEAD_STEPS=[1.9,2.2,2.5], LEAD_NAMES=["مريح","أوسع","الأوسع"];
let leadIdx=store.get(LEAD_KEY,1);
if(!(leadIdx>=0&&leadIdx<LEAD_STEPS.length))leadIdx=1;
function applyLead(){document.documentElement.style.setProperty("--hlead",LEAD_STEPS[leadIdx]);}
applyLead();

/* ---- ٤) مشاركة الحديث كصورة ---- */
async function hadithImage(book,h){
  /* IBM Plex Sans Arabic هو خط الواجهة المحمّل فعلًا في index.html؛
     ننتظر جاهزيته قبل الرسم حتى لا تسقط الصورة لخط بديل. */
  try{if(document.fonts&&document.fonts.load)await Promise.all([
    document.fonts.load("700 46px 'IBM Plex Sans Arabic'"),
    document.fonts.load("30px 'IBM Plex Sans Arabic'"),
    document.fonts.load("44px 'Noto Naskh Arabic'")]);}catch(e){}
  const full=h.t.trim();
  const body=full; /* النص كامل دائماً: الصورة تتمدد طولياً ولا تقص المتن */
  const W=1080,pad=64,fontPx=full.length>6000?30:(full.length>3000?34:44),lh=Math.round(fontPx*1.9);
  const cv=document.createElement("canvas");
  let ctx=cv.getContext("2d");
  ctx.direction="rtl";
  ctx.font=fontPx+"px 'Noto Naskh Arabic','Amiri','Traditional Arabic',serif";
  const maxW=W-2*pad;
  const words=body.split(/\s+/),lines=[];let line="";
  for(const w of words){
    const t=line?line+" "+w:w;
    if(line&&ctx.measureText(t).width>maxW){lines.push(line);line=w;}else line=t;
  }
  if(line)lines.push(line);
  const headH=170,footLines=3,footH=60+footLines*44;
  const H=headH+lines.length*lh+footH+40;
  cv.width=W;cv.height=H;
  ctx=cv.getContext("2d");ctx.direction="rtl";
  const dark=document.documentElement.getAttribute("data-theme")==="dark";
  ctx.fillStyle=dark?"#0B1220":"#F8F5EE";ctx.fillRect(0,0,W,H);
  ctx.fillStyle=dark?"#131C2E":"#FFFFFF";ctx.fillRect(28,28,W-56,H-56);
  ctx.strokeStyle=dark?"#D4AF6A":"#C5A059";ctx.lineWidth=3;ctx.strokeRect(14,14,W-28,H-28);
  ctx.lineWidth=1;ctx.strokeRect(28,28,W-56,H-56);
  ctx.fillStyle=dark?"#E5CE9C":"#123C2E";ctx.textAlign="center";
  ctx.font="700 46px 'IBM Plex Sans Arabic','Noto Naskh Arabic',sans-serif";
  ctx.fillText("رواق الحديث",W/2,86);
  ctx.strokeStyle=dark?"#D4AF6A":"#C5A059";ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(pad,116);ctx.lineTo(W-pad,116);ctx.stroke();
  ctx.fillStyle=dark?"#F3F1EA":"#1D2321";ctx.textAlign="right";
  ctx.font=fontPx+"px 'Noto Naskh Arabic','Amiri','Traditional Arabic',serif";
  let y=headH+lh-20;
  for(const ln of lines){ctx.fillText(ln,W-pad,y);y+=lh;}
  y+=16;
  ctx.strokeStyle=dark?"#2A3A5C":"#E3D9C2";ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(W-pad,y);ctx.stroke();
  ctx.fillStyle=dark?"#A9B6C9":"#4E5F56";ctx.font="30px 'IBM Plex Sans Arabic','Noto Naskh Arabic',sans-serif";
  y+=48;
  ctx.fillText("— "+book.name+"، حديث رقم "+arNum(h.n),W-pad,y);y+=44;
  if(h.g&&h.g.length){
    const gl=h.g.slice(0,2).map(x=>x[0]+": "+x[1]).join(" · ");
    ctx.fillText("التخريج: "+gl,W-pad,y);y+=44;
  }
  const sn=srcInfo(book)[0];
  ctx.fillText("المصدر: "+sn,W-pad,y);y+=44;
  return new Promise(res=>cv.toBlob(b=>res(b),"image/png"));
}
async function shareImage(book,h,btn){
  if(btn)btn.disabled=true;
  try{
    const blob=await hadithImage(book,h);
    if(!blob)throw new Error("no blob");
    const fname="hadith-"+book.id+"-"+String(h.n).replace(/[^\d\w]+/g,"_")+".png";
    const file=new File([blob],fname,{type:"image/png"});
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file],title:book.name+" · حديث "+arNum(h.n)});}catch(e){if(e&&e.name!=="AbortError")throw e;}
    }else{
      const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=fname;
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),10000);
      toast("نُزّلت صورة الحديث");
    }
  }catch(e){toast("تعذّر إنشاء الصورة");}
  if(btn)btn.disabled=false;
}

/* ---- ٥) الأبواب والموضوعات ---- */
function getChapters(book){
  const list=state.books[book.id];if(!list)return null;
  if(book.id==="ahmed"){
    const out=[];let cur=null;
    list.forEach((h,i)=>{
      const k=h.k||"";
      if(!k)return;
      if(!cur||cur[0]!==k){cur=[k,i,i];out.push(cur);}else cur[2]=i;
    });
    return out.length?out:null;
  }
  if(CHAPTERS&&CHAPTERS[book.id])return CHAPTERS[book.id];
  return null;
}
function openChapters(book){
  const ch=getChapters(book);
  const mb=document.getElementById("modalBody");
  lastFocus=document.activeElement;
  if(!ch||!ch.length){
    mb.innerHTML=`<h3>الأبواب</h3><p class="src-line" style="margin:10px 0">الأبواب غير متوفرة في مصدر بيانات هذا الكتاب، ولا نضيف تقسيمًا من عندنا.</p><button type="button" class="mini-btn" id="chClose">إغلاق</button>`;
  }else{
    mb.innerHTML=`<h3>أبواب ${esc(book.name)} (${arNum(ch.length)})</h3><div class="chap-list">`+
      ch.map((c,i)=>`<button type="button" class="chap-item" data-ch="${i}"><span>${esc(c[0])}</span><span class="chap-cnt">${arNum(c[2]-c[1]+1)} حديثًا</span></button>`).join("")+
      `</div><button type="button" class="mini-btn" id="chClose">إغلاق</button>`;
    mb.querySelectorAll("[data-ch]").forEach(b=>b.onclick=()=>{
      const c=ch[+b.dataset.ch];
      state.chapter={name:c[0],from:c[1],to:c[2]};
      state.browse=false;state.resumeFrom=null;state.query="";state.tab="all";
      state.direct=null;state.directIdx=null;
      const inp=document.getElementById("q");if(inp)inp.value="";
      closeModal();
      try{history.replaceState({sh:1},"",location.pathname);}catch(e){}
      refreshList();
      setTimeout(()=>{const l=document.getElementById("list");if(l)l.scrollIntoView({behavior:"smooth",block:"start"});},200);
    });
  }
  const cl=mb.querySelector("#chClose");if(cl)cl.onclick=closeModal;
  modalBack.classList.remove("hidden");
}
const TOPICS=[
["الصلاة",["الصلاة","صلاة"]],
["الصيام",["الصيام","الصوم"]],
["الزكاة",["الزكاة","زكاة"]],
["الحج والعمرة",["الحج","العمرة"]],
["الطهارة",["الطهارة","الوضوء","الغسل"]],
["الإيمان",["الإيمان","التوحيد"]],
["الدعاء",["الدعاء","الذكر","دعا"]],
["الأخلاق",["الأخلاق","الخلق","الأدب"]],
["الصدقة",["الصدقة","صدقة"]],
["الجهاد",["الجهاد","جهاد"]],
["النكاح",["النكاح","الزواج","تزوج"]],
["الجنائز",["الجنازة","الجنائز","الميت"]],
["العلم",["العلم","العالم"]],
["الزهد",["الزهد","زهد","زاهد","الزهادة","الرقاق"]],
["التوبة",["التوبة","تاب"]],
["القرآن",["القرآن","سورة","آية"]],
["الرزق والتجارة",["الرزق","رزق","التجارة","البيوع","البيع"]],
["بر الوالدين",["الوالدين","والديه","والدي","بر الوالدين","أمه وأبيه"]],
["الصبر",["الصبر","صبر","يصبر","صابر"]],
["الاستغفار",["الاستغفار","أستغفر"]],
["النية",["النية","نوى","النيات"]],
["صلة الرحم",["الرحم","صلة الرحم"]],
["الكذب",["الكذب","كذب","يكذب"]],
["الغيبة والنميمة",["الغيبة","غيبة","النميمة","نميمة","اغتاب","يغتاب","النمام"]],
["الربا",["الربا","ربا"]],
["الحسد",["الحسد","حسد","يحسد","حاسد","حسدا"]],
["الشكر",["الشكر","شكر","الشاكرين","الشكور"]],
["الصدق",["الصدق","صدق","يصدق"]],
["الأمانة",["الأمانة","أمانة","الخيانة","خيانة","غدر","الغادر","الخائن","أمانات"]],
["التسبيح",["التسبيح","سبحان","يسبح"]],
["الأذان",["الأذان","أذان"]],
["المساجد",["المسجد","المساجد"]],
["الجمعة",["الجمعة","العيد"]],
["الحيض والنفاس",["الحيض","النفاس","المستحاضة"]],
["الميراث",["الميراث","الفرائض","الوصية"]],
["الطلاق",["الطلاق","طلق","الخلع"]],
["العتق والرق",["العتق","الرق","أعتق"]],
["الحدود",["الحدود","الحد","الزنا","السرقة"]],
["الأشربة والخمر",["الخمر","الأشربة","النبيذ"]],
["الأطعمة",["الأطعمة","الطعام","الذبائح"]],
["اللباس والزينة",["اللباس","لباس","الزينة","زينة","ثوب","الحلي"]],
["الطب والمرض",["الطب","المرض","الرقية","الدواء","دواء","الحجامة","المريض"]],
["الفتن وأشراط الساعة",["الفتن","الساعة","الفتنة"]],
["الجنة والنار",["الجنة","النار"]],
["فضل الصحابة",["الصحابة","أصحاب النبي","فضائل الصحابة"]],
["رمضان",["رمضان"]],
["التوكل واليقين",["التوكل","اليقين","المتوكل","يتوكل","مستيقن"]],
["حقوق المسلم",["حق المسلم","حقوق"]],
["النساء والأولاد",["النساء","الولد","الأولاد"]],
["الأيمان والنذور",["حلف","يحلف","أقسم","النذر","نذر","الكفارة","كفارة"]],
["السفر",["السفر","المسافر"]],
["الرؤيا والمنام",["الرؤيا","المنام","الحلم"]]
];
/* ==================== تصميم قسم «تصفح بالموضوعات» (نسخة قابلة للمعاينة) ==================== */
const TP_ICONS=[
 '<path d="M4 21V11l8-7 8 7v10"/><path d="M10 21v-6h4v6"/>',
 '<path d="M4 5h6a2 2 0 012 2v12a2 2 0 00-2-2H4z"/><path d="M20 5h-6a2 2 0 00-2 2v12a2 2 0 012-2h6z"/>',
 '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/>',
 '<path d="M12 20s-7-4.6-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.4-7 10-7 10z"/>',
 '<path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-2.7L7 19l1-6-4-4 5.5-.5z"/>',
 '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 '<path d="M6 3h12v18l-6-4-6 4z"/>',
 '<path d="M12 4l7 4v5c0 4-3 6.5-7 7-4-.5-7-3-7-7V8z"/>',
 '<rect x="4" y="6" width="16" height="13" rx="3"/><path d="M8 6V4h8v2"/>',
 '<path d="M5 19l6-6 4 3 5-7"/>',
 '<path d="M4 12h16"/><path d="M12 4v16"/>',
 '<circle cx="12" cy="12" r="7"/><path d="M9 12h6"/>'
];
const TP_ICO_S="0,5,8,0,3,4,3,3,8,6,3,5,1,3,3,1,9,3,3,3,1,3,7,7,8,7,3,7,7,3,0,0,0,2,8,7,8,6,8,8,8,2,4,4,4,5,4,3,3,6,9,5";
const TOPIC_COUNTS={0:6396,1:1081,2:433,3:1556,4:1401,5:789,6:4668,7:651,8:1472,9:300,10:481,11:855,12:1690,13:19,14:976,15:3427,16:732,17:155,18:278,19:265,20:176,21:230,22:490,23:54,24:241,25:53,26:77,27:529,28:222,29:712,30:320,31:2342,32:1182,33:236,34:453,35:485,36:501,37:401,38:654,39:1269,40:790,41:610,42:1466,43:4408,44:802,45:897,46:217,47:37,48:2184,49:959,50:873,51:470};
const tpDesign=()=>{try{return new URLSearchParams(location.search).get("tpd")||"a";}catch(e){return "a";}};
const arCount=n=>arNum(String(n).replace(/\B(?=(\d{3})+(?!\d))/g,"٬"));
let TOPIC_COUNTS_LIVE=null,tpTotal=0;
const tpCount=i=>{
  if(TOPIC_COUNTS_LIVE&&typeof TOPIC_COUNTS_LIVE[i]==="number")return TOPIC_COUNTS_LIVE[i];
  return TOPIC_COUNTS[i]||0;
};
/* تحميل أعداد المواضيع المحسوبة بنفس خوارزمية المطابقة (تُولَّد من البيانات) */
function loadTopicCounts(){
  return fetch((window.__RIWAQ_TOPICS_URL||BASE+"d-topics.json"),{cache:"force-cache"})
    .then(r=>r.ok?r.json():null)
    .then(d=>{
      if(!d||!d.counts)return null;
      TOPIC_COUNTS_LIVE=d.counts;
      const el=document.getElementById("topics");
      if(el&&!state.query)renderTopics(state.view==="topics");
      return d;
    })
    .catch(()=>null);
}
/* ---- مسار الموضوع: تقدّم وحفظ ومراجعة متباعدة اختيارية (بند ٢٢) ---- */
const TP_PROG_KEY="riwaq_tp_prog",TP_IV=[1,3,7,30,90];
function tpProgAll(){try{return JSON.parse(localStorage.getItem(TP_PROG_KEY)||"{}")||{};}catch(e){return {};}}
function tpKey(book,h){return book.id+":"+h.n;}
function tpState(i){return tpProgAll()[String(i)]||{};}
function tpMark(i,book,h,on){
  const a=tpProgAll(),k=String(i);a[k]=a[k]||{};
  const key=tpKey(book,h);
  if(on){const prev=a[k][key];a[k][key]={d:Date.now(),i:(prev&&prev.d)?Math.min((prev.i||0)+1,TP_IV.length-1):0};}
  else delete a[k][key];
  try{localStorage.setItem(TP_PROG_KEY,JSON.stringify(a));}catch(e){}
  return !!(a[k]&&a[k][key]);
}
function tpDue(i){const st=tpState(i),now=Date.now(),out=[];for(const k in st){const r=st[k]||{};const iv=TP_IV[Math.min(r.i||0,TP_IV.length-1)];if(now-(r.d||0)>=iv*86400000)out.push(k);}return out;}
const tpSorted=()=>TOPICS.map((t,i)=>({t,i})).sort((a,b)=>tpCount(b.i)-tpCount(a.i));
const tpIco=n=>{const k=TOPICS.findIndex(t=>t[0]===n);const v=+((TP_ICO_S.split(",")[k])||1);return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(TP_ICONS[v]||TP_ICONS[1])+'</svg>';};
function tpCardsHTML(list,attr,design){
  if(design==="b"){
    return '<div class="tpb-grid">'+list.map(({t,i})=>{
      const c=tpCount(i);
      return `<button type="button" class="tpb-card" ${attr}="${i}"><span class="tpb-ring">${tpIco(t[0])}</span><span class="tpb-txt"><span class="tpb-n">${esc(t[0])}</span><span class="tpb-c">${arCount(c)} حديثًا</span></span></button>`;
    }).join("")+'</div>';
  }
  return '<div class="tp-grid">'+list.map(({t,i})=>{
    const c=tpCount(i);
    return `<button type="button" class="tp-card" ${attr}="${i}"><span class="tp-ico">${tpIco(t[0])}</span><span class="tp-txt"><span class="tp-n">${esc(t[0])}</span><span class="tp-c">${arCount(c)} حديثًا</span></span></button>`;
  }).join("")+'</div>';
}
function renderTopics(showAll){
  const el=document.getElementById("topics");if(!el)return;
  const d=tpDesign();
  if(d==="a"||d==="b"){
    const top=showAll?tpSorted():tpSorted().slice(0,8);
    el.innerHTML=tpCardsHTML(top,"data-tp",d)+
      (showAll?"":`<button type="button" class="chip" id="tpAll" style="margin-top:10px">كل المواضيع (${arNum(TOPICS.length)})</button>`);
    el.querySelectorAll("[data-tp]").forEach(b=>b.onclick=()=>runTopic(TOPICS[+b.dataset.tp]));
    const all=document.getElementById("tpAll");if(all)all.onclick=openAllTopics;
    return;
  }
  el.innerHTML=`<div class="topics-seg">`+
    (showAll?TOPICS:TOPICS.slice(0,8)).map((t,i)=>`<button type="button" class="chip" data-tp="${showAll?TOPICS.indexOf(t):i}">${esc(t[0])}</button>`).join("")+
    (showAll?"":`<button type="button" class="chip" id="tpAll">كل المواضيع (${arNum(TOPICS.length)})</button>`)+`</div>`;
  el.querySelectorAll("[data-tp]").forEach(b=>b.onclick=()=>runTopic(TOPICS[+b.dataset.tp]));
  const all=document.getElementById("tpAll");if(all)all.onclick=openAllTopics;
}
function openAllTopics(){
  const mb=document.getElementById("modalBody");
  lastFocus=document.activeElement;
  const d=tpDesign();
  if(d==="a"||d==="b"){
    mb.innerHTML=`<h3>تصفح بالموضوعات</h3><p class="src-line" style="margin:8px 0 12px">${arNum(TOPICS.length)} موضوعًا — الأكبر عددًا أولًا.</p>`+tpCardsHTML(tpSorted(),"data-alltp",d)+
      `<button type="button" class="mini-btn" id="tpClose" style="margin-top:14px">إغلاق</button>`;
  }else{
    mb.innerHTML=`<h3>تصفح بالموضوعات</h3><p class="src-line" style="margin:8px 0 12px">اختر موضوعًا للبحث عنه في الكتب التسعة.</p><div class="topics-seg">`+
      TOPICS.map((t,i)=>`<button type="button" class="chip" data-alltp="${i}">${esc(t[0])}</button>`).join("")+
      `</div><button type="button" class="mini-btn" id="tpClose" style="margin-top:14px">إغلاق</button>`;
  }
  mb.querySelectorAll("[data-alltp]").forEach(b=>b.onclick=()=>{closeModal();runTopic(TOPICS[+b.dataset.alltp]);});
  const c=mb.querySelector("#tpClose");if(c)c.onclick=closeModal;
  modalBack.classList.remove("hidden");
}
async function runTopic(t,nopush){
  state.topic=t;state.query="";state.direct=null;state.directIdx=null;state.browse=false;state.chapter=null;state.resumeFrom=null;state.scope="all";state.tab="all";
  if(!state.currentBook)renderTopicView(t);
  try{ if(!nopush&&!navPop){ var _ti=TOPICS.indexOf(t); if(_ti>=0){ history.pushState({sh:1,tp:_ti},"","?t="+(_ti+1)); navDepth++; } } }catch(e){}
  const inp=document.getElementById("q");if(inp)inp.value="";
  await ensureAllBooks();
  if(!state.topic)return;
  refreshList();
  window.scrollTo({top:0,behavior:"smooth"});
}

/* ---- ٦) إحصائيات القراءة ---- */
const STATS_KEY="riwaq_stats";
let stats=store.get(STATS_KEY,{total:0,days:{},read:{}});
if(!stats||typeof stats!=="object")stats={total:0,days:{},read:{}};
if(!stats.days)stats.days={};if(!stats.read)stats.read={};if(!stats.total)stats.total=0;
function dayStr(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function markRead(book,h){
  const k=book.id+":"+h.n,t=dayStr(new Date());
  if(stats.read[k])return;
  stats.read[k]=t;stats.total++;stats.days[t]=(stats.days[t]||0)+1;
  store.set(STATS_KEY,stats);renderStats();
  try{logAct("read",book,h,"");}catch(e){}
}
function streak(){
  let s=0;const d=new Date();
  if(!stats.days[dayStr(d)])d.setDate(d.getDate()-1);
  for(;;){if(stats.days[dayStr(d)]){s++;d.setDate(d.getDate()-1);}else break;}
  return s;
}
function renderStats(){
  const el=document.getElementById("statsCard");if(!el)return;
  if(!stats.total){el.innerHTML="";return;}
  const td=stats.days[dayStr(new Date())]||0;
  let g="";
  try{
    const gd=(typeof goal!=="undefined"&&goal&&goal.daily)?goal.daily:0;
    if(gd>0){
      const pct=Math.min(100,Math.round(td/gd*100));
      g=`<div class="goal-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${gd}" aria-valuenow="${td}" aria-label="تقدم هدف اليوم"><i style="width:${pct}%"></i></div><div class="goal-note">هدف اليوم: ${arNum(td)} من ${arNum(gd)}${td>=gd?" — تم ✓":""}</div>`;
    }
  }catch(e){}
  el.innerHTML=`<div class="stats-card">قرأت <b>${arNum(stats.total)}</b> حديثًا · اليوم: <b>${arNum(td)}</b> · أيام متتالية: <b>${arNum(streak())}</b>${g}</div>`;
}

/* ---- تتبع القراءة والموضع ---- */
let io=null;
function observeCard(el,book,h){
  try{
    if(!("IntersectionObserver" in window))return;
    if(!io)io=new IntersectionObserver(es=>{
      for(const e of es){
        if(e.isIntersecting&&e.target.__hd){
          const d=e.target.__hd;
          markRead(d.b,d.h);
          if(state.browse||state.chapter)saveProg(d.b.id,d.h.n);
          io.unobserve(e.target);
        }
      }
    },{threshold:0.6});
    el.__hd={b:book,h};io.observe(el);
  }catch(e){}
}

applyFont();
applyLead();
function fontSample(){
  if(document.querySelector(".h-card .h-text"))return;
  let s=document.getElementById("fontSample");
  if(!s){
    s=document.createElement("div");s.id="fontSample";s.className="h-text font-sample";
    s.textContent="إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى";
    const anchor=document.querySelector(".sb-wrap")||document.getElementById("app");
    if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(s,anchor.nextSibling);
  }
  clearTimeout(fontSample.t);
  fontSample.t=setTimeout(()=>{const e=document.getElementById("fontSample");if(e)e.remove();},3500);
}
const fIn=document.getElementById("fontInc"),fDe=document.getElementById("fontDec");
if(fIn)fIn.onclick=()=>{if(fontIdx<FONT_STEPS.length-1){fontIdx++;store.set(FONT_KEY,fontIdx);applyFont();fontSample();toast("حجم الخط: "+FONT_NAMES[fontIdx]);}};
const leadBtn=document.getElementById("leadBtn");
if(leadBtn)leadBtn.onclick=()=>{leadIdx=(leadIdx+1)%LEAD_STEPS.length;store.set(LEAD_KEY,leadIdx);applyLead();toast("تباعد الأسطر: "+LEAD_NAMES[leadIdx]);};
if(fDe)fDe.onclick=()=>{if(fontIdx>0){fontIdx--;store.set(FONT_KEY,fontIdx);applyFont();fontSample();toast("حجم الخط: "+FONT_NAMES[fontIdx]);}};

/* واجهة التشخيص لا تُكشف في الإنتاج (بند ١٦): تظهر فقط مع ?debug=1 */
if(/[?&]debug=1(?:&|$)/.test(location.search)){
  window.__test={state,BOOKS,refreshList,currentResults,normalize,renderHome,openBook,toggleFav,isFav,getChapters,markRead,streak,applyFont,hadithImage,TOPICS,runTopic,openChapters,get favs(){return favs;},get prog(){return prog;},get stats(){return stats;},topicHit,topicRe,normKeepTa,
    get bms(){return bms;},get lists(){return lists;},get goal(){return goal;},get acts(){return acts;},
    openBm,openBmList,openLists,openAddToList,openGoal,openActivity,isBm,inList,logAct};
}
/* ---- حالة الاتصال بالإنترنت ---- */
function renderNetBar(){
  let el=document.getElementById("netBar");
  if(navigator.onLine){if(el)el.remove();return;}
  if(!el){
    el=document.createElement("div");
    el.id="netBar";el.setAttribute("role","status");el.setAttribute("aria-live","polite");
    el.textContent="لا يوجد اتصال — تعرض النسخة المحفوظة على جهازك";
    document.body.appendChild(el);
  }
}
window.addEventListener("online",()=>{renderNetBar();try{toast("رجع الاتصال بالإنترنت");}catch(e){}});
window.addEventListener("offline",renderNetBar);
renderNetBar();
const DEEP=parseDeepLink();
const MC=/[?&]c=([ab])/.exec(location.search);
if(MC)state.colorStyle=MC[1];
function applyColorStyle(){
  const r=document.documentElement;
  r.classList.toggle("cc-a",state.colorStyle==="a");
  r.classList.toggle("cc-b",state.colorStyle!=="a");
}
const MS=/[?&]style=([12])/.exec(location.search);
if(MS)state.matnStyle=+MS[1];
applyColorStyle();
const MM=/[?&]m=([a-z]+)/.exec(location.search);
const MBID=MM?(MM[1]==="ahmad"?"ahmed":MM[1]):null;
if(MM&&BOOKS.some(b=>b.id===MBID)){state.matnOnly=true;state.browse=true;openBook(MBID);}
else if(DEEP)openBook(DEEP[0],DEEP[1],DEEP[2]);
else{
  let QP=null;try{QP=new URLSearchParams(location.search).get("q");}catch(e){}
  if(QP)state.query=QP;
  if(QP&&QP.trim())renderSearchTab();else renderHome();
  if(BAD_DEEP)toast("لا توجد نتائج — الرابط غير صحيح، أو هذا الرقم بلا نص في ملف المصدر",7000);
  const TT=/[?&]t=([0-9]+)/.exec(location.search);
  if(TT&&TOPICS[+TT[1]-1]){setTimeout(function(){runTopic(TOPICS[+TT[1]-1],true);},60);}
  else if(QP&&QP.trim())runSearch();
}
/* لا إعادة فتح عند load: الرابط المباشر فُتح عند التهيئة أعلاه، وإعادة فتحه
   كانت تدفع إدخال تاريخ ثانيًا فيحتاج الرجوع ضغطتين. hashchange وحده يكفي
   لتغيّر #h= لاحقًا، مع تجاهل الهدف المعروض أصلًا. */
window.addEventListener("hashchange",()=>{
  const dl=parseDeepLink();
  if(!dl)return;
  if(state.currentBook&&state.currentBook.id===dl[0]&&String(state.direct)===String(dl[1]))return;
  openBook(dl[0],dl[1],dl[2]);
});

/* طبقة الشروح تُحمَّل كسولًا عند أول فتح كتاب أو بحث شامل: انظر ensureSharhPatch */
/* BENCH (محلي فقط) */
if(location.search.indexOf("bench=1")>=0){
  var _t0=performance.now(),_first=null;
  var _iv=setInterval(function(){
    var card=document.querySelector(".h-text");
    if(!_first&&card){
      _first=performance.now()-_t0;
      var nb=0; try{nb=Object.keys(state.books).length;}catch(e){}
      var c=document.getElementById("cnt");
      console.log("BENCH first_card_ms="+Math.round(_first)+" books_loaded="+nb+" cnt="+(c?c.textContent:"-"));
    }
    if(_first&&Object.keys(state.books||{}).length>=9){
      var c2=document.getElementById("cnt");
      console.log("BENCH all_books_ms="+Math.round(performance.now()-_t0)+" cnt="+(c2?c2.textContent:"-"));
      clearInterval(_iv);
    }
  },20);
}
