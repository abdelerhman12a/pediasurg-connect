'use strict';

/* =====================================================================
   PediaSurg Connect — ديمو
   كل البيانات هنا وهمية ومكتوبة داخل الملف. مفيش أي API ومفيش أي مفتاح.
   ===================================================================== */

/* ---------------- الخدمات ونقاط التحويل ---------------- */

const SERVICES = [
  { id: 'pedsurg', label: 'جراحة أطفال' },
  { id: 'nicu',    label: 'عناية مركزة حديثي الولادة' },
  { id: 'anes',    label: 'تخدير أطفال' },
  { id: 'imaging', label: 'أشعة تشخيصية' },
  { id: 'blood',   label: 'بنك دم' },
  { id: 'cardiac', label: 'جراحة قلب أطفال' }
];

const ORIGINS = [
  { id: 'o1', label: 'مستشفى الجامعة — قسم جراحة الأطفال' },
  { id: 'o2', label: 'مستشفى المحافظة العام' }
];

/* كل الأسماء وهمية. availMin = كام دقيقة عدت على آخر تحديث لبيانات التوافر. */
const FACILITIES = [
  { id:'f1', name:'مستشفى النيل التخصصي', city:'الجيزة',
    services:['pedsurg','nicu','anes','imaging','blood'], accepting:true, verified:true,
    availMin:12, nicuBeds:3, travel:{ o1:18, o2:32 } },

  { id:'f2', name:'مركز الأطفال الجامعي', city:'القاهرة',
    services:['pedsurg','nicu','anes','imaging','blood'], accepting:true, verified:true,
    availMin:95, nicuBeds:0, travel:{ o1:34, o2:22 } },

  { id:'f3', name:'مستشفى الشفاء العام', city:'الجيزة',
    services:['pedsurg','anes','imaging','blood'], accepting:true, verified:true,
    availMin:25, nicuBeds:0, travel:{ o1:12, o2:28 } },

  { id:'f4', name:'مستشفى الرحمة للأطفال', city:'القاهرة',
    services:['pedsurg','nicu','anes','imaging','blood'], accepting:true, verified:false,
    availMin:40, nicuBeds:2, travel:{ o1:26, o2:15 } },

  { id:'f5', name:'مركز صحة الطفل', city:'القليوبية',
    services:['pedsurg','nicu','anes'], accepting:true, verified:true,
    availMin:180, nicuBeds:1, travel:{ o1:55, o2:48 } },

  { id:'f6', name:'مستشفى الأمل للأطفال', city:'الجيزة',
    services:['pedsurg','nicu','anes','imaging','blood'], accepting:false, verified:true,
    availMin:20, nicuBeds:4, travel:{ o1:9, o2:30 } },

  { id:'f7', name:'المستشفى الجامعي الجديد', city:'المنوفية',
    services:['pedsurg','nicu','anes','imaging','blood'], accepting:true, verified:true,
    availMin:null, nicuBeds:null, travel:{ o1:62, o2:70 } }
];

/* ---------------- مستويات التنبيه ---------------- */

const LEVELS = {
  emergency: { label:'طوارئ — مراجعة فورية', short:'طوارئ',       rank:3, cls:'lvl-emergency' },
  clinical:  { label:'مراجعة طبية',          short:'مراجعة طبية', rank:2, cls:'lvl-clinical'  },
  wound:     { label:'تقييم الجرح',           short:'تقييم الجرح', rank:1, cls:'lvl-wound'     },
  routine:   { label:'روتيني',                short:'روتيني',      rank:0, cls:'lvl-routine'   }
};

/* ---------------- نماذج المتابعة لكل عملية ----------------
   العتبات دي أمثلة للديمو. أي بروتوكول حقيقي لازم يتحدد
   بواسطة جراح أطفال وفريق مكافحة العدوى والتمريض.
   ---------------------------------------------------------- */

