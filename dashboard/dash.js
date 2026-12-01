/* Kaushal Pragati – Dashboard App (v1.4): core – login, data, filters, tables, charts, help, export */
'use strict';
var CFG = window.KP_CONFIG;
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var LANG = localStorage.getItem('kp_dash_lang') || 'hi';
function L(hi, en) { return LANG === 'en' ? (en || hi) : hi; }
function LL(pair) { var p = String(pair).split('|'); return LANG === 'en' ? (p[1] || p[0]) : p[0]; }
function toast(m, ms) { var t = $('#toast'); t.textContent = m; t.classList.remove('hidden'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.add('hidden'); }, ms || 3000); }
function modal(html, mount, wide) { var b = $('#modalBox'); b.className = 'modal-box' + (wide ? ' wide' : ''); b.innerHTML = html; $('#modal').classList.remove('hidden'); $('#modal').onclick = function (e) { if (e.target.id === 'modal') closeModal(); }; if (mount) mount(b); }
function closeModal() { $('#modal').classList.add('hidden'); $('#modalBox').innerHTML = ''; }
function opt(v, l, sel) { return '<option value="' + esc(v) + '"' + (String(sel) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>'; }
function r1(x) { return Math.round((Number(x) || 0) * 10) / 10; }
function pct(a, b) { return b > 0 ? Math.round(a / b * 1000) / 10 : 0; }
function fmtDT(ms) { if (!ms) return '—'; var d = new Date(Number(ms)); return isNaN(d) ? '—' : d.toLocaleString(LANG === 'en' ? 'en-IN' : 'hi-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); }
function fmtD(iso) { if (!iso) return '—'; var p = String(iso).split('-'); return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0].slice(2) : iso; }
function sum(a, f) { return a.reduce(function (s, x) { return s + (Number(f(x)) || 0); }, 0); }
function uniq(a) { var o = {}; a.forEach(function (x) { if (x !== '' && x !== null && x !== undefined) o[x] = 1; }); return Object.keys(o); }

var ERR = { wrong: L('ID या पासवर्ड गलत है', 'Wrong ID or password'), auth: L('सत्र समाप्त – दोबारा लॉगिन करें', 'Session expired – log in again'), forbidden: L('यह आपके दायरे में नहीं है', 'Outside your scope'), text: L('टिप्पणी बहुत छोटी है', 'Comment too short'), owner: L('सिर्फ़ लिखने वाले या Super Admin बंद कर सकते हैं', 'Only the author or Super Admin can close this'),
  inactive: L('यह खाता निष्क्रिय है', 'This account is inactive'), dormant: L('खाता लंबे समय से इस्तेमाल नहीं हुआ, इसलिए निष्क्रिय किया गया – Super Admin से सक्रिय करवाएँ', 'Account unused for long and deactivated – ask the Super Admin to reactivate'), locked: L('बहुत बार गलत पासवर्ड – खाता कुछ मिनट के लिए बंद है', 'Too many wrong passwords – account locked for a few minutes'), weak: L('पासवर्ड कमज़ोर है (कम से कम 8 अक्षर, अक्षर व अंक दोनों)', 'Weak password (min 8 chars, letters and digits)') };
var A = { user: null, token: null, data: null, page: 'summary', f: {}, charts: {}, photoCache: {}, sub: {} };

function api(action, body) {
  var p = Object.assign({ action: action }, body || {}); if (A.user) { p.auid = A.user.uid; p.atoken = A.token; }
  return fetch(CFG.API_URL, { method: 'POST', body: JSON.stringify(p), headers: { 'Content-Type': 'text/plain;charset=utf-8' } }).then(function (r) { return r.json(); })
    .then(function (j) { if (j.error === 'auth' && action !== 'adminLogin') { logout(ERR.auth); throw new Error(ERR.auth); } return j; });
}
function fail(r) { toast((r && (r.error === 'locked' && r.minutes ? L('बहुत बार गलत पासवर्ड – खाता ' + r.minutes + ' मिनट के लिए बंद है', 'Too many wrong passwords – locked for ' + r.minutes + ' min') : r.error === 'wrong' && r.left !== undefined && r.left <= 3 ? ERR.wrong + ' · ' + L('बचे प्रयास: ', 'attempts left: ') + r.left : ERR[r.error] || r.message || r.error)) || L('नेटवर्क त्रुटि', 'Network error'), 5000); }

/* ---------------- login ---------------- */
function viewLogin(msg) {
  $('#app').innerHTML = '<div class="login"><div class="logo">📊</div><h1 style="text-align:center">' + L('कौशल प्रगति – डैशबोर्ड', 'Kaushal Pragati – Dashboard') + '</h1><p class="small muted" style="text-align:center">' + L('व्यावसायिक शिक्षा पाठ्यक्रम प्रगति – राज्य / ज़िला / VTP', 'Vocational course progress – State / District / VTP') + '</p>' +
    (msg ? '<div class="alert err">' + esc(msg) + '</div>' : '') +
    '<label>User ID</label><input id="lU" autocomplete="username"><label>' + L('पासवर्ड', 'Password') + '</label><input id="lP" type="password" autocomplete="current-password">' +
    '<button class="btn" id="lGo" style="width:100%;margin-top:14px">' + L('लॉगिन', 'Log in') + '</button>' +
    '<p class="tiny muted" style="text-align:center;margin-top:12px"><a href="#" id="lLang">' + (LANG === 'hi' ? 'English' : 'हिंदी') + '</a></p></div>';
  $('#lLang').onclick = function (e) { e.preventDefault(); setLang(LANG === 'hi' ? 'en' : 'hi'); viewLogin(msg); };
  $('#lP').onkeydown = function (e) { if (e.key === 'Enter') go(); }; $('#lGo').onclick = go;
  function go() {
    var b = $('#lGo'); b.disabled = true;
    api('adminLogin', { uid: $('#lU').value.trim(), pw: $('#lP').value, app: 'dash' }).then(function (r) {
      b.disabled = false; if (!r.ok) return fail(r);
      A.user = r.user; A.token = r.token;
      var pw0 = $('#lP').value, fin = function () { sessionStorage.setItem('kp_dash', JSON.stringify({ user: r.user, token: A.token })); load(); };
      if (!r.mustChange) return fin();
      modal('<h2>🔑 ' + L('नया पासवर्ड बनाएँ', 'Set a new password') + '</h2><p class="small">' + L('पहली बार लॉगिन – आगे बढ़ने से पहले अपना नया पासवर्ड बनाएँ।', 'First login – choose your own new password to continue.') + '</p><label>' + L('नया पासवर्ड (कम से कम 8 अक्षर, अक्षर व अंक)', 'New password (min 8, letters and digits)') + '</label><input id="mcN" type="password"><label>' + L('दोबारा', 'Repeat') + '</label><input id="mcN2" type="password"><div class="btns"><button class="btn ghost" id="mcNo">' + L('लॉगआउट', 'Log out') + '</button><button class="btn" id="mcOk">' + L('सहेजें', 'Save') + '</button></div>', function (bx) {
        $('#mcNo', bx).onclick = function () { closeModal(); logout(); };
        $('#mcOk', bx).onclick = function () {
          var n = $('#mcN', bx).value; if (n !== $('#mcN2', bx).value) return toast(L('दोनों पासवर्ड मेल नहीं खाते', 'Passwords do not match'));
          if (n.length < 8 || !/\d/.test(n) || !/[A-Za-z]/.test(n)) return toast(ERR.weak);
          api('adminChangePassword', { oldPw: pw0, newPw: n }).then(function (x) { if (!x.ok) return fail(x); closeModal(); toast(L('पासवर्ड बदला ✓', 'Password changed ✓')); fin(); });
        };
      });
      $('#modal').onclick = null;
    }).catch(function () { b.disabled = false; toast(L('नेटवर्क त्रुटि', 'Network error')); });
  }
}
function logout(msg) { sessionStorage.removeItem('kp_dash'); A.user = null; A.token = null; A.data = null; viewLogin(msg); }
function setLang(l) { LANG = l; localStorage.setItem('kp_dash_lang', l); document.documentElement.lang = l; }

/* ---------------- data ---------------- */
function load(keepPage) {
  if (!A.data) $('#app').innerHTML = '<div class="splash">' + L('डेटा लोड हो रहा है…', 'Loading data…') + '</div>';
  return api('dashData').then(function (r) {
    if (!r.ok) { if (!A.data) $('#app').innerHTML = '<div class="splash">' + L('डेटा लोड नहीं हो सका', 'Could not load data') + '<br><span class="small">' + esc(r.message || r.error || '') + '</span><br><br><button class="btn" onclick="load()">↻ ' + L('फिर से कोशिश करें', 'Try again') + '</button> <button class="btn ghost" onclick="logout()">' + L('लॉगआउट', 'Log out') + '</button></div>'; return fail(r); }
    prepare(r.data); A.user = r.data.meta.user || A.user;
    if (!keepPage) { var h = location.hash.slice(1); if (PAGES.some(function (p) { return p[0] === h; })) A.page = h; }
    shell();
  }).catch(function (e) { if (!A.data) $('#app').innerHTML = '<div class="splash">' + esc(e.message) + '<br><button class="btn" onclick="load()">↻</button></div>'; });
}
function prepare(D) {
  ['sections', 'lo', 'pact', 'rem', 'vts', 'weeks', 'sessions', 'acts', 'checkins', 'labs', 'equip', 'orgs', 'experts', 'quality', 'miss', 'comments', 'marks', 'low', 'verif', 'comp', 'cases', 'tracer', 'alumni'].forEach(function (k) { D[k] = D[k] || []; }); D.los = D.los || {}; D.meta = D.meta || {}; D.sup = D.sup || {}; D.orgx = D.orgx || {};
  A.data = D; D.secById = {}; D.sections.forEach(function (s) { s.schoolLabel = (s.school || s.udise) + ' (' + s.udise + ')'; s.vtLabel = s.vt + ' – ' + (s.vtName || ''); s.secLabel = s.jrName + ' · ' + s.cls + '-' + s.sec; D.secById[s.id] = s; });
  D.loBySec = {}; D.lo.forEach(function (r) { (D.loBySec[r[0]] = D.loBySec[r[0]] || []).push(r); });
  D.vtById = {}; D.vts.forEach(function (v) { D.vtById[v.vt] = v; });
  D.orgById = {}; D.orgs.forEach(function (o) { D.orgById[o[0]] = o; });
  D.expById = {}; D.experts.forEach(function (x) { D.expById[x[0]] = x; });
  RL = D.meta.rules || {};
}
var RL = {};
function listLabel(name, code) { var l = ((A.data.meta.lists || {})[name] || []).filter(function (x) { return x.code === code; })[0]; return l ? (LANG === 'en' ? l.en || l.hi : l.hi) : code; }

/* ---------------- filters ---------------- */
var FKEYS = [['district', 'ज़िला|District', function (s) { return s.district; }], ['block', 'ब्लॉक|Block', function (s) { return s.block; }], ['udise', 'स्कूल|School', function (s) { return s.udise; }, function (s) { return s.schoolLabel; }],
  ['vt', 'VT', function (s) { return s.vt; }, function (s) { return s.vtLabel; }], ['vtp', 'VTP', function (s) { return s.vtp; }], ['jr', 'जॉब रोल|Job role', function (s) { return s.jr; }, function (s) { return s.jrName; }], ['cls', 'कक्षा|Class', function (s) { return String(s.cls); }]];
function passF(s, upto) { for (var i = 0; i < FKEYS.length && (upto === undefined || i < upto); i++) { var k = FKEYS[i][0], v = A.f[k]; if (v && String(FKEYS[i][2](s)) !== v) return false; } return true; }
function SEC() { return A.data.sections.filter(function (s) { return passF(s); }); }
function secSet(list) { var o = {}; (list || SEC()).forEach(function (s) { o[s.id] = s; }); return o; }
function filtersHtml() {
  return '<div class="filters">' + FKEYS.map(function (fk, i) {
    var opts = {}; A.data.sections.filter(function (s) { return passF(s, i); }).forEach(function (s) { var v = String(fk[2](s) || ''); if (v) opts[v] = fk[3] ? fk[3](s) : v; });
    var keys = Object.keys(opts).sort(function (a, b) { return String(opts[a]).localeCompare(String(opts[b]), undefined, { numeric: true }); });
    return '<select data-f="' + fk[0] + '" class="' + (A.f[fk[0]] ? 'set' : '') + '" title="' + esc(LL(fk[1])) + '"><option value="">' + esc(LL(fk[1])) + ': ' + L('सभी', 'All') + '</option>' + keys.map(function (k) { return opt(k, opts[k], A.f[fk[0]] || ''); }).join('') + '</select>';
  }).join('') + '<button class="btn ghost sm" id="fClear">✕ ' + L('फ़िल्टर हटाएँ', 'Clear') + '</button></div>' +
  '<div class="printf">' + L('फ़िल्टर: ', 'Filters: ') + (FKEYS.filter(function (k) { return A.f[k[0]]; }).map(function (k) { return LL(k[1]) + ' = ' + A.f[k[0]]; }).join(', ') || L('सभी', 'All')) + '</div>';
}
function bindFilters() {
  $$('[data-f]').forEach(function (el) { el.onchange = function () { var i = FKEYS.map(function (k) { return k[0]; }).indexOf(el.dataset.f); A.f[el.dataset.f] = el.value;
    for (var j = i + 1; j < FKEYS.length; j++) { var kk = FKEYS[j][0]; if (A.f[kk] && !A.data.sections.some(function (s) { return passF(s, j + 1); })) A.f[kk] = ''; }
    renderTop(); renderPage(); }; });
  $('#fClear').onclick = function () { A.f = {}; renderTop(); renderPage(); };
}

/* ---------------- shell ---------------- */
var PAGES = [['summary', '▦', 'सारांश व LO स्थिति|Summary & LO status'], ['ranking', '⇅', 'रैंकिंग व शेष सूचियाँ|Ranking & pending'], ['vt', '✔', 'VT अनुपालन व उपचारात्मक|VT compliance & remedial'], ['lab', '⚙', 'VE लैब व उपकरण|VE lab & equipment'],
  ['trend', '📈', 'साप्ताहिक रुझान|Weekly trend'], ['quality', '⚑', 'डेटा गुणवत्ता|Data quality'], ['profile', '🏫', 'स्कूल / VT प्रोफ़ाइल|School / VT profile'], ['industry', '🏭', 'उद्योग जुड़ाव|Industry linkage'], ['assess', '📝', 'आकलन व गतिविधियाँ|Assessments & activities'], ['comments', '💬', 'टिप्पणियाँ|Comments']];
var ROLE = { SuperAdmin: 'Super Admin', StateViewer: 'राज्य दर्शक|State viewer', DistrictViewer: 'ज़िला दर्शक|District viewer', VTPViewer: 'VTP दर्शक|VTP viewer', Verifier: 'सत्यापनकर्ता|Verifier' };
function shell() {
  var u = A.user, openC = A.data.comments.filter(function (c) { return c.status !== 'Closed'; }).length;
  $('#app').innerHTML = '<div class="shell"><aside class="side" id="side"><div class="brand"><b>' + L('कौशल प्रगति', 'Kaushal Pragati') + '</b><span>' + L('पाठ्यक्रम प्रगति डैशबोर्ड', 'Course progress dashboard') + '</span></div><nav class="nav">' +
    PAGES.map(function (p) { return '<button data-p="' + p[0] + '" class="' + (A.page === p[0] ? 'on' : '') + '"><span class="ic">' + p[1] + '</span>' + esc(LL(p[2])) + (p[0] === 'comments' && openC ? '<span class="cnt">' + openC + '</span>' : '') + '</button>'; }).join('') +
    '</nav><div class="foot"><b>' + esc(u.name) + '</b><br>' + esc(LL(ROLE[u.role] || u.role)) + (u.scope && u.scope !== 'ALL' ? ' · ' + esc(u.scope) : '') + '<br><button id="bLang">' + (LANG === 'hi' ? 'English' : 'हिंदी') + '</button><button id="bOut">⎋ ' + L('लॉगआउट', 'Log out') + '</button></div></aside>' +
    '<div class="main"><div class="top" id="top"></div><div class="content" id="content"></div></div></div>';
  $$('[data-p]').forEach(function (b) { b.onclick = function () { go(b.dataset.p); $('#side').classList.remove('open'); }; });
  $('#bLang').onclick = function () { setLang(LANG === 'hi' ? 'en' : 'hi'); shell(); };
  $('#bOut').onclick = function () { logout(); };
  renderTop(); renderPage();
}
function go(p, sub) { A.page = p; if (sub) A.sub[p] = sub; location.hash = p; $$('[data-p]').forEach(function (b) { b.classList.toggle('on', b.dataset.p === p); }); renderTop(); renderPage(); window.scrollTo(0, 0); }
function renderTop() {
  var m = A.data.meta, title = LL(PAGES.filter(function (p) { return p[0] === A.page; })[0][2]);
  $('#top').innerHTML = '<div class="row1"><button class="menu-btn" id="mBtn">☰</button><h1>' + esc(title) + '</h1><span class="fresh">' + L('आँकड़े: ', 'Data as of: ') + fmtDT(m.at) + '</span>' +
    '<span class="acts tools"><button class="btn ghost sm" id="refreshBtn" title="' + L('सर्वर पर नई गणना (10 मिनट में एक बार)', 'Recalculate on server (once in 10 min)') + '">↻ ' + L('अभी ताज़ा करें', 'Refresh now') + '</button><button class="btn ghost sm" id="printBtn">🖨 PDF / ' + L('प्रिंट', 'Print') + '</button></span></div>' + filtersHtml();
  $('#mBtn').onclick = function () { $('#side').classList.toggle('open'); };
  $('#printBtn').onclick = function () { window.print(); };
  $('#refreshBtn').onclick = refreshNow;
  bindFilters();
}
function refreshNow() {
  var b = $('#refreshBtn'); b.disabled = true; b.textContent = '↻ ' + L('गणना हो रही है…', 'Calculating…');
  api('dashRefresh').then(function (r) {
    if (!r.ok && r.error === 'cooldown') { toast(L('अभी-अभी ताज़ा हुआ था – ' + r.wait + ' मिनट बाद फिर से कोशिश करें। अभी के आँकड़े लोड कर रहे हैं।', 'Refreshed recently – try again in ' + r.wait + ' min. Loading the latest data.'), 4500); }
    else if (!r.ok) fail(r); else toast(L('नई गणना पूरी ✓', 'Recalculated ✓'));
    return load(true);
  }).catch(function () {}).then(function () { var x = $('#refreshBtn'); if (x) x.disabled = false; });
}
function renderPage() {
  Object.keys(A.charts).forEach(function (k) { try { A.charts[k].destroy(); } catch (e) {} }); A.charts = {};
  var c = $('#content'); c.innerHTML = '';
  if (!A.data.sections.length && A.page !== 'comments' && A.page !== 'industry') { c.innerHTML = '<div class="card empty">' + L('आपके दायरे में अभी कोई सेक्शन नहीं है (या VT ने अभी sync नहीं किया)।', 'No sections in your scope yet (or VTs have not synced).') + '</div>'; return; }
  try { PAGE_FN[A.page](c); } catch (e) { console.error(e); c.innerHTML = '<div class="card alert err">' + esc(e.message) + '</div>'; }
}
var PAGE_FN = {};

/* ---------------- UI blocks ---------------- */
function kpi(v, label, sub, cls, info, barPct, mark) {
  return '<div class="kpi ' + (cls || '') + '">' + (info ? '<button class="info" data-info="' + info + '">i</button>' : '') + '<div class="v">' + v + '</div><div class="l">' + label + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') +
    (barPct !== undefined ? '<div class="bar"><i style="width:' + Math.max(0, Math.min(100, barPct)) + '%"></i>' + (mark !== undefined ? '<em style="left:' + Math.max(0, Math.min(100, mark)) + '%"></em>' : '') + '</div>' : '') + '</div>';
}
function card(id, title, info, tools, cls) { return '<div class="card ' + (cls || '') + '" id="' + id + '"><div class="card-h"><h2>' + title + '</h2>' + (tools || '') + (info ? '<button class="info" data-info="' + info + '" title="' + L('कैसे पढ़ें / गणना', 'How to read / calculation') + '">i</button>' : '') + '</div><div class="card-b"></div></div>'; }
function bindInfo(root) { $$('[data-info]', root || document).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); showInfo(b.dataset.info); }; }); }
function statusPill(st) { var t = { ok: '🟢 ' + L('समय पर', 'On track'), slow: '🟡 ' + L('थोड़ा पीछे', 'Slightly behind'), behind: '🔴 ' + L('बहुत पीछे', 'Far behind'), na: '⚪ ' + L('अभी नहीं', 'Not yet') }[st || 'na']; return '<span class="pill st-' + (st || 'na') + '">' + t + '</span>'; }
function paceStatus(p) { return p === null || p === undefined || p === '' ? 'na' : p >= RL.pace_green ? 'ok' : p >= RL.pace_amber ? 'slow' : 'behind'; }
var LV = { v: 'पूर्ण – सत्यापित|Completed – verified', c: 'पूर्ण – असत्यापित|Completed – unverified', g: 'जारी|Going', s: 'शुरू हुआ|Started', n: 'शुरू नहीं|Not started' };
function lvPill(st) { return '<span class="pill lv-' + st + '">' + esc(LL(LV[st])) + '</span>'; }
function whyText(w) { return (w || '').split('').map(function (c) { return { h: L('कुल घंटे ' + RL.verify_hours_pct + '% से कम', 'hours < ' + RL.verify_hours_pct + '%'), x: L('प्रैक्टिकल घंटे ' + vpPct() + '% से कम', 'practical hours < ' + vpPct() + '%'), p: L('फ़ोटो सहित प्रायोगिक सत्र नहीं', 'no practical session with photo'), t: L('थ्योरी टॉपिक टिक ' + RL.verify_tick_pct + '% से कम', 'theory ticks < ' + RL.verify_tick_pct + '%'), q: L('प्रायोगिक गतिविधि टिक ' + RL.verify_tick_pct + '% से कम', 'practical ticks < ' + RL.verify_tick_pct + '%') }[c]; }).join('; '); }
function vpPct() { return RL.verify_practical_pct === undefined ? 50 : RL.verify_practical_pct; }

