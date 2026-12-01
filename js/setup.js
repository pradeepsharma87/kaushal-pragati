/* Kaushal Pragati – login, first-time setup wizard and master editors */
'use strict';
function render(html) { var m = $('#main'); m.innerHTML = html; window.scrollTo(0, 0); return m; }
var GENDERS = [['M', 'बालक|Boy'], ['F', 'बालिका|Girl'], ['T', 'अन्य|Other']];
var CATS = ['GEN', 'OBC', 'SC', 'ST', 'Other'];
var EQ_STATUS = [['available', 'उपलब्ध|Available'], ['missing', 'अनुपलब्ध|Not available'], ['broken', 'खराब|Not working']];
function LL(pair) { var p = pair.split('|'); return L(p[0], p[1]); }
function genderLabel(g) { var x = GENDERS.filter(function (r) { return r[0] === g; })[0]; return x ? LL(x[1]) : g; }

/* ================= LOGIN ================= */
function viewLogin(msg) {
  $('#bottomnav').classList.add('hidden');
  render('<div class="login-wrap"><div class="logo-mark">कौ</div>' +
    '<h1 class="center">' + L('कौशल प्रगति', 'Kaushal Pragati') + '</h1>' +
    '<p class="center muted small">' + L('व्यावसायिक शिक्षा – पाठ्यक्रम एवं प्रशिक्षण प्रगति', 'Vocational Education – Curriculum & Training Progress') + '</p>' +
    (msg ? '<div class="alert err">' + esc(msg) + '</div>' : '') +
    (!apiReady() ? '<div class="alert">' + L('डेमो मोड: सर्वर लिंक (config.js) अभी नहीं जुड़ा है। डेटा सिर्फ़ इस फ़ोन में रहेगा।', 'Demo mode: server URL (config.js) not set. Data stays on this device only.') + '</div>' : '') +
    '<div class="card"><label>' + L('यूज़र आईडी', 'User ID') + '</label><input id="lUid" autocomplete="username" autocapitalize="characters" value="' + esc(S.user ? S.user.uid : '') + '">' +
    '<label>' + L('पासवर्ड', 'Password') + '</label><input id="lPw" type="password" autocomplete="current-password">' +
    '<label class="tick"><input type="checkbox" id="lShow"> ' + L('पासवर्ड दिखाएँ', 'Show password') + '</label>' +
    '<button class="btn block" id="lGo" style="margin-top:12px">' + L('लॉगिन करें', 'Log in') + '</button>' +
    '<p class="tiny muted" style="margin-top:10px">' + L('पहली बार लॉगिन के लिए इंटरनेट आवश्यक है। उसके बाद बिना इंटरनेट भी लॉगिन हो सकेगा।', 'First login needs internet. After that you can log in offline too.') + '</p></div>' +
    '<div class="center"><button class="btn ghost sm" id="lLang">' + (LANG === 'hi' ? 'English' : 'हिंदी') + '</button></div></div>');
  $('#lShow').onchange = function () { $('#lPw').type = this.checked ? 'text' : 'password'; };
  $('#lLang').onclick = function () { setLang(LANG === 'hi' ? 'en' : 'hi'); viewLogin(); };
  $('#lPw').onkeydown = function (e) { if (e.key === 'Enter') doLogin(); };
  $('#lGo').onclick = doLogin;
}

function doLogin() {
  var uid = $('#lUid').value.trim(), pw = $('#lPw').value; S._pwKey = pw;
  if (!uid || !pw) return toast(L('यूज़र आईडी और पासवर्ड भरें', 'Enter user ID and password'));
  var btn = $('#lGo'); btn.disabled = true; btn.textContent = L('जाँच हो रही है…', 'Checking…');
  sha256(uid.toLowerCase() + ':' + pw + ':kp-offline').then(function (h) {
    if (!apiReady()) return finishLogin({ uid: uid.toUpperCase(), name: uid, mobile: '', token: 'demo', offHash: h, lastOnline: Date.now(), demo: true });
    if (isOnline()) {
      return api('login', { uid: uid, pw: pw }, 30000).then(function (res) {
        if (!res.ok) throw new Error(loginErr(res));
        var go = function (offH) { return finishLogin({ uid: res.user.uid, name: res.user.name, mobile: res.user.mobile, token: res.token, offHash: offH, lastOnline: Date.now(), epoch: String(res.epoch || '0'), pinHash: S.user && S.user.uid.toLowerCase() === res.user.uid.toLowerCase() ? S.user.pinHash : null }); };
        if (res.mustChange) return forcePwChange(uid, pw, res.token, res.user.uid).then(function (np) { S._pwKey = np; return sha256(uid.toLowerCase() + ':' + np + ':kp-offline'); }).then(go);
        return go(h);
      }, function (e) { if (e && e.message && e.message.indexOf(' ') > 0) throw e; return offlineLogin(uid, h); });
    }
    return offlineLogin(uid, h);
  }).catch(function (e) { btn.disabled = false; btn.textContent = L('लॉगिन करें', 'Log in'); toast(e.message || String(e), 4000); });
}

function loginErr(res) {
  if (res.error === 'inactive') return L('यह खाता निष्क्रिय है', 'This account is inactive');
  if (res.error === 'locked') return L('बहुत बार गलत पासवर्ड – खाता ' + (res.minutes || 15) + ' मिनट के लिए बंद है। बाद में कोशिश करें या एडमिन से संपर्क करें।', 'Too many wrong passwords – account locked for ' + (res.minutes || 15) + ' minutes. Try later or contact the admin.');
  return L('यूज़र आईडी या पासवर्ड गलत है', 'Wrong user ID or password') + (res.left !== undefined && res.left <= 3 ? ' · ' + L('बचे प्रयास: ', 'attempts left: ') + res.left : '');
}
/* first login with a password set by the admin: a new password must be chosen before using the app */
function forcePwChange(uid, oldPw, token, serverUid) {
  return new Promise(function (res, rej) {
    modal('<h2>🔑 ' + L('नया पासवर्ड बनाएँ', 'Set a new password') + '</h2><p class="small">' + L('पहली बार लॉगिन (या एडमिन द्वारा बदला गया पासवर्ड) – सुरक्षा के लिए अपना नया पासवर्ड बनाएँ।', 'First login (or password set by the admin) – choose your own new password for safety.') + '</p>' +
      '<label>' + L('नया पासवर्ड (कम से कम 6 अक्षर, अंक सहित)', 'New password (min 6 chars, with a digit)') + '</label><input id="fpN" type="password" autocomplete="new-password"><label>' + L('दोबारा लिखें', 'Repeat') + '</label><input id="fpN2" type="password" autocomplete="new-password">' +
      '<div class="btns"><button class="btn ghost" id="fpNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="fpOk">' + L('सहेजें', 'Save') + '</button></div>', function (b) {
      $('#fpNo', b).onclick = function () { closeModal(); rej(new Error(L('नया पासवर्ड बनाए बिना लॉगिन नहीं होगा', 'Login needs a new password'))); };
      $('#fpOk', b).onclick = function () {
        var n = $('#fpN', b).value, n2 = $('#fpN2', b).value;
        if (n.length < 6 || !/\d/.test(n)) return toast(L('कम से कम 6 अक्षर और 1 अंक', 'At least 6 characters and 1 digit'));
        if (n !== n2) return toast(L('दोनों पासवर्ड एक जैसे नहीं', 'Passwords do not match'));
        if (n === oldPw || n.toLowerCase() === uid.toLowerCase()) return toast(L('पुराना पासवर्ड या यूज़र आईडी नहीं चलेगा', 'Cannot reuse old password or user ID'));
        this.disabled = true; var btn = this;
        api('changePassword', { uid: serverUid, token: token, oldPw: oldPw, newPw: n }, 30000).then(function (r) {
          if (!r.ok) { btn.disabled = false; return toast(r.error === 'weak' ? L('पासवर्ड कमज़ोर है', 'Password too weak') : L('बदल नहीं सका', 'Could not change')); }
          closeModal(); toast(L('पासवर्ड बदला ✓', 'Password changed ✓')); res(n);
        }, function () { btn.disabled = false; toast(L('नेटवर्क त्रुटि', 'Network error')); });
      };
    });
    $('#modal').onclick = null;
  });
}
function offlineLogin(uid, h) {
  var u = S.user;
  if (!u || u.uid.toLowerCase() !== uid.toLowerCase()) throw new Error(L('इस फ़ोन पर पहली बार लॉगिन के लिए इंटरनेट चाहिए', 'Internet is needed for the first login on this device'));
  if (!u.offHash) throw new Error(L('इस फ़ोन पर इंटरनेट के साथ दोबारा लॉगिन करें', 'Log in again with internet on this device'));
  if (u.offHash !== h) throw new Error(L('यूज़र आईडी या पासवर्ड गलत है', 'Wrong user ID or password'));
  if (Date.now() - (u.lastOnline || 0) > CFG.OFFLINE_LOGIN_DAYS * 864e5) throw new Error(L(CFG.OFFLINE_LOGIN_DAYS + ' दिन से online लॉगिन नहीं हुआ – कृपया इंटरनेट चालू करें', 'No online login for ' + CFG.OFFLINE_LOGIN_DAYS + ' days – please connect to the internet'));
  return finishLogin(Object.assign({}, u), true);
}