const PROCEDURES = {
  appendectomy: {
    label: 'استئصال الزائدة',
    fields: [
      { id:'pain', label:'درجة الألم (0–10)', type:'range', min:0, max:10, step:1, value:3 },
      { id:'temp', label:'درجة الحرارة (°م)', type:'number', min:34, max:42, step:0.1, value:'37.2' },
      { id:'feeding', label:'الأكل والشرب', type:'select', value:'normal', options:[
        { value:'normal', label:'طبيعي' },
        { value:'reduced', label:'أقل من المعتاد' },
        { value:'refusing', label:'رافض تمامًا' }
      ]},
      { id:'vomit', label:'القيء', type:'select', value:'none', options:[
        { value:'none', label:'مفيش' },
        { value:'once', label:'مرة أو مرتين' },
        { value:'repeated', label:'متكرر' },
        { value:'bilious', label:'أخضر (صفراوي)' }
      ]},
      { id:'wound', label:'الجرح', type:'select', value:'clean', options:[
        { value:'clean', label:'ناشف ونظيف' },
        { value:'redness', label:'احمرار حول الجرح' },
        { value:'discharge', label:'إفرازات أو صديد' },
        { value:'open', label:'الجرح فتح' }
      ]}
    ],
    rules: [
      { field:'temp', test:function(n){ return n >= 39; },      level:'emergency', reason:function(n){ return 'حرارة ' + n + '°م — 39 أو أكتر'; } },
      { field:'temp', test:function(n){ return n >= 38 && n < 39; }, level:'clinical', reason:function(n){ return 'حرارة ' + n + '°م — 38 أو أكتر'; } },
      { field:'pain', test:function(n){ return n >= 7; },       level:'clinical',  reason:function(n){ return 'ألم ' + n + '/10 — 7 أو أكتر'; } },
      { field:'pain', test:function(n){ return n >= 4 && n < 7; }, level:'note',   reason:function(n){ return 'ألم ' + n + '/10 — متوسط، متابعة أقرب'; } },
      { field:'vomit', test:function(v){ return v === 'bilious'; },  level:'emergency', reason:function(){ return 'قيء أخضر (صفراوي)'; } },
      { field:'vomit', test:function(v){ return v === 'repeated'; }, level:'clinical',  reason:function(){ return 'قيء متكرر'; } },
      { field:'feeding', test:function(v){ return v === 'refusing'; }, level:'clinical', reason:function(){ return 'رافض الأكل والشرب تمامًا'; } },
      { field:'wound', test:function(v){ return v === 'open'; },      level:'emergency', reason:function(){ return 'الجرح فتح (انفكاك الجرح)'; } },
      { field:'wound', test:function(v){ return v === 'discharge'; }, level:'wound',    reason:function(){ return 'إفرازات أو صديد من الجرح'; } },
      { field:'wound', test:function(v){ return v === 'redness'; },   level:'wound',    reason:function(){ return 'احمرار حول الجرح'; } }
    ]
  },

  hernia: {
    label: 'إصلاح فتق',
    fields: [
      { id:'pain', label:'درجة الألم (0–10)', type:'range', min:0, max:10, step:1, value:2 },
      { id:'swelling', label:'مكان العملية', type:'select', value:'none', options:[
        { value:'none', label:'طبيعي' },
        { value:'mild', label:'تورم بسيط' },
        { value:'firm', label:'تورم صلب ومؤلم' },
        { value:'red', label:'تورم أحمر وساخن' }
      ]},
      { id:'wound', label:'الجرح', type:'select', value:'clean', options:[
        { value:'clean', label:'ناشف ونظيف' },
        { value:'redness', label:'احمرار حول الجرح' },
        { value:'discharge', label:'إفرازات أو صديد' }
      ]},
      { id:'temp', label:'درجة الحرارة (°م)', type:'number', min:34, max:42, step:0.1, value:'37.1' }
    ],
    rules: [
      { field:'swelling', test:function(v){ return v === 'firm'; }, level:'emergency', reason:function(){ return 'تورم صلب مؤلم في مكان العملية'; } },
      { field:'swelling', test:function(v){ return v === 'red'; },  level:'clinical',  reason:function(){ return 'تورم أحمر وساخن — احتمال التهاب'; } },
      { field:'temp', test:function(n){ return n >= 39; },          level:'emergency', reason:function(n){ return 'حرارة ' + n + '°م — 39 أو أكتر'; } },
      { field:'temp', test:function(n){ return n >= 38 && n < 39; }, level:'clinical', reason:function(n){ return 'حرارة ' + n + '°م — 38 أو أكتر'; } },
      { field:'pain', test:function(n){ return n >= 7; },            level:'clinical', reason:function(n){ return 'ألم ' + n + '/10 — 7 أو أكتر'; } },
      { field:'pain', test:function(n){ return n >= 4 && n < 7; },   level:'note',     reason:function(n){ return 'ألم ' + n + '/10 — متوسط، متابعة أقرب'; } },
      { field:'wound', test:function(v){ return v === 'discharge'; }, level:'wound',   reason:function(){ return 'إفرازات أو صديد من الجرح'; } },
      { field:'wound', test:function(v){ return v === 'redness'; },   level:'wound',   reason:function(){ return 'احمرار حول الجرح'; } }
    ]
  },

  gi: {
    label: 'جراحة الجهاز الهضمي',
    fields: [
      { id:'feeding', label:'الأكل والشرب', type:'select', value:'normal', options:[
        { value:'normal', label:'طبيعي' },
        { value:'reduced', label:'أقل من المعتاد' },
        { value:'refusing', label:'رافض تمامًا' }
      ]},
      { id:'vomit', label:'القيء', type:'select', value:'none', options:[
        { value:'none', label:'مفيش' },
        { value:'once', label:'مرة أو مرتين' },
        { value:'repeated', label:'متكرر' },
        { value:'bilious', label:'أخضر (صفراوي)' }
      ]},
      { id:'abdomen', label:'البطن', type:'select', value:'none', options:[
        { value:'none', label:'طبيعي' },
        { value:'mild', label:'منتفخ شوية' },
        { value:'tense', label:'منتفخ ومشدود' }
      ]},
      { id:'stool', label:'البراز', type:'select', value:'normal', options:[
        { value:'normal', label:'طبيعي' },
        { value:'none', label:'مفيش تبويض من أمس' },
        { value:'blood', label:'فيه دم' }
      ]},
      { id:'temp', label:'درجة الحرارة (°م)', type:'number', min:34, max:42, step:0.1, value:'37.3' },
      { id:'pain', label:'درجة الألم (0–10)', type:'range', min:0, max:10, step:1, value:3 }
    ],
    rules: [
      { field:'vomit', test:function(v){ return v === 'bilious'; },  level:'emergency', reason:function(){ return 'قيء أخضر (صفراوي)'; } },
      { field:'vomit', test:function(v){ return v === 'repeated'; }, level:'clinical',  reason:function(){ return 'قيء متكرر'; } },
      { field:'abdomen', test:function(v){ return v === 'tense'; },  level:'emergency', reason:function(){ return 'بطن منتفخ ومشدود'; } },
      { field:'abdomen', test:function(v){ return v === 'mild'; },   level:'clinical',  reason:function(){ return 'انتفاخ بسيط في البطن'; } },
      { field:'stool', test:function(v){ return v === 'blood'; },    level:'emergency', reason:function(){ return 'دم في البراز'; } },
      { field:'stool', test:function(v){ return v === 'none'; },     level:'clinical',  reason:function(){ return 'مفيش تبويض من أمس'; } },
      { field:'temp', test:function(n){ return n >= 39; },           level:'emergency', reason:function(n){ return 'حرارة ' + n + '°م — 39 أو أكتر'; } },
      { field:'temp', test:function(n){ return n >= 38 && n < 39; }, level:'clinical',  reason:function(n){ return 'حرارة ' + n + '°م — 38 أو أكتر'; } },
      { field:'feeding', test:function(v){ return v === 'refusing'; }, level:'clinical', reason:function(){ return 'رافض الأكل والشرب تمامًا'; } },
      { field:'pain', test:function(n){ return n >= 7; },            level:'clinical', reason:function(n){ return 'ألم ' + n + '/10 — 7 أو أكتر'; } }
    ]
  },

  neonatal: {
    label: 'جراحة حديثي الولادة',
    fields: [
      { id:'feed', label:'الرضاعة', type:'select', value:'full', options:[
        { value:'full', label:'زي المعتاد' },
        { value:'half', label:'أقل من النص' },
        { value:'refusing', label:'رافض تمامًا' }
      ]},
      { id:'temp', label:'درجة الحرارة (°م)', type:'number', min:34, max:42, step:0.1, value:'36.8' },
      { id:'breathing', label:'التنفس', type:'select', value:'normal', options:[
        { value:'normal', label:'طبيعي' },
        { value:'fast', label:'سريع' },
        { value:'retractions', label:'سحب بين الضلوع' },
        { value:'apnea', label:'وقف نفس أو شهقة' }
      ]},
      { id:'activity', label:'النشاط', type:'select', value:'active', options:[
        { value:'active', label:'نشيط' },
        { value:'less', label:'أقل من المعتاد' },
        { value:'limp', label:'مرتخي ومش بيصحى' }
      ]},
      { id:'jaundice', label:'الصفار', type:'select', value:'none', options:[
        { value:'none', label:'مفيش' },
        { value:'mild', label:'بسيط في الوش' },
        { value:'spreading', label:'بينتشر للجسم' }
      ]}
    ],
    rules: [
      { field:'breathing', test:function(v){ return v === 'apnea'; },       level:'emergency', reason:function(){ return 'وقف نفس أو شهقة'; } },
      { field:'breathing', test:function(v){ return v === 'retractions'; }, level:'clinical',  reason:function(){ return 'سحب بين الضلوع'; } },
      { field:'breathing', test:function(v){ return v === 'fast'; },        level:'clinical',  reason:function(){ return 'تنفس سريع'; } },
      { field:'activity', test:function(v){ return v === 'limp'; },  level:'emergency', reason:function(){ return 'مرتخي ومش بيصحى'; } },
      { field:'activity', test:function(v){ return v === 'less'; },  level:'clinical',  reason:function(){ return 'نشاط أقل من المعتاد'; } },
      { field:'temp', test:function(n){ return n >= 38; },   level:'emergency', reason:function(n){ return 'حرارة ' + n + '°م عند حديث الولادة'; } },
      { field:'temp', test:function(n){ return n < 36; },    level:'emergency', reason:function(n){ return 'حرارة ' + n + '°م — أقل من 36'; } },
      { field:'temp', test:function(n){ return n >= 37.5 && n < 38; }, level:'clinical', reason:function(n){ return 'حرارة ' + n + '°م — أعلى من المعتاد'; } },
      { field:'feed', test:function(v){ return v === 'refusing'; }, level:'clinical', reason:function(){ return 'رافض الرضاعة تمامًا'; } },
      { field:'feed', test:function(v){ return v === 'half'; },     level:'note',     reason:function(){ return 'رضاعة أقل من النص'; } },
      { field:'jaundice', test:function(v){ return v === 'spreading'; }, level:'clinical', reason:function(){ return 'الصفار بينتشر للجسم'; } }
    ]
  }
};

