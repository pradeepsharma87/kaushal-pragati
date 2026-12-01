/* Kaushal Pragati – core: language, storage, API, sync, router, UI helpers */
'use strict';
var CFG = window.KP_CONFIG;
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

/* ---------- rules (set by the Admin app; these are only the defaults) ---------- */
var RULE_DEFAULTS = { verify_hours_pct: 50, verify_tick_pct: 60, verify_photo_required: true, verify_practical_pct: 50, credit_cap_pct: 80, pace_green: 90, pace_amber: 70, fast_pct: 130, rush_pct: 50, drag_pct: 150,
  practical_share_warn: 35, remedial_exposure_pct: 65, remedial_consecutive: 3, attendance_warn_pct: 50, age_tolerance: 2, backdate_days: 2, activity_backdate_days: 2, ojt_backdate_days: 90,
  late_hour: 18, max_lo_per_session: 2, w4_theory_streak: 3, checkin_required: true, checkin_gps_required: true, practical_photo_required: true, min_void_reason_chars: 5, field_visit_default: 3,
  reminder_hours: 48, offline_login_days: 30, pin_idle_min: 5, term_start_default: '04-01', term_end_default: '02-28',
  exam_min_coverage: 80, visit_gps_required: true, visit_near_km: 1, bulk_backdate_n: 5, login_max_fail: 5, login_lock_min: 15, admin_dormant_days: 30, vt_notice: '', checkin_from: '07:00', checkin_to: '16:00' };
var RULES = Object.assign({}, RULE_DEFAULTS);
function R(k) { return RULES[k] !== undefined && RULES[k] !== '' ? RULES[k] : RULE_DEFAULTS[k]; }
var LIST_DEFAULTS = {
  not_held_reasons: [['Holiday', 'अवकाश', 'Holiday'], ['Exam', 'परीक्षा', 'Exam'], ['VT leave', 'VT अवकाश पर', 'VT on leave'], ['VT other duty', 'VT अन्य ड्यूटी पर', 'VT on other duty'], ['No students', 'छात्र उपस्थित नहीं', 'No students'], ['Lab not available', 'लैब/कक्ष उपलब्ध नहीं', 'Lab not available'], ['Event', 'कार्यक्रम / समारोह', 'Function / event'], ['Half day', 'आधा दिन (कक्षा नहीं लगी)', 'Half day (class not held)'], ['Other', 'अन्य', 'Other']],
  lab_reasons: [['Not sanctioned', 'लैब स्वीकृत नहीं', 'Lab not sanctioned'], ['Equipment not received', 'उपकरण नहीं मिले', 'Equipment not received'], ['No room', 'कमरा उपलब्ध नहीं', 'No room available'], ['Under construction', 'लैब निर्माणाधीन', 'Lab under construction'], ['Other', 'अन्य (लिखें)', 'Other (write)']],
  org_types: [['Industry', 'उद्योग / फ़ैक्ट्री', 'Industry / factory'], ['Workshop', 'वर्कशॉप / सर्विस सेंटर', 'Workshop / service centre'], ['Retail', 'दुकान / शोरूम / मॉल', 'Shop / showroom / mall'], ['Office', 'कार्यालय / IT कंपनी', 'Office / IT company'], ['Hospital', 'अस्पताल / क्लिनिक', 'Hospital / clinic'], ['Hotel', 'होटल / रेस्टोरेंट', 'Hotel / restaurant'], ['Farm', 'खेत / डेयरी / कृषि इकाई', 'Farm / dairy / agri unit'], ['Govt', 'सरकारी संस्थान', 'Government institution'], ['Training', 'ITI / प्रशिक्षण संस्थान', 'ITI / training institute'], ['Other', 'अन्य', 'Other']],
  leave_reasons: [['Transfer', 'दूसरे स्कूल में ट्रांसफ़र', 'Transferred to another school'], ['Dropout', 'पढ़ाई छोड़ दी', 'Dropped out of school'], ['Subject change', 'VE विषय बदला', 'Changed VE subject'], ['Other', 'अन्य', 'Other']],
  help_videos: []
};
/* a list from the Admin app as [code, 'Hindi|English'] pairs; "Other" (with typing) is always kept last */
function listPairs(name, keepCode) {
  var src = (S.lists && S.lists[name] && S.lists[name].length) ? S.lists[name] : LIST_DEFAULTS[name].map(function (x) { return { code: x[0], hi: x[1], en: x[2], active: true }; });
  var out = src.filter(function (x) { return x.active !== false || x.code === keepCode; }).map(function (x) { return [x.code, x.hi + '|' + (x.en || x.hi)]; });
  var oth = out.filter(function (x) { return x[0] === 'Other'; })[0]; out = out.filter(function (x) { return x[0] !== 'Other'; });
  if (oth || name !== 'org_types') out.push(oth || ['Other', 'अन्य|Other']);
  return out;
}
function applyRules() {
  CFG.BACKDATE_DAYS = R('backdate_days'); CFG.LATE_HOUR = R('late_hour'); CFG.REMINDER_HOURS = R('reminder_hours'); CFG.OFFLINE_LOGIN_DAYS = R('offline_login_days');
  PIN_IDLE_MS = R('pin_idle_min') * 60000;
}