function finishLogin(u, offline) {
  var other = S.user && S.user.uid.toLowerCase() !== u.uid.toLowerCase();
  var p = Promise.resolve();
  if (other) {
    if (S.outbox.length) { return alertBox(L('पिछले यूज़र का डेटा बाकी है', 'Previous user has unsynced data'), '<p>' + L('इस फ़ोन पर ' + S.user.uid + ' के ' + S.outbox.length + ' रिकॉर्ड अभी sync नहीं हुए हैं। पहले उन्हें sync करें।', S.outbox.length + ' records of ' + S.user.uid + ' are not synced yet. Sync them first.') + '</p>'); }
    p = DB.clearAll().then(loadState);
  } else if (!offline && !u.demo && S.user && String(S.user.epoch) !== String(u.epoch)) {
    // server data was reset (or app upgraded from v1.0): start this phone fresh, unsynced old data is dropped
    p = DB.clearData().then(function () { return kvSet('profile', null); }).then(loadState);
  }
  var fresh = false;
  return p.then(function () {
    S.user = u; S.authError = false; S._revoked = false;
    return kvSet('user', u).then(function () { return kvSet('session', true); });
  }).then(function () {
    // v1.8: open (or create) the phone's encryption key with the password; old unreadable copies are downloaded again
    var pw = S._pwKey; S._pwKey = null;
    return dkLoadPw(u.uid, pw).then(function (ok) {
      if (ok) return reloadStudents();
      fresh = true; return DB.clear('students').then(function () { S.students = []; });
    });
  }).then(function () {
    if (fresh && !offline && !u.demo) return restoreFromServer(true);
  }).then(function () {
    if (!offline && !u.demo && !S.forms.length) return restoreFromServer(true);
  }).then(function () { return u.demo ? null : bootstrap().catch(function () {}); }).then(function () { return ensureAllCurricula().catch(function () {}); })
    .then(function () { LOGGED_IN = true; toast(L('स्वागत है, ', 'Welcome, ') + (S.profile && S.profile.name || u.name)); route(isSetupDone() ? '#dashboard' : '#setup/1'); syncNow(); fetchComments(); afterOpen(); });
}

function restoreFromServer(silent, params) {
  return api('pull', params || {}, 60000).then(function (res) {
    if (!res.ok || !res.data) return;
    var d = res.data;
    var localPending = {}; S.forms.forEach(function (f) { if (f.sync !== 'synced') localPending[f.id] = 1; });
    var forms = (d.sessions || []).concat(d.activities || []).concat(d.records || []).filter(function (f) { return !localPending[f.id]; }).map(function (f) { f.sync = 'synced'; return f; });
    var chk = (d.checkins || []).map(function (c) { c.sync = 'synced'; return c; });
    return Promise.all([
      d.profile && !S.profile ? kvSet('profile', d.profile) : null,
      DB.putMany('sections', d.sections || []), DB.putMany('students', d.students || []), DB.putMany('equipment', d.equipment || []),
      DB.putMany('checkins', chk), DB.putMany('forms', forms), DB.putMany('orgs', d.orgs || []), DB.putMany('experts', d.experts || []), DB.putMany('labs', (d.labs || []).map(function (l) { l.id = l.id || (l.udise + '|' + l.jr); return l; }))
    ]).then(loadState).then(function () { return ensureAllCurricula().catch(function () {}); }).then(function () { if (!silent) toast(L('सर्वर से डेटा वापस लाया गया ✓', 'Data restored from server ✓')); });
  }).catch(function () { if (!silent) toast(L('सर्वर से डेटा नहीं मिल सका', 'Could not restore from server')); });
}

function logout() {
  var go = function () { kvSet('session', false).then(function () { S.user && (S.user.lastLogout = Date.now()); viewLogin(); }); };
  if (S.outbox.length) confirmBox(L('लॉगआउट', 'Log out'), '<p>' + L(S.outbox.length + ' रिकॉर्ड अभी sync नहीं हुए हैं। वे इस फ़ोन में सुरक्षित रहेंगे और अगली बार लॉगिन पर sync होंगे।', S.outbox.length + ' records are not synced yet. They stay safe on this device and will sync after the next login.') + '</p>', L('लॉगआउट करें', 'Log out'), 'red').then(function (ok) { if (ok) go(); });
  else go();
}

/* ================= SETUP STATUS ================= */
function stepDone(n) {
  if (n === 1) return !!(S.profile && S.profile.udise && S.profile.name && S.profile.termStart && S.profile.termEnd);
  if (n === 2) return mySections().length > 0;
  if (n === 3) return stepDone(2) && mySections().every(function (s) { return activeStudents(s).length > 0; });
  if (n === 4) return stepDone(2) && rolesInUse().every(function (code) { var lb = labFor(code); if (!lb || !lb.lab) return false; if (lb.lab === 'no') return !!lb.reason && (lb.reason !== 'Other' || !!lb.reasonOther); return equipmentFor(code).every(function (e) { return !!e.status; }); });
  return false;
}
function isSetupDone() { return !!(S.profile && S.profile.setupDone) && stepDone(1) && stepDone(2) && stepDone(3) && stepDone(4); }
function rolesInUse() { var c = {}; mySections().forEach(function (s) { c[s.jr] = 1; }); return Object.keys(c); }
function equipmentFor(code) {
  var cur = S.cur[code], items = cur ? cur.equipment.slice() : [];
  S.equipment.forEach(function (e) { if (e.jr === code && e.custom && items.indexOf(e.item) < 0) items.push(e.item); });
  return items.map(function (item) { var rec = S.equipment.filter(function (e) { return e.jr === code && e.item === item; })[0]; return { item: item, status: rec ? rec.status : '', rec: rec }; });
}

var STEP_NAMES = ['स्कूल व प्रोफ़ाइल|School & profile', 'जॉब रोल व सेक्शन|Job roles & sections', 'छात्र|Students', 'उपकरण|Equipment', 'पुष्टि|Confirm'];
function stepHeader(n) {
  var editing = S.profile && S.profile.setupDone;
  var h = '<div class="no-print">' + (editing ? '' : '<p class="small muted">' + L('पहली बार सेटअप – चरण ', 'First-time setup – step ') + n + '/5</p><div class="steps">' + [1, 2, 3, 4, 5].map(function (i) { return '<span class="' + (i === n ? 'cur' : (i < 5 && stepDone(i) ? 'done' : '')) + '"></span>'; }).join('') + '</div>') + '</div>';
  return h + '<h1>' + LL(STEP_NAMES[n - 1]) + '</h1>';
}
function stepButtons(n, nextOk) {
  var editing = S.profile && S.profile.setupDone;
  if (editing) return '<div class="btns"><button class="btn ghost" id="stBack">' + L('वापस मास्टर्स', 'Back to Masters') + '</button>' + (n === 1 ? '<button class="btn" id="stNext">' + L('सहेजें', 'Save') + '</button>' : '') + '</div>';
  return '<div class="btns">' + (n > 1 ? '<button class="btn ghost" id="stBack">' + L('पिछला', 'Back') + '</button>' : '') + '<button class="btn" id="stNext"' + (nextOk === false ? ' disabled' : '') + '>' + L('आगे बढ़ें', 'Next') + ' →</button></div>';
}
function bindStepNav(n, onNext) {
  var editing = S.profile && S.profile.setupDone;
  var b = $('#stBack'); if (b) b.onclick = function () { route(editing ? '#masters' : '#setup/' + (n - 1)); };
  var nx = $('#stNext'); if (nx) nx.onclick = function () { Promise.resolve(onNext()).then(function (ok) { if (ok !== false) route(editing ? '#masters' : '#setup/' + (n + 1)); }); };
}