/* علامات الطوارئ اللي ولي الأمر بيعلّمها بنفسه */
const SIGNS = {
  appendectomy: [
    { id:'bleed',      label:'نزيف من الجرح',                     level:'emergency' },
    { id:'lethargy',   label:'خمول شديد أو مش بيرد',              level:'emergency' },
    { id:'pain_meds',  label:'ألم مش بيخف بالمسكن',               level:'clinical'  }
  ],
  hernia: [
    { id:'hard_mass',  label:'انتفاخ صلب مؤلم مش بيرجع',          level:'emergency' },
    { id:'bleed',      label:'نزيف من الجرح',                     level:'emergency' },
    { id:'lethargy',   label:'خمول شديد أو مش بيرد',              level:'emergency' }
  ],
  gi: [
    { id:'tense',      label:'بطن منتفخ ومشدود',                  level:'emergency' },
    { id:'blood_stool',label:'دم في البراز',                      level:'emergency' },
    { id:'bilious',    label:'قيء أخضر',                          level:'emergency' },
    { id:'lethargy',   label:'خمول شديد أو مش بيرد',              level:'emergency' }
  ],
  neonatal: [
    { id:'apnea',      label:'وقف نفس أو شهقة',                   level:'emergency' },
    { id:'breathing',  label:'صعوبة تنفس أو سحب بين الضلوع',      level:'clinical'  },
    { id:'lethargy',   label:'خمول شديد ومش بيصحى للرضاعة',       level:'emergency' },
    { id:'not_feeding',label:'رافض الرضاعة تمامًا',               level:'clinical'  }
  ]
};

/* ---------------- بيانات الديمو للوحة المستشفى ---------------- */

const MIN = 60 * 1000;

function ago(minutes) { return Date.now() - minutes * MIN; }

const SEED_ALERTS = [
  {
    id: 'a1', code: 'حالة 003', procedure: 'appendectomy', dayPostOp: 3,
    createdAt: ago(52), level: 'clinical',
    reasons: ['حرارة 38.4°م — 38 أو أكتر', 'ألم 7/10 — 7 أو أكتر'],
    values: { temp:'38.4', pain:7, feeding:'reduced', vomit:'once', wound:'clean' },
    actions: []
  },
  {
    id: 'a2', code: 'حالة 005', procedure: 'neonatal', dayPostOp: 6,
    createdAt: ago(150), level: 'emergency',
    reasons: ['تنفس سريع', 'حرارة 38.1°م عند حديث الولادة', 'رضاعة أقل من النص'],
    values: { feed:'half', temp:'38.1', breathing:'fast', activity:'less', jaundice:'none' },
    actions: [
      { at: ago(128), by:'د. مناوبة 1', action:'er', note:'اتفقنا مع الأسرة على التحويل فورًا لقسم الطوارئ.' }
    ]
  },
  {
    id: 'a3', code: 'حالة 002', procedure: 'hernia', dayPostOp: 9,
    createdAt: ago(410), level: 'wound',
    reasons: ['إفرازات أو صديد من الجرح'],
    values: { pain:3, swelling:'mild', wound:'discharge', temp:'37.4' },
    actions: [
      { at: ago(360), by:'د. مناوبة 2', action:'clinic', note:'ميعاد عيادة بكرة الصبح لتقييم الجرح.' }
    ]
  }
];