/* ---------- language ---------- */
var LANG = localStorage.getItem('kp_lang') || 'hi';
function L(hi, en) { return LANG === 'en' ? en : hi; }
function setLang(l) { LANG = l; localStorage.setItem('kp_lang', l); document.documentElement.lang = l; applyStaticLang(); }
function applyStaticLang() { $$('[data-l]').forEach(function (el) { var p = el.getAttribute('data-l').split('|'); el.textContent = L(p[0], p[1]); }); }
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function setTheme(t) { localStorage.setItem('kp_theme', t); document.documentElement.setAttribute('data-theme', t); }

/* ---------- dates & ids ---------- */
function pad(n) { return (n < 10 ? '0' : '') + n; }
function isoDate(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function today() { return isoDate(new Date()); }
function addDays(iso, n) { var d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return isoDate(d); }
function fmtDate(iso) { if (!iso) return ''; var p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0] : iso; }
function fmtDT(ts) { if (!ts) return '—'; var d = new Date(ts); return fmtDate(isoDate(d)) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
function academicYear(iso) { var d = new Date((iso || today()) + 'T00:00:00'), y = d.getFullYear(); if (d.getMonth() < 3) y--; return y + '-' + String(y + 1).slice(2); }
function uid36() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function newId(prefix) { return (S.user ? S.user.uid : 'X') + '-' + prefix + '-' + uid36(); }
function num(v, d) { var n = parseFloat(v); return isNaN(n) ? (d === undefined ? 0 : d) : n; }
function r1(x) { return Math.round(x * 10) / 10; }
function pct(a, b) { return b > 0 ? Math.round(a / b * 1000) / 10 : 0; }

/* ---------- IndexedDB (tiny wrapper) ---------- */
var DB = (function () {
  var NAME = 'kaushal_pragati', VER = 3, STORES = ['kv', 'sections', 'students', 'equipment', 'checkins', 'forms', 'outbox', 'cur', 'orgs', 'experts', 'labs'], db;
  function open() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(NAME, VER);
      r.onupgradeneeded = function () { STORES.forEach(function (s) { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); }); };
      r.onsuccess = function () { db = r.result; res(db); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function tx(store, mode, fn) {
    return new Promise(function (res, rej) {
      var t = db.transaction(store, mode), s = t.objectStore(store), out = fn(s);
      t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); };
      t.onerror = function () { rej(t.error); }; t.onabort = function () { rej(t.error || new Error('abort')); };
    });
  }
  return {
    open: open,
    all: function (st) { return tx(st, 'readonly', function (s) { return s.getAll(); }); },
    get: function (st, id) { return tx(st, 'readonly', function (s) { return s.get(id); }); },
    put: function (st, obj) { if (st === 'students' && window.SEC && SEC.dk) return sealStudent(obj).then(function (o) { return tx(st, 'readwrite', function (s) { s.put(o); }); }); return tx(st, 'readwrite', function (s) { s.put(obj); }); },
    putMany: function (st, arr) { if (st === 'students' && window.SEC && SEC.dk) return Promise.all(arr.map(sealStudent)).then(function (a2) { return tx(st, 'readwrite', function (s) { a2.forEach(function (o) { s.put(o); }); }); }); return tx(st, 'readwrite', function (s) { arr.forEach(function (o) { s.put(o); }); }); },
    del: function (st, id) { return tx(st, 'readwrite', function (s) { s.delete(id); }); },
    clear: function (st) { return tx(st, 'readwrite', function (s) { s.clear(); }); },
    clearData: function () { return Promise.all(STORES.filter(function (x) { return x !== 'kv' && x !== 'cur'; }).map(function (s) { return tx(s, 'readwrite', function (o) { o.clear(); }); })); },
    clearAll: function () { return Promise.all(STORES.map(function (s) { return tx(s, 'readwrite', function (o) { o.clear(); }); })); },
    STORES: STORES
  };
})();

/* ---------- app state ---------- */
var S = { days: {}, comments: [], lists: null, rulesVer: '', curVer: '', user: null, profile: null, sections: [], students: [], equipment: [], checkins: [], forms: [], outbox: [], orgs: [], experts: [], labs: [], cur: {}, schools: null, jobroles: [], vtps: [], syncing: false, lastSync: null, authError: false };

function kvGet(k) { return DB.get('kv', k).then(function (r) { return r ? r.v : null; }); }
function kvSet(k, v) { return DB.put('kv', { id: k, v: v }); }