function viewSetup(n) {
  n = Math.max(1, Math.min(5, n || 1));
  var editing = S.profile && S.profile.setupDone;
  if (!editing) for (var i = 1; i < n; i++) if (!stepDone(i)) return route('#setup/' + i);
  $('#bottomnav').classList.toggle('hidden', !editing);
  if (n === 1) return setupProfile();
  if (n === 2) return setupSections();
  if (n === 3) return setupStudents();
  if (n === 4) return setupEquipment();
  return setupConfirm();
}

/* ---------- Step 1: profile & school ---------- */
function setupProfile() {
  var p = S.profile || { name: S.user.name || '', mobile: S.user.mobile || '' };
  var locked = !!(p.udise && S.forms.length);
  render('<div class="card">' + stepHeader(1).replace('<h1>', '<h1 style="margin-top:0">') +
    '<label>' + L('VT का नाम', 'VT name') + ' <span class="req">*</span></label><input id="pName" value="' + esc(p.name) + '" maxlength="80">' +
    '<label>' + L('मोबाइल नंबर', 'Mobile number') + ' <span class="req">*</span></label><input id="pMob" inputmode="numeric" maxlength="10" value="' + esc(p.mobile) + '">' +
    '<label>' + L('VTP (प्रशिक्षण प्रदाता)', 'VTP (training provider)') + ' <span class="req">*</span></label><select id="pVtp"><option value="">— ' + L('चुनें', 'Select') + ' —</option>' + S.vtps.map(function (v) { return opt(v, v, p.vtp); }).join('') + '</select>' +
    '<label>' + L('इस स्कूल में कार्यभार ग्रहण तिथि', 'Joining date at this school') + '</label><input id="pJoin" type="date" max="' + today() + '" value="' + esc(p.joining || '') + '">' +
    '<h2 style="margin-top:18px">' + L('शैक्षणिक सत्र (Pace की गणना के लिए)', 'Academic term (for pace)') + '</h2>' +
    '<div class="grid2"><div><label>' + L('सत्र आरंभ', 'Term start') + ' <span class="req">*</span></label><input id="pTs" type="date" value="' + esc(p.termStart || defTerm().start) + '"></div>' +
    '<div><label>' + L('सत्र समाप्ति', 'Term end') + ' <span class="req">*</span></label><input id="pTe" type="date" value="' + esc(p.termEnd || defTerm().end) + '"></div></div>' +
    '<p class="tiny muted">' + L('सामान्यतः अप्रैल से फ़रवरी/मार्च। किसी सेक्शन की पढ़ाई देर से शुरू हुई हो तो सेक्शन में अलग आरंभ तिथि दें।', 'Usually April to Feb/March. If a section started later, set its own start date in the section.') + '</p>' +
    '<h2 style="margin-top:18px">' + L('विद्यालय', 'School') + '</h2>' +
    (p.udise ? '<div class="card tight" style="background:var(--pearl)"><b>' + esc(p.school) + '</b><div class="small">UDISE: ' + esc(p.udise) + ' · ' + esc(p.district) + (p.block ? ' · ' + esc(p.block) : '') + '</div></div>' : '') +
    (locked ? '<p class="small muted">' + L('इस स्कूल पर एंट्री हो चुकी है, इसलिए स्कूल बदला नहीं जा सकता।', 'Entries already exist for this school, so it cannot be changed.') + '</p>' :
      '<div id="schoolPick"><p class="small muted">' + L('स्कूल सूची लोड हो रही है…', 'Loading school list…') + '</p></div>') +
    stepButtons(1) + '</div>');
  if (!locked) loadSchools().then(function (list) { schoolPicker(list, p); }).catch(function () { $('#schoolPick').innerHTML = '<div class="alert err">' + L('स्कूल सूची लोड नहीं हुई – इंटरनेट जाँचें', 'Could not load school list – check internet') + '</div>'; });
  var picked = p.udise ? { udise: p.udise, school: p.school, district: p.district, block: p.block } : null;
  window._pickSchool = function (s) { picked = s; };
  bindStepNav(1, function () {
    var name = $('#pName').value.trim(), mob = $('#pMob').value.trim(), vtp = $('#pVtp').value;
    if (!name) return toast(L('नाम भरें', 'Enter name')), false;
    var me = mobileError(mob, true); if (me) return toast(me), false;
    var ts = $('#pTs').value, te = $('#pTe').value;
    if (!ts || !te || te <= ts) return toast(L('सत्र की सही आरंभ व समाप्ति तिथि भरें', 'Enter valid term start and end dates')), false;
    if (picked && !picked.block && !picked.blockByVt) return toast(L('अपना ब्लॉक चुनें', 'Select your block')), false;
    if (!vtp) return toast(L('VTP चुनें', 'Select VTP')), false;
    if (!picked) return toast(L('अपना विद्यालय चुनें', 'Select your school')), false;
    if (!needOnline()) return false;
    var schoolChanged = picked.udise !== p.udise;
    var np = Object.assign({}, p, { name: name, mobile: mob, vtp: vtp, joining: $('#pJoin').value, termStart: ts, termEnd: te, udise: picked.udise, school: picked.school, district: picked.district, block: picked.block || picked.blockByVt, blockByVt: picked.blockByVt || '', updated: Date.now() });
    S.profile = np; S.schools = null; // only the selected school is kept afterwards
    return kvSet('profile', np).then(function () { return saveMasters('profile', [np]); })
      .then(function () { if (schoolChanged && !S.user.demo) return restoreFromServer(true, { udise: np.udise, district: np.district }); });
  });
}

function defTerm() { var y = Number(academicYear().slice(0, 4)); return { start: y + '-04-01', end: (y + 1) + '-02-28' }; }
function blocksOf(list, district) { var b = {}; list.forEach(function (s) { if (s[2] === district && s[3]) b[s[3]] = 1; }); return Object.keys(b).sort(); }
function schoolPicker(list, p) {
  var districts = {}; list.forEach(function (s) { districts[s[2]] = 1; });
  var box = $('#schoolPick');
  box.innerHTML = '<label>' + L('UDISE कोड से खोजें (2–3 अंक लिखें)', 'Search by UDISE code (type 2–3 digits)') + '</label><input id="sUdise" inputmode="numeric" maxlength="11" placeholder="91…" autocomplete="off"><div id="sSugg"></div>' +
    '<p class="center small muted">— ' + L('या', 'or') + ' —</p>' +
    '<label>' + L('ज़िला', 'District') + '</label><select id="sDist"><option value="">— ' + L('चुनें', 'Select') + ' —</option>' + Object.keys(districts).sort().map(function (d) { return opt(d, d, p.district); }).join('') + '</select>' +
    '<label>' + L('विद्यालय', 'School') + '</label><input id="sFilter" placeholder="' + L('नाम से छाँटें…', 'Filter by name…') + '"><select id="sSchool" size="1"><option value="">—</option></select><div id="sChosen"></div>';
  var cur = null;
  function fillSchools() {
    var d = $('#sDist').value, f = $('#sFilter').value.trim().toUpperCase();
    var rows = list.filter(function (s) { return s[2] === d && (!f || s[1].toUpperCase().indexOf(f) >= 0); });
    $('#sSchool').innerHTML = '<option value="">— ' + L('चुनें', 'Select') + ' (' + rows.length + ') —</option>' + rows.map(function (s) { return opt(s[0], s[1] + ' (' + s[0] + ')', p.udise); }).join('');
  }
  function publish() { window._pickSchool(cur); }
  function choose(s) {
    if (!s) { cur = null; $('#sChosen').innerHTML = ''; publish(); return; }
    cur = { udise: s[0], school: s[1], district: s[2], block: s[3], blockByVt: s[3] ? '' : (p.udise === s[0] ? p.blockByVt || '' : '') };
    var blocks = blocksOf(list, s[2]);
    $('#sChosen').innerHTML = '<div class="alert ok" style="margin-top:10px"><b>' + esc(s[1]) + '</b><br>UDISE ' + esc(s[0]) + ' · ' + esc(s[2]) + (s[3] ? ' · ' + esc(s[3]) : '') + '</div>' +
      (s[3] ? '' : '<label>' + L('ब्लॉक (सूची में नहीं है – चुनें)', 'Block (missing in list – select)') + ' <span class="req">*</span></label><select id="sBlock"><option value="">— ' + L('चुनें', 'Select') + ' —</option>' + blocks.map(function (b) { return opt(b, b, cur.blockByVt); }).join('') + '</select>');
    var bs = $('#sBlock'); if (bs) bs.onchange = function () { cur.blockByVt = this.value; publish(); };
    publish();
  }
  $('#sDist').onchange = function () { fillSchools(); choose(null); };
  $('#sFilter').oninput = fillSchools;
  $('#sSchool').onchange = function () { var v = this.value; choose(list.filter(function (s) { return s[0] === v; })[0]); };
  $('#sUdise').oninput = function () {
    var v = this.value.replace(/\D/g, ''), box2 = $('#sSugg');
    if (v.length < 2) { box2.innerHTML = ''; return; }
    var hits = list.filter(function (x) { return x[0].indexOf(v) >= 0; });
    if (!hits.length) { box2.innerHTML = '<div class="alert err small" style="margin-top:6px">' + L('इस कोड से कोई स्कूल नहीं मिला', 'No school matches this code') + '</div>'; return; }
    box2.innerHTML = '<div class="card tight" style="margin-top:6px;max-height:260px;overflow:auto">' + (hits.length > 30 ? '<p class="tiny muted">' + hits.length + L(' स्कूल – और अंक लिखें', ' schools – type more digits') + '</p>' : '') +
      hits.slice(0, 30).map(function (x) { return '<div class="list-item" data-u="' + x[0] + '"><div class="grow"><b class="small">' + esc(x[1]) + '</b><div class="tiny muted">' + x[0] + ' · ' + esc(x[2]) + (x[3] ? ' · ' + esc(x[3]) : '') + '</div></div></div>'; }).join('') + '</div>';
    $$('[data-u]', box2).forEach(function (r) { r.onclick = function () { var s = list.filter(function (x) { return x[0] === r.dataset.u; })[0]; $('#sUdise').value = s[0]; box2.innerHTML = ''; $('#sDist').value = s[2]; fillSchools(); $('#sSchool').value = s[0]; choose(s); }; });
  };
  if (p.district) { fillSchools(); if (p.udise) { var s0 = list.filter(function (x) { return x[0] === p.udise; })[0]; if (s0) choose(s0); } }
}