/* سجل تحويلات سابق (لحساب متوسط زمن القبول) */
const SEED_REFERRALS = [
  { id:'r1', from:'مستشفى الجامعة — قسم جراحة الأطفال', to:'مستشفى النيل التخصصي', acceptedMin: 38, accepted: true },
  { id:'r2', from:'مستشفى المحافظة العام',             to:'مركز الأطفال الجامعي',   acceptedMin: 55, accepted: true },
  { id:'r3', from:'مستشفى الجامعة — قسم جراحة الأطفال', to:'مستشفى الرحمة للأطفال', acceptedMin: 44, accepted: true },
  { id:'r4', from:'مستشفى المحافظة العام',             to:'مستشفى النيل التخصصي', acceptedMin: null, accepted: false },
  { id:'r5', from:'مستشفى الجامعة — قسم جراحة الأطفال', to:'مركز صحة الطفل',        acceptedMin: 62, accepted: true }
];

const FOLLOWUPS = { due: 26, done: 21 };

/* ---------------- الحالة ---------------- */

const state = {
  screen: 'referral',
  referralServices: new Set(['pedsurg']),
  referralResult: null,
  sentReferrals: [],
  procedure: 'appendectomy',
  values: {},
  signs: new Set(),
  postopSeq: 7,
  alerts: SEED_ALERTS.map(function(a) {
    return { id:a.id, code:a.code, procedure:a.procedure, dayPostOp:a.dayPostOp,
             createdAt:a.createdAt, level:a.level, reasons:a.reasons.slice(),
             values:a.values, actions:a.actions.map(function(x){ return Object.assign({}, x); }) };
  }),
  followups: { due: FOLLOWUPS.due, done: FOLLOWUPS.done },
  filter: 'all',
  doctor: 'د. مناوبة 1',
  lastPostop: null
};

/* ---------------- أدوات صغيرة ---------------- */