function loadState() {
  return Promise.all([kvGet('user'), kvGet('profile'), DB.all('sections'), DB.all('students'), DB.all('equipment'), DB.all('checkins'), DB.all('forms'), DB.all('outbox'), DB.all('cur'), kvGet('lastSync'), DB.all('orgs'), DB.all('experts'), DB.all('labs'), kvGet('rules'), kvGet('jobroles'), kvGet('comments'), kvGet('days')])
    .then(function (r) {
      S.orgs = r[10]; S.experts = r[11]; S.labs = r[12];
      if (r[13]) { RULES = Object.assign({}, RULE_DEFAULTS, r[13].rules); S.lists = r[13].lists; S.rulesVer = r[13].ver; applyRules(); }
      if (r[14]) { S.serverJobroles = r[14].list; S.curVer = r[14].ver; }
      S.comments = r[15] || []; S.days = r[16] || {};
      S.user = r[0]; S.profile = r[1]; S.sections = r[2]; S.students = r[3]; S.equipment = r[4]; S.checkins = r[5]; S.forms = r[6];
      S.outbox = r[7].sort(function (a, b) { return a.seq - b.seq; }); S.cur = {}; r[8].forEach(function (c) { S.cur[c.id] = c; }); S.lastSync = r[9];
      return openStudents(r[3]).then(function (list) { S.students = list; S._locked = list.some(function (x) { return x._locked; }); });   // v1.8: encrypted on the phone
    });
}

function getJSON(url) { return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
function loadStatic() {
  return Promise.all([S.serverJobroles ? S.serverJobroles : getJSON('data/jobroles.json'), getJSON('data/vtps.json')]).then(function (r) { S.jobroles = r[0]; S.vtps = r[1]; });
}
function activeJobroles() { return S.jobroles.filter(function (j) { return j.active !== false; }); }
function loadSchools() { if (S.schools) return Promise.resolve(S.schools); return getJSON('data/schools.json').then(function (s) { S.schools = s; return s; }); }
/* ownership: data belongs to the school; each section has a current VT */
function ownerOf(x) { return x ? (x.vt || String(x.id || '').split('-')[0]) : ''; }
function isMine(x) { return S.user && ownerOf(x).toLowerCase() === S.user.uid.toLowerCase(); }
function mySections() { return S.sections.filter(function (s) { return s.active !== false && isMine(s); }); }
function otherSections() { return S.sections.filter(function (s) { return s.active !== false && !isMine(s); }); }
function myForms() { return S.forms.filter(isMine); }
function role(code) { return S.jobroles.filter(function (j) { return j.code === code; })[0]; }
function ensureCurriculum(code) {
  if (S.cur[code]) return Promise.resolve(S.cur[code]);
  if (isOnline() && apiReady() && S.user && !S.user.demo) return bootstrap({ codes: [code], forceCur: true }).then(function () { return S.cur[code] || staticCurriculum(code); }, function () { return staticCurriculum(code); });
  return staticCurriculum(code);
}
function staticCurriculum(code) {
  return getJSON('data/cur/' + code + '.json').then(function (c) { c.id = code; S.cur[code] = c; return DB.put('cur', c).then(function () { return c; }); });
}
function ensureAllCurricula() { var codes = {}; S.sections.filter(function (s) { return s.active !== false; }).forEach(function (s) { codes[s.jr] = 1; }); return Promise.all(Object.keys(codes).map(ensureCurriculum)); }

/* ---------- network & API ---------- */
function isOnline() { return navigator.onLine; }
function apiReady() { return CFG.API_URL && CFG.API_URL.indexOf('http') === 0; }
function api(action, body, timeoutMs) {
  if (!apiReady()) return Promise.reject(new Error('no_api'));
  var payload = Object.assign({ action: action }, body || {});
  if (S.user && action !== 'login' && !payload.token) { payload.uid = S.user.uid; payload.token = S.user.token; }
  var ctrl = window.AbortController ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, timeoutMs || 45000);
  return fetch(CFG.API_URL, { method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctrl ? ctrl.signal : undefined, redirect: 'follow' })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      clearTimeout(timer);
      if (j && j.error === 'auth') { S.authError = true; updateTopbar(); }
      if (j && j.error === 'revoked') { forceRelogin(); throw new Error('revoked'); }
      if (j && action !== 'bootstrap' && action !== 'login' && S.user && !S.user.demo && ((j.rulesVer && j.rulesVer !== S.rulesVer) || (j.curVer && S.curVer && j.curVer !== S.curVer))) { clearTimeout(S._bt); S._bt = setTimeout(function () { bootstrap(); }, 800); }
      if (j && j.epoch !== undefined && S.user && action !== 'login' && S.user.epoch !== undefined && String(j.epoch) !== String(S.user.epoch)) { dataReset(j.epoch); throw new Error('reset'); }
      return j;
    })
    .catch(function (e) { clearTimeout(timer); throw e; });
}