/* ---- sortable / searchable / exportable table ---- */
var TBL = {};
function table(host, id, cols, rows, o) {
  o = o || {}; var st = TBL[id] = TBL[id] || { sort: o.sort || null, dir: o.dir || -1, q: '', limit: o.limit || 100, open: {} };
  st.cols = cols; st.rows = rows; st.o = o; st.host = host;
  var head = '<div class="tools" style="margin-bottom:8px">' + (o.search !== false ? '<input placeholder="🔍 ' + L('खोजें…', 'Search…') + '" data-tq="' + id + '" value="' + esc(st.q) + '">' : '') + '<span class="tiny muted" data-tn="' + id + '"></span><span style="flex:1"></span>' +
    (o.extraTools || '') + '<button class="btn ghost sm" data-tx="' + id + '">⬇ Excel</button><button class="btn ghost sm" data-tc="' + id + '">⬇ CSV</button></div><div class="tw"><table class="t" id="t_' + id + '"></table></div>';
  host.innerHTML = head;
  var q = $('[data-tq="' + id + '"]', host); if (q) q.oninput = function () { st.q = q.value; st.limit = o.limit || 100; draw(); };
  $('[data-tx="' + id + '"]', host).onclick = function () { exportTable(id, 'xlsx'); };
  $('[data-tc="' + id + '"]', host).onclick = function () { exportTable(id, 'csv'); };
  draw();
  function draw() {
    var list = viewRows(st), shown = list.slice(0, st.limit);
    $('[data-tn="' + id + '"]', host).textContent = list.length + ' ' + L('पंक्तियाँ', 'rows');
    var h = '<thead><tr>' + cols.map(function (c, i) { return '<th class="' + (c.num ? 'num' : '') + '" data-ts="' + i + '" title="' + esc(c.tip || '') + '">' + c.l + (st.sort === i ? (st.dir > 0 ? ' ▲' : ' ▼') : '') + '</th>'; }).join('') + '</tr></thead><tbody>';
    shown.forEach(function (r, k) {
      var key = o.key ? o.key(r) : k, isOpen = o.expand && st.open[key];
      h += '<tr class="' + (o.expand || o.onRow ? 'click' : '') + (isOpen ? ' open' : '') + '" data-tr="' + esc(key) + '">' + cols.map(function (c) { var v = c.v(r); return '<td class="' + (c.num ? 'num' : '') + '">' + (c.h ? c.h(r) : esc(v === null || v === undefined ? '' : v)) + '</td>'; }).join('') + '</tr>';
      if (isOpen) h += '<tr><td class="exp" colspan="' + cols.length + '" data-exp="' + esc(key) + '"></td></tr>';
    });
    if (!list.length) h += '<tr><td colspan="' + cols.length + '" class="empty">' + L('कोई पंक्ति नहीं', 'No rows') + '</td></tr>';
    h += '</tbody>';
    var t = $('#t_' + id, host); t.innerHTML = h;
    var more = host.querySelector('.more'); if (more) more.remove();
    if (list.length > st.limit) { var d = document.createElement('div'); d.className = 'more'; d.innerHTML = '<button class="btn ghost sm">' + L('और दिखाएँ', 'Show more') + ' (' + (list.length - st.limit) + ')</button>'; d.firstChild.onclick = function () { st.limit += 200; draw(); }; host.appendChild(d); }
    $$('[data-ts]', t).forEach(function (th) { th.onclick = function () { var i = +th.dataset.ts; if (st.sort === i) st.dir = -st.dir; else { st.sort = i; st.dir = cols[i].num ? -1 : 1; } draw(); }; });
    $$('[data-tr]', t).forEach(function (tr) {
      tr.onclick = function (e) {
        if (e.target.closest('button,a,select,input')) return;
        var key = tr.dataset.tr, row = shown.filter(function (r, k) { return String(o.key ? o.key(r) : k) === key; })[0];
        if (o.expand) { st.open[key] = !st.open[key]; draw(); } else if (o.onRow) o.onRow(row);
      };
    });
    if (o.expand) $$('[data-exp]', t).forEach(function (td) { var key = td.dataset.exp, row = shown.filter(function (r, k) { return String(o.key ? o.key(r) : k) === key; })[0]; if (row) o.expand(td, row); });
    if (o.after) o.after(t);
    bindInfo(t);
  }
  st.redraw = draw;
}
function viewRows(st) {
  var q = st.q.trim().toLowerCase(), cols = st.cols;
  var list = st.rows.filter(function (r) { return !q || cols.some(function (c) { return String(c.v(r) === null || c.v(r) === undefined ? '' : c.v(r)).toLowerCase().indexOf(q) >= 0; }); });
  if (st.sort !== null && cols[st.sort]) {
    var c = cols[st.sort];
    list = list.slice().sort(function (a, b) { var x = c.s ? c.s(a) : c.v(a), y = c.s ? c.s(b) : c.v(b); if (x === null || x === undefined || x === '') return 1; if (y === null || y === undefined || y === '') return -1; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * st.dir; });
  }
  return list;
}
function exportTable(id, kind) {
  var st = TBL[id], rows = viewRows(st), head = st.cols.map(function (c) { return c.x || c.l.replace(/<[^>]+>/g, ''); });
  var data = [head].concat(rows.map(function (r) { return st.cols.map(function (c) { var v = c.v(r); return v === null || v === undefined ? '' : v; }); }));
  var name = 'KP_' + id + '_' + new Date().toISOString().slice(0, 10);
  if (kind === 'xlsx' && window.XLSX) { var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(data); ws['!cols'] = head.map(function () { return { wch: 18 }; }); XLSX.utils.book_append_sheet(wb, ws, 'Data'); XLSX.writeFile(wb, name + '.xlsx'); return; }
  var csv = '﻿' + data.map(function (r) { return r.map(function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n');
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = name + '.csv'; a.click();
}

/* ---- charts ---- */
var COL = { primary: '#1D3256', teal: '#1E8481', gold: '#E7A740', red: '#A8323A', purple: '#5B1E6B', powder: '#8fa3d6', grey: '#B5B5AF', slow: '#D99A2B' };
function chart(host, id, cfg, cls) {
  host.innerHTML = '<div class="chart ' + (cls || '') + '"><canvas id="c_' + id + '"></canvas></div>';
  if (!window.Chart) { host.innerHTML = '<p class="small muted">' + L('चार्ट लाइब्रेरी लोड नहीं हुई (इंटरनेट जाँचें)।', 'Chart library not loaded.') + '</p>'; return; }
  cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } } }, cfg.options || {});
  A.charts[id] = new Chart($('#c_' + id, host), cfg);
}
function body(id) { return $('#' + id + ' .card-b'); }