const $ = function(sel, root) { return (root || document).querySelector(sel); };
const $$ = function(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sLabel(id) {
  const s = SERVICES.filter(function(x){ return x.id === id; })[0];
  return s ? s.label : id;
}

function clock(ts) {
  return new Date(ts).toLocaleTimeString('ar-EG-u-nu-latn', { hour:'2-digit', minute:'2-digit' });
}

function since(ts) {
  const m = Math.max(1, Math.round((Date.now() - ts) / MIN));
  if (m < 60) return 'منذ ' + m + ' دقيقة';
  const h = Math.round(m / 60);
  if (h < 24) return 'منذ ' + h + ' ساعة';
  return 'منذ ' + Math.round(h / 24) + ' يوم';
}

function procLabel(id) { return PROCEDURES[id] ? PROCEDURES[id].label : id; }

/* ---------------- التنقل بين الشاشات ---------------- */

function setScreen(name) {
  state.screen = name;
  $$('.tab').forEach(function(t){ t.classList.toggle('is-on', t.dataset.screen === name); });
  $$('.screen').forEach(function(s){ s.classList.toggle('is-on', s.id === 'screen-' + name); });
  if (name === 'dashboard') renderDashboard();
  window.scrollTo(0, 0);
}

$$('.tab').forEach(function(t) {
  t.addEventListener('click', function(){ setScreen(t.dataset.screen); });
});

/* =====================================================================
   1. تحويل حالة
   ===================================================================== */

function initReferralForm() {
  $('#origin').innerHTML = ORIGINS.map(function(o) {
    return '<option value="' + o.id + '">' + esc(o.label) + '</option>';
  }).join('');

  $('#serviceChips').innerHTML = SERVICES.map(function(s) {
    return '<button type="button" class="chip" data-service="' + s.id + '" aria-pressed="false">' + esc(s.label) + '</button>';
  }).join('');

  $$('#serviceChips .chip').forEach(function(btn) {
    btn.addEventListener('click', function() {
      const id = btn.dataset.service;
      if (state.referralServices.has(id)) state.referralServices.delete(id);
      else state.referralServices.add(id);
      btn.setAttribute('aria-pressed', state.referralServices.has(id) ? 'true' : 'false');
      $('#referralError').hidden = true;
    });
  });

  syncServiceChips();
}

function syncServiceChips() {
  $$('#serviceChips .chip').forEach(function(btn) {
    btn.setAttribute('aria-pressed', state.referralServices.has(btn.dataset.service) ? 'true' : 'false');
  });
}

/* الترتيب: استبعاد الأول، بعدين درجة من 100 */
function rankFacilities(required, originId) {
  const rows = FACILITIES.map(function(f) {
    const missing = required.filter(function(s){ return f.services.indexOf(s) === -1; });
    const hard = [];
    if (missing.length) hard.push('مش بيقدّم: ' + missing.map(sLabel).join(' + '));
    if (!f.accepting) hard.push('مش بيستقبل تحويلات دلوقتي');
    if (required.indexOf('nicu') !== -1 && f.nicuBeds === 0) hard.push('مفيش سرير عناية مركزة فاضي');
    return { f:f, missing:missing, hard:hard, travel: f.travel[originId] };
  });

  const ok = rows.filter(function(r){ return r.hard.length === 0; });
  const travels = ok.map(function(r){ return r.travel; }).filter(function(t){ return typeof t === 'number'; });
  const minT = travels.length ? Math.min.apply(null, travels) : 0;
  const maxT = travels.length ? Math.max.apply(null, travels) : 0;

  ok.forEach(function(r) {
    const f = r.f;
    const travelPen = (maxT === minT) ? 0 : Math.round(45 * (r.travel - minT) / (maxT - minT));
    const verifyPen = f.verified ? 0 : 25;
    let freshPen, freshLabel;
    if (f.availMin == null) { freshPen = 22; freshLabel = 'مفيش بيانات توافر'; }
    else if (f.availMin <= 30)  { freshPen = 0;  freshLabel = 'آخر تحديث منذ ' + f.availMin + ' دقيقة'; }
    else if (f.availMin <= 120) { freshPen = 8;  freshLabel = 'آخر تحديث منذ ' + f.availMin + ' دقيقة'; }
    else if (f.availMin <= 360) { freshPen = 15; freshLabel = 'آخر تحديث منذ ' + Math.round(f.availMin / 60) + ' ساعة'; }
    else                        { freshPen = 20; freshLabel = 'آخر تحديث قديم (' + Math.round(f.availMin / 60) + ' ساعة)'; }

    r.score = Math.max(0, 100 - travelPen - verifyPen - freshPen);
    r.parts = { travelPen:travelPen, verifyPen:verifyPen, freshPen:freshPen, freshLabel:freshLabel, minT:minT };
  });

  ok.sort(function(a, b){ return b.score - a.score || a.travel - b.travel; });

  return {
    ok: ok,
    excluded: rows.filter(function(r){ return r.hard.length > 0; }),
    missingEverywhere: required.filter(function(s) {
      return !FACILITIES.some(function(f){ return f.services.indexOf(s) !== -1; });
    })
  };
}

function renderReferralResults(res, req) {
  const box = $('#referralResults');
  box.hidden = false;
  let html = '';

  if (res.missingEverywhere.length) {
    html += '<div class="callout bad"><b>مفيش أي مستشفى في الشبكة بيقدّم: ' +
      esc(res.missingEverywhere.map(sLabel).join(' + ')) +
      '.</b><br>الحالة دي محتاجة توسيع نطاق الشبكة أو تحويل لمركز تخصصي بره القايمة. النظام مش هيقترح بديل ناقص الخدمة دي.</div>';
  }

  if (!res.ok.length) {
    html += '<div class="callout warn"><b>مفيش مستشفى مطابق للخدمات المطلوبة.</b><br>' +
      'كل المستشفيات اللي في الشبكة ناقصة حاجة. تحت فيه سبب استبعاد كل واحد.</div>';
  } else {
    const top = res.ok[0];
    html += '<div class="res-head"><h3>المستشفيات المطابقة</h3><span class="muted">' +
      res.ok.length + ' من ' + FACILITIES.length + ' · مرتبة بالدرجة</span></div>';

    res.ok.forEach(function(r, i) {
      const f = r.f;
      const topCls = i === 0 ? ' is-top' : '';
      const travelBadge = r.travel === r.parts.minT
        ? '<span class="badge ok">أسرع وصول · ' + r.travel + ' دقيقة</span>'
        : '<span class="badge">وصول ' + r.travel + ' دقيقة</span>';
      const verifyBadge = f.verified
        ? '<span class="badge ok">القدرات موثقة</span>'
        : '<span class="badge bad">القدرات مش موثقة — أكد بالتليفون</span>';
      const freshBadge = f.availMin == null
        ? '<span class="badge bad">مفيش بيانات توافر</span>'
        : (f.availMin <= 30 ? '<span class="badge ok">' + esc(r.parts.freshLabel) + '</span>'
                            : '<span class="badge warn">' + esc(r.parts.freshLabel) + '</span>');
      const bedsBadge = (f.nicuBeds == null)
        ? '<span class="badge warn">أسرّة العناية غير معروفة</span>'
        : '<span class="badge ok">' + f.nicuBeds + ' سرير عناية مركزة</span>';

      const sent = state.sentReferrals.some(function(s){ return s.facilityId === f.id && s.reqId === req.id; });

      html += '' +
        '<div class="cand' + topCls + '">' +
          '<div class="cand-head">' +
            '<span class="rank">' + (i + 1) + '</span>' +
            '<div class="cand-name"><h4>' + esc(f.name) + '</h4><p>' + esc(f.city) + ' · زمن وصول تقديري</p></div>' +
            '<div class="score">' + r.score + '<span>من 100</span></div>' +
          '</div>' +
          '<div class="badges">' + travelBadge + verifyBadge + freshBadge + bedsBadge + '</div>' +
          '<details><summary>ليه الترتيب ده؟</summary><ul>' +
            '<li>زمن الوصول ' + r.travel + ' دقيقة (أسرع متاح ' + r.parts.minT + ') → خصم ' + r.parts.travelPen + '</li>' +
            '<li>القدرات: ' + (f.verified ? 'موثقة' : 'مش موثقة') + ' → خصم ' + r.parts.verifyPen + '</li>' +
            '<li>حداثة التوافر: ' + esc(r.parts.freshLabel) + ' → خصم ' + r.parts.freshPen + '</li>' +
            '<li>الدرجة = 100 − ' + r.parts.travelPen + ' − ' + r.parts.verifyPen + ' − ' + r.parts.freshPen + ' = ' + r.score + '</li>' +
          '</ul></details>' +
          '<div class="cand-foot">' +
            (sent
              ? '<span class="done">التحويل اتبعت لـ ' + esc(f.name) + ' — مستني رد</span>'
              : '<button type="button" class="btn btn-sm" data-send="' + f.id + '">سجّل تحويل هنا</button>') +
          '</div>' +
        '</div>';
    });
  }

  if (res.excluded.length) {
    html += '<div class="res-head"><h3>مستبعدين</h3><span class="muted">' + res.excluded.length + ' مستشفى</span></div>';
    res.excluded.forEach(function(r) {
      html += '<div class="cand excl">' +
        '<div class="cand-head"><span class="rank">×</span>' +
          '<div class="cand-name"><h4>' + esc(r.f.name) + '</h4><p>' + esc(r.f.city) + ' · وصول ' + r.travel + ' دقيقة</p></div>' +
        '</div>' +
        '<p class="why"><b>ليه مستبعد:</b> ' + esc(r.hard.join(' · ')) + '</p>' +
        '</div>';
    });
    html += '<p class="hint">القرب مش بيعوّض نقص خدمة: المستشفى الأقرب في القايمة لو ناقص خدمة أساسية بيفضل مستبعد.</p>';
  }

  box.innerHTML = html;

  $$('#referralResults [data-send]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      const f = FACILITIES.filter(function(x){ return x.id === btn.dataset.send; })[0];
      state.sentReferrals.push({ facilityId: f.id, facility: f.name, reqId: req.id, at: Date.now() });
      renderReferralResults(res, req);
    });
  });
}