/* ---------- rules + curriculum from the server (Admin app / curriculum sheet) ---------- */
function bootstrap(opt) {
  opt = opt || {};
  if (!isOnline() || !apiReady() || !S.user || S.user.demo) return Promise.resolve();
  var codes = {}; S.sections.forEach(function (s) { if (s.active !== false) codes[s.jr] = 1; }); (opt.codes || []).forEach(function (c) { codes[c] = 1; });
  return api('bootstrap', { rulesVer: S.rulesVer, curVer: opt.forceCur ? '' : S.curVer, codes: Object.keys(codes) }, 60000).then(function (r) {
    if (!r || !r.ok) return;
    var p = [];
    if (r.rules) { RULES = Object.assign({}, RULE_DEFAULTS, r.rules); S.lists = r.lists; S.rulesVer = r.rulesVer; applyRules(); p.push(kvSet('rules', { rules: r.rules, lists: r.lists, ver: r.rulesVer })); }
    if (r.jobroles) {
      S.jobroles = r.jobroles; S.serverJobroles = r.jobroles; S.curVer = r.curVer; p.push(kvSet('jobroles', { list: r.jobroles, ver: r.curVer }));
      Object.keys(r.cur || {}).forEach(function (code) { var c = r.cur[code]; c.id = code; c.ver = r.curVer; S.cur[code] = c; p.push(DB.put('cur', c)); });
    }
    return Promise.all(p).then(function () { if ((r.rules || r.jobroles) && window.onRulesChanged) window.onRulesChanged(); });
  });
}

/* ---------- comments from officials (Dashboard App) ---------- */
function fetchComments() {
  if (!isOnline() || !apiReady() || !S.user || S.user.demo) return Promise.resolve();
  return api('comments', {}, 30000).then(function (r) {
    if (!r || !r.ok) return; var changed = JSON.stringify(r.comments || []) !== JSON.stringify(S.comments || []);
    S.comments = r.comments || []; if (!changed) return;
    return kvSet('comments', S.comments).then(function () {
      var t = (location.hash || '').slice(1).split('/')[0]; if (['dashboard', '', 'comments'].indexOf(t) >= 0 && window.handleRoute) handleRoute();
    });
  }).catch(function () {});
}

/* ---------- outbox / sync ---------- */
function enqueue(item) {
  item.id = item.id || ('ob-' + uid36()); item.seq = Date.now() + Math.random(); item.tries = 0;
  S.outbox.push(item);
  return DB.put('outbox', item).then(function () { updateTopbar(); setTimeout(syncNow, 300); });
}
function pendingCount() { return S.outbox.length; }

var BATCH_MAX_ITEMS = 10, BATCH_MAX_BYTES = 1500000;
function itemPayload(it) {
  if (it.kind === 'master') return { kind: 'master', mkind: it.mkind, rows: it.rows };
  var rec = it.ref ? findRecord(it.ref) : it.record;
  return rec ? { kind: 'record', record: rec } : null;
}
function syncNow(manual) {
  if (S.syncing || !isOnline() || !apiReady() || !S.user || S.authError || S.user.demo) { if (manual && S.authError) toast(L('सत्र समाप्त – कृपया दोबारा लॉगिन करें', 'Session expired – please log in again')); else if (manual && !isOnline()) toast(L('इंटरनेट नहीं है', 'No internet')); return Promise.resolve(); }
  if (!S.outbox.length) { if (manual) toast(L('सब कुछ sync है ✓', 'Everything is synced ✓')); return Promise.resolve(); }
  S.syncing = true; updateTopbar();
  var done = 0, dataDone = 0, failedRound = 0;
  function next() {
    if (!S.outbox.length || !isOnline() || failedRound) return Promise.resolve();
    // build a batch: several records in one request (faster on weak networks)
    var batch = [], items = [], bytes = 0;
    for (var i = 0; i < S.outbox.length && batch.length < BATCH_MAX_ITEMS; i++) {
      var it = S.outbox[i], pl = itemPayload(it);
      var size = pl ? JSON.stringify(pl).length : 10;
      if (batch.length && bytes + size > BATCH_MAX_BYTES) break;
      batch.push(it); items.push(pl || { kind: 'skip' }); bytes += size;
    }
    return api('batch', { items: items }, 90000).then(function (res) {
      if (!res || !res.ok || !res.results) { failedRound = 1; batch.forEach(function (it) { it.tries++; it.lastError = res && (res.error || res.message); DB.put('outbox', it); }); return; }
      var chain = Promise.resolve();
      batch.forEach(function (it, k) {
        var r = res.results[k] || {};
        if (items[k].kind === 'skip') r = { ok: true };
        chain = chain.then(function () {
          if (r.ok) {
            return afterSynced(it, r).then(function () {
              S.outbox = S.outbox.filter(function (x) { return x.id !== it.id; }); done++;
              if (!(it.kind === 'master' && it.mkind === 'summary')) dataDone++;
              return DB.del('outbox', it.id);
            });
          }
          it.tries++; it.lastError = r.error || r.message; it.seq = Date.now() + Math.random();
          S.outbox = S.outbox.filter(function (x) { return x.id !== it.id; }).concat([it]); // failing item goes to the back
          return DB.put('outbox', it);
        });
      });
      return chain.then(function () { if (batch.every(function (it) { return it.tries >= 3 && S.outbox.indexOf(it) >= 0; })) failedRound = 1; }).then(next);
    });
  }
  return next().catch(function () { /* network error – retry later */ })
    .then(function () {
      S.syncing = false;
      if (done) { S.lastSync = Date.now(); kvSet('lastSync', S.lastSync); }
      updateTopbar();
      if (manual) toast(S.outbox.length ? L('कुछ रिकॉर्ड बाकी हैं, बाद में फिर प्रयास होगा', 'Some records pending, will retry') : L('Sync पूर्ण ✓', 'Sync complete ✓'));
      if (dataDone && window.queueSummary) window.queueSummary();
      if (done && window.onSynced) window.onSynced();
      if (!S.outbox.length) checkInventory(false);
    });
}