/* ---------------- help (ⓘ) – thresholds come from the Admin app rules ---------------- */
function showInfo(key) {
  var R = RL, T = {
    coverage: [L('कवरेज %', 'Coverage %'), L('<p>सेक्शन की कक्षा के सभी सक्रिय LO के <b>निर्धारित घंटों</b> में से कितना "क्रेडिट" मिला।</p><ul><li>सत्यापित LO = पूरे निर्धारित घंटे</li><li>बाकी LO = दर्ज घंटे, पर अधिकतम निर्धारित का <b>' + R.credit_cap_pct + '%</b></li></ul><p>कवरेज = Σ क्रेडिट ÷ Σ निर्धारित घंटे × 100। लाल निशान = अब तक बीता सत्र-समय %।</p>',
      '<p>Credit earned out of the <b>planned hours</b> of all active LOs of the class.</p><ul><li>Verified LO = full planned hours</li><li>Other LOs = logged hours, capped at <b>' + R.credit_cap_pct + '%</b> of planned</li></ul><p>Coverage = Σ credit ÷ Σ planned × 100. Red mark = share of term elapsed.</p>')],
    pace: [L('Pace व स्थिति', 'Pace & status'), L('<p>Pace = <b>उपयोगी घंटे</b> (हर LO के घंटे उसकी निर्धारित सीमा तक, पुनरावृत्ति के बिना) ÷ (कुल निर्धारित घंटे × बीता सत्र-समय) × 100।</p><ul><li>🟢 समय पर: Pace ≥ ' + R.pace_green + '%</li><li>🟡 थोड़ा पीछे: ' + R.pace_amber + '–' + R.pace_green + '%</li><li>🔴 बहुत पीछे: < ' + R.pace_amber + '%</li><li>⚪ सत्र अभी शुरू नहीं</li></ul><p>सत्र-समय VT द्वारा दी गई सत्र आरंभ/समाप्ति तिथि से (न दी हो तो ' + R.term_start_default + ' से ' + R.term_end_default + ')। "बहुत तेज़" = कवरेज बीते समय के ' + R.fast_pct + '% से अधिक।</p>',
      '<p>Pace = <b>useful hours</b> (each LO up to its planned hours, no revision) ÷ (total planned hours × share of term elapsed) × 100.</p><ul><li>🟢 On track ≥ ' + R.pace_green + '%</li><li>🟡 ' + R.pace_amber + '–' + R.pace_green + '%</li><li>🔴 < ' + R.pace_amber + '%</li></ul><p>Term dates from the VT (default ' + R.term_start_default + ' to ' + R.term_end_default + '). "Too fast" = coverage above ' + R.fast_pct + '% of time elapsed.</p>')],
    lostatus: [L('LO स्थिति व सत्यापन', 'LO status & verification'), L('<p><b>5 स्थितियाँ</b> (VT द्वारा चुनी गई <b>आख़िरी</b> स्थिति से):</p><ul><li><b>शुरू नहीं</b> – किसी सत्र में नहीं पढ़ाया</li><li><b>शुरू हुआ</b> – पढ़ाना शुरू, स्थिति "शुरू हुआ"</li><li><b>जारी</b> – स्थिति "जारी"</li><li><b>पूर्ण – असत्यापित</b> – VT ने पूर्ण चुना पर कोई शर्त अधूरी (कारण दिखता है)</li><li><b>पूर्ण – सत्यापित</b> – पूर्ण + सभी शर्तें:<ul><li>कुल घंटे ≥ निर्धारित का ' + RL.verify_hours_pct + '%</li><li>प्रायोगिक LO: प्रैक्टिकल घंटे ≥ निर्धारित प्रैक्टिकल का ' + vpPct() + '%' + (RL.verify_photo_required ? ' + फ़ोटो सहित प्रैक्टिकल सत्र' : '') + '</li><li>थ्योरी टॉपिक टिक ≥ ' + RL.verify_tick_pct + '% और प्रायोगिक गतिविधि टिक ≥ ' + RL.verify_tick_pct + '% (अलग-अलग)</li></ul></li></ul><p><b>प्रगति %</b> = क्रेडिट ÷ निर्धारित घंटे (सत्यापित = 100%, बाकी = दर्ज घंटे, अधिकतम ' + RL.credit_cap_pct + '%)। <b>थ्योरी / प्रैक्टिकल %</b> = दर्ज घंटे ÷ निर्धारित, हर LO में निर्धारित तक। पुनरावृत्ति (Revision) के घंटे प्रगति में नहीं गिने जाते।</p><p><b>इकाई</b>: प्रगति % = Σ क्रेडिट ÷ Σ निर्धारित; सब LO सत्यापित = पूर्ण-सत्यापित; सब पूर्ण पर कुछ असत्यापित = "पूर्ण (असत्यापित LO सहित)"।</p>',
      '<p><b>5 states</b> (from the VT\'s <b>latest</b> status):</p><ul><li><b>Not started</b></li><li><b>Started</b></li><li><b>Going</b></li><li><b>Completed – unverified</b>: a condition is missing (reason shown)</li><li><b>Completed – verified</b>: total hours ≥ ' + RL.verify_hours_pct + '%; practical LOs: practical hours ≥ ' + vpPct() + '% of planned practical' + (RL.verify_photo_required ? ' + a practical session with photo' : '') + '; theory ticks and practical ticks each ≥ ' + RL.verify_tick_pct + '%</li></ul><p><b>Progress %</b> = credit ÷ planned (verified = 100%, else logged hours capped at ' + RL.credit_cap_pct + '%). Theory/practical % capped per LO. Revision hours do not count as progress.</p>')],
    thpr: [L('थ्योरी / प्रैक्टिकल घंटे', 'Theory / practical hours'), L('<p>हर सत्र में VT हर LO के थ्योरी और प्रैक्टिकल पीरियड अलग भरता है (v1.5 से पहले की एंट्री: प्रकार से – मिश्रित आधा-आधा)। हर LO के घंटे उसके निर्धारित थ्योरी/प्रैक्टिकल घंटों तक ही गिने जाते हैं, फिर सब जोड़कर ÷ कुल निर्धारित। पुनरावृत्ति व निर्धारित से अधिक घंटे इसमें नहीं।</p><p>जिन LO के पाठ्यक्रम में थ्योरी/प्रैक्टिकल घंटे नहीं बँटे, वहाँ प्रायोगिक LO 50-50, बाकी पूरा थ्योरी माना जाता है (Admin App → पाठ्यक्रम → डेटा जाँच)।</p>', '<p>Each session records theory and practical periods per LO (entries before v1.5: by session type, mixed = half-half). Each LO counts only up to its planned theory/practical hours. Revision and extra hours excluded. Where the curriculum has no split, practical LOs are taken 50-50, others all theory.</p>')],
    activities: [L('गतिविधियाँ', 'Activities'), L('<p>पाठ्यक्रम में कक्षा के लिए तय आकलन/कार्यक्रम (हर एक की "आवश्यक संख्या" तक), फ़ील्ड/एक्सपोज़र विज़िट (पाठ्यक्रम में न हो तो ' + R.field_visit_default + ') और OJT। Void एंट्री नहीं गिनी जाती।</p>', '<p>Assessments/events required for the class (up to the required count each), field/exposure visits (default ' + R.field_visit_default + ') and OJT. Void entries excluded.</p>')],
    remedial: [L('उपचारात्मक छात्र', 'Remedial students'), L('<p>एक्सपोज़र = जिन LO के सत्रों में छात्र उपस्थित रहा उनके निर्धारित घंटे ÷ अब तक पढ़ाए गए सभी LO के घंटे।</p><p>उपचारात्मक: एक्सपोज़र < <b>' + R.remedial_exposure_pct + '%</b> या लगातार <b>' + R.remedial_consecutive + '</b>+ LO छूटे। छात्र सिर्फ़ KP ID से दिखते हैं।</p>', '<p>Exposure = planned hours of LOs whose sessions the student attended ÷ hours of all LOs taught.</p><p>Remedial: exposure < <b>' + R.remedial_exposure_pct + '%</b> or <b>' + R.remedial_consecutive + '</b>+ consecutive LOs missed. Students shown by KP ID only.</p>')],
    checkin: [L('Check-in व अनुपालन', 'Check-in & compliance'), L('<p>Check-in % = जिन कार्य-दिवसों (रविवार छोड़कर, VT सेटअप से आज तक) पर selfie+GPS check-in हुआ। देर से एंट्री = शाम ' + R.late_hour + ' बजे के बाद या पिछली तारीख की एंट्री। "' + R.reminder_hours + ' घंटे से एंट्री नहीं" = कोई दैनिक सत्र दर्ज नहीं।</p>', '<p>Check-in % = working days (excluding Sundays) with a selfie+GPS check-in. Late entry = after ' + R.late_hour + ':00 or back-dated. Flag if no session for ' + R.reminder_hours + ' h.</p>')],
    lab: [L('VE लैब', 'VE lab'), L('<p>VT हर जॉब रोल के लिए बताता है कि VE लैब है या नहीं (नहीं तो कारण)। "बिना लैब प्रायोगिक सत्र" = लैब "नहीं" होने पर भी प्रायोगिक/मिश्रित सत्र दर्ज – अनुमति है, पर जाँच हेतु चिह्नित।</p>', '<p>VT states per job role whether a VE lab exists (reason if not). "Practical without lab" = practical/mixed sessions logged where lab = No – allowed, flagged for review.</p>')],
    trend: [L('साप्ताहिक रुझान', 'Weekly trend'), L('<p>सप्ताह सोमवार से गिना जाता है। संचयी अपेक्षित घंटे = हर सेक्शन के निर्धारित घंटे × उस सप्ताह के अंत तक बीता सत्र-समय। उपस्थिति % = उपस्थित ÷ नामांकित (आयोजित सत्रों में)।</p>', '<p>Weeks start Monday. Cumulative expected = each section\'s planned hours × term elapsed at week end. Attendance % = present ÷ enrolled in held sessions.</p>')],
    quality: [L('डेटा गुणवत्ता', 'Data quality'), L('<ul><li><b>दोहरी</b>: उसी सेक्शन-तारीख का दूसरा सत्र</li><li><b>देर से</b>: शाम ' + R.late_hour + ' के बाद/पिछली तारीख</li><li><b>बिना फ़ोटो</b>: प्रायोगिक/मिश्रित सत्र में फ़ोटो नहीं</li><li><b>जल्दी पूर्ण</b>: LO पूर्ण पर घंटे निर्धारित के ' + R.rush_pct + '% से कम</li><li><b>लंबा खिंचा</b>: घंटे निर्धारित के ' + R.drag_pct + '% से अधिक</li><li><b>GPS</b>: check-in सटीकता 200 मी. से खराब</li><li><b>ऐप बनाम सर्वर</b>: फ़ोन पर गणना और सर्वर गणना में अंतर (कवरेज ±0.5, घंटे ±0.1, Pace ±1)</li><li><b>Void</b>: VT द्वारा रद्द एंट्री (कारण सहित)</li><li><b>घंटे पूरे, स्थिति बाकी</b>: LO के निर्धारित घंटे पूरे पर VT ने "पूर्ण" नहीं चुना</li><li><b>सेक्शन सर्वर पर नहीं</b>: सत्र आए पर सेक्शन की पंक्ति Sections tab में नहीं – VT का ऐप अपने-आप दोबारा भेजता है</li><li><b>बिना लोकेशन check-in</b></li></ul>',
      '<ul><li><b>Duplicate</b>: second session for the same section-date</li><li><b>Late</b>: after ' + R.late_hour + ':00 / back-dated</li><li><b>No photo</b>: practical/mixed session without photo</li><li><b>Rushed</b>: LO complete with hours < ' + R.rush_pct + '% of planned</li><li><b>Dragging</b>: hours > ' + R.drag_pct + '% of planned</li><li><b>GPS</b>: check-in accuracy worse than 200 m</li><li><b>App vs server</b>: difference between phone and server calculation</li><li><b>Void</b>: entries cancelled by VT</li></ul>')],
    ranking: [L('रैंकिंग', 'Ranking'), L('<p>चुने गए स्तर पर सभी सेक्शन जोड़कर: कवरेज = Σ क्रेडिट ÷ Σ निर्धारित; Pace = Σ दर्ज घंटे ÷ Σ अपेक्षित घंटे। स्थिति उसी Pace से। कॉलम पर क्लिक कर क्रम बदलें।</p>', '<p>Sections summed at the chosen level: coverage = Σ credit ÷ Σ planned; pace = Σ hours ÷ Σ expected. Click a column to sort.</p>')],
    industry: [L('उद्योग जुड़ाव', 'Industry linkage'), L('<p>VT द्वारा जोड़ी गई संस्थाएँ व वक्ता, और उनसे जुड़ी OJT, फ़ील्ड/एक्सपोज़र विज़िट व गेस्ट लेक्चर (Void छोड़कर)।</p>', '<p>Organisations and experts added by VTs, with linked OJT, visits and guest lectures (void excluded).</p>')],
    comments: [L('टिप्पणियाँ', 'Comments'), L('<p>अधिकारी सेक्शन पर टिप्पणी लिखते हैं; वह उस VT के ऐप में दिखती है और VT जवाब देता है। लिखने वाले अधिकारी या Super Admin टिप्पणी बंद/फिर से खोल सकते हैं।</p>', '<p>Officials comment on a section; it appears in that VT\'s app and the VT replies. The author or Super Admin can close/reopen.</p>')],
    tt: [L('टाइम-टेबल व सत्र आयोजन', 'Timetable & classes held'), L('<p>VT अपना टाइम-टेबल (किस दिन किस सेक्शन के कितने पीरियड) ऐप में भरता है; बदलाव "कब से लागू" तारीख के साथ।</p><ul><li><b>सत्र आयोजन दर</b> = लगे पीरियड ÷ टाइम-टेबल के पीरियड (टाइम-टेबल भरने की तारीख से)</li><li><b>न लगने के कारण</b>: अवकाश, परीक्षा, VT अवकाश, कार्यक्रम, आधा दिन … – पीरियड में</li><li><b>छूटी एंट्री</b>: टाइम-टेबल में कक्षा थी पर ' + RL.backdate_days + ' दिन बाद भी कोई एंट्री नहीं (न "हुआ", न "नहीं हुआ")</li></ul><p>Pace पर अवकाश का असर नहीं डाला जाता (वह सत्र-समय से ही गिना जाता है) – पिछड़ने का कारण यहाँ अलग दिखता है।</p>',
      '<p>VTs record their timetable (periods per day per section), with an effective date.</p><ul><li><b>Classes held rate</b> = periods held ÷ timetabled periods</li><li><b>Reasons not held</b> in periods</li><li><b>Missing entries</b>: a timetabled class with no entry after ' + RL.backdate_days + ' days</li></ul><p>Pace is not adjusted for holidays; reasons are shown separately.</p>')],
    assess: [L('आकलन व गतिविधियाँ', 'Assessments & activities'), L('<ul><li><b>साल के अंत के आकलन</b> (प्रैक्टिकल परीक्षा, लिखित, वाइवा, पोर्टफ़ोलियो, सिद्धांत परीक्षा) साल में एक बार, पूरे पाठ्यक्रम के होते हैं। उस दिन पाठ्यक्रम कितना पूरा था, वह भी दर्ज होता है; ' + (R.exam_min_coverage || 80) + '% से कम पर फ़्लैग।</li><li><b>CCE</b> कई बार, चुनी हुई इकाइयों का – इकाई-वार औसत अंक दिखते हैं।</li><li><b>औसत अंक %</b> = छात्रों के अंक ÷ अधिकतम अंक। <b>कम अंक</b> = अधिकतम के 33% से कम (सिर्फ़ KP ID)।</li><li>विज़िट/OJT की <b>योजना</b> गिनती में नहीं आती, अलग दिखती है। गतिविधि के घंटे LO प्रगति में नहीं जुड़ते।</li></ul>',
      '<ul><li><b>Year-end assessments</b> (practical exam, written, viva, portfolio, theory exam) happen once a year for the whole course. Course coverage on that day is recorded; flagged below ' + (R.exam_min_coverage || 80) + '%.</li><li><b>CCE</b> several times for chosen units – unit-wise averages shown.</li><li><b>Average %</b> = marks ÷ max. <b>Low</b> = below 33% of max (KP ID only).</li><li>Visit/OJT <b>plans</b> are not counted as done. Activity hours never add to LO progress.</li></ul>')],
    photos: [L('साप्ताहिक फ़ोटो जाँच', 'Weekly photo check'), L('<p>पिछले 7 दिन की फ़ोटो (सत्र व गतिविधि) में से हर सप्ताह 12 का एक तय नमूना। हर फ़ोटो खोलकर देखें – सही न लगे तो उसी सेक्शन पर टिप्पणी लिखें। <b>एक ही फ़ोटो दोबारा</b> इस्तेमाल होने पर "दोहराई फ़ोटो" फ़्लैग अपने-आप बनता है।</p>', '<p>A fixed sample of 12 photos (sessions and activities) from the last 7 days, new every week. Open each – if it looks wrong, comment on that section. A <b>photo re-used</b> in two records is flagged automatically.</p>')],
    appdiff: [L('ऐप बनाम सर्वर', 'App vs server'), L('<p>VT का फ़ोन हर sync के बाद अपने आँकड़े भेजता है। सर्वर वही गणना दोबारा करता है। अंतर के आम कारण: फ़ोन पर sync बाकी, पुराना सारांश, दूसरे फ़ोन/VT की एंट्री, नया नियम संस्करण फ़ोन ने अभी नहीं लिया।</p>', '<p>The phone sends its own figures after each sync; the server recalculates. Usual reasons for a difference: pending sync, stale summary, entries from another phone/VT, phone not yet on the new rules version.</p>')]
  }[key] || (typeof INFO_X === 'function' && INFO_X()[key]) || [key, ''];
  modal('<h2>ⓘ ' + T[0] + '</h2><div class="infotxt small">' + T[1] + '</div><p class="tiny muted">' + L('सीमाएँ Admin App के मौजूदा नियमों से (संस्करण ', 'Thresholds from the current Admin app rules (version ') + fmtDT(A.data.meta.rulesVer) + ').</p><div class="btns"><button class="btn" onclick="closeModal()">' + L('ठीक है', 'OK') + '</button></div>');
}