/* ---------- Step 2: job roles & sections ---------- */
function setupSections() {
  var secs = mySections(), others = otherSections();
  var sectors = {}; S.jobroles.forEach(function (j) { sectors[j.sector] = 1; });
  render('<div class="card">' + stepHeader(2).replace('<h1>', '<h1 style="margin-top:0">') +
    '<p class="small muted">' + L('आप जिन कक्षा-सेक्शन को VE पढ़ाते हैं, उन्हें जोड़ें। हर सेक्शन का एक जॉब रोल होगा।', 'Add each class-section where you teach VE. Each section has one job role.') + '</p>' +
    (secs.length ? secs.map(function (s) {
      var used = S.forms.some(function (f) { return f.secId === s.id; }) || S.students.some(function (st) { return st.secId === s.id; });
      return '<div class="list-item" style="cursor:default"><div class="grow"><b>' + esc(secLabel(s)) + '</b><div class="small muted">' + esc(s.sector) + ' · ' + L('साप्ताहिक पीरियड ', 'Periods/week ') + s.ppw + ' × ' + s.mpp + L(' मिनट', ' min') + '</div></div>' +
        '<button class="btn ghost sm" data-edit="' + s.id + '">' + L('बदलें', 'Edit') + '</button>' + (used ? '' : '<button class="btn red sm" data-del="' + s.id + '">✕</button>') + '</div>';
    }).join('') : '<div class="alert">' + L('अभी कोई सेक्शन नहीं जोड़ा गया', 'No sections added yet') + '</div>') +
    '<button class="btn teal block" id="secAdd" style="margin-top:10px">+ ' + L('सेक्शन जोड़ें', 'Add section') + '</button>' +
    (others.length ? '<h3 style="margin-top:16px">' + L('इस विद्यालय के पहले से बने सेक्शन', 'Existing sections of this school') + '</h3><p class="tiny muted">' + L('अगर अब आप इन्हें पढ़ाते हैं (जैसे पिछले VT की जगह), तो "अपनाएँ" दबाएँ – छात्र और पाठ्यक्रम की पूरी प्रगति आपके साथ आ जाएगी।', 'If you now teach these (e.g. replacing the earlier VT), tap "Adopt" – students and the full curriculum progress come with it.') + '</p>' +
      others.map(function (s) { return '<div class="list-item" style="cursor:default"><div class="grow"><b>' + esc(secLabel(s)) + '</b><div class="small muted">' + L('वर्तमान VT: ', 'Current VT: ') + esc(ownerOf(s)) + ' · ' + activeStudents(s).length + L(' छात्र', ' students') + '</div></div><button class="btn gold sm" data-adopt="' + s.id + '">' + L('अपनाएँ', 'Adopt') + '</button></div>'; }).join('') : '') +
    stepButtons(2, secs.length > 0) + '</div>');
  $('#secAdd').onclick = function () { sectionModal(null, Object.keys(sectors).sort()); };
  $$('[data-edit]').forEach(function (b) { b.onclick = function () { sectionModal(findSec(b.dataset.edit), Object.keys(sectors).sort()); }; });
  $$('[data-del]').forEach(function (b) {
    b.onclick = function () {
      if (!needOnline()) return;
      var s = findSec(b.dataset.del);
      confirmBox(L('सेक्शन हटाएँ?', 'Remove section?'), '<p>' + esc(secLabel(s)) + '</p>', L('हटाएँ', 'Remove'), 'red').then(function (ok) {
        if (!ok) return; s.active = false; s.updated = Date.now();
        DB.put('sections', s).then(function () { return saveMasters('sections', [s]); }).then(setupSections);
      });
    };
  });
  $$('[data-adopt]').forEach(function (b) {
    b.onclick = function () {
      if (!needOnline()) return;
      var s = findSec(b.dataset.adopt);
      confirmBox(L('सेक्शन अपनाएँ?', 'Adopt section?'), '<p>' + esc(secLabel(s)) + '</p><p class="small">' + L('यह सेक्शन अब आपके नाम होगा। पिछले VT (' + ownerOf(s) + ') की एंट्री उन्हीं के नाम से दर्ज रहेंगी।', 'This section becomes yours. Entries of the earlier VT (' + ownerOf(s) + ') stay recorded under their name.') + '</p>', L('अपनाएँ', 'Adopt'), 'teal').then(function (ok) {
        if (!ok) return;
        s.vtHistory = (s.vtHistory || [{ vt: ownerOf(s), from: s.ay }]).concat([{ vt: S.user.uid, from: today() }]); s.vt = S.user.uid; s.updated = Date.now();
        ensureCurriculum(s.jr).catch(function () {}).then(function () { return DB.put('sections', s); }).then(function () { return saveMasters('sections', [s]); }).then(setupSections);
      });
    };
  });
  bindStepNav(2, function () { if (!secs.length) return false; return ensureAllCurricula().then(function () { return true; }, function () { toast(L('पाठ्यक्रम डाउनलोड नहीं हुआ – इंटरनेट जाँचें', 'Curriculum download failed – check internet')); return false; }); });
}