/* ---------- self-heal: the server must hold this phone's profile, sections, students, lab answers and records ---------- */
function myInventory() {
  var secs = mySections(), ids = {}; secs.forEach(function (s) { ids[s.id] = 1; });
  return {
    profile: S.profile && S.profile.setupDone ? 1 : 0,
    secs: secs.map(function (s) { return s.id; }),
    stu: S.students.filter(function (s) { return ids[s.secId] || (s.prevSecs || []).some(function (x) { return ids[x]; }); }).map(function (s) { return s.id; }),
    labs: (S.labs || []).map(function (l) { return l.udise + '|' + l.jr; }),
    ses: S.forms.filter(function (f) { return f.type === 'session' && (f.status === 'submitted' || f.status === 'void') && f.sync === 'synced'; }).map(function (f) { return f.id; }),
    act: S.forms.filter(function (f) { return f.type === 'activity' && (f.status === 'submitted' || f.status === 'void') && f.sync === 'synced'; }).map(function (f) { return f.id; }),
    chk: S.checkins.filter(function (c) { return c.sync === 'synced'; }).map(function (c) { return c.id; })
  };
}
/* send again whatever the server does not have (all = everything, from Settings) */
function checkInventory(force, all) {
  if (!isOnline() || !apiReady() || !S.user || S.user.demo || !isSetupDone()) return Promise.resolve(0);
  if (!force && Date.now() - (S._invAt || 0) < 3600e3) return Promise.resolve(0);
  S._invAt = Date.now();
  var inv = myInventory();
  var ask = all ? Promise.resolve({ ok: true, missing: inv }) : api('inventory', { inv: inv }, 60000);
  return ask.then(function (r) {
    if (!r || !r.ok || !r.missing) return 0;
    var m = r.missing, p = Promise.resolve(), n = 0, set = function (a) { var o = {}; (a || []).forEach(function (x) { o[x] = 1; }); return o; };
    if (m.profile) { n++; p = p.then(function () { return saveMasters('profile', [S.profile]); }); }
    var ms = set(m.secs), secs = S.sections.filter(function (s) { return ms[s.id]; });
    if (secs.length) { n += secs.length; p = p.then(function () { return saveMasters('sections', secs); }); }
    var mst = set(m.stu), stu = S.students.filter(function (s) { return mst[s.id]; });
    for (var i = 0; i < stu.length; i += 50) (function (chunk) { p = p.then(function () { return saveMasters('students', chunk); }); })(stu.slice(i, i + 50));
    n += stu.length;
    var ml = set(m.labs), labs = (S.labs || []).filter(function (l) { return ml[l.udise + '|' + l.jr]; });
    if (labs.length) { n += labs.length; p = p.then(function () { return saveMasters('lab', labs); }); }
    if (all && S.equipment && S.equipment.length) { n += S.equipment.length; p = p.then(function () { return saveMasters('equipment', S.equipment); }); }
    var queued = {}; S.outbox.forEach(function (o) { if (o.ref) queued[o.ref.id] = 1; });
    [['ses', 'forms'], ['act', 'forms'], ['chk', 'checkins']].forEach(function (k) {
      (m[k[0]] || []).forEach(function (id) { if (queued[id]) return; n++; p = p.then(function () { return enqueue({ kind: 'record', ref: { store: k[1], id: id } }); }); });
    });
    return p.then(function () { return n; });
  }).catch(function () { return 0; });
}

/* admin cleared the server data (Demo reset) – clear this phone too, keep login */
function dataReset(epoch) {
  if (S._resetting) return; S._resetting = true;
  DB.clearData().then(function () { S.user.epoch = String(epoch); return kvSet('user', S.user); }).then(function () { return kvSet('profile', null); })
    .then(function () { return kvSet('stuSeq', 0); })
    .then(function () { alert(L('सर्वर पर डेटा नए सिरे से शुरू किया गया है। ऐप दोबारा खुलेगा – कृपया सेटअप फिर से करें।', 'Server data was reset. The app will reload – please complete setup again.')); location.reload(); });
}

function findRecord(ref) {
  if (ref.store === 'checkins') return S.checkins.filter(function (c) { return c.id === ref.id; })[0];
  return S.forms.filter(function (f) { return f.id === ref.id; })[0];
}