/* ---------------- aggregation helpers ---------------- */
function agg(list) {
  var o = { n: list.length, students: sum(list, function (s) { return s.students; }), P: sum(list, function (s) { return s.P; }), C: sum(list, function (s) { return s.C; }), hours: sum(list, function (s) { return s.hours; }), expected: sum(list, function (s) { return s.expected; }),
    thP: sum(list, function (s) { return s.thP; }), thA: sum(list, function (s) { return s.thA; }), prP: sum(list, function (s) { return s.prP; }), prA: sum(list, function (s) { return s.prA; }), remedial: sum(list, function (s) { return s.remedial; }),
    v: sum(list, function (s) { return s.lo.v; }), c: sum(list, function (s) { return s.lo.c; }), g: sum(list, function (s) { return s.lo.g || 0; }), s: sum(list, function (s) { return s.lo.s; }), nn: sum(list, function (s) { return s.lo.n; }),
    total: sum(list, function (s) { return s.total || s.hours; }), rev: sum(list, function (s) { return s.rev || 0; }),
    schedP: sum(list, function (s) { return s.schedP || 0; }), heldP: sum(list, function (s) { return s.heldP || 0; }), missN: sum(list, function (s) { return s.missN || 0; }), ttN: list.filter(function (s) { return s.tt; }).length,
    actDone: sum(list, function (s) { return s.actTotal - s.actPending; }), actTotal: sum(list, function (s) { return s.actTotal; }), held: sum(list, function (s) { return s.held; }), el: 0 };
  o.cov = pct(o.C, o.P); o.pace = o.expected > 0 ? Math.round(o.hours / o.expected * 100) : null; o.status = paceStatus(o.pace); o.loTotal = o.v + o.c + o.g + o.s + o.nn;
  o.el = o.P > 0 ? r1(sum(list, function (s) { return s.P * s.el; }) / o.P) : 0;
  o.st = { ok: 0, slow: 0, behind: 0, na: 0 }; list.forEach(function (s) { o.st[s.status || 'na']++; });
  return o;
}
function groupBy(list, f) { var g = {}; list.forEach(function (s) { var k = f(s) || '—'; (g[k] = g[k] || []).push(s); }); return g; }
/* unit roll-up from the snapshot LO rows – same rule as the engine (kpUnits) */
function unitsOf(sec) {
  var rows = A.data.loBySec[sec.id] || [], U = {}, keys = [];
  rows.forEach(function (r) {
    var l = A.data.los[r[1]]; if (!l) return; var k = l[0] + '-' + l[1];
    if (!U[k]) { U[k] = { part: l[0], u: l[1], name: l[2], ph: 0, credit: 0, th: 0, pr: 0, thU: 0, prU: 0, los: [], st: { v: 0, c: 0, g: 0, s: 0, n: 0 } }; keys.push(k); }
    var u = U[k]; u.ph += l[6]; u.credit += r[5] / 100 * l[6]; u.th += l[7]; u.pr += l[8]; u.thU += Math.min(r[11] || 0, l[7]); u.prU += Math.min(r[12] || 0, l[8]); u.los.push(r); u.st[r[4]] = (u.st[r[4]] || 0) + 1;
  });
  return keys.map(function (k) {
    var u = U[k], n = u.los.length;
    u.pct = u.ph ? Math.round(u.credit / u.ph * 100) : 0; u.thPct = u.th > 0.05 ? Math.round(u.thU / u.th * 100) : null; u.prPct = u.pr > 0.05 ? Math.round(u.prU / u.pr * 100) : null;
    u.status = u.st.n === n ? 'n' : u.st.v === n ? 'v' : u.st.v + u.st.c === n ? 'c' : (u.st.g || u.st.c || u.st.v) ? 'g' : 's';
    return u;
  }).sort(function (a, b) { return a.part === b.part ? a.u - b.u : a.part < b.part ? -1 : 1; });
}
var ULV = { v: 'पूर्ण – सत्यापित|Completed – verified', c: 'पूर्ण (असत्यापित LO सहित)|Completed (unverified LOs)', g: 'जारी|Going', s: 'शुरू हुआ|Started', n: 'शुरू नहीं|Not started' };
function unitPill(st) { return '<span class="pill lv-' + st + '">' + esc(LL(ULV[st])) + '</span>'; }
function pctTxt(p) { return p === null || p === undefined ? '—' : p + '%'; }