$('#referralForm').addEventListener('submit', function(e) {
  e.preventDefault();
  const errEl = $('#referralError');
  const services = SERVICES.map(function(s){ return s.id; }).filter(function(id){ return state.referralServices.has(id); });

  if (!services.length) {
    errEl.textContent = 'اختار خدمة واحدة على الأقل عشان نرتّب المستشفيات.';
    errEl.hidden = false;
    return;
  }

  const age = $('#ageMonths').value;
  const weight = $('#weightKg').value;
  if (age === '' || Number(age) < 0 || Number(age) > 216) {
    errEl.textContent = 'اكتب سن الطفل بالشهور (0–216).';
    errEl.hidden = false;
    return;
  }
  if (weight === '' || Number(weight) <= 0) {
    errEl.textContent = 'اكتب وزن الطفل بالكيلوجرام.';
    errEl.hidden = false;
    return;
  }

  errEl.hidden = true;

  const originId = $('#origin').value;
  const origin = ORIGINS.filter(function(o){ return o.id === originId; })[0];
  const req = {
    id: 'req' + Date.now(),
    services: services,
    originId: originId,
    origin: origin.label,
    urgency: $('#urgency').value,
    ageMonths: Number(age),
    weightKg: Number(weight),
    diagnosis: $('#diagnosis').value.trim(),
    at: Date.now()
  };

  state.referralResult = rankFacilities(services, originId);
  renderReferralResults(state.referralResult, req);
  $('#referralResults').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* =====================================================================
   2. متابعة بعد الجراحة
   ===================================================================== */

function currentFields() {
  return PROCEDURES[state.procedure].fields;
}

function defaultValues(proc) {
  const v = {};
  PROCEDURES[proc].fields.forEach(function(f){ v[f.id] = String(f.value); });
  return v;
}

function renderProcPicker() {
  $('#procPicker').innerHTML = Object.keys(PROCEDURES).map(function(id) {
    return '<button type="button" class="seg-btn" data-proc="' + id + '" aria-pressed="' +
      (id === state.procedure ? 'true' : 'false') + '">' + esc(PROCEDURES[id].label) + '</button>';
  }).join('');

  $$('#procPicker .seg-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      state.procedure = btn.dataset.proc;
      state.values = defaultValues(state.procedure);
      state.signs.clear();
      renderProcPicker();
      renderProcFields();
      renderSigns();
      $('#postopResult').hidden = true;
      $('#postopError').hidden = true;
    });
  });
}

function renderProcFields() {
  const html = currentFields().map(function(f) {
    const val = state.values[f.id];
    if (f.type === 'range') {
      return '<div class="field">' +
        '<label for="pf-' + f.id + '">' + esc(f.label) + '</label>' +
        '<div class="range-row">' +
          '<input id="pf-' + f.id + '" type="range" min="' + f.min + '" max="' + f.max + '" step="' + f.step + '" value="' + esc(val) + '" data-field="' + f.id + '" />' +
          '<output class="range-val" id="out-' + f.id + '">' + esc(val) + '</output>' +
        '</div></div>';
    }
    if (f.type === 'number') {
      return '<div class="field">' +
        '<label for="pf-' + f.id + '">' + esc(f.label) + '</label>' +
        '<input id="pf-' + f.id + '" type="number" inputmode="decimal" min="' + f.min + '" max="' + f.max + '" step="' + f.step + '" value="' + esc(val) + '" data-field="' + f.id + '" />' +
        '</div>';
    }
    return '<div class="field">' +
      '<label for="pf-' + f.id + '">' + esc(f.label) + '</label>' +
      '<select id="pf-' + f.id + '" data-field="' + f.id + '">' +
        f.options.map(function(o) {
          return '<option value="' + o.value + '"' + (String(o.value) === String(val) ? ' selected' : '') + '>' + esc(o.label) + '</option>';
        }).join('') +
      '</select></div>';
  }).join('');

  $('#procFields').innerHTML = html;

  $$('#procFields [data-field]').forEach(function(input) {
    input.addEventListener('input', function() {
      state.values[input.dataset.field] = input.value;
      const out = $('#out-' + input.dataset.field);
      if (out) out.textContent = input.value;
    });
    input.addEventListener('change', function() {
      state.values[input.dataset.field] = input.value;
      const out = $('#out-' + input.dataset.field);
      if (out) out.textContent = input.value;
    });
  });
}

function renderSigns() {
  const signs = SIGNS[state.procedure] || [];
  $('#signFields').innerHTML = signs.map(function(s) {
    return '<label class="check" data-sign="' + s.id + '">' +
      '<input type="checkbox" value="' + s.id + '" />' +
      '<span>' + esc(s.label) + '</span></label>';
  }).join('');

  $$('#signFields input[type="checkbox"]').forEach(function(cb) {
    cb.addEventListener('change', function() {
      if (cb.checked) state.signs.add(cb.value);
      else state.signs.delete(cb.value);
      cb.closest('.check').classList.toggle('is-on', cb.checked);
    });
  });
}

/* محرك القواعد: بيرجع تنبيهات + ملاحظات، وأعلى مستوى */
function evaluatePostop(proc, values, signs) {
  const alerts = [];
  const notes = [];

  (SIGNS[proc] || []).forEach(function(s) {
    if (signs.has(s.id)) alerts.push({ level: s.level, reason: 'علامة علّمها ولي الأمر: ' + s.label });
  });

  PROCEDURES[proc].rules.forEach(function(rule) {
    const raw = values[rule.field];
    if (raw === '' || raw == null) return;
    const numeric = rule.field === 'temp' || rule.field === 'pain';
    const val = numeric ? Number(raw) : raw;
    if (numeric && isNaN(val)) return;
    if (!rule.test(val)) return;
    const reason = rule.reason(val);
    if (rule.level === 'note') notes.push(reason);
    else alerts.push({ level: rule.level, reason: reason });
  });

  let level = 'routine';
  alerts.forEach(function(a) {
    if (LEVELS[a.level].rank > LEVELS[level].rank) level = a.level;
  });

  return { level: level, alerts: alerts, notes: notes };
}