function sectionModal(s, sectors) {
  if (!needOnline()) return;
  var r = s ? role(s.jr) : null, hasData = s && (S.forms.some(function (f) { return f.secId === s.id; }));
  modal('<h2>' + (s ? L('सेक्शन बदलें', 'Edit section') : L('नया सेक्शन', 'New section')) + '</h2>' +
    '<label>' + L('सेक्टर', 'Sector') + ' <span class="req">*</span></label><select id="mSector"' + (hasData ? ' disabled' : '') + '><option value="">—</option>' + sectors.map(function (x) { return opt(x, x, r && r.sector); }).join('') + '</select>' +
    '<label>' + L('जॉब रोल', 'Job role') + ' <span class="req">*</span></label><select id="mRole"' + (hasData ? ' disabled' : '') + '></select>' +
    '<label>' + L('कक्षा', 'Class') + ' <span class="req">*</span></label><select id="mCls"' + (hasData ? ' disabled' : '') + '></select>' +
    '<label>' + L('सेक्शन', 'Section') + ' <span class="req">*</span></label><select id="mSec">' + 'ABCDEFGH'.split('').map(function (x) { return opt(x, x, s ? s.sec : 'A'); }).join('') + '</select>' +
    '<div class="grid2"><div><label>' + L('VE पीरियड / सप्ताह', 'VE periods / week') + ' <span class="req">*</span></label><input id="mPpw" type="number" min="1" max="20" inputmode="numeric" value="' + (s ? s.ppw : 6) + '"></div>' +
    '<div><label>' + L('मिनट / पीरियड', 'Minutes / period') + ' <span class="req">*</span></label><input id="mMpp" type="number" min="20" max="90" inputmode="numeric" value="' + (s ? s.mpp : 40) + '"></div></div>' +
    '<label>' + L('पढ़ाई की आरंभ तिथि (सिर्फ़ अगर सत्र आरंभ से अलग हो)', 'Teaching start date (only if different from term start)') + '</label><input id="mStart" type="date" value="' + esc(s && s.start || '') + '">' +
    (hasData ? '<p class="small muted">' + L('इस सेक्शन पर एंट्री हो चुकी है – सिर्फ़ सेक्शन अक्षर और पीरियड बदले जा सकते हैं।', 'Entries exist – only section letter and periods can be changed.') + '</p>' : '') +
    '<div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="mOk">' + L('सहेजें', 'Save') + '</button></div>', function (b) {
    function fillRoles() { var sec = $('#mSector', b).value; $('#mRole', b).innerHTML = '<option value="">—</option>' + activeJobroles().filter(function (j) { return j.sector === sec; }).map(function (j) { return opt(j.code, j.name + ' (' + j.qp + ')', s && s.jr); }).join(''); fillCls(); }
    function fillCls() { var j = role($('#mRole', b).value); $('#mCls', b).innerHTML = j ? j.classes.map(function (c) { return opt(c, c, s && s.cls); }).join('') : ''; }
    $('#mSector', b).onchange = fillRoles; $('#mRole', b).onchange = fillCls; fillRoles();
    $('#mNo', b).onclick = closeModal;
    $('#mOk', b).onclick = function () {
      var jr = $('#mRole', b).value, cls = Number($('#mCls', b).value), sec = $('#mSec', b).value, ppw = Number($('#mPpw', b).value), mpp = Number($('#mMpp', b).value);
      if (!jr || !cls) return toast(L('सेक्टर, जॉब रोल और कक्षा चुनें', 'Select sector, job role and class'));
      if (!(ppw >= 1 && ppw <= 20) || !(mpp >= 20 && mpp <= 90)) return toast(L('पीरियड 1–20 और मिनट 20–90 के बीच भरें', 'Periods 1–20 and minutes 20–90'));
      var st = $('#mStart', b).value;
      if (st && S.profile && (st < S.profile.termStart || st > S.profile.termEnd)) return toast(L('आरंभ तिथि सत्र के भीतर हो', 'Start date must be within the term'));
      var dup = S.sections.filter(function (x) { return x.active !== false && x.jr === jr && Number(x.cls) === cls && x.sec === sec && (!s || x.id !== s.id); })[0];
      if (dup) return toast(L('यह सेक्शन पहले से जुड़ा है', 'This section already exists'));
      var j = role(jr), rec = s || { id: S.user.uid + '-S' + uid36(), created: Date.now(), ay: academicYear() };
      Object.assign(rec, { udise: S.profile.udise, vt: rec.vt || S.user.uid, jr: jr, jrName: j.name, sector: j.sector, cls: cls, sec: sec, ppw: ppw, mpp: mpp, start: st, active: true, updated: Date.now() });
      if (!s) S.sections.push(rec);
      ensureCurriculum(jr).catch(function () {}).then(function () { return DB.put('sections', rec); }).then(function () { return saveMasters('sections', [rec]); })
        .then(function () { closeModal(); setupSections(); });
    };
  });
}

/* ---------- Step 3: students ---------- */
var _stuSec = null;
/* KP Student ID: KP-<UDISE>-<admission year YY>-<4 random chars>. Not tied to the VT or course, so it never changes. */
var ID_CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
function nextStudentId() {
  var yy = academicYear().slice(2, 4), taken = {}; S.students.forEach(function (s) { taken[s.id] = 1; });
  var id;
  do {
    var r = ''; var a = new Uint8Array(4); crypto.getRandomValues(a);
    for (var i = 0; i < 4; i++) r += ID_CHARS[a[i] % ID_CHARS.length];
    id = 'KP-' + S.profile.udise + '-' + yy + '-' + r;
  } while (taken[id]);
  return Promise.resolve(id);
}
/* the server found the same ID already used by another student (extremely rare): give a new ID */
window.fixStudentConflicts = function (ids) {
  var changed = [];
  return ids.reduce(function (p, oldId) {
    return p.then(function () {
      var st = S.students.filter(function (x) { return x.id === oldId; })[0]; if (!st) return;
      var used = S.forms.some(function (f) { return (f.absent || []).indexOf(oldId) >= 0 || (f.perStudent && f.perStudent[oldId] !== undefined); });
      return nextStudentId().then(function (nid) {
        var copy = Object.assign({}, st, { id: nid, updated: Date.now() });
        S.forms.forEach(function (f) {
          if (f.absent) f.absent = f.absent.map(function (x) { return x === oldId ? nid : x; });
          if (f.perStudent && f.perStudent[oldId] !== undefined) { f.perStudent[nid] = f.perStudent[oldId]; delete f.perStudent[oldId]; }
        });
        S.students = S.students.filter(function (x) { return x.id !== oldId; }).concat([copy]); changed.push(copy);
        return DB.del('students', oldId).then(function () { return DB.put('students', copy); }).then(function () { return used ? DB.putMany('forms', S.forms) : null; });
      });
    });
  }, Promise.resolve()).then(function () { if (changed.length) return saveMasters('students', changed); });
};

function setupStudents() {
  var secs = mySections();
  if (!_stuSec || !findSec(_stuSec) || findSec(_stuSec).active === false) _stuSec = secs[0] && secs[0].id;
  var sec = findSec(_stuSec), list = sec ? activeStudents(sec) : [];
  render('<div class="card">' + stepHeader(3).replace('<h1>', '<h1 style="margin-top:0">') +
    '<div class="tabs">' + secs.map(function (s) { return '<button class="chip' + (s.id === _stuSec ? ' on' : '') + '" data-sec="' + s.id + '">' + esc(s.cls + '-' + s.sec + ' · ' + s.jrName.split(' (')[0]) + ' (' + activeStudents(s).length + ')</button>'; }).join('') + '</div>' +
    (sec ? '<div class="row wrap" style="margin-bottom:8px"><button class="btn teal sm" id="stuAdd">+ ' + L('एक छात्र जोड़ें', 'Add one student') + '</button>' +
      '<button class="btn ghost sm" id="stuUp">⇪ ' + L('Excel/CSV अपलोड', 'Upload Excel/CSV') + '</button>' +
      '<button class="btn ghost sm" id="stuTpl">⇩ ' + L('खाली टेम्पलेट', 'Blank template') + '</button>' +
      (S.profile && S.profile.setupDone ? '<button class="btn ghost sm" id="stuPromo">⇧ ' + L('कक्षा प्रमोट करें', 'Promote class') + '</button>' : '') + '</div>' +
      '<input type="file" id="stuFile" accept=".csv,.xlsx,.xls,text/csv" class="hidden">' +
      (list.length ? '<div class="scroll-x"><table class="tbl"><tr><th>' + L('रोल', 'Roll') + '</th><th>' + L('नाम', 'Name') + '</th><th>' + L('लिंग', 'Sex') + '</th><th>KP ID</th><th></th></tr>' +
        list.map(function (st) { return '<tr><td>' + esc(st.roll) + '</td><td>' + esc(st.name) + '<div class="tiny muted">' + esc(st.parent || '') + '</div></td><td>' + esc(st.gender) + '</td><td class="tiny">' + esc(st.id) + '</td><td><button class="btn ghost sm" data-stu="' + st.id + '">✎</button></td></tr>'; }).join('') + '</table></div>'
        : '<div class="alert">' + L('इस सेक्शन में अभी कोई छात्र नहीं', 'No students in this section yet') + '</div>') : '') +
    stepButtons(3, stepDone(3)) + '</div>');
  $$('[data-sec]').forEach(function (b) { b.onclick = function () { _stuSec = b.dataset.sec; setupStudents(); }; });
  if (sec) {
    $('#stuAdd').onclick = function () { studentModal(sec, null); };
    $('#stuTpl').onclick = function () { studentTemplate(sec); };
    $('#stuUp').onclick = function () { if (needOnline()) $('#stuFile').click(); };
    $('#stuFile').onchange = function () { if (this.files[0]) importStudents(sec, this.files[0]); this.value = ''; };
    $$('[data-stu]').forEach(function (b) { b.onclick = function () { studentModal(sec, S.students.filter(function (x) { return x.id === b.dataset.stu; })[0]); }; });
    var pr = $('#stuPromo'); if (pr) pr.onclick = function () { promoteModal(sec); };
  }
  bindStepNav(3, function () { if (!stepDone(3)) { toast(L('हर सेक्शन में कम से कम 1 छात्र जोड़ें', 'Add at least 1 student in every section')); return false; } });
}