function afterSynced(it, res) {
  if (it.kind === 'master' && it.mkind === 'students' && res.conflicts && res.conflicts.length && window.fixStudentConflicts) return window.fixStudentConflicts(res.conflicts);
  if (it.kind !== 'record' || !it.ref) return Promise.resolve();
  var rec = findRecord(it.ref); if (!rec) return Promise.resolve();
  rec.sync = 'synced'; rec.syncedAt = Date.now();
  if (res.dupOf) rec.serverDup = res.dupOf;
  if (res.urls) { // free phone storage: replace image data with Drive link
    if (res.urls.photo && rec.photo && String(rec.photo).indexOf('data:') === 0) { rec.photoThumb = rec.photoThumb || null; rec.photo = res.urls.photo; }
    if (res.urls.selfie && rec.selfie && String(rec.selfie).indexOf('data:') === 0) rec.selfie = res.urls.selfie;
  }
  return DB.put(it.ref.store, rec);
}

/* ---------- record helpers ---------- */
function saveForm(f) {
  var i = S.forms.findIndex(function (x) { return x.id === f.id; });
  if (i >= 0) S.forms[i] = f; else S.forms.push(f);
  return DB.put('forms', f);
}
function submitForm(f) {
  f.vt = f.vt || S.user.uid; f.status = 'submitted'; f.sync = 'pending'; f.submittedAt = Date.now(); f.appVer = CFG.APP_VERSION; f.devId = deviceId();
  if (f.photo && String(f.photo).indexOf('data:') === 0) f.phash = photoHash(f.photo);
  return saveForm(f).then(function () { return enqueue({ kind: 'record', ref: { store: 'forms', id: f.id } }); });
}
function deleteDraft(id) {
  var f = S.forms.filter(function (x) { return x.id === id; })[0];
  if (!f || f.status !== 'draft') return Promise.reject(new Error('not_draft'));
  S.forms = S.forms.filter(function (x) { return x.id !== id; });
  return DB.del('forms', id);
}
function voidForm(id, reason) {
  var f = S.forms.filter(function (x) { return x.id === id; })[0]; if (!f) return Promise.resolve();
  f.status = 'void'; f.voidReason = reason; f.voidedAt = Date.now();
  return saveForm(f).then(function () {
    return enqueue({ kind: 'record', record: { id: 'void-' + f.id, type: 'void', target: f.type, targetId: f.id, reason: reason, created: new Date().toISOString() } });
  });
}
function saveMasters(kind, rows) { return enqueue({ kind: 'master', mkind: kind, rows: rows }); }

/* ---------- UI helpers ---------- */
function toast(msg, ms) { var t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.add('hidden'); }, ms || 2600); }
function modal(html, onMount) {
  var m = $('#modal'); $('#modalBox').innerHTML = html; m.classList.remove('hidden');
  m.onclick = function (e) { if (e.target === m) closeModal(); };
  if (onMount) onMount($('#modalBox'));
}
function closeModal() { $('#modal').classList.add('hidden'); $('#modalBox').innerHTML = ''; $('#modalBox').classList.remove('sheet'); }
function confirmBox(title, body, okText, okClass) {
  return new Promise(function (res) {
    modal('<h2>' + esc(title) + '</h2><div>' + body + '</div><div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn ' + (okClass || '') + '" id="mOk">' + esc(okText || L('ठीक है', 'OK')) + '</button></div>', function (b) {
      $('#mNo', b).onclick = function () { closeModal(); res(false); };
      $('#mOk', b).onclick = function () { closeModal(); res(true); };
    });
  });
}
function alertBox(title, body) { return new Promise(function (res) { modal('<h2>' + esc(title) + '</h2><div>' + body + '</div><div class="btns"><button class="btn" id="mOk">' + L('ठीक है', 'OK') + '</button></div>', function (b) { $('#mOk', b).onclick = function () { closeModal(); res(); }; }); }); }
function promptBox(title, label, minLen) {
  return new Promise(function (res) {
    modal('<h2>' + esc(title) + '</h2><label>' + esc(label) + '</label><textarea id="mTxt" maxlength="200"></textarea><div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn red" id="mOk">' + L('पुष्टि करें', 'Confirm') + '</button></div>', function (b) {
      $('#mNo', b).onclick = function () { closeModal(); res(null); };
      $('#mOk', b).onclick = function () { var v = $('#mTxt', b).value.trim(); if (v.length < (minLen || 5)) { toast(L('कारण कम से कम ' + (minLen || 5) + ' अक्षर का लिखें', 'Write a reason of at least ' + (minLen || 5) + ' characters')); return; } closeModal(); res(v); };
    });
  });
}
function needOnline(what) {
  if (isOnline()) return true;
  alertBox(L('इंटरनेट आवश्यक', 'Internet required'), '<p>' + esc(what || L('मास्टर डेटा अपडेट करने के लिए इंटरनेट होना आवश्यक है। कृपया नेटवर्क चालू करके फिर प्रयास करें।', 'An internet connection is required to update master data. Please connect and try again.')) + '</p>');
  return false;
}
function updateTopbar() {
  $('#netDot').classList.toggle('on', isOnline());
  $('#syncCount').textContent = S.syncing ? '…' : pendingCount();
  $('#syncBtn').style.background = S.authError ? '#7E1B1E' : (pendingCount() ? 'rgba(231,167,64,.85)' : 'rgba(255,255,255,.15)');
}
function bar(p, cls) { p = Math.max(0, Math.min(100, p || 0)); return '<div class="bar ' + (cls || '') + '"><i style="width:' + p + '%"></i></div>'; }
function opt(v, label, sel) { return '<option value="' + esc(v) + '"' + (String(sel) === String(v) ? ' selected' : '') + '>' + esc(label) + '</option>'; }

