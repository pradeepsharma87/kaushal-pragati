/* Kaushal Pragati v1.9 – B1 field verification page (VC / DIOS / VTP / state officers).
 * Works offline after the plan is downloaded: visits are kept on the phone and sent when there is internet.
 * BLIND ENTRY: the officer never sees the VT's own figures here – the comparison is done on the server and shown on the dashboard. */
'use strict';
var CFG = window.KP_CONFIG;
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function opt(v, l, sel) { return '<option value="' + esc(v) + '"' + (String(sel) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>'; }
function toast(m, ms) { var t = $('#toast'); t.textContent = m; t.classList.remove('hidden'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.add('hidden'); }, ms || 3000); }
function modal(h, mount) { $('#modalBox').innerHTML = h; $('#modal').classList.remove('hidden'); if (mount) mount($('#modalBox')); }
function closeModal() { $('#modal').classList.add('hidden'); }
function render(h) { $('#main').innerHTML = h; window.scrollTo(0, 0); }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function ls(k, v) { if (v === undefined) { try { return JSON.parse(localStorage.getItem('kpv_' + k) || 'null'); } catch (e) { return null; } } localStorage.setItem('kpv_' + k, JSON.stringify(v)); }
var V = { user: null, token: null, plan: ls('plan'), queue: ls('queue') || [] };
var ERR = { wrong: 'यूज़र आईडी या पासवर्ड गलत', inactive: 'खाता निष्क्रिय', dormant: 'खाता लंबे समय से उपयोग नहीं हुआ – Super Admin से सक्रिय करवाएँ', locked: 'बहुत बार गलत पासवर्ड – कुछ मिनट बाद', auth: 'सत्र समाप्त – दोबारा लॉगिन करें', forbidden: 'यह सेक्शन आपके दायरे में नहीं', weak: 'पासवर्ड कमज़ोर (8+ अक्षर, अक्षर व अंक)' };
function fail(r) { toast((r && (ERR[r.error] || r.message || r.error)) || 'नेटवर्क त्रुटि', 4500); }
function api(action, body) {
  var p = Object.assign({ action: action }, body || {}); if (V.token) { p.auid = V.user.uid; p.atoken = V.token; }
  return fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) }).then(function (r) { return r.json(); }).then(function (j) { if (j && j.error === 'auth') { logout(); } return j; });
}
function net() { $('#netChip').textContent = navigator.onLine ? '● online' : '○ offline'; $('#netChip').style.color = navigator.onLine ? '#bff5d0' : '#ffd2d2'; }
window.addEventListener('online', function () { net(); sendQueue(); }); window.addEventListener('offline', net);

/* ---------- login ---------- */
function viewLogin(msg) {
  render('<div class="card" style="max-width:380px;margin:30px auto"><h2>🔎 ज़मीनी सत्यापन</h2><p class="small muted">VC / DIOS / VTP / राज्य अधिकारी – डैशबोर्ड वाली ID से लॉगिन करें।</p>' + (msg ? '<div class="alert">' + esc(msg) + '</div>' : '') +
    '<label>User ID</label><input id="lU" autocomplete="username"><label>पासवर्ड</label><input id="lP" type="password" autocomplete="current-password"><button class="btn block" id="lGo" style="margin-top:12px">लॉगिन</button></div>');
  $('#lGo').onclick = function () {
    var b = this; b.disabled = true;
    api('adminLogin', { uid: $('#lU').value.trim(), pw: $('#lP').value, app: 'verify' }).then(function (r) {
      b.disabled = false; if (!r.ok) return fail(r);
      V.user = r.user; V.token = r.token;
      var fin = function () { sessionStorage.setItem('kpv_s', JSON.stringify({ user: V.user, token: V.token })); ls('who', V.user); loadPlan(); };
      if (!r.mustChange) return fin();
      var pw0 = $('#lP').value;
      modal('<h2>🔑 नया पासवर्ड बनाएँ</h2><label>नया पासवर्ड (8+ अक्षर, अक्षर व अंक)</label><input id="n1" type="password"><label>दोबारा</label><input id="n2" type="password"><div class="btns"><button class="btn" id="nOk">सहेजें</button></div>', function (bx) {
        $('#nOk', bx).onclick = function () { var n = $('#n1', bx).value; if (n !== $('#n2', bx).value) return toast('मेल नहीं खाते'); if (n.length < 8 || !/\d/.test(n) || !/[A-Za-z]/.test(n)) return toast(ERR.weak); api('adminChangePassword', { oldPw: pw0, newPw: n }).then(function (x) { if (!x.ok) return fail(x); closeModal(); fin(); }); };
      });
    }).catch(function () { b.disabled = false; toast('इंटरनेट नहीं – पहली बार लॉगिन के लिए इंटरनेट चाहिए'); });
  };
}
function logout() { sessionStorage.removeItem('kpv_s'); if (!V.queue.length) { localStorage.removeItem('kpv_plan'); localStorage.removeItem('kpv_who'); V.plan = null; } V.user = null; V.token = null; viewLogin(); }

