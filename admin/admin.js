/* Kaushal Pragati – Admin Support App (v1.3) */
'use strict';
var CFG = window.KP_CONFIG;
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function opt(v, l, sel) { return '<option value="' + esc(v) + '"' + (String(sel) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>'; }
function toast(m, ms) { var t = $('#toast'); t.textContent = m; t.classList.remove('hidden'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.add('hidden'); }, ms || 2800); }
function modal(html, mount) { $('#modalBox').innerHTML = html; $('#modal').classList.remove('hidden'); $('#modal').onclick = function (e) { if (e.target.id === 'modal') closeModal(); }; if (mount) mount($('#modalBox')); }
function closeModal() { $('#modal').classList.add('hidden'); $('#modalBox').innerHTML = ''; }
function confirmBox(title, body, ok, cls) { return new Promise(function (res) { modal('<h2>' + esc(title) + '</h2><div>' + body + '</div><div class="btns"><button class="btn ghost" id="cNo">रद्द करें</button><button class="btn ' + (cls || '') + '" id="cOk">' + esc(ok || 'ठीक है') + '</button></div>', function (b) { $('#cNo', b).onclick = function () { closeModal(); res(false); }; $('#cOk', b).onclick = function () { closeModal(); res(true); }; }); }); }
function render(h) { $('#main').innerHTML = h; }
var ERR = { wrong: 'ID या पासवर्ड गलत है', auth: 'सत्र समाप्त – दोबारा लॉगिन करें', forbidden: 'यह काम सिर्फ़ Super Admin कर सकते हैं', short: 'पासवर्ड बहुत छोटा है', uid: 'User ID सही नहीं (कम से कम 3 अक्षर, "-" नहीं)', role: 'भूमिका चुनें', self: 'आप अपनी ही Super Admin भूमिका/सक्रियता नहीं बदल सकते', password: 'नए user के लिए पासवर्ड ज़रूरी है', code: 'कोड ज़रूरी है', server: 'सर्वर त्रुटि', inactive: 'यह खाता निष्क्रिय है – Super Admin से संपर्क करें', dormant: 'खाता लंबे समय से इस्तेमाल नहीं हुआ, इसलिए निष्क्रिय किया गया – Super Admin से सक्रिय करवाएँ', locked: 'बहुत बार गलत पासवर्ड – खाता कुछ मिनट के लिए बंद है', weak: 'पासवर्ड कमज़ोर है (कम से कम 8 अक्षर, अक्षर व अंक दोनों, पुराना/ID नहीं)' };

var A = { user: null, token: null, tab: 'home', rules: null, lists: null, roles: null, cur: null, curCode: null, users: null, districts: null, vtps: null };
function api(action, body) {
  var p = Object.assign({ action: action }, body || {});
  if (A.user) { p.auid = A.user.uid; p.atoken = A.token; }
  return fetch(CFG.API_URL, { method: 'POST', body: JSON.stringify(p), headers: { 'Content-Type': 'text/plain;charset=utf-8' } }).then(function (r) { return r.json(); })
    .then(function (j) { if (j.error === 'auth' && action !== 'adminLogin') { logout(); throw new Error(ERR.auth); } return j; });
}
function fail(r) { toast((r && (r.error === 'range' ? r.message : r.error === 'locked' && r.minutes ? 'बहुत बार गलत पासवर्ड – खाता ' + r.minutes + ' मिनट के लिए बंद है' : r.error === 'wrong' && r.left !== undefined && r.left <= 3 ? ERR.wrong + ' · बचे प्रयास: ' + r.left : ERR[r.error] || r.message || r.error)) || 'नेटवर्क त्रुटि', 5000); }
/* v1.7: first login with a password set by Super Admin → own new password before anything else */
function mustChangeModal(oldPw, done) {
  modal('<h2>🔑 नया पासवर्ड बनाएँ</h2><p class="small">आपका पासवर्ड Super Admin ने बनाया था – आगे बढ़ने से पहले अपना नया पासवर्ड बनाएँ।</p><label>नया पासवर्ड (कम से कम 8 अक्षर, अक्षर व अंक)</label><input id="mcN" type="password" autocomplete="new-password"><label>दोबारा</label><input id="mcN2" type="password" autocomplete="new-password"><div class="btns"><button class="btn ghost" id="mcNo">लॉगआउट</button><button class="btn" id="mcOk">सहेजें</button></div>', function (b) {
    $('#mcNo', b).onclick = function () { closeModal(); logout(); };
    $('#mcOk', b).onclick = function () {
      var n = $('#mcN', b).value; if (n !== $('#mcN2', b).value) return toast('दोनों पासवर्ड मेल नहीं खाते');
      if (n.length < 8 || !/\d/.test(n) || !/[A-Za-z]/.test(n)) return toast(ERR.weak);
      api('adminChangePassword', { oldPw: oldPw, newPw: n }).then(function (r) { if (!r.ok) return fail(r); closeModal(); toast('पासवर्ड बदला ✓'); done(); });
    };
  });
  $('#modal').onclick = null;
}

/* ---------------- login ---------------- */
function viewLogin(msg) {
  $('#logoutBtn').classList.add('hidden');
  render('<div class="login-wrap"><div class="logo-mark" style="background:#5B1E6B">⚙</div><h1 class="center">Admin Support App</h1><p class="center small muted">नियम, पाठ्यक्रम, users और अनुमतियाँ</p>' +
    (msg ? '<div class="alert err">' + esc(msg) + '</div>' : '') +
    '<div class="card"><label>User ID</label><input id="lU" autocomplete="username"><label>पासवर्ड</label><input id="lP" type="password" autocomplete="current-password">' +
    '<button class="btn block" id="lGo" style="margin-top:12px">लॉगिन</button></div><p class="tiny muted center">सत्र 12 घंटे तक मान्य रहता है।</p></div>');
  $('#lP').onkeydown = function (e) { if (e.key === 'Enter') go(); };
  $('#lGo').onclick = go;
  function go() {
    var b = $('#lGo'); b.disabled = true; b.textContent = 'जाँच…';
    api('adminLogin', { uid: $('#lU').value.trim(), pw: $('#lP').value }).then(function (r) {
      if (!r.ok) { b.disabled = false; b.textContent = 'लॉगिन'; return fail(r); }
      A.user = r.user; A.token = r.token;
      var pw0 = $('#lP').value, fin = function () { sessionStorage.setItem('kp_admin', JSON.stringify({ user: r.user, token: A.token })); start(); };
      if (r.mustChange) return mustChangeModal(pw0, fin);
      fin();
    }).catch(function () { b.disabled = false; b.textContent = 'लॉगिन'; toast('नेटवर्क त्रुटि'); });
  }
}
function logout() { sessionStorage.removeItem('kp_admin'); A.user = null; A.token = null; viewLogin(); }

/* ---------------- shell ---------------- */
var TABS = [['home', 'अवलोकन'], ['rules', 'गणना नियम'], ['lists', 'सूचियाँ'], ['cur', 'पाठ्यक्रम'], ['users', 'Users व अनुमतियाँ'], ['log', 'बदलाव लॉग'], ['logins', 'लॉगिन लॉग'], ['me', 'मेरा पासवर्ड']];
function start() {
  $('#who').textContent = A.user.name + ' · ' + A.user.role;
  $('#logoutBtn').classList.remove('hidden'); $('#logoutBtn').onclick = logout;
  if (A.user.role !== 'SuperAdmin') return render('<div class="card"><h2>नमस्ते, ' + esc(A.user.name) + '</h2><div class="alert">आपकी भूमिका <b>' + esc(A.user.role) + '</b> है। यह Admin App सिर्फ़ Super Admin के लिए है – कृपया डैशबोर्ड App उपयोग करें।</div><div class="btns"><button class="btn ghost" onclick="A.tab=\'me\';show()">मेरा पासवर्ड बदलें</button></div></div>');
  show();
}
function show() {
  var nav = '<div class="anav">' + TABS.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (A.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="body"><p class="muted">लोड हो रहा है…</p></div>';
  render(nav);
  $$('.anav button').forEach(function (b) { b.onclick = function () { A.tab = b.dataset.t; show(); }; });
  ({ home: tabHome, rules: tabRules, lists: tabLists, cur: tabCur, users: tabUsers, log: tabLog, logins: tabLogins, me: tabMe })[A.tab]();
}
function body(h) { $('#body').innerHTML = h; }
function fmtVer(v) { var d = new Date(Number(v)); return !v || isNaN(d) ? '—' : d.toLocaleString('en-IN'); }

/* ---------------- overview ---------------- */
function tabHome() {
  Promise.all([api('adminOverview'), api('adminMe')]).then(function (r) {
    var o = r[0], me = r[1]; if (!o.ok) return fail(o);
    var c = o.counts;
    body('<div class="grid2 grid-k" style="margin-bottom:12px">' + [['VT खाते', c.vts], ['सेटअप पूर्ण VT', c.profiles], ['सेक्शन', c.sections], ['छात्र', c.students], ['दैनिक सत्र', c.sessions], ['गतिविधियाँ', c.activities], ['संस्थाएँ', c.orgs], ['वक्ता', c.experts]].map(function (k) { return '<div class="kpi"><div class="v">' + k[1] + '</div><div class="l">' + k[0] + '</div></div>'; }).join('') + '</div>' +
      '<div class="card"><table class="tbl"><tr><th>अंतिम sync (किसी भी VT का)</th><td>' + esc(o.lastSync || '—') + '</td></tr><tr><th>नियम संस्करण</th><td>' + fmtVer(o.rulesVer) + '</td></tr><tr><th>पाठ्यक्रम संस्करण</th><td>' + fmtVer(o.curVer) + '</td></tr><tr><th>पाठ्यक्रम Sheet</th><td><a href="' + esc(me.curSheet) + '" target="_blank" rel="noopener">KP Curriculum Master खोलें ↗</a></td></tr></table>' +
      '<p class="small muted" style="margin-top:10px">नियम या पाठ्यक्रम बदलते ही संस्करण बदलता है; VT ऐप अगली बार इंटरनेट मिलते ही नया संस्करण ले लेता है, और पूरी गणना (पुराना डेटा भी) नए नियम से होती है। हर बदलाव "बदलाव लॉग" में दर्ज रहता है।</p></div>');
  }).catch(function (e) { toast(e.message); });
}

/* ---------------- rules ---------------- */
function tabRules() {
  api('adminGetRules').then(function (r) {
    if (!r.ok) return fail(r);
    A.rules = r; var groups = {}, edits = {};
    r.defs.forEach(function (d) { (groups[d[5]] = groups[d[5]] || []).push(d); });
    body('<p class="small muted">मान बदलें → <b>असर देखें</b> (बदलाव से पहले और बाद के आँकड़े) → <b>सहेजें</b>। नियम पूरे डेटा पर (पुराने पर भी) लागू होते हैं।</p>' +
      Object.keys(groups).map(function (g) {
        return '<div class="card"><h2>' + esc(g) + '</h2>' + groups[g].map(function (d) {
          var v = r.values[d[0]], inp = d[2] === 'bool' ? '<select data-k="' + d[0] + '">' + opt('true', 'हाँ', String(v)) + opt('false', 'नहीं', String(v)) + '</select>'
            : '<input data-k="' + d[0] + '" ' + (d[2] === 'number' ? 'type="number" step="any"' + (d[3] !== '' ? ' min="' + d[3] + '"' : '') + (d[4] !== '' ? ' max="' + d[4] + '"' : '') : '') + ' value="' + esc(v) + '">';
          return '<div class="rule" id="r_' + d[0] + '"><div><b class="small">' + esc(d[6]) + '</b><div class="d">' + esc(d[7] || '') + (d[2] === 'number' && d[3] !== '' ? ' · सीमा ' + d[3] + '–' + d[4] : '') + '</div></div>' + inp + '<div class="def tiny muted">डिफ़ॉल्ट: ' + esc(d[2] === 'bool' ? (d[1] ? 'हाँ' : 'नहीं') : d[1]) + '</div></div>';
        }).join('') + '</div>';
      }).join('') +
      '<div id="prev"></div><div class="btns sticky-act"><button class="btn ghost" id="rPrev">🔍 असर देखें</button><button class="btn" id="rSave" disabled>💾 सहेजें (<span id="rN">0</span> बदलाव)</button></div>');
    function val(el, d) { return d[2] === 'bool' ? el.value === 'true' : d[2] === 'number' ? Number(el.value) : el.value.trim(); }
    $$('[data-k]').forEach(function (el) {
      el.oninput = el.onchange = function () {
        var d = r.defs.filter(function (x) { return x[0] === el.dataset.k; })[0], v = val(el, d);
        if (String(v) === String(r.values[d[0]])) delete edits[d[0]]; else edits[d[0]] = v;
        $('#r_' + d[0]).classList.toggle('changed', d[0] in edits);
        $('#rN').textContent = Object.keys(edits).length; $('#rSave').disabled = !Object.keys(edits).length;
      };
    });
    $('#rPrev').onclick = function () {
      if (!Object.keys(edits).length) return toast('पहले कोई मान बदलें');
      $('#prev').innerHTML = '<div class="card"><p class="muted">गणना हो रही है…</p></div>';
      api('adminPreviewRules', { values: edits }).then(function (p) {
        if (!p.ok) return fail(p);
        var rows = [['पूर्ण – सत्यापित LO', 'loVerified'], ['पूर्ण – असत्यापित LO', 'loClaimed'], ['जारी LO', 'loGoing'], ['शुरू हुए LO', 'loStarted'], ['शुरू नहीं LO', 'loNot'], ['🟢 समय पर सेक्शन', 'ok'], ['🟡 थोड़ा पीछे', 'slow'], ['🔴 बहुत पीछे', 'behind'], ['उपचारात्मक छात्र', 'remedial'], ['कुल कवरेज %', 'coverage'], ['कुल Pace %', 'pace']];
        var moved = Object.keys(p.after.bySec).filter(function (k) { return p.after.bySec[k] !== p.before.bySec[k]; }).length;
        $('#prev').innerHTML = '<div class="card"><h2>असर (पूरे डेटा पर – ' + p.after.sections + ' सेक्शन)</h2><table class="tbl"><tr><th>आँकड़ा</th><th>अभी</th><th>बदलाव के बाद</th><th>अंतर</th></tr>' +
          rows.map(function (x) { var b = p.before[x[1]], a = p.after[x[1]], d = (a === null || b === null) ? '' : Math.round((a - b) * 10) / 10; return '<tr><td>' + x[0] + '</td><td>' + (b === null ? '—' : b) + '</td><td><b>' + (a === null ? '—' : a) + '</b></td><td class="' + (d > 0 ? 'diff-up' : d < 0 ? 'diff-down' : '') + '">' + (d === '' || d === 0 ? '' : (d > 0 ? '+' : '') + d) + '</td></tr>'; }).join('') +
          '</table><p class="small">स्थिति बदलने वाले सेक्शन: <b>' + moved + '</b></p></div>';
      }).catch(function (e) { toast(e.message); });
    };
    $('#rSave').onclick = function () {
      var list = Object.keys(edits).map(function (k) { var d = r.defs.filter(function (x) { return x[0] === k; })[0]; return '<li>' + esc(d[6]) + ': <s>' + esc(r.values[k]) + '</s> → <b>' + esc(edits[k]) + '</b></li>'; }).join('');
      confirmBox('नियम सहेजें?', '<ul class="small">' + list + '</ul><p class="small">ये नियम सभी VT ऐप, डैशबोर्ड और पुराने डेटा पर लागू होंगे और लॉग में दर्ज होंगे।</p>', 'हाँ, सहेजें', 'teal').then(function (ok) {
        if (!ok) return;
        api('adminSaveRules', { values: edits }).then(function (s) { if (!s.ok) return fail(s); toast(s.changed + ' नियम सहेजे ✓'); tabRules(); });
      });
    };
  }).catch(function (e) { toast(e.message); });
}

/* ---------------- lists ---------------- */
function tabLists() {
  api('adminGetLists').then(function (r) {
    if (!r.ok) return fail(r);
    A.lists = r; var name = A.listName || Object.keys(r.names)[0]; A.listName = name;
    var items = (r.lists[name] || []).map(function (x) { return Object.assign({ old: true }, x); });
    function draw() {
      $('#lBody').innerHTML = '<table class="tbl"><tr><th>क्रम</th><th>कोड (बदला नहीं जा सकता)</th><th>हिंदी</th><th>English</th><th>सक्रिय</th></tr>' +
        items.map(function (x, i) {
          return '<tr><td style="white-space:nowrap"><button class="btn ghost sm" data-up="' + i + '">↑</button><button class="btn ghost sm" data-dn="' + i + '">↓</button></td><td>' + (x.old ? '<code>' + esc(x.code) + '</code>' : '<input data-f="code" data-i="' + i + '" value="' + esc(x.code) + '" placeholder="जैसे Flood">') + '</td>' +
            '<td><input data-f="hi" data-i="' + i + '" value="' + esc(x.hi) + '"></td><td><input data-f="en" data-i="' + i + '" value="' + esc(x.en) + '"></td><td><input type="checkbox" data-f="active" data-i="' + i + '"' + (x.active !== false ? ' checked' : '') + (x.code === 'Other' ? ' disabled' : '') + ' style="width:20px;min-height:20px"></td></tr>';
        }).join('') + '</table>';
      $$('[data-f]', $('#lBody')).forEach(function (el) { el.oninput = el.onchange = function () { var x = items[+el.dataset.i]; x[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value.trim(); }; });
      $$('[data-up]').forEach(function (b) { b.onclick = function () { var i = +b.dataset.up; if (i > 0) { var t = items[i - 1]; items[i - 1] = items[i]; items[i] = t; draw(); } }; });
      $$('[data-dn]').forEach(function (b) { b.onclick = function () { var i = +b.dataset.dn; if (i < items.length - 1) { var t = items[i + 1]; items[i + 1] = items[i]; items[i] = t; draw(); } }; });
    }
    body('<div class="card"><label>सूची</label><select id="lName">' + Object.keys(r.names).map(function (k) { return opt(k, r.names[k], name); }).join('') + '</select>' +
      '<p class="tiny muted">"Other / अन्य" हमेशा सक्रिय रहता है (उस पर VT कारण लिखता है)। हटाने की जगह "सक्रिय" का निशान हटाएँ।</p><div id="lBody" class="scroll-x"></div>' +
      '<div class="btns"><button class="btn ghost" id="lAdd">+ नया विकल्प</button><button class="btn" id="lSave">💾 सहेजें</button></div></div>');
    draw();
    $('#lName').onchange = function () { A.listName = this.value; tabLists(); };
    $('#lAdd').onclick = function () { items.push({ code: '', hi: '', en: '', active: true }); draw(); };
    $('#lSave').onclick = function () {
      var bad = items.filter(function (x) { return !x.code || !x.hi; }); if (bad.length) return toast('हर पंक्ति में कोड और हिंदी नाम भरें');
      var codes = {}; if (items.some(function (x) { if (codes[x.code]) return true; codes[x.code] = 1; })) return toast('कोड दोहराया गया है');
      api('adminSaveList', { list: name, items: items }).then(function (s) { if (!s.ok) return fail(s); toast('सूची सहेजी ✓'); tabLists(); });
    };
  }).catch(function (e) { toast(e.message); });
}

/* ---------------- curriculum ---------------- */
function tabCur() {
  api('adminCurRoles').then(function (r) {
    if (!r.ok) return fail(r);
    A.roles = r.jobroles; A.curSheet = r.sheet;
    body('<div class="card"><div class="row wrap between"><div class="grow"><label>जॉब रोल</label><select id="cRole"><option value="">— चुनें —</option>' + r.jobroles.map(function (j) { return opt(j.code, j.name + ' (' + j.code + ')' + (j.active ? '' : ' – निष्क्रिय'), A.curCode); }).join('') + '</select></div>' +
      '<div class="row" style="margin-top:22px"><button class="btn ghost sm" id="cNewRole">+ नया जॉब रोल</button><a class="btn ghost sm" target="_blank" rel="noopener" href="' + esc(r.sheet) + '">Sheet ↗</a></div></div>' +
      '<p class="tiny muted">संस्करण: ' + fmtVer(r.version) + ' · यहाँ का हर बदलाव तुरंत Sheet में जाता है; Sheet में सीधा बदलाव यहाँ "↻" दबाते ही दिखता है। LO_ID / Event_ID कभी नहीं बदलते।</p></div><div id="cBody"></div>');
    $('#cRole').onchange = function () { A.curCode = this.value; loadRole(); };
    $('#cNewRole').onclick = function () { roleModal(null); };
    if (A.curCode) loadRole();
  }).catch(function (e) { toast(e.message); });
}
function loadRole() {
  $('#cBody').innerHTML = '<p class="muted">लोड हो रहा है…</p>';
  api('adminCurRole', { code: A.curCode }).then(function (r) {
    if (!r.ok || !r.cur) return fail(r);
    A.cur = r.cur; A.role = r.role; A.curTab = A.curTab || 'lo'; drawRole();
  }).catch(function (e) { toast(e.message); });
}
function drawRole() {
  var j = A.role, c = A.cur, f = A.curFilter || { cls: '', part: '', q: '', chk: '' };
  var nIss = c.los.filter(function (l) { return l.active !== false && loIssues(l).length; }).length;
  var los = c.los.filter(function (l) { return (!f.cls || l.c === Number(f.cls)) && (!f.part || l.p === f.part) && (!f.chk || loIssues(l).some(function (x) { return x[0] === f.chk || f.chk === 'any'; })) && (!f.q || (l.s + ' ' + l.h + ' ' + l.id + ' ' + l.un).toLowerCase().indexOf(f.q.toLowerCase()) >= 0); });
  var sumP = 0; los.forEach(function (l) { if (l.active !== false) sumP += l.ph; });
  $('#cBody').innerHTML = '<div class="card"><div class="row between wrap"><div><h2 style="margin:0">' + esc(j.name) + '</h2><div class="small muted">' + esc(j.sector) + ' · ' + esc(j.qp) + ' · कक्षा ' + esc(j.classes.join(', ')) + ' · ' + esc(j.year) + (j.active ? '' : ' · <b style="color:var(--red)">निष्क्रिय</b>') + '</div></div><div class="row"><button class="btn ghost sm" id="cEditRole">✎ जॉब रोल</button><button class="btn ghost sm" id="cReload">↻</button></div></div>' +
    '<div class="anav" style="margin-top:10px">' + [['lo', 'LO (' + c.los.length + ')'], ['ev', 'गतिविधियाँ (' + c.events.length + ')'], ['eq', 'उपकरण (' + c.equipment.length + ')']].map(function (t) { return '<button data-ct="' + t[0] + '" class="' + (A.curTab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="cTab"></div></div>';
  $('#cEditRole').onclick = function () { roleModal(j); };
  $('#cReload').onclick = loadRole;
  $$('[data-ct]').forEach(function (b) { b.onclick = function () { A.curTab = b.dataset.ct; drawRole(); }; });
  var t = $('#cTab');
  if (A.curTab === 'lo') {
    t.innerHTML = '<div class="row wrap"><select id="fC" style="max-width:130px"><option value="">सभी कक्षा</option>' + j.classes.map(function (x) { return opt(x, 'कक्षा ' + x, f.cls); }).join('') + '</select><select id="fP" style="max-width:130px"><option value="">दोनों भाग</option>' + opt('A', 'Part A', f.part) + opt('B', 'Part B', f.part) + '</select><select id="fK" style="max-width:240px">' + opt('', 'डेटा जाँच: सभी LO', f.chk) + opt('any', '⚠ कोई भी कमी (' + nIss + ')', f.chk) + Object.keys(ISSUE).map(function (k) { return opt(k, '⚠ ' + ISSUE[k], f.chk); }).join('') + '</select><input id="fQ" class="grow" placeholder="खोजें…" value="' + esc(f.q) + '"><button class="btn teal sm" id="cNewLo">+ नया LO</button></div>' +
      '<p class="tiny muted">' + los.length + ' LO · सक्रिय LO के निर्धारित घंटे: ' + Math.round(sumP * 10) / 10 + '</p><div class="scroll-x"><table class="tbl"><tr><th>LO_ID</th><th>कक्षा</th><th>भाग</th><th>इकाई</th><th>LO</th><th>Learning outcome</th><th>घंटे (कुल/थ्यो/प्रै)</th><th>प्रायो.</th><th>टॉपिक/गति.</th><th>सक्रिय</th><th></th></tr>' +
      los.map(function (l) { return '<tr style="' + (l.active === false ? 'opacity:.5' : '') + '"><td class="tiny">' + esc(l.id) + '</td><td>' + l.c + '</td><td>' + l.p + '</td><td>' + l.u + '</td><td>' + l.n + '</td><td class="small">' + esc(l.s) + (l.h ? '<div class="tiny muted">' + esc(l.h) + '</div>' : '') + '</td><td>' + l.ph + ' / ' + l.th + ' / ' + l.prh + '</td><td>' + (l.pr ? 'हाँ' : 'नहीं') + '</td><td>' + l.tt.length + ' / ' + l.pa.length + (loIssues(l).length ? '<div class="tiny" style="color:var(--red)">⚠ ' + loIssues(l).map(function (x) { return x[1]; }).join('; ') + '</div>' : '') + '</td><td>' + (l.active === false ? 'नहीं' : 'हाँ') + '</td><td><button class="btn ghost sm" data-lo="' + esc(l.id) + '">✎</button></td></tr>'; }).join('') + '</table></div>';
    $('#fC').onchange = function () { f.cls = this.value; A.curFilter = f; drawRole(); };
    $('#fP').onchange = function () { f.part = this.value; A.curFilter = f; drawRole(); };
    $('#fQ').onchange = function () { f.q = this.value; A.curFilter = f; drawRole(); };
    $('#fK').onchange = function () { f.chk = this.value; A.curFilter = f; drawRole(); };
    $('#cNewLo').onclick = function () { loModal(null); };
    $$('[data-lo]').forEach(function (b) { b.onclick = function () { loModal(c.los.filter(function (l) { return l.id === b.dataset.lo; })[0]); }; });
  } else if (A.curTab === 'ev') {
    t.innerHTML = '<div class="btns" style="margin-top:0"><button class="btn teal sm" id="cNewEv">+ नई गतिविधि</button></div><div class="scroll-x"><table class="tbl"><tr><th>Event_ID</th><th>कक्षा</th><th>भाग</th><th>गतिविधि</th><th>घंटे</th><th>अधिकतम अंक</th><th>आवश्यक/वर्ष</th><th>ऐप में प्रमाण</th><th></th></tr>' +
      c.events.map(function (e) { return '<tr><td class="tiny">' + esc(e.id) + '</td><td>' + e.c + '</td><td class="small">' + esc(e.part) + '</td><td>' + esc(e.name) + '</td><td>' + e.hrs + '</td><td>' + e.max + '</td><td>' + e.req + '</td><td class="small">' + esc(e.ev) + '</td><td><button class="btn ghost sm" data-ev="' + esc(e.id) + '">✎</button></td></tr>'; }).join('') + '</table></div><p class="tiny muted">निष्क्रिय गतिविधियाँ इस सूची में नहीं दिखतीं (Sheet में Active = No)।</p>';
    $('#cNewEv').onclick = function () { evModal(null); };
    $$('[data-ev]').forEach(function (b) { b.onclick = function () { evModal(c.events.filter(function (e) { return e.id === b.dataset.ev; })[0]); }; });
  } else {
    t.innerHTML = '<div class="row"><input id="eqNew" class="grow" placeholder="नया उपकरण / सामग्री"><button class="btn teal sm" id="eqAdd">+ जोड़ें</button></div><table class="tbl" style="margin-top:8px">' +
      c.equipment.map(function (x) { return '<tr><td>' + esc(x) + '</td><td style="width:110px"><button class="btn ghost sm" data-eqoff="' + esc(x) + '">निष्क्रिय करें</button></td></tr>'; }).join('') + '</table>';
    $('#eqAdd').onclick = function () { var n = $('#eqNew').value.trim(); if (!n) return; save('equipment', { jr: A.curCode, item: n }); };
    $$('[data-eqoff]').forEach(function (b) { b.onclick = function () { confirmBox('उपकरण निष्क्रिय करें?', '<p>' + esc(b.dataset.eqoff) + '</p>', 'निष्क्रिय करें', 'red').then(function (ok) { if (ok) save('equipment', { jr: A.curCode, item: b.dataset.eqoff, active: false }); }); }; });
  }
}
function save(kind, row) {
  return api('adminCurSave', { kind: kind, row: row }).then(function (s) { if (!s.ok) return fail(s); closeModal(); toast('सहेजा ✓ (' + s.id + ')'); if (kind === 'role') { A.curCode = row.code; tabCur(); } else loadRole(); });
}
function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
function roleModal(j) {
  var isNew = !j; j = j || { classes: [9, 10], active: true };
  var sectors = {}; (A.roles || []).forEach(function (x) { sectors[x.sector] = 1; });
  modal('<h2>' + (isNew ? 'नया जॉब रोल' : 'जॉब रोल बदलें') + '</h2>' +
    '<label>कोड (QP-आधारित, बाद में नहीं बदलेगा)</label><input id="jC" value="' + esc(j.code || '') + '"' + (isNew ? '' : ' disabled') + ' placeholder="जैसे AGR-Q0801">' +
    '<label>जॉब रोल का नाम</label><input id="jN" value="' + esc(j.name || '') + '"><label>सेक्टर</label><input id="jS" list="secList" value="' + esc(j.sector || '') + '"><datalist id="secList">' + Object.keys(sectors).map(function (s) { return '<option value="' + esc(s) + '">'; }).join('') + '</datalist>' +
    '<div class="grid2"><div><label>QP कोड</label><input id="jQ" value="' + esc(j.qp || '') + '"></div><div><label>पाठ्यक्रम वर्ष</label><input id="jY" value="' + esc(j.year || '') + '"></div></div>' +
    '<label>कक्षाएँ</label><div class="chips">' + [9, 10, 11, 12].map(function (c) { return '<label class="chip"><input type="checkbox" class="jCl" value="' + c + '"' + (j.classes.indexOf(c) >= 0 ? ' checked' : '') + '> ' + c + '</label>'; }).join('') + '</div>' +
    '<label class="tick" style="margin-top:10px"><input type="checkbox" id="jA"' + (j.active !== false ? ' checked' : '') + '> सक्रिय (VT ऐप की सूची में दिखे)</label>' +
    '<div class="btns"><button class="btn ghost" id="mNo">रद्द करें</button><button class="btn" id="mOk">सहेजें</button></div>', function (b) {
    $('#mNo', b).onclick = closeModal;
    $('#mOk', b).onclick = function () {
      var row = { code: $('#jC', b).value.trim(), name: $('#jN', b).value.trim(), sector: $('#jS', b).value.trim(), qp: $('#jQ', b).value.trim(), year: $('#jY', b).value.trim(), classes: $$('.jCl', b).filter(function (x) { return x.checked; }).map(function (x) { return Number(x.value); }), active: $('#jA', b).checked };
      if (!row.code || !row.name || !row.sector || !row.classes.length) return toast('कोड, नाम, सेक्टर और कम से कम एक कक्षा भरें');
      if (isNew && (A.roles || []).some(function (x) { return x.code === row.code; })) return toast('यह कोड पहले से है');
      save('role', row);
    };
  });
}
function loModal(l) {
  var isNew = !l, j = A.role;
  l = l || { c: j.classes[0], p: 'B', u: 1, n: 1, ph: 0, th: 0, prh: 0, pr: true, tt: [], pa: [], active: true };
  modal('<h2>' + (isNew ? 'नया LO' : 'LO बदलें') + '</h2>' + (isNew ? '' : '<p class="tiny muted">LO_ID: <code>' + esc(l.id) + '</code> (बदला नहीं जा सकता)</p>') +
    '<div class="grid3"><div><label>कक्षा</label><select id="oC"' + (isNew ? '' : ' disabled') + '>' + j.classes.map(function (c) { return opt(c, c, l.c); }).join('') + '</select></div><div><label>भाग</label><select id="oP"' + (isNew ? '' : ' disabled') + '>' + opt('A', 'A – रोज़गार कौशल', l.p) + opt('B', 'B – व्यावसायिक', l.p) + '</select></div><div><label>इकाई क्रमांक</label><input id="oU" type="number" min="1" value="' + l.u + '"' + (isNew ? '' : ' disabled') + '></div></div>' +
    '<div class="grid2"><div><label>इकाई का नाम</label><input id="oUN" value="' + esc(l.un || '') + '"></div><div><label>LO क्रमांक</label><input id="oN" type="number" min="1" value="' + l.n + '"' + (isNew ? '' : ' disabled') + '></div></div>' +
    '<label>Learning outcome (English)</label><textarea id="oS">' + esc(l.s || '') + '</textarea><label>LO शीर्षक (हिंदी)</label><textarea id="oH">' + esc(l.h || '') + '</textarea>' +
    '<div class="grid3"><div><label>निर्धारित घंटे</label><input id="oPH" type="number" step="0.5" min="0" value="' + l.ph + '"></div><div><label>थ्योरी घंटे</label><input id="oTH" type="number" step="0.5" min="0" value="' + l.th + '"></div><div><label>प्रैक्टिकल घंटे</label><input id="oPR" type="number" step="0.5" min="0" value="' + l.prh + '"></div></div>' +
    '<label class="tick"><input type="checkbox" id="oX"' + (l.pr ? ' checked' : '') + '> प्रायोगिक LO (सत्यापन में फ़ोटो वाला प्रायोगिक सत्र ज़रूरी)</label>' +
    '<label>सैद्धांतिक टॉपिक (हर पंक्ति में एक)</label><textarea class="big" id="oTT">' + esc((l.tt || []).join('\n')) + '</textarea>' +
    '<label>प्रायोगिक गतिविधियाँ (हर पंक्ति में एक)</label><textarea class="big" id="oPA">' + esc((l.pa || []).join('\n')) + '</textarea>' +
    '<label class="tick"><input type="checkbox" id="oA"' + (l.active !== false ? ' checked' : '') + '> सक्रिय (निष्क्रिय LO गणना में नहीं गिना जाता, पुरानी एंट्री सुरक्षित रहती हैं)</label>' +
    '<p class="tiny muted">टॉपिक की संख्या बदलने से "टिक %" बदलता है; घंटे बदलने से कवरेज व Pace बदलते हैं – सब पुराने डेटा पर भी लागू होगा।</p>' +
    '<div class="btns"><button class="btn ghost" id="mNo">रद्द करें</button><button class="btn" id="mOk">सहेजें</button></div>', function (b) {
    $('#mNo', b).onclick = closeModal;
    $('#mOk', b).onclick = function () {
      var lines = function (id) { return $(id, b).value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); };
      var row = { id: l.id || '', jr: A.curCode, c: Number($('#oC', b).value), p: $('#oP', b).value, u: Number($('#oU', b).value), un: $('#oUN', b).value.trim(), n: Number($('#oN', b).value), s: $('#oS', b).value.trim(), h: $('#oH', b).value.trim(),
        ph: num($('#oPH', b).value), th: num($('#oTH', b).value), prh: num($('#oPR', b).value), pr: $('#oX', b).checked, tt: lines('#oTT'), pa: lines('#oPA'), active: $('#oA', b).checked };
      if (!row.s || !row.un || !(row.ph > 0)) return toast('इकाई का नाम, LO और निर्धारित घंटे भरें');
      if (Math.abs(row.th + row.prh - row.ph) > 0.05) return confirmBox('घंटे मेल नहीं खाते', '<p>थ्योरी ' + row.th + ' + प्रैक्टिकल ' + row.prh + ' ≠ कुल ' + row.ph + '। फिर भी सहेजें?</p>', 'सहेजें').then(function (ok) { if (ok) save('lo', row); });
      save('lo', row);
    };
  });
}
function evModal(e) {
  var isNew = !e, j = A.role;
  e = e || { c: j.classes[0], part: 'C – Assessment', hrs: 0, max: 0, req: 1, ev: 'Marks entry' };
  modal('<h2>' + (isNew ? 'नई गतिविधि' : 'गतिविधि बदलें') + '</h2>' + (isNew ? '' : '<p class="tiny muted">Event_ID: <code>' + esc(e.id) + '</code></p>') +
    '<div class="grid2"><div><label>कक्षा</label><select id="vC"' + (isNew ? '' : ' disabled') + '>' + j.classes.map(function (c) { return opt(c, c, e.c); }).join('') + '</select></div><div><label>भाग</label><input id="vP" value="' + esc(e.part) + '"></div></div>' +
    '<label>गतिविधि का नाम</label><input id="vN" value="' + esc(e.name || '') + '"' + (isNew ? '' : ' disabled') + '>' +
    '<div class="grid3"><div><label>घंटे</label><input id="vH" type="number" step="0.5" value="' + e.hrs + '"></div><div><label>अधिकतम अंक</label><input id="vM" type="number" value="' + e.max + '"></div><div><label>आवश्यक / वर्ष</label><input id="vR" type="number" min="0" value="' + e.req + '"></div></div>' +
    '<label>ऐप में प्रमाण (VT फॉर्म इसी से तय होता है)</label><select id="vE">' + ['Marks entry', 'Marks entry + photo', 'CCE record per student', 'Portfolio checked (Y/N) per student', 'Project title, submission date, photo', 'Attendance + photo', 'Attendance'].map(function (x) { return opt(x, x, e.ev); }).join('') + (['Marks entry', 'Marks entry + photo', 'CCE record per student', 'Portfolio checked (Y/N) per student', 'Project title, submission date, photo', 'Attendance + photo', 'Attendance'].indexOf(e.ev) < 0 ? opt(e.ev, e.ev, e.ev) : '') + '</select>' +
    '<label class="tick" style="margin-top:8px"><input type="checkbox" id="vA" checked> सक्रिय</label>' +
    '<div class="btns"><button class="btn ghost" id="mNo">रद्द करें</button><button class="btn" id="mOk">सहेजें</button></div>', function (b) {
    $('#mNo', b).onclick = closeModal;
    $('#mOk', b).onclick = function () {
      var row = { id: e.id || '', jr: A.curCode, c: Number($('#vC', b).value), part: $('#vP', b).value.trim(), name: $('#vN', b).value.trim(), hrs: num($('#vH', b).value), max: num($('#vM', b).value), req: num($('#vR', b).value), ev: $('#vE', b).value, active: $('#vA', b).checked };
      if (!row.name || !row.part) return toast('नाम और भाग भरें');
      save('event', row);
    };
  });
}

/* ---------------- users & permissions ---------------- */
var ROLE_LABEL = { SuperAdmin: 'Super Admin', StateViewer: 'राज्य दर्शक', DistrictViewer: 'ज़िला दर्शक', VTPViewer: 'VTP दर्शक', Verifier: 'सत्यापनकर्ता (VC / DIOS)' };
function loadRefs() {
  if (A.districts) return Promise.resolve();
  return Promise.all([fetch('../data/schools.json').then(function (r) { return r.json(); }), fetch('../data/vtps.json').then(function (r) { return r.json(); })]).then(function (r) {
    var d = {}; r[0].forEach(function (s) { d[s[2]] = 1; }); A.districts = Object.keys(d).sort(); A.vtps = r[1];
  });
}
function tabUsers() {
  Promise.all([api('adminUsers'), loadRefs()]).then(function (r) {
    var u = r[0]; if (!u.ok) return fail(u); A.users = u;
    body('<div class="card"><div class="row between"><h2 style="margin:0">डैशबोर्ड / Admin users</h2><button class="btn teal sm" id="uAddA">+ नया user</button></div><div class="scroll-x"><table class="tbl"><tr><th>User ID</th><th>नाम</th><th>भूमिका</th><th>दायरा</th><th>सक्रिय</th><th>अंतिम लॉगिन</th><th></th></tr>' +
      u.admins.map(function (x) { return '<tr><td>' + esc(x.uid) + '</td><td>' + esc(x.name) + '</td><td>' + esc(ROLE_LABEL[x.role] || x.role) + '</td><td class="small">' + esc(x.scope) + '</td><td>' + (x.active ? 'हाँ' : 'नहीं') + (x.locked ? ' <span class="badge void">🔒 लॉक</span>' : '') + (x.must ? ' <span class="badge draft">पासवर्ड बदलना बाकी</span>' : '') + (x.active && x.role !== 'SuperAdmin' && x.idleDays !== null && x.idleDays > x.dormantDays - 7 ? ' <span class="badge pending">' + x.idleDays + ' दिन से उपयोग नहीं</span>' : '') + '</td><td class="small">' + esc(x.lastLogin) + '</td><td class="nowrap"><button class="btn ghost sm" data-ea="' + esc(x.uid) + '">✎</button>' + (x.locked ? ' <button class="btn ghost sm" data-unlock="admin|' + esc(x.uid) + '">🔓</button>' : '') + '</td></tr>'; }).join('') + '</table></div>' +
      '<p class="tiny muted">जो खाता ' + (u.admins[0] ? u.admins[0].dormantDays : 30) + ' दिन तक इस्तेमाल न हो, वह अगले लॉगिन पर अपने-आप निष्क्रिय हो जाता है (Super Admin को छोड़कर) – दोबारा सक्रिय करने के लिए ✎ से "सक्रिय" चुनें।</p>' +
      '<p class="tiny muted">राज्य दर्शक = पूरा राज्य · ज़िला दर्शक = चुने हुए ज़िले · VTP दर्शक = चुना हुआ VTP। दर्शक सिर्फ़ डैशबोर्ड App देखते हैं।</p></div>' +
      '<div class="card"><div class="row between"><h2 style="margin:0">VT खाते (कौशल प्रगति ऐप)</h2><button class="btn teal sm" id="uAddV">+ नया VT</button></div><div class="scroll-x"><table class="tbl"><tr><th>User ID</th><th>नाम</th><th>मोबाइल</th><th>सक्रिय</th><th>अंतिम लॉगिन</th><th></th></tr>' +
      u.vts.map(function (x) { return '<tr><td>' + esc(x.uid) + '</td><td>' + esc(x.name) + '</td><td>' + esc(x.mobile) + '</td><td>' + (x.active ? 'हाँ' : 'नहीं') + (x.pending ? ' <span class="badge draft">पहला लॉगिन बाकी</span>' : '') + (x.must ? ' <span class="badge draft">पासवर्ड बदलना बाकी</span>' : '') + (x.locked ? ' <span class="badge void">🔒 लॉक</span>' : '') + '</td><td class="small">' + esc(x.lastLogin) + '<br><span class="tiny muted">' + x.devices + ' डिवाइस' + (x.revokedAt ? ' · सब लॉगआउट: ' + esc(x.revokedAt) : '') + '</span></td><td class="nowrap"><button class="btn ghost sm" data-ev2="' + esc(x.uid) + '">✎</button> ' + (x.locked ? '<button class="btn ghost sm" data-unlock="vt|' + esc(x.uid) + '">🔓</button> ' : '') + '<button class="btn ghost sm" data-lall="' + esc(x.uid) + '" title="सभी डिवाइस से लॉगआउट">⎋ सब डिवाइस</button></td></tr>'; }).join('') + '</table></div>' +
      '<p class="tiny muted">पासवर्ड बदलने या निष्क्रिय करने पर उस user के सभी फ़ोन/ब्राउज़र लॉग-आउट हो जाते हैं। "⎋ सब डिवाइस" – फ़ोन खो जाए या किसी और के पास हो तो: हर फ़ोन पर दोबारा इंटरनेट के साथ लॉगिन करना होगा (फ़ोन का डेटा सुरक्षित रहता है)। Admin द्वारा बनाया/बदला पासवर्ड पहले लॉगिन पर VT को बदलना होगा।</p></div>');
    $$('[data-unlock]').forEach(function (b) { b.onclick = function () { var k = b.dataset.unlock.split('|'); api('adminUnlock', { kind: k[0], uid2: k[1] }).then(function (s2) { if (!s2.ok) return fail(s2); toast('अनलॉक ✓'); tabUsers(); }); }; });
    $$('[data-lall]').forEach(function (b) { b.onclick = function () { confirmBox('सभी डिवाइस से लॉगआउट?', '<p><b>' + esc(b.dataset.lall) + '</b> हर फ़ोन/ब्राउज़र से लॉगआउट हो जाएगा और बिना इंटरनेट लॉगिन भी बंद होगा। फ़ोन में बचा डेटा सुरक्षित रहेगा और दोबारा लॉगिन पर sync होगा।</p>', 'हाँ, लॉगआउट करें', 'red').then(function (ok) { if (ok) api('adminVtLogoutAll', { uid2: b.dataset.lall }).then(function (s2) { if (!s2.ok) return fail(s2); toast('सभी डिवाइस से लॉगआउट ✓'); tabUsers(); }); }); }; });
    $('#uAddA').onclick = function () { userModal('admin', null); };
    $('#uAddV').onclick = function () { userModal('vt', null); };
    $$('[data-ea]').forEach(function (b) { b.onclick = function () { userModal('admin', u.admins.filter(function (x) { return x.uid === b.dataset.ea; })[0]); }; });
    $$('[data-ev2]').forEach(function (b) { b.onclick = function () { userModal('vt', u.vts.filter(function (x) { return x.uid === b.dataset.ev2; })[0]); }; });
  }).catch(function (e) { toast(e.message); });
}
function userModal(kind, x) {
  var isNew = !x; x = x || { active: true, role: 'DistrictViewer', scope: '' };
  var scopes = String(x.scope || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  modal('<h2>' + (isNew ? 'नया ' : '') + (kind === 'admin' ? 'डैशबोर्ड / Admin user' : 'VT खाता') + '</h2>' +
    '<label>User ID</label><input id="uI" value="' + esc(x.uid || '') + '"' + (isNew ? '' : ' disabled') + ' placeholder="जैसे DIST_AGRA, VT_01 (\'-\' नहीं)">' +
    '<label>नाम</label><input id="uN" value="' + esc(x.name || '') + '"><label>मोबाइल</label><input id="uM" inputmode="numeric" maxlength="10" value="' + esc(x.mobile || '') + '">' +
    (kind === 'admin' ? '<label>ईमेल</label><input id="uE" value="' + esc(x.email || '') + '"><label>भूमिका</label><select id="uR">' + Object.keys(ROLE_LABEL).map(function (r) { return opt(r, ROLE_LABEL[r], x.role); }).join('') + '</select><div id="uScope"></div>' : '') +
    '<label class="tick" style="margin-top:10px"><input type="checkbox" id="uA"' + (x.active !== false ? ' checked' : '') + '> सक्रिय</label>' +
    '<label>' + (isNew ? 'पासवर्ड' : 'नया पासवर्ड (बदलना हो तभी भरें)') + '</label><input id="uP" type="text" autocomplete="new-password" placeholder="' + (kind === 'admin' ? 'कम से कम 8 अक्षर' : 'कम से कम 6 अक्षर') + '">' +
    '<div class="btns"><button class="btn ghost" id="mNo">रद्द करें</button><button class="btn" id="mOk">सहेजें</button></div>', function (b) {
    $('#mNo', b).onclick = closeModal;
    function drawScope() {
      var box = $('#uScope', b); if (!box) return; var r = $('#uR', b).value;
      if (r === 'DistrictViewer' || r === 'Verifier') box.innerHTML = '<label>ज़िले (एक या अधिक)</label><div class="chips" style="max-height:200px;overflow:auto">' + A.districts.map(function (d) { return '<label class="chip"><input type="checkbox" class="uD" value="' + esc(d) + '"' + (scopes.indexOf(d) >= 0 ? ' checked' : '') + '> ' + esc(d) + '</label>'; }).join('') + '</div>';
      else if (r === 'VTPViewer') box.innerHTML = '<label>VTP</label><select id="uV">' + A.vtps.map(function (v) { return opt(v, v, scopes[0]); }).join('') + '</select>';
      else box.innerHTML = '<p class="small muted">दायरा: पूरा राज्य (ALL)</p>';
    }
    if ($('#uR', b)) { $('#uR', b).onchange = drawScope; drawScope(); }
    $('#mOk', b).onclick = function () {
      var row = { uid: $('#uI', b).value.trim(), name: $('#uN', b).value.trim(), mobile: $('#uM', b).value.trim(), active: $('#uA', b).checked };
      if (kind === 'admin') {
        row.email = $('#uE', b).value.trim(); row.role = $('#uR', b).value;
        row.scope = (row.role === 'DistrictViewer' || row.role === 'Verifier') ? $$('.uD', b).filter(function (c) { return c.checked; }).map(function (c) { return c.value; }).join(', ') : row.role === 'VTPViewer' ? $('#uV', b).value : 'ALL';
        if (!row.scope) return toast('दायरा चुनें');
      }
      var pw = $('#uP', b).value;
      if (!row.uid || !row.name) return toast('User ID और नाम भरें');
      api('adminSaveUser', { kind: kind, row: row, newPassword: pw || '' }).then(function (s) { if (!s.ok) return fail(s); closeModal(); toast('सहेजा ✓'); tabUsers(); });
    };
  });
}

/* ---------------- change log ---------------- */
function tabLog() {
  api('adminLog', { limit: 500 }).then(function (r) {
    if (!r.ok) return fail(r);
    var area = A.logArea || '';
    var rows = r.rows.filter(function (x) { return !area || x[3] === area; });
    body('<div class="card"><div class="row"><select id="gA" style="max-width:220px"><option value="">सभी क्षेत्र</option>' + ['Rules', 'Lists', 'Curriculum', 'Users'].map(function (a) { return opt(a, a, area); }).join('') + '</select><span class="small muted grow">' + rows.length + ' बदलाव (नवीनतम पहले)</span></div>' +
      '<div class="scroll-x" style="margin-top:8px"><table class="tbl"><tr><th>समय</th><th>किसने</th><th>कहाँ से</th><th>क्षेत्र</th><th>आइटम</th><th>फ़ील्ड</th><th>पुराना</th><th>नया</th></tr>' +
      rows.map(function (x) { return '<tr>' + x.map(function (c, i) { return '<td class="' + (i > 5 ? 'small' : 'tiny') + '">' + esc(String(c).slice(0, 300)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div></div>');
    $('#gA').onchange = function () { A.logArea = this.value; tabLog(); };
  }).catch(function (e) { toast(e.message); });
}

/* ---------------- v1.7: login log (VT app, Admin app, Dashboard) ---------------- */
function tabLogins() {
  api('adminLoginLog', { limit: 800 }).then(function (r) {
    if (!r.ok) return fail(r);
    var f = A.logF || '', rows = r.rows.filter(function (x) { return !f || (f === 'fail' ? !/^ok$|changed/.test(x[4]) : x[1] === f); });
    var fails = r.rows.filter(function (x) { return /wrong|locked/.test(x[4]); }), byU = {}; fails.forEach(function (x) { byU[x[2]] = (byU[x[2]] || 0) + 1; });
    var top = Object.keys(byU).sort(function (a, b) { return byU[b] - byU[a]; }).slice(0, 5);
    body('<div class="card"><div class="row"><select id="gL" style="max-width:240px">' + [['', 'सभी'], ['VT app', 'VT ऐप'], ['Admin app', 'Admin ऐप'], ['Dashboard', 'डैशबोर्ड'], ['fail', 'सिर्फ़ असफल/लॉक']].map(function (o) { return opt(o[0], o[1], f); }).join('') + '</select><span class="small muted grow">' + rows.length + ' प्रविष्टियाँ (नवीनतम पहले)</span></div>' +
      (top.length ? '<div class="alert small">सबसे ज़्यादा गलत प्रयास: ' + top.map(function (u2) { return esc(u2) + ' (' + byU[u2] + ')'; }).join(', ') + '</div>' : '') +
      '<div class="scroll-x" style="margin-top:8px"><table class="tbl"><tr><th>समय</th><th>ऐप</th><th>User</th><th>भूमिका</th><th>परिणाम</th><th>विवरण</th></tr>' +
      rows.map(function (x) { return '<tr' + (/wrong|locked|dormant|inactive/.test(x[4]) ? ' style="color:var(--red)"' : '') + '>' + x.map(function (c) { return '<td class="small">' + esc(String(c)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div></div>');
    $('#gL').onchange = function () { A.logF = this.value; tabLogins(); };
  }).catch(function (e) { toast(e.message); });
}

/* ---------------- my password ---------------- */
function tabMe() {
  var html = '<div class="card" style="max-width:480px"><h2>मेरा पासवर्ड बदलें</h2><label>पुराना पासवर्ड</label><input id="pO" type="password"><label>नया पासवर्ड (कम से कम 8 अक्षर)</label><input id="pN" type="password"><label>नया पासवर्ड दोबारा</label><input id="pN2" type="password"><div class="btns"><button class="btn" id="pGo">बदलें</button></div></div>';
  if ($('#body')) body(html); else render(html);
  $('#pGo').onclick = function () {
    if ($('#pN').value.length < 8 || !/\d/.test($('#pN').value) || !/[A-Za-z]/.test($('#pN').value)) return toast(ERR.weak);
    if ($('#pN').value !== $('#pN2').value) return toast('दोनों नए पासवर्ड मेल नहीं खाते');
    api('adminChangePassword', { oldPw: $('#pO').value, newPw: $('#pN').value }).then(function (r) { if (!r.ok) return fail(r); toast('पासवर्ड बदला ✓'); });
  };
}

/* ---------------- start ---------------- */
(function () {
  if (window.KPU) KPU.label(document.getElementById('kpVer'));
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function () {});   // v1.9.1 S2
  if (!CFG || !/^https?:/.test(CFG.API_URL || '')) return render('<div class="alert err">config.js में API_URL नहीं है।</div>');
  try { var s = JSON.parse(sessionStorage.getItem('kp_admin') || 'null'); if (s) { A.user = s.user; A.token = s.token; } } catch (e) {}
  if (A.user) api('adminMe').then(function (r) { if (r.ok) { A.user = r.user; start(); } else viewLogin(); }).catch(function () { viewLogin(); });
  else viewLogin();
})();

/* curriculum data check (same fallback as the calculation engine) */
var ISSUE = { hrs: 'थ्योरी + प्रैक्टिकल घंटे ≠ कुल घंटे', split0: 'थ्योरी/प्रैक्टिकल घंटे खाली', prflag: '"प्रायोगिक" पर प्रैक्टिकल घंटे 0', noPa: 'प्रैक्टिकल घंटे हैं, गतिविधि नहीं', noTt: 'थ्योरी घंटे हैं, टॉपिक नहीं', none: 'टॉपिक व गतिविधि दोनों नहीं' };
function loIssues(l) {
  var o = [], s = (Number(l.th) || 0) + (Number(l.prh) || 0);
  if (s <= 0.05) o.push(['split0', ISSUE.split0 + (l.pr ? ' (गणना में 50-50 माना)' : ' (गणना में पूरा थ्योरी माना)')]);
  else if (Math.abs(s - l.ph) > 0.05) o.push(['hrs', ISSUE.hrs + ' (गणना में अनुपात से)']);
  if (l.pr && !(Number(l.prh) > 0) && s > 0.05) o.push(['prflag', ISSUE.prflag]);
  if (!l.tt.length && !l.pa.length) o.push(['none', ISSUE.none + ' (VT को "कार्य किया" टिक दिखता है)']);
  else { if (Number(l.prh) > 0 && !l.pa.length) o.push(['noPa', ISSUE.noPa]); if (Number(l.th) > 0 && !l.tt.length) o.push(['noTt', ISSUE.noTt]); }
  return o;
}
