/* Kaushal Pragati – core: language, storage, API, sync, router, UI helpers */
'use strict';
var CFG = window.KP_CONFIG;
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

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
  var NAME = 'kaushal_pragati', VER = 1, STORES = ['kv', 'sections', 'students', 'equipment', 'checkins', 'forms', 'outbox', 'cur'], db;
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
    put: function (st, obj) { return tx(st, 'readwrite', function (s) { s.put(obj); }); },
    putMany: function (st, arr) { return tx(st, 'readwrite', function (s) { arr.forEach(function (o) { s.put(o); }); }); },
    del: function (st, id) { return tx(st, 'readwrite', function (s) { s.delete(id); }); },
    clear: function (st) { return tx(st, 'readwrite', function (s) { s.clear(); }); },
    clearAll: function () { return Promise.all(STORES.map(function (s) { return tx(s, 'readwrite', function (o) { o.clear(); }); })); },
    STORES: STORES
  };
})();

/* ---------- app state ---------- */
var S = { user: null, profile: null, sections: [], students: [], equipment: [], checkins: [], forms: [], outbox: [], cur: {}, schools: null, jobroles: [], vtps: [], syncing: false, lastSync: null, authError: false };

function kvGet(k) { return DB.get('kv', k).then(function (r) { return r ? r.v : null; }); }
function kvSet(k, v) { return DB.put('kv', { id: k, v: v }); }

function loadState() {
  return Promise.all([kvGet('user'), kvGet('profile'), DB.all('sections'), DB.all('students'), DB.all('equipment'), DB.all('checkins'), DB.all('forms'), DB.all('outbox'), DB.all('cur'), kvGet('lastSync')])
    .then(function (r) {
      S.user = r[0]; S.profile = r[1]; S.sections = r[2]; S.students = r[3]; S.equipment = r[4]; S.checkins = r[5]; S.forms = r[6];
      S.outbox = r[7].sort(function (a, b) { return a.seq - b.seq; }); S.cur = {}; r[8].forEach(function (c) { S.cur[c.id] = c; }); S.lastSync = r[9];
    });
}

function getJSON(url) { return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
function loadStatic() {
  return Promise.all([getJSON('data/jobroles.json'), getJSON('data/vtps.json')]).then(function (r) { S.jobroles = r[0]; S.vtps = r[1]; });
}
function loadSchools() { if (S.schools) return Promise.resolve(S.schools); return getJSON('data/schools.json').then(function (s) { S.schools = s; return s; }); }
function role(code) { return S.jobroles.filter(function (j) { return j.code === code; })[0]; }
function ensureCurriculum(code) {
  if (S.cur[code]) return Promise.resolve(S.cur[code]);
  return getJSON('data/cur/' + code + '.json').then(function (c) { c.id = code; S.cur[code] = c; return DB.put('cur', c).then(function () { return c; }); });
}
function ensureAllCurricula() { var codes = {}; S.sections.forEach(function (s) { codes[s.jr] = 1; }); return Promise.all(Object.keys(codes).map(ensureCurriculum)); }

/* ---------- network & API ---------- */
function isOnline() { return navigator.onLine; }
function apiReady() { return CFG.API_URL && CFG.API_URL.indexOf('http') === 0; }
function api(action, body, timeoutMs) {
  if (!apiReady()) return Promise.reject(new Error('no_api'));
  var payload = Object.assign({ action: action }, body || {});
  if (S.user && action !== 'login') { payload.uid = S.user.uid; payload.token = S.user.token; }
  var ctrl = window.AbortController ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, timeoutMs || 45000);
  return fetch(CFG.API_URL, { method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctrl ? ctrl.signal : undefined, redirect: 'follow' })
    .then(function (r) { return r.json(); })
    .then(function (j) { clearTimeout(timer); if (j && j.error === 'auth') { S.authError = true; updateTopbar(); } return j; })
    .catch(function (e) { clearTimeout(timer); throw e; });
}

/* ---------- outbox / sync ---------- */
function enqueue(item) {
  item.id = item.id || ('ob-' + uid36()); item.seq = Date.now() + Math.random(); item.tries = 0;
  S.outbox.push(item);
  return DB.put('outbox', item).then(function () { updateTopbar(); setTimeout(syncNow, 300); });
}
function pendingCount() { return S.outbox.length; }

function syncNow(manual) {
  if (S.syncing || !isOnline() || !apiReady() || !S.user || S.authError) { if (manual && S.authError) toast(L('सत्र समाप्त – कृपया दोबारा लॉगिन करें', 'Session expired – please log in again')); else if (manual && !isOnline()) toast(L('इंटरनेट नहीं है', 'No internet')); return Promise.resolve(); }
  if (!S.outbox.length) { if (manual) toast(L('सब कुछ sync है ✓', 'Everything is synced ✓')); return Promise.resolve(); }
  S.syncing = true; updateTopbar();
  var done = 0;
  function next() {
    if (!S.outbox.length || !isOnline()) return Promise.resolve();
    var it = S.outbox[0], p;
    if (it.kind === 'master') p = api('saveMaster', { kind: it.mkind, rows: it.rows });
    else {
      var rec = it.ref ? findRecord(it.ref) : it.record;
      if (!rec) p = Promise.resolve({ ok: true, skip: true });
      else p = api('sync', { record: rec });
    }
    return p.then(function (res) {
      if (res && res.ok) {
        return afterSynced(it, res).then(function () { S.outbox.shift(); done++; return DB.del('outbox', it.id); }).then(next);
      }
      it.tries++; it.lastError = res && (res.error || res.message); DB.put('outbox', it);
      if (res && res.error === 'auth') return; // stop; needs re-login
      // move a failing item to the back after 3 tries so it doesn't block others
      if (it.tries >= 3 && S.outbox.length > 1) { S.outbox.push(S.outbox.shift()); it.seq = Date.now(); DB.put('outbox', it); }
    });
  }
  return next().catch(function () { /* network error – retry later */ })
    .then(function () {
      S.syncing = false;
      if (done) { S.lastSync = Date.now(); kvSet('lastSync', S.lastSync); }
      updateTopbar();
      if (manual) toast(S.outbox.length ? L('कुछ रिकॉर्ड बाकी हैं, बाद में फिर प्रयास होगा', 'Some records pending, will retry') : L('Sync पूर्ण ✓', 'Sync complete ✓'));
      if (done && window.onSynced) window.onSynced();
    });
}

function findRecord(ref) {
  if (ref.store === 'checkins') return S.checkins.filter(function (c) { return c.id === ref.id; })[0];
  return S.forms.filter(function (f) { return f.id === ref.id; })[0];
}

function afterSynced(it, res) {
  if (it.kind !== 'record' || !it.ref) return Promise.resolve();
  var rec = findRecord(it.ref); if (!rec) return Promise.resolve();
  rec.sync = 'synced'; rec.syncedAt = Date.now();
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
  f.status = 'submitted'; f.sync = 'pending'; f.submittedAt = Date.now();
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
function closeModal() { $('#modal').classList.add('hidden'); $('#modalBox').innerHTML = ''; }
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