/* ---------- plan (downloaded once, used offline) ---------- */
function loadPlan() {
  if (!navigator.onLine) { if (V.plan) return home(); return render('<div class="alert">इंटरनेट नहीं है और योजना अभी फ़ोन में नहीं है।</div>'); }
  render('<div class="splash">योजना ला रहे हैं…</div>');
  api('verPlan').then(function (r) { if (!r.ok) { fail(r); if (V.plan) return home(); return; } r.at = Date.now(); V.plan = r; ls('plan', r); home(); }).catch(function () { if (V.plan) home(); });
}
function secOf(id) { return (V.plan.sections || []).filter(function (s) { return s.id === id; })[0]; }
function home() {
  var P = V.plan, sv = {}; P.sections.forEach(function (s) { (sv[s.vt] = sv[s.vt] || []).push(s); });
  var q = V.queue;
  render('<div class="card"><div class="row between"><b>नमस्ते, ' + esc(V.user.name) + '</b><button class="btn ghost sm" id="hRef">↻ योजना</button></div><p class="tiny muted">योजना: ' + new Date(P.at).toLocaleString('en-IN') + ' · ' + P.sections.length + ' सेक्शन आपके दायरे में</p></div>' +
    (q.length ? '<div class="alert">📤 ' + q.length + ' दौरे भेजने बाकी <button class="btn sm" id="hSend">अभी भेजें</button></div>' : '') +
    '<div class="card"><h2 style="margin-top:0">🎯 इस महीने सुझाए गए VT</h2><p class="tiny muted">बेतरतीब चुने गए; जिन पर डेटा-गुणवत्ता फ़्लैग ज़्यादा हैं उनकी संभावना ज़्यादा। आप कोई भी स्कूल चुन सकते हैं।</p>' +
    (P.suggest.length ? P.suggest.map(function (x) { var s = (sv[x[0]] || [])[0] || {}; return '<div class="done-row"><span><b>' + esc(x[0] + ' ' + (s.vtName || '')) + '</b><br><span class="tiny">' + esc((s.school || '') + ' · ' + (s.district || '')) + '</span></span><button class="btn sm" data-go="' + esc(x[0]) + '">दौरा शुरू</button></div>'; }).join('') : '<p class="small muted">इस महीने सब VT हो चुके ✓</p>') + '</div>' +
    '<div class="card"><h2 style="margin-top:0">+ कोई भी स्कूल</h2><select id="hVt"><option value="">— VT / स्कूल चुनें —</option>' + Object.keys(sv).sort().map(function (v) { var s = sv[v][0]; return opt(v, v + ' – ' + (s.vtName || '') + ' · ' + s.school + ' (' + s.district + ')'); }).join('') + '</select><button class="btn block" id="hGo" style="margin-top:8px">दौरा शुरू करें</button></div>' +
    '<div class="card"><h2 style="margin-top:0">इस महीने के मेरे दौरे</h2>' + ((P.mine || []).concat(q.map(function (x) { return [x.id, x.secId, x.date, '📤']; })).map(function (m) { var s = secOf(m[1]) || {}; return '<div class="done-row"><span>' + esc(m[2]) + ' · ' + esc((s.school || '') + ' · ' + (s.jrName || '') + ' ' + (s.cls || '') + '-' + (s.sec || '')) + '</span><span>' + (m[3] === '📤' ? '📤 बाकी' : '✓') + '</span></div>'; }).join('') || '<p class="small muted">—</p>') + '</div>');
  $('#hRef').onclick = loadPlan; var hs = $('#hSend'); if (hs) hs.onclick = sendQueue;
  $$('[data-go]').forEach(function (b) { b.onclick = function () { pickSection(b.dataset.go); }; });
  $('#hGo').onclick = function () { var v = $('#hVt').value; if (!v) return toast('VT चुनें'); pickSection(v); };
}
function pickSection(vt) {
  var list = V.plan.sections.filter(function (s) { return s.vt === vt; });
  if (list.length === 1) return visitForm(list[0]);
  modal('<h2>कौन-सा सेक्शन अभी चल रहा है?</h2>' + list.map(function (s) { return '<button class="btn ghost block" style="margin:6px 0" data-sec="' + s.id + '">' + esc(s.jrName + ' · ' + s.cls + '-' + s.sec) + '</button>'; }).join(''), function (b) { $$('[data-sec]', b).forEach(function (x) { x.onclick = function () { closeModal(); visitForm(secOf(x.dataset.sec)); }; }); });
}