function studentFields(st) {
  st = st || {};
  return '<div class="grid2"><div><label>' + L('रोल नं.', 'Roll No.') + ' <span class="req">*</span></label><input id="fRoll" value="' + esc(st.roll || '') + '" maxlength="10"></div>' +
    '<div><label>' + L('लिंग', 'Gender') + ' <span class="req">*</span></label><select id="fGen"><option value="">—</option>' + GENDERS.map(function (g) { return opt(g[0], LL(g[1]), st.gender); }).join('') + '</select></div></div>' +
    '<label>' + L('छात्र का नाम', 'Student name') + ' <span class="req">*</span></label><input id="fName" value="' + esc(st.name || '') + '" maxlength="80">' +
    '<label>' + L('पिता / माता का नाम', 'Father / mother name') + ' <span class="req">*</span></label><input id="fPar" value="' + esc(st.parent || '') + '" maxlength="80">' +
    '<label>UDISE+ Student ID / PEN</label><input id="fPen" value="' + esc(st.pen || '') + '" maxlength="20">' +
    '<div class="grid2"><div><label>' + L('सामाजिक वर्ग', 'Social category') + '</label><select id="fCat"><option value="">—</option>' + CATS.map(function (c) { return opt(c, c, st.cat); }).join('') + '</select></div>' +
    '<div><label>CWSN (' + L('दिव्यांग', 'disability') + ')</label><select id="fCwsn"><option value="">—</option>' + opt('No', L('नहीं', 'No'), st.cwsn) + opt('Yes', L('हाँ', 'Yes'), st.cwsn) + '</select></div></div>' +
    '<div class="grid2"><div><label>' + L('जन्मतिथि', 'Date of birth') + '</label><input id="fDob" type="date" max="' + today() + '" value="' + esc(st.dob || '') + '"><div id="fAge" class="tiny"></div></div>' +
    '<div><label>' + L('मोबाइल', 'Mobile') + '</label><input id="fMob" inputmode="numeric" maxlength="10" value="' + esc(st.mobile || '') + '"></div></div>';
}
function validateStudent(d, sec, exceptId) {
  if (!d.roll) return L('रोल नं. भरें', 'Enter roll no.');
  if (!d.name) return L('नाम भरें', 'Enter name');
  if (!d.gender) return L('लिंग चुनें', 'Select gender');
  if (!d.parent) return L('पिता/माता का नाम भरें', 'Enter father/mother name');
  var me = mobileError(d.mobile, false); if (me) return me;
  var dup = activeStudents(sec).filter(function (x) { return String(x.roll).trim().toLowerCase() === String(d.roll).trim().toLowerCase() && x.id !== exceptId; })[0];
  if (dup) return L('यह रोल नं. पहले से है: ', 'Roll no. already used: ') + dup.name;
  return '';
}
function studentModal(sec, st) {
  if (!needOnline()) return;
  modal('<h2>' + (st ? L('छात्र विवरण बदलें', 'Edit student') : L('नया छात्र', 'New student')) + '</h2><p class="small muted">' + esc(secLabel(sec)) + (st ? ' · ' + esc(st.id) : '') + '</p>' + studentFields(st) +
    (st ? '<label class="tick" style="margin-top:12px"><input type="checkbox" id="fLeft"> ' + L('छात्र ने विद्यालय/कोर्स छोड़ दिया (सूची से हटाएँ)', 'Student left school/course (remove from list)') + '</label>' : '') +
    '<div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="mOk">' + L('सहेजें', 'Save') + '</button></div>', function (b) {
    $('#mNo', b).onclick = closeModal;
    function showAge() { var v = $('#fDob', b).value, a = ageOn1Apr(v), w = ageWarning(v, sec.cls); $('#fAge', b).innerHTML = a === null ? '' : (w ? '<span style="color:var(--red)">⚠ ' + esc(w) + '</span>' : L('उम्र (1 अप्रैल): ', 'Age (1 April): ') + a + L(' वर्ष', ' yrs')); }
    $('#fDob', b).oninput = showAge; showAge();
    var mob = $('#fMob', b); mob.oninput = function () { this.value = this.value.replace(/\D/g, '').slice(0, 10); };
    $('#mOk', b).onclick = function () {
      var d = { roll: $('#fRoll', b).value.trim(), gender: $('#fGen', b).value, name: $('#fName', b).value.trim(), parent: $('#fPar', b).value.trim(), pen: $('#fPen', b).value.trim(), cat: $('#fCat', b).value, cwsn: $('#fCwsn', b).value, dob: $('#fDob', b).value, mobile: $('#fMob', b).value.trim() };
      var err = validateStudent(d, sec, st && st.id); if (err) return toast(err);
      var left = st && $('#fLeft', b) && $('#fLeft', b).checked;
      var aw = ageWarning(d.dob, sec.cls);
      if (aw && !b._ageOk) { b._ageOk = true; return toast('⚠ ' + aw + ' – ' + L('सही हो तो दोबारा सहेजें दबाएँ', 'tap Save again if correct'), 4500); }
      (st ? Promise.resolve(st.id) : nextStudentId()).then(function (id) {
        var rec = st || { id: id, joined: today(), created: Date.now(), addedBy: S.user.uid };
        Object.assign(rec, d, { udise: S.profile.udise, secId: sec.id, jr: sec.jr, jrName: sec.jrName, cls: sec.cls, sec: sec.sec, active: !left, updated: Date.now() });
        if (left) rec.leftOn = today();
        if (!st) S.students.push(rec);
        return DB.put('students', rec).then(function () { return saveMasters('students', [rec]); });
      }).then(function () { closeModal(); toast(L('सहेजा गया ✓', 'Saved ✓')); setupStudents(); });
    };
  });
}