const NEXT_STEP = {
  emergency: 'الحالة بتروح أول القايمة في لوحة المستشفى كطوارئ. في الديمو مفيش اتصال حقيقي بأي فريق.',
  clinical:  'الحالة بتظهر في لوحة المستشفى كمتابعة طبية مطلوبة خلال اليوم.',
  wound:     'الحالة بتظهر في لوحة المستشفى لتقييم الجرح في العيادة.',
  routine:   'مفيش تنبيه. المتابعة بتتسجل وميعادها الجاي زي ما الخطة ما بتقول.'
};

$('#postopForm').addEventListener('submit', function(e) {
  e.preventDefault();
  const errEl = $('#postopError');
  const missing = [];

  currentFields().forEach(function(f) {
    const v = state.values[f.id];
    if (v === '' || v == null) missing.push(f.label);
  });

  if (missing.length) {
    errEl.textContent = 'ناقص: ' + missing.join(' · ');
    errEl.hidden = false;
    return;
  }

  const tempRaw = state.values.temp;
  if (tempRaw != null && (Number(tempRaw) < 34 || Number(tempRaw) > 42)) {
    errEl.textContent = 'درجة الحرارة لازم تكون بين 34 و42.';
    errEl.hidden = false;
    return;
  }

  errEl.hidden = true;

  const result = evaluatePostop(state.procedure, state.values, state.signs);
  const code = 'حالة ' + String(++state.postopSeq).padStart(3, '0');

  if (result.alerts.length) {
    const alert = {
      id: 'a' + Date.now(),
      code: code,
      procedure: state.procedure,
      dayPostOp: 4,
      createdAt: Date.now(),
      level: result.level,
      reasons: result.alerts.map(function(a){ return a.reason; }),
      values: Object.assign({}, state.values),
      actions: []
    };
    state.alerts.push(alert);
    state.followups.done += 1;
    state.lastPostop = { code: code, result: result, alertId: alert.id };
  } else {
    state.followups.done += 1;
    state.lastPostop = { code: code, result: result, alertId: null };
  }

  renderPostopResult(state.lastPostop);
  updateAlertCount();
  $('#postopResult').scrollIntoView({ behavior:'smooth', block:'start' });
});

function renderPostopResult(last) {
  const box = $('#postopResult');
  const r = last.result;
  const lvl = LEVELS[r.level];

  let html = '<div class="verdict">' +
    '<div class="verdict-top"><span class="lvl ' + lvl.cls + '">' + esc(lvl.label) + '</span>' +
    '<h3>' + esc(last.code) + '</h3></div>' +
    '<p class="hint">' + esc(procLabel(state.procedure)) + ' · اتحسب من الإجابات اللي فوق</p>';

  if (r.alerts.length) {
    html += '<ul>' + r.alerts.map(function(a) {
      return '<li><b>' + esc(LEVELS[a.level].label) + ':</b> ' + esc(a.reason) + '</li>';
    }).join('') + '</ul>';
    html += '<p class="next"><b>أعلى مستوى:</b> ' + esc(lvl.label) + ' — ' + esc(NEXT_STEP[r.level]) + '</p>';
  } else {
    html += '<p class="next">مفيش أي علامة فوق العتبات. المتابعة اتسجلت.</p>';
  }

  if (r.notes.length) {
    html += '<p class="next"><b>ملاحظات:</b> ' + esc(r.notes.join(' · ')) + '</p>';
  }

  html += '<p class="hint" style="margin-top:9px">العتبات دي أمثلة للديمو، مش بروتوكول طبي معتمد.</p>';

  if (last.alertId) {
    html += '<div style="margin-top:10px"><button type="button" class="btn btn-sm" id="goDash">افتح لوحة المستشفى</button></div>';
  }

  html += '</div>';
  box.innerHTML = html;
  box.hidden = false;

  const go = $('#goDash');
  if (go) go.addEventListener('click', function(){ setScreen('dashboard'); });
}

/* =====================================================================
   3. لوحة المستشفى
   ===================================================================== */

const ACTIONS = [
  { id:'contact', label:'اتصلت بالأسرة' },
  { id:'clinic',  label:'مراجعة في العيادة' },
  { id:'er',      label:'تحويل للطوارئ' },
  { id:'close',   label:'إغلاق بدون إجراء' }
];

function actionLabel(id) {
  const a = ACTIONS.filter(function(x){ return x.id === id; })[0];
  return a ? a.label : id;
}

function computeMetrics() {
  const accepted = SEED_REFERRALS.filter(function(r){ return r.accepted && r.acceptedMin != null; });
  const avgAccept = accepted.length
    ? Math.round(accepted.reduce(function(s, r){ return s + r.acceptedMin; }, 0) / accepted.length)
    : 0;

  const reviewed = [];
  state.alerts.forEach(function(a) {
    const act = a.actions.filter(function(x){ return x.action === 'clinic' || x.action === 'er' || x.action === 'contact'; })[0];
    if (act) reviewed.push(Math.round((act.at - a.createdAt) / MIN));
  });
  const avgReview = reviewed.length
    ? Math.round(reviewed.reduce(function(s, m){ return s + m; }, 0) / reviewed.length)
    : 0;

  const completion = state.followups.due
    ? Math.round(100 * state.followups.done / state.followups.due)
    : 0;

  return {
    avgAccept: avgAccept,
    avgReview: avgReview,
    completion: completion,
    openAlerts: state.alerts.filter(function(a){ return a.actions.length === 0; }).length,
    sentReferrals: SEED_REFERRALS.length + state.sentReferrals.length
  };
}