/* ---------- visit form (blind) ---------- */
function compress(file) {
  return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { var im = new Image(); im.onload = function () { var s = Math.min(1, 1100 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; var x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, c.height - 22, c.width, 22); x.fillStyle = '#fff'; x.font = '13px sans-serif'; x.fillText(new Date().toLocaleString('en-IN') + ' · ' + V.user.uid, 6, c.height - 7); res(c.toDataURL('image/jpeg', 0.6)); }; im.src = fr.result; }; fr.readAsDataURL(file); });
}
function gps() { return new Promise(function (res) { if (!navigator.geolocation) return res({ error: 'none' }); navigator.geolocation.getCurrentPosition(function (p) { res({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy) }); }, function (e) { res({ error: e.message || 'denied' }); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }); }); }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function visitForm(sec) {
  var los = V.plan.los[sec.id] || [], studs = V.plan.students[sec.id] || [];
  var v = { id: 'VER-' + V.user.uid + '-' + Date.now().toString(36), secId: sec.id, date: today(), time: new Date().toTimeString().slice(0, 5), students: [] };
  function seg(id, opts, cur) { return '<div class="seg" id="' + id + '">' + opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
  function draw() {
    render('<h1 style="font-size:1.2rem">🔎 सत्यापन</h1><div class="card"><p class="small"><b>' + esc(sec.school) + '</b> (' + esc(sec.udise) + ')<br>' + esc(sec.jrName + ' · कक्षा ' + sec.cls + '-' + sec.sec) + ' · VT ' + esc(sec.vt + ' ' + (sec.vtName || '')) + '</p>' +
      '<p class="tiny muted">आप जो देखें वही भरें – यहाँ VT की एंट्री नहीं दिखाई जाती। मिलान डैशबोर्ड के "सत्यापन" पेज पर दिखेगा।</p>' +
      '<label>① फ़ोटो (कक्षा / लैब) – लोकेशन के साथ <span class="req">*</span></label><input type="file" id="vPh" accept="image/*" capture="environment"><div id="vPv">' + (v.photo ? '<img class="photo-prev" src="' + v.photo + '">' : '') + '</div><div class="small" id="vGeo">' + (v.geo && v.geo.lat ? '📍 लोकेशन दर्ज ✓ (±' + v.geo.acc + ' m)' : v.geo ? '<span style="color:var(--red)">📍 लोकेशन नहीं मिली – Location चालू करें</span> <button class="btn ghost sm" id="vGeoR">↻</button>' : '') + '</div>' +
      '<label>② VT स्कूल में मौजूद? <span class="req">*</span></label>' + seg('vPres', [['yes', 'हाँ'], ['no', 'नहीं']], v.vtPresent) +
      '<label>③ VE कक्षा अभी चल रही है? <span class="req">*</span></label>' + seg('vRun', [['yes', 'हाँ'], ['no', 'नहीं']], v.running) +
      (v.running === 'yes' ? '<label>④ कक्षा में छात्र (सिर गिनकर) <span class="req">*</span></label><input id="vHead" type="number" min="0" max="200" inputmode="numeric" value="' + esc(v.head === undefined ? '' : v.head) + '">' +
        '<label>⑤ अभी कौन-सा LO पढ़ाया जा रहा है?</label><select id="vLo"><option value="">— पता नहीं / इनमें से कोई नहीं —</option>' + los.map(function (l) { return opt(l[0], l[1], v.lo); }).join('') + '</select>' : '') +
      '<label>⑥ VE लैब / उपकरण</label>' + seg('vLab', [['ok', 'चालू'], ['partial', 'आंशिक'], ['not', 'बंद / खराब'], ['none', 'लैब नहीं']], v.lab) +
      '<label>⑦ रजिस्टर में पिछले कार्य-दिवस की उपस्थिति (वैकल्पिक)</label><input id="vReg" type="number" min="0" max="200" inputmode="numeric" value="' + esc(v.register === undefined ? '' : v.register) + '">' +
      '<label>⑧ 3 छात्रों से 1-1 सवाल</label>' + (v.students.length ? v.students.map(function (q, i) { return '<div class="q"><b>' + esc(q.roll + ' · ' + q.name) + '</b><div class="small">' + (q.topic ? 'पूछें: <i>' + esc(q.topic) + '</i> <span class="tiny muted">(' + esc(q.loLabel) + ')</span>' : 'पढ़ाए गए किसी विषय पर एक सवाल पूछें') + '</div>' + seg('vq' + i, [['right', 'सही'], ['part', 'आंशिक'], ['wrong', 'नहीं'], ['absent', 'अनुपस्थित']], q.r) + '</div>'; }).join('') : '<button class="btn ghost block" id="vPick">🎲 3 छात्र बेतरतीब चुनें</button>') +
      '<label>टिप्पणी</label><textarea id="vRem" maxlength="300">' + esc(v.remarks || '') + '</textarea>' +
      '<div class="btns"><button class="btn ghost" id="vBack">← वापस</button><button class="btn teal" id="vGo">सबमिट</button></div></div>');
    function bindSeg(id, key, redraw) { $$('#' + id + ' button').forEach(function (b) { b.onclick = function () { collect(); v[key] = b.dataset.v; if (redraw) draw(); else $$('#' + id + ' button').forEach(function (x) { x.classList.toggle('on', x === b); }); }; }); }
    bindSeg('vPres', 'vtPresent'); bindSeg('vRun', 'running', true); bindSeg('vLab', 'lab');
    v.students.forEach(function (q, i) { $$('#vq' + i + ' button').forEach(function (b) { b.onclick = function () { q.r = b.dataset.v; $$('#vq' + i + ' button').forEach(function (x) { x.classList.toggle('on', x === b); }); }; }); });
    var pk = $('#vPick'); if (pk) pk.onclick = function () {
      collect(); var topics = []; los.forEach(function (l) { (l[2] || []).forEach(function (t) { topics.push([t, l[1]]); }); });
      v.students = shuffle(studs).slice(0, 3).map(function (s) { var t = topics.length ? topics[Math.floor(Math.random() * topics.length)] : null; return { id: s[0], roll: s[1], name: s[2], topic: t ? t[0] : '', loLabel: t ? t[1].slice(0, 60) : '', r: '' }; });
      draw();
    };
    $('#vPh').onchange = function () { var f = this.files[0]; if (!f) return; collect(); compress(f).then(function (d) { v.photo = d; $('#vPv').innerHTML = '<img class="photo-prev" src="' + d + '">'; $('#vGeo').textContent = '📍 लोकेशन ली जा रही है…'; return gps(); }).then(function (g) { v.geo = g; draw(); }); };
    var gr = $('#vGeoR'); if (gr) gr.onclick = function () { collect(); gps().then(function (g) { v.geo = g; draw(); }); };
    $('#vBack').onclick = function () { if (confirm('यह दौरा छोड़ दें?')) home(); };
    $('#vGo').onclick = function () {
      collect(); var e = [];
      if (!v.photo) e.push('फ़ोटो लें'); if (!(v.geo && v.geo.lat)) e.push('लोकेशन ज़रूरी – Location चालू करके ↻ दबाएँ');
      if (!v.vtPresent) e.push('VT मौजूद है या नहीं चुनें'); if (!v.running) e.push('कक्षा चल रही है या नहीं चुनें');
      if (v.running === 'yes' && !(v.head >= 0)) e.push('छात्रों की गिनती भरें');
      if (v.students.some(function (q) { return !q.r; })) e.push('तीनों छात्रों का नतीजा चुनें');
      if (e.length) return toast(e[0], 4000);
      if (!v.students.length && !confirm('छात्रों से सवाल नहीं पूछे – फिर भी सबमिट करें?')) return;
      var lo = los.filter(function (l) { return l[0] === v.lo; })[0]; v.loLabel = lo ? lo[1] : '';
      v.students = v.students.map(function (q) { return { id: q.id, r: q.r, topic: q.topic }; });   // only KP ID + result go to the server
      V.queue.push(v); ls('queue', V.queue); toast('सहेजा ✓ – इंटरनेट मिलते ही भेजा जाएगा'); sendQueue(); home();
    };
  }
  function collect() {
    var h = $('#vHead'); if (h) v.head = h.value === '' ? undefined : Number(h.value);
    var l = $('#vLo'); if (l) v.lo = l.value;
    var rg = $('#vReg'); if (rg) v.register = rg.value === '' ? undefined : Number(rg.value);
    var rm = $('#vRem'); if (rm) v.remarks = rm.value.trim();
  }
  draw();
}
function sendQueue() {
  if (!navigator.onLine || !V.token || !V.queue.length || V._sending) return;
  V._sending = true;
  var next = function () {
    if (!V.queue.length) { V._sending = false; toast('सभी दौरे भेजे गए ✓'); if (V.plan) { V.plan.mine = V.plan.mine || []; } return loadPlan(); }
    var v = V.queue[0];
    api('verSubmit', { record: v }).then(function (r) {
      if (!r.ok) { V._sending = false; return fail(r); }
      V.queue.shift(); ls('queue', V.queue); (V.plan.mine = V.plan.mine || []).push([v.id, v.secId, v.date, '']); ls('plan', V.plan); next();
    }).catch(function () { V._sending = false; });
  };
  next();
}

/* ---------- start ---------- */
(function () {
  net(); if (window.KPU) KPU.label($('#kpVer')); $('#logoutBtn').classList.remove('hidden'); $('#logoutBtn').onclick = logout;
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function () {});
  var s = null; try { s = JSON.parse(sessionStorage.getItem('kpv_s') || 'null'); } catch (e) {}
  if (s) { V.user = s.user; V.token = s.token; return loadPlan(); }
  // offline re-open: allowed with the plan already on the phone (visits are queued, sent after an online login)
  var who = ls('who');
  if (!navigator.onLine && who && V.plan) { V.user = who; return home(); }
  viewLogin();
})();