/* ---------------- photos ---------------- */
function photoBox(id, label) { return '<div class="ph" data-photo="' + esc(id) + '">' + (A.photoCache[id] ? '<img src="' + A.photoCache[id] + '">' : '📷<br>' + esc(label || '') + '<br><span class="tiny">' + L('देखने हेतु क्लिक', 'click to view') + '</span>') + '</div>'; }
function bindPhotos(root) {
  $$('[data-photo]', root).forEach(function (el) {
    el.onclick = function () {
      var id = el.dataset.photo;
      if (A.photoCache[id]) return modal('<img src="' + A.photoCache[id] + '" style="width:100%;border-radius:8px"><div class="btns"><button class="btn" onclick="closeModal()">✕</button></div>', null, true);
      el.innerHTML = L('लोड…', 'Loading…');
      api('dashPhoto', { id: id }).then(function (r) { if (!r.ok) { el.textContent = '✕'; return fail(r); } A.photoCache[id] = r.src; el.innerHTML = '<img src="' + r.src + '">'; });
    };
  });
}

/* ---------------- start ---------------- */
window.addEventListener('DOMContentLoaded', function () {
  document.documentElement.lang = LANG;
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function () {});   // v1.9.1 S2
  if (!CFG || !/^https?:/.test(CFG.API_URL || '')) { $('#app').innerHTML = '<div class="splash">config.js में API_URL नहीं है।</div>'; return; }
  try { var s = JSON.parse(sessionStorage.getItem('kp_dash') || 'null'); if (s) { A.user = s.user; A.token = s.token; } } catch (e) {}
  if (A.user) load(); else viewLogin();
  window.addEventListener('hashchange', function () { var h = location.hash.slice(1); if (A.data && h && h !== A.page && PAGE_FN[h]) go(h); });
});