function renderMetrics() {
  const m = computeMetrics();
  const cards = [
    { label:'متوسط زمن قبول الإحالة', value:m.avgAccept, unit:'دقيقة', sub:'من ' + m.sentReferrals + ' تحويل مسجّل' },
    { label:'نسبة إكمال المتابعة',    value:m.completion, unit:'%',      sub: state.followups.done + ' من ' + state.followups.due + ' متابعة' },
    { label:'متوسط الزمن لحد المراجعة الطبية', value:m.avgReview, unit:'دقيقة', sub:'من ' + state.alerts.length + ' تنبيه' }
  ];
  $('#metrics').innerHTML = cards.map(function(c) {
    return '<div class="metric"><div><div class="m-label">' + esc(c.label) + '</div>' +
      '<div class="m-sub">' + esc(c.sub) + '</div></div>' +
      '<div class="m-val">' + c.value + ' <small>' + esc(c.unit) + '</small></div></div>';
  }).join('') +
  '<p class="hint" style="grid-column:1/-1">أرقام تجريبية محسوبة من بيانات الديمو اللي في الصفحة، مش من نظام حقيقي.</p>';
}

function renderFilters() {
  const counts = { all: state.alerts.length };
  Object.keys(LEVELS).forEach(function(k){ counts[k] = 0; });
  state.alerts.forEach(function(a){ counts[a.level] = (counts[a.level] || 0) + 1; });

  const items = [{ id:'all', label:'الكل' }].concat(
    ['emergency','clinical','wound'].map(function(k){ return { id:k, label:LEVELS[k].short }; })
  );

  $('#filters').innerHTML = items.map(function(it) {
    return '<button type="button" class="chip" data-filter="' + it.id + '" aria-pressed="' +
      (state.filter === it.id ? 'true' : 'false') + '">' + esc(it.label) +
      ' (' + (counts[it.id] || 0) + ')</button>';
  }).join('');

  $$('#filters .chip').forEach(function(btn) {
    btn.addEventListener('click', function() {
      state.filter = btn.dataset.filter;
      renderFilters();
      renderQueue();
    });
  });
}

function renderQueue() {
  const list = state.alerts
    .filter(function(a){ return state.filter === 'all' || a.level === state.filter; })
    .sort(function(a, b) {
      const d = LEVELS[b.level].rank - LEVELS[a.level].rank;
      return d !== 0 ? d : b.createdAt - a.createdAt;
    });

  if (!list.length) {
    $('#queue').innerHTML = '<div class="empty">مفيش تنبيهات في الفلتر ده.</div>';
    return;
  }

  $('#queue').innerHTML = list.map(function(a) {
    const lvl = LEVELS[a.level];
    const done = a.actions.length > 0;
    const log = a.actions.map(function(x) {
      return '<li>' + esc(actionLabel(x.action)) + (x.note ? ' — ' + esc(x.note) : '') +
        '<div class="log-meta">' + esc(x.by) + ' · ' + clock(x.at) + '</div></li>';
    }).join('');

    return '<article class="alert ' + lvl.cls + '">' +
      '<div class="alert-head">' +
        '<span class="lvl ' + lvl.cls + '">' + esc(lvl.label) + '</span>' +
        '<time>' + clock(a.createdAt) + ' · ' + since(a.createdAt) + '</time>' +
      '</div>' +
      '<h4>' + esc(a.code) + ' · ' + esc(procLabel(a.procedure)) + ' · يوم ' + a.dayPostOp + ' بعد العملية</h4>' +
      '<p class="who">' + (done ? '<span class="status-tag done">اتصرف عليه</span>' : '<span class="status-tag">مفتوح</span>') + '</p>' +
      '<ul class="reasons">' + a.reasons.map(function(r){ return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<div class="alert-actions">' +
        (log ? '<ul class="log">' + log + '</ul>' : '') +
        '<details><summary>سجّل إجراء</summary>' +
          '<div class="act-form" style="margin-top:9px">' +
            '<div class="act-row">' +
              '<select data-act="' + a.id + '">' +
                ACTIONS.map(function(x){ return '<option value="' + x.id + '">' + esc(x.label) + '</option>'; }).join('') +
              '</select>' +
              '<button type="button" class="btn btn-sm btn-primary" data-log="' + a.id + '" style="width:auto">سجّل</button>' +
            '</div>' +
            '<textarea data-note="' + a.id + '" placeholder="ملاحظة قصيرة (اختياري)" maxlength="140"></textarea>' +
          '</div>' +
        '</details>' +
      '</div>' +
    '</article>';
  }).join('');

  $$('#queue [data-log]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      const id = btn.dataset.log;
      const sel = $('#queue select[data-act="' + id + '"]');
      const note = $('#queue textarea[data-note="' + id + '"]');
      const alert = state.alerts.filter(function(a){ return a.id === id; })[0];
      if (!alert) return;
      alert.actions.push({ at: Date.now(), by: state.doctor, action: sel.value, note: note.value.trim() });
      renderDashboard();
    });
  });
}

function renderReferralLog() {
  const sent = state.sentReferrals;
  if (!sent.length) { $('#referralLog').innerHTML = ''; return; }
  $('#referralLog').innerHTML =
    '<div class="res-head"><h3>تحويلات اتبعتت من الديمو</h3><span class="muted">' + sent.length + '</span></div>' +
    sent.map(function(s) {
      return '<div class="cand"><div class="cand-head"><span class="rank">↗</span>' +
        '<div class="cand-name"><h4>' + esc(s.facility) + '</h4>' +
        '<p>اتبعت ' + clock(s.at) + ' · ' + since(s.at) + ' · مستني رد</p></div></div></div>';
    }).join('');
}

function renderDashboard() {
  renderMetrics();
  renderFilters();
  renderQueue();
  renderReferralLog();
}

function updateAlertCount() {
  $('#alertCount').textContent = String(state.alerts.filter(function(a){ return a.actions.length === 0; }).length);
}

/* ---------------- تشغيل ---------------- */

initReferralForm();
state.values = defaultValues(state.procedure);
renderProcPicker();
renderProcFields();
renderSigns();
renderDashboard();
updateAlertCount();

$('#doctor').addEventListener('change', function(e) {
  state.doctor = e.target.value;
});