var TPL_HEAD = ['Roll No / रोल नं.', 'Student Name / छात्र का नाम', 'Gender (M/F/T) / लिंग', 'Father or Mother Name / पिता या माता का नाम', 'UDISE+ Student ID / PEN', 'Social Category (GEN/OBC/SC/ST/Other) / सामाजिक वर्ग', 'CWSN (Yes/No) / दिव्यांग', 'Date of Birth (DD-MM-YYYY) / जन्मतिथि', 'Mobile / मोबाइल'];
function studentTemplate(sec) {
  var base = 'KP_Students_Class' + sec.cls + '-' + sec.sec;
  modal('<h2>' + L('खाली टेम्पलेट', 'Blank template') + '</h2><p class="small">' + L('टेम्पलेट भरें और इसी सेक्शन में अपलोड करें। पहली पंक्ति (शीर्षक) न बदलें।', 'Fill the template and upload it in this section. Do not change the first (header) row.') + '</p>' +
    '<div class="btns"><button class="btn" id="tX">Excel (.xlsx)</button><button class="btn ghost" id="tC">CSV</button></div>', function (b) {
    $('#tC', b).onclick = function () { downloadFile(base + '.csv', toCSV([TPL_HEAD, ['1', 'Example Name', 'F', 'Father Name', '', 'OBC', 'No', '15-08-2011', '']]), 'text/csv'); closeModal(); };
    $('#tX', b).onclick = function () {
      if (!needOnline(L('Excel टेम्पलेट के लिए इंटरनेट चाहिए – बिना इंटरनेट CSV लें', 'Excel template needs internet – use CSV offline'))) return;
      loadXLSX().then(function (X) {
        var ws = X.utils.aoa_to_sheet([TPL_HEAD]); ws['!cols'] = TPL_HEAD.map(function () { return { wch: 24 }; });
        var wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Students'); X.writeFile(wb, base + '.xlsx'); closeModal();
      }).catch(function () { toast(L('Excel लोड नहीं हुआ – CSV लें', 'Excel failed – use CSV')); });
    };
  });
}
function parseCSV(text) {
  var rows = [], row = [], cur = '', q = false;
  text = text.replace(/^﻿/, '');
  for (var i = 0; i < text.length; i++) {
    var c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(function (r) { return r.some(function (x) { return String(x).trim(); }); });
}
function normGender(g) { g = String(g || '').trim().toLowerCase(); if (/^(m|male|boy|b|बालक|लड़का|पुरुष)$/.test(g)) return 'M'; if (/^(f|female|girl|g|बालिका|लड़की|महिला)$/.test(g)) return 'F'; if (/^(t|o|other|third|अन्य)$/.test(g)) return 'T'; return ''; }
function normDate(v) {
  v = String(v || '').trim(); if (!v) return '';
  var m = v.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/);
  if (m) { var y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + pad(+m[2]) + '-' + pad(+m[1]); }
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  return '';
}
function importStudents(sec, file) {
  var isCsv = /\.csv$/i.test(file.name);
  var read = isCsv ? file.text().then(parseCSV) : loadXLSX().then(function (X) { return file.arrayBuffer().then(function (buf) { var wb = X.read(buf, { type: 'array' }); return X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' }); }); });
  read.then(function (rows) {
    if (rows.length < 2) return alertBox(L('फ़ाइल खाली है', 'File is empty'), '');
    var body = rows.slice(1), ok = [], bad = [], warn = [], seen = {};
    activeStudents(sec).forEach(function (s) { seen[String(s.roll).toLowerCase()] = 1; });
    body.forEach(function (r, i) {
      var d = { roll: String(r[0] || '').trim(), name: String(r[1] || '').trim(), gender: normGender(r[2]), parent: String(r[3] || '').trim(), pen: String(r[4] || '').trim(), cat: CATS.indexOf(String(r[5] || '').trim().toUpperCase()) >= 0 ? String(r[5]).trim().toUpperCase() : (String(r[5] || '').trim() ? 'Other' : ''), cwsn: /^y|हाँ/i.test(String(r[6] || '')) ? 'Yes' : (String(r[6] || '').trim() ? 'No' : ''), dob: normDate(r[7]), mobile: String(r[8] || '').replace(/\D/g, '').slice(-10) };
      var e = !d.roll ? 'Roll' : !d.name ? L('नाम', 'Name') : !d.gender ? L('लिंग', 'Gender') : !d.parent ? L('पिता/माता', 'Parent') : mobileError(d.mobile, false) ? mobileError(d.mobile, false) : seen[d.roll.toLowerCase()] ? L('रोल दोहराव', 'Duplicate roll') : '';
      if (e) bad.push(L('पंक्ति ', 'Row ') + (i + 2) + ': ' + e); else { seen[d.roll.toLowerCase()] = 1; ok.push(d); var aw = ageWarning(d.dob, sec.cls); if (aw) warn.push(L('पंक्ति ', 'Row ') + (i + 2) + ': ' + aw); }
    });
    confirmBox(L('अपलोड की जाँच', 'Upload check'), '<p>' + L('सही पंक्तियाँ: ', 'Valid rows: ') + '<b>' + ok.length + '</b> · ' + L('गलत: ', 'Errors: ') + '<b>' + bad.length + '</b></p>' + (bad.length ? '<div class="alert err small">' + bad.slice(0, 15).map(esc).join('<br>') + (bad.length > 15 ? '<br>…' : '') + '</div>' : '') + (warn.length ? '<div class="alert small">⚠ ' + L('उम्र चेतावनी (फिर भी जुड़ेंगे):', 'Age warnings (will still be added):') + '<br>' + warn.slice(0, 10).map(esc).join('<br>') + '</div>' : '') + '<p class="small muted">' + L('सिर्फ़ सही पंक्तियाँ जोड़ी जाएँगी।', 'Only valid rows will be added.') + '</p>', L(ok.length + ' छात्र जोड़ें', 'Add ' + ok.length + ' students'), 'teal').then(function (go) {
      if (!go || !ok.length) return;
      var recs = [];
      ok.reduce(function (p, d) { return p.then(function () { return nextStudentId().then(function (id) { recs.push(Object.assign({ id: id, joined: today(), created: Date.now(), addedBy: S.user.uid, udise: S.profile.udise, secId: sec.id, jr: sec.jr, jrName: sec.jrName, cls: sec.cls, sec: sec.sec, active: true, updated: Date.now() }, d)); }); }); }, Promise.resolve())
        .then(function () { S.students = S.students.concat(recs); return DB.putMany('students', recs); })
        .then(function () { return saveMasters('students', recs); })
        .then(function () { toast(recs.length + L(' छात्र जोड़े गए ✓', ' students added ✓')); setupStudents(); });
    });
  }).catch(function () { alertBox(L('फ़ाइल नहीं पढ़ी जा सकी', 'Could not read file'), '<p>' + L('CSV या .xlsx फ़ाइल चुनें। Excel फ़ाइल के लिए इंटरनेट चाहिए।', 'Choose a CSV or .xlsx file. Excel files need internet.') + '</p>'); });
}

function promoteModal(sec) {
  if (!needOnline()) return;
  var others = mySections().filter(function (s) { return s.id !== sec.id; });
  var list = activeStudents(sec);
  modal('<h2>' + L('कक्षा प्रमोट करें', 'Promote class') + '</h2><p class="small">' + L('चुने हुए छात्र नए सेक्शन में चले जाएँगे। उनकी KP Student ID वही रहेगी और पिछला रिकॉर्ड सुरक्षित रहेगा।', 'Selected students move to the new section. Their KP Student ID stays the same and past records are kept.') + '</p>' +
    '<label>' + L('से', 'From') + '</label><input disabled value="' + esc(secLabel(sec)) + '">' +
    '<label>' + L('नया सेक्शन', 'To section') + '</label>' + (others.length ? '<select id="pTo">' + others.map(function (s) { return opt(s.id, secLabel(s)); }).join('') + '</select>' : '<div class="alert">' + L('पहले नया सेक्शन (जैसे कक्षा ' + (Number(sec.cls) + 1) + ') जोड़ें', 'First add the new section (e.g. Class ' + (Number(sec.cls) + 1) + ')') + '</div>') +
    '<label class="tick"><input type="checkbox" id="pAll" checked> ' + L('सभी छात्र', 'All students') + ' (' + list.length + ')</label><div id="pList" class="small">' + list.map(function (s) { return '<label class="tick"><input type="checkbox" class="pS" value="' + s.id + '" checked> ' + esc(s.roll + ' · ' + s.name) + '</label>'; }).join('') + '</div>' +
    '<div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button>' + (others.length ? '<button class="btn" id="mOk">' + L('प्रमोट करें', 'Promote') + '</button>' : '') + '</div>', function (b) {
    $('#mNo', b).onclick = closeModal;
    $('#pAll', b).onchange = function () { var c = this.checked; $$('.pS', b).forEach(function (x) { x.checked = c; }); };
    var okb = $('#mOk', b); if (!okb) return;
    okb.onclick = function () {
      var to = findSec($('#pTo', b).value), ids = $$('.pS', b).filter(function (x) { return x.checked; }).map(function (x) { return x.value; });
      if (!ids.length) return toast(L('छात्र चुनें', 'Select students'));
      var recs = S.students.filter(function (s) { return ids.indexOf(s.id) >= 0; });
      recs.forEach(function (s) { s.prevSecs = (s.prevSecs || []).concat([s.secId]); s.secTo = s.secTo || {}; s.secTo[s.secId] = addDays(today(), -1); s.secId = to.id; s.jr = to.jr; s.jrName = to.jrName; s.cls = to.cls; s.sec = to.sec; s.updated = Date.now(); });
      DB.putMany('students', recs).then(function () { return saveMasters('students', recs); }).then(function () { closeModal(); toast(recs.length + L(' छात्र प्रमोट हुए ✓', ' students promoted ✓')); _stuSec = to.id; setupStudents(); });
    };
  });
}

/* ---------- Step 4: equipment ---------- */
var LAB_REASONS = [['Not sanctioned', 'लैब स्वीकृत नहीं|Lab not sanctioned'], ['Equipment not received', 'उपकरण नहीं मिले|Equipment not received'], ['No room', 'कमरा उपलब्ध नहीं|No room available'], ['Under construction', 'लैब निर्माणाधीन|Lab under construction'], ['Other', 'अन्य (लिखें)|Other (write)']];
function labFor(code) { return S.labs.filter(function (l) { return l.jr === code && l.udise === (S.profile && S.profile.udise); })[0]; }
function hasLab(code) { var l = labFor(code); return !l || l.lab !== 'no'; }
function setupEquipment() {
  var codes = rolesInUse();
  render('<div class="card">' + stepHeader(4).replace('<h1>', '<h1 style="margin-top:0">') +
    '<p class="small muted">' + L('हर जॉब रोल के लिए पहले बताएँ कि VE लैब है या नहीं। लैब हो तो हर उपकरण की स्थिति चुनें।', 'For each job role first say whether there is a VE lab. If yes, mark each item.') + '</p>' +
    codes.map(function (code) {
      var r = role(code), items = equipmentFor(code), lb = labFor(code) || {};
      var h = '<h2 style="margin-top:14px">' + esc(r ? r.name : code) + '</h2>' +
        '<label>' + L('क्या इस जॉब रोल की VE लैब है?', 'Is there a VE lab for this job role?') + ' <span class="req">*</span></label><div class="seg" data-lab="' + code + '"><button data-v="yes" class="' + (lb.lab === 'yes' ? 'on' : '') + '">' + L('हाँ', 'Yes') + '</button><button data-v="no" class="' + (lb.lab === 'no' ? 'on' : '') + '">' + L('नहीं', 'No') + '</button></div>';
      if (lb.lab === 'no') {
        h += '<label>' + L('कारण', 'Reason') + ' <span class="req">*</span></label><select data-labr="' + code + '"><option value="">— ' + L('चुनें', 'Select') + ' —</option>' + listPairs('lab_reasons', lb.reason).map(function (x) { return opt(x[0], LL(x[1]), lb.reason); }).join('') + '</select>' +
          (lb.reason === 'Other' ? '<input data-labo="' + code + '" maxlength="100" placeholder="' + L('कारण लिखें', 'Write reason') + '" value="' + esc(lb.reasonOther || '') + '" style="margin-top:6px">' : '') +
          '<label>' + L('टिप्पणी', 'Remarks') + '</label><textarea data-labm="' + code + '" maxlength="200">' + esc(lb.remarks || '') + '</textarea>';
      } else if (lb.lab === 'yes') {
        h += '<label>' + L('टिप्पणी (वैकल्पिक)', 'Remarks (optional)') + '</label><input data-labm="' + code + '" maxlength="200" value="' + esc(lb.remarks || '') + '">' +
          (items.length ? '' : '<div class="alert small">' + L('पाठ्यक्रम में उपकरण सूची नहीं है – ज़रूरत हो तो नीचे से जोड़ें।', 'No equipment list in curriculum – add items below if needed.') + '</div>') +
          '<div class="row wrap" style="margin:8px 0 6px"><button class="btn ghost sm" data-all="' + code + '">' + L('सभी उपलब्ध', 'Mark all available') + '</button><button class="btn ghost sm" data-addeq="' + code + '">+ ' + L('उपकरण जोड़ें', 'Add item') + '</button></div>' +
          items.map(function (e) {
            return '<div class="lo-row"><div class="small">' + esc(e.item) + '</div><div class="seg" style="margin-top:4px" data-eq="' + code + '" data-item="' + esc(e.item) + '">' + EQ_STATUS.map(function (st) { return '<button class="' + (e.status === st[0] ? 'on' : '') + '" data-st="' + st[0] + '">' + LL(st[1]) + '</button>'; }).join('') + '</div></div>';
          }).join('');
      }
      return h;
    }).join('') + stepButtons(4, stepDone(4)) + '</div>');
  var changed = {}, labChanged = {};
  function labRec(code) {
    var l = labFor(code);
    if (!l) { l = { id: S.profile.udise + '|' + code, udise: S.profile.udise, jr: code, jrName: (role(code) || {}).name }; S.labs.push(l); }
    labChanged[l.id] = l; l.updated = Date.now(); return l;
  }
  $$('[data-lab] button').forEach(function (b) { b.onclick = function () { var l = labRec(b.parentNode.dataset.lab); l.lab = b.dataset.v; if (l.lab === 'yes') { l.reason = ''; l.reasonOther = ''; } persist(true); }; });
  $$('[data-labr]').forEach(function (sl) { sl.onchange = function () { var l = labRec(sl.dataset.labr); l.reason = sl.value; persist(true); }; });
  $$('[data-labo]').forEach(function (i) { i.oninput = function () { var l = labRec(i.dataset.labo); l.reasonOther = i.value.trim(); persist(); }; });
  $$('[data-labm]').forEach(function (i) { i.oninput = function () { var l = labRec(i.dataset.labm); l.remarks = i.value.trim(); persist(); }; });
  function setStatus(code, item, st) {
    var rec = S.equipment.filter(function (e) { return e.jr === code && e.item === item; })[0];
    if (!rec) { rec = { id: S.profile.udise + '|' + code + '|' + item, jr: code, jrName: (role(code) || {}).name, item: item }; S.equipment.push(rec); }
    rec.status = st; rec.udise = S.profile.udise; rec.updated = Date.now(); changed[rec.id] = rec;
  }
  $$('[data-eq] button').forEach(function (b) {
    b.onclick = function () { var seg = b.parentNode; $$('button', seg).forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); setStatus(seg.dataset.eq, seg.dataset.item, b.dataset.st); persist(); };
  });
  $$('[data-all]').forEach(function (b) { b.onclick = function () { equipmentFor(b.dataset.all).forEach(function (e) { if (!e.status) setStatus(b.dataset.all, e.item, 'available'); }); persist(true); }; });
  $$('[data-addeq]').forEach(function (b) {
    b.onclick = function () {
      modal('<h2>' + L('उपकरण जोड़ें', 'Add item') + '</h2><input id="eqName" maxlength="80"><div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="mOk">' + L('जोड़ें', 'Add') + '</button></div>', function (m) {
        $('#mNo', m).onclick = closeModal;
        $('#mOk', m).onclick = function () { var n = $('#eqName', m).value.trim(); if (!n) return; var rec = { id: S.profile.udise + '|' + b.dataset.addeq + '|' + n, jr: b.dataset.addeq, jrName: (role(b.dataset.addeq) || {}).name, item: n, custom: true, status: 'available', udise: S.profile.udise, updated: Date.now() }; S.equipment.push(rec); changed[rec.id] = rec; closeModal(); persist(true); };
      });
    };
  });
  var tmr;
  function write() {
    var rows = Object.keys(changed).map(function (k) { return changed[k]; }), labs = Object.keys(labChanged).map(function (k) { return labChanged[k]; });
    changed = {}; labChanged = {};
    var p = Promise.resolve();
    if (labs.length) p = p.then(function () { return DB.putMany('labs', labs); }).then(function () { return saveMasters('lab', labs); });
    if (rows.length) p = p.then(function () { return DB.putMany('equipment', rows); }).then(function () { return saveMasters('equipment', rows); });
    return p;
  }
  function persist(rerender) {
    clearTimeout(tmr);
    if (rerender) write().then(setupEquipment); else { tmr = setTimeout(write, 1200); var nx = $('#stNext'); if (nx) nx.disabled = !stepDone(4); }
  }
  bindStepNav(4, function () {
    clearTimeout(tmr);
    if (!stepDone(4)) { toast(L('हर जॉब रोल के लिए लैब का उत्तर, और लैब हो तो हर उपकरण की स्थिति; न हो तो कारण चुनें', 'For each job role answer the lab question, then mark every item (or give the reason if no lab)')); return false; }
    return write().then(function () { return true; });
  });
  var bk = $('#stBack'); if (bk && S.profile && S.profile.setupDone) { var ob = bk.onclick; bk.onclick = function () { clearTimeout(tmr); write().then(function () { ob(); }); }; }
}

/* ---------- Step 5: confirm ---------- */
function setupConfirm() {
  var secs = mySections();
  render('<div class="card">' + stepHeader(5).replace('<h1>', '<h1 style="margin-top:0">') +
    '<div class="alert ok"><b>' + esc(S.profile.school) + '</b><br>UDISE ' + esc(S.profile.udise) + ' · ' + esc(S.profile.district) + '</div>' +
    secs.map(function (s) { return '<div class="list-item" style="cursor:default"><div class="grow"><b>' + esc(secLabel(s)) + '</b><div class="small muted">' + activeStudents(s).length + L(' छात्र · ', ' students · ') + losOf(s).length + ' LOs</div></div><span>✓</span></div>'; }).join('') +
    '<p class="small">' + L('पुष्टि करने के बाद दैनिक सत्र, Check-in और अन्य फॉर्म खुल जाएँगे। मास्टर डेटा बाद में "मास्टर्स" से बदला जा सकता है (इंटरनेट आवश्यक)।', 'After confirming, daily session, check-in and other forms will open. Master data can be changed later from "Masters" (internet needed).') + '</p>' +
    '<div class="btns"><button class="btn ghost" id="stBack">' + L('पिछला', 'Back') + '</button><button class="btn teal" id="stDone">✓ ' + L('सेटअप पूर्ण करें', 'Finish setup') + '</button></div></div>');
  $('#stBack').onclick = function () { route('#setup/4'); };
  $('#stDone').onclick = function () {
    if (!needOnline()) return;
    S.profile.setupDone = true; S.profile.setupAt = S.profile.setupAt || Date.now(); S.profile.updated = Date.now();
    kvSet('profile', S.profile).then(function () { return saveMasters('profile', [S.profile]); }).then(function () { toast(L('सेटअप पूर्ण ✓', 'Setup complete ✓')); route('#new'); });
  };
}