/* ---------- images & location ---------- */
function compressImage(file, maxDim, quality) {
  return new Promise(function (res, rej) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, maxDim / Math.max(w, h));
      var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
      var ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, c.width, c.height);
      var stamp = fmtDT(Date.now()); ctx.font = Math.max(12, Math.round(c.width / 32)) + 'px sans-serif';
      ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, c.height - Math.round(c.width / 20), c.width, Math.round(c.width / 20));
      ctx.fillStyle = '#fff'; ctx.fillText(stamp + (S.user ? '  ' + S.user.uid : ''), 8, c.height - Math.round(c.width / 70));
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', quality || 0.6));
    };
    img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('image')); };
    img.src = url;
  });
}
function getLocation() {
  return new Promise(function (res) {
    if (!navigator.geolocation) return res({ error: 'unsupported' });
    navigator.geolocation.getCurrentPosition(function (p) { res({ lat: r6(p.coords.latitude), lng: r6(p.coords.longitude), acc: Math.round(p.coords.accuracy) }); },
      function (e) { res({ error: e.code === 1 ? 'denied' : 'unavailable' }); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
  });
}
function r6(x) { return Math.round(x * 1e6) / 1e6; }

/* ---------- hashing for offline login ---------- */
function sha256(str) {
  var buf = new TextEncoder().encode(str);
  return crypto.subtle.digest('SHA-256', buf).then(function (h) { return Array.prototype.map.call(new Uint8Array(h), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); });
}

/* ---------- downloads & sharing ---------- */
function downloadFile(name, content, mime) {
  var blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain' });
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function toCSV(rows) { return '﻿' + rows.map(function (r) { return r.map(function (c) { c = String(c === undefined || c === null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n'); }
function shareText(text) {
  if (navigator.share) return navigator.share({ text: text }).catch(function () {});
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
}
var XLSX_URL = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
function loadXLSX() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = XLSX_URL; s.onload = function () { res(window.XLSX); }; s.onerror = rej; document.head.appendChild(s); });
}

/* ---------- validation helpers ---------- */
function mobileError(m, required) {
  m = String(m || '').trim();
  if (!m) return required ? L('मोबाइल नंबर भरें', 'Enter mobile number') : '';
  if (!/^\d+$/.test(m)) return L('मोबाइल नंबर में सिर्फ़ अंक हों', 'Mobile number must contain digits only');
  if (!/^[6-9]/.test(m)) return L('मोबाइल नंबर 6, 7, 8 या 9 से शुरू होना चाहिए', 'Mobile number must start with 6, 7, 8 or 9');
  if (m.length !== 10) return L('मोबाइल नंबर पूरे 10 अंकों का होना चाहिए (अभी ' + m.length + ')', 'Mobile number must have exactly 10 digits (now ' + m.length + ')');
  return '';
}
/* age in completed years on 1 April of the current session */
function ageOn1Apr(dob) {
  if (!dob) return null;
  var d = new Date(dob + 'T00:00:00'), t = new Date(), y = t.getMonth() < 3 ? t.getFullYear() - 1 : t.getFullYear();
  var a = y - d.getFullYear(); if (d.getMonth() > 3 || (d.getMonth() === 3 && d.getDate() > 1)) a--;
  return a;
}
function ageWarning(dob, cls) {
  var a = ageOn1Apr(dob); if (a === null || !cls) return '';
  var exp = Number(cls) + 5;
  var tol = R('age_tolerance');
  if (a < exp - tol) return L('उम्र ' + a + ' वर्ष – कक्षा ' + cls + ' के लिए कम है (सामान्य ' + exp + ' ±' + tol + ')', 'Age ' + a + ' – low for class ' + cls + ' (usual ' + exp + ' ±' + tol + ')');
  if (a > exp + tol) return L('उम्र ' + a + ' वर्ष – कक्षा ' + cls + ' के लिए अधिक है (सामान्य ' + exp + ' ±' + tol + ')', 'Age ' + a + ' – high for class ' + cls + ' (usual ' + exp + ' ±' + tol + ')');
  return '';
}

/* ---------- PIN lock (optional) ---------- */
var PIN_IDLE_MS = 5 * 60000;
function pinHash(pin) { return sha256((S.user ? S.user.uid.toLowerCase() : '') + ':pin:' + pin); }
function pinEnabled() { return !!(S.user && S.user.pinHash); }
function showPinLock(onOk) {
  var box = document.createElement('div'); box.id = 'pinLock';
  box.style.cssText = 'position:fixed;inset:0;z-index:80;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:20px';
  box.innerHTML = '<div class="card" style="max-width:340px;width:100%;text-align:center"><div class="logo-mark">🔒</div><h2>' + L('PIN डालें', 'Enter PIN') + '</h2>' +
    '<input id="pinIn" type="password" inputmode="numeric" maxlength="4" style="text-align:center;font-size:1.6rem;letter-spacing:.6em">' +
    '<button class="btn block" id="pinGo" style="margin-top:12px">' + L('खोलें', 'Unlock') + '</button>' +
    '<button class="btn ghost sm" id="pinForgot" style="margin-top:10px">' + L('PIN भूल गए? पासवर्ड से लॉगिन', 'Forgot PIN? Log in with password') + '</button></div>';
  document.body.appendChild(box);
  var tries = 0, inp = box.querySelector('#pinIn'); setTimeout(function () { inp.focus(); }, 100);
  function go() {
    var pin = inp.value;
    pinHash(pin).then(function (h) {
      if (h === S.user.pinHash) {
        var after = function () { box.remove(); S.lastActive = Date.now(); if (onOk) onOk(); };
        if (encOn() && !SEC.dk) return dkLoadPin(pin).then(function (ok) { if (!ok) { box.remove(); LOGGED_IN = false; return viewLogin(L('सुरक्षा के लिए पासवर्ड से लॉगिन करें', 'Please log in with your password')); } return reloadStudents().then(after); });
        return after();
      }
      tries++; inp.value = ''; toast(L('गलत PIN', 'Wrong PIN') + ' (' + tries + '/5)');
      if (tries >= 5) { box.remove(); S.user.pinHash = null; kvSet('user', S.user).then(function () { kvSet('session', false); location.hash = ''; location.reload(); }); }
    });
  }
  box.querySelector('#pinGo').onclick = go; inp.onkeydown = function (e) { if (e.key === 'Enter') go(); };
  box.querySelector('#pinForgot').onclick = function () { S.user.pinHash = null; kvSet('user', S.user).then(function () { return kvSet('session', false); }).then(function () { box.remove(); location.hash = ''; location.reload(); }); };
}

/* ---------- v1.7: photo fingerprint (same picture used twice is flagged on the dashboard) ---------- */
function photoHash(str) {
  var h1 = 0xdeadbeef, h2 = 0x41c6ce57, s2 = String(str).slice(String(str).indexOf(',') + 1);
  for (var i = 0; i < s2.length; i++) { var ch = s2.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16) + ':' + s2.length;
}
/* ---------- v1.7: app update banner ---------- */
function cmpVer(a, b) { var x = String(a || '0').split('.'), y = String(b || '0').split('.'); for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (Number(x[i]) || 0) - (Number(y[i]) || 0); if (d) return d > 0 ? 1 : -1; } return 0; }
function showUpdateBar(server) {
  if (window.KPU) return KPU.check(false);   // v1.9.1: one shared pop-up for all apps (checks the version uploaded on GitHub)
  if (document.getElementById('updBar')) return;
  var b = document.createElement('div'); b.id = 'updBar'; b.className = 'updbar no-print';
  b.innerHTML = '<span>⬆ ' + (server ? L('ऐप का नया वर्ज़न उपलब्ध है', 'A new app version is available') : L('नया वर्ज़न तैयार है', 'New version is ready')) + '</span><button class="btn gold sm" id="updGo">' + L('अभी अपडेट करें', 'Update now') + '</button>';
  document.body.appendChild(b);
  b.querySelector('#updGo').onclick = function () {
    this.disabled = true; this.textContent = L('अपडेट हो रहा है…', 'Updating…');
    var done = function () { location.reload(); };
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function (r) { return r ? r.update() : null; }).then(function () { setTimeout(done, 1500); }, done); else done();
  };
}
/* ---------- v1.7: "log out from all devices" by the admin ---------- */
function forceRelogin() {
  if (!S.user || S._revoked) return; S._revoked = true;
  S.user.token = ''; S.user.offHash = null; S.user.pinHash = null;   // no offline login on this phone until an online login
  kvSet('user', S.user).then(function () { return kvSet('session', false); }).then(function () {
    LOGGED_IN = false;
    viewLogin(L('आपका खाता सभी डिवाइस से लॉगआउट किया गया है – इंटरनेट के साथ दोबारा लॉगिन करें। इस फ़ोन का डेटा सुरक्षित है।', 'Your account was logged out from all devices – log in again with internet. Data on this phone is safe.'));
  });
}
