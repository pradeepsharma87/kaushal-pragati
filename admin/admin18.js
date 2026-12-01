/* Kaushal Pragati Admin App v1.8 – E1 bulk users (Excel), E2 new academic session, E3 VTP rights, E4 curriculum versions, E5 system health */
'use strict';
TABS.splice(TABS.length - 2, 0, ['session', 'नया सत्र'], ['health', 'सिस्टम स्वास्थ्य']);
var _show = show;
show = function () {
  var ext = { session: tabSession, health: tabHealth };
  if (A.user.role === 'VTPViewer') {   // E3: VTP sees only its VTs and own password
    var keep = TABS; TABS = [['users', 'मेरे VT'], ['me', 'मेरा पासवर्ड']]; if (['users', 'me'].indexOf(A.tab) < 0) A.tab = 'users';
    _show(); TABS = keep; return;
  }
  if (ext[A.tab]) {
    render('<div class="anav">' + TABS.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (A.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="body"><p class="muted">लोड हो रहा है…</p></div>');
    $$('.anav button').forEach(function (b) { b.onclick = function () { A.tab = b.dataset.t; show(); }; });
    return ext[A.tab]();
  }
  _show();
  if (A.tab === 'cur') setTimeout(curVersionsBlock, 600);
};
var _start = start;
start = function () {
  if (A.user.role === 'VTPViewer') { $('#who').textContent = A.user.name + ' · VTP: ' + (A.user.scope || ''); $('#logoutBtn').classList.remove('hidden'); $('#logoutBtn').onclick = logout; A.tab = 'users'; return show(); }
  _start();
};
var _tu = tabUsers;
tabUsers = function () {
  A.users = null; _tu();
  var tries = 0, t = setInterval(function () {
    if (A.tab !== 'users' || ++tries > 400) return clearInterval(t);
    if (!A.users) return;
    var cards = $$('#body .card'); if (!cards.length) return;
    clearInterval(t);
    if (A.users.vtp) { cards[0].remove(); }
    var vc = cards[cards.length - 1], head = vc.querySelector('.row.between');
    if (head && !$('#uBulk')) head.insertAdjacentHTML('beforeend', '<button class="btn ghost sm" id="uBulk">⇪ Excel से कई user</button>');
    var ub = $('#uBulk'); if (ub) ub.onclick = bulkModal;
  }, 100);
};

/* ---------- E1: bulk users from Excel ---------- */
var BULK_VT = ['UserID', 'VT Name', 'Mobile', 'Password (खाली = अपने-आप)'], BULK_AD = ['UserID', 'Name', 'Mobile', 'Email', 'Role (StateViewer/DistrictViewer/VTPViewer/Verifier)', 'Scope (ज़िला या VTP का नाम)', 'Password (खाली = अपने-आप)'];
function loadX() { return window.XLSX ? Promise.resolve(window.XLSX) : new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = function () { res(window.XLSX); }; s.onerror = rej; document.head.appendChild(s); }); }
function bulkModal() {
  var vtp = A.user.role === 'VTPViewer';
  modal('<h2>⇪ Excel से कई user एक साथ</h2><ol class="small"><li>टेम्पलेट डाउनलोड करें' + (vtp ? '' : ' (दो शीट: VT_Users और Dashboard_Users)') + '।</li><li>भरकर अपलोड करें – पहले जाँच दिखेगी।</li><li>पासवर्ड खाली छोड़ें तो अपने-आप बनेगा। हर नया user पहले लॉगिन पर पासवर्ड बदलेगा।</li><li>अंत में नतीजे (पासवर्ड सहित) की फ़ाइल डाउनलोड करके user तक सुरक्षित पहुँचाएँ।</li></ol>' +
    '<div class="btns"><button class="btn ghost" id="bxT">⇩ टेम्पलेट</button><button class="btn" id="bxU">⇪ फ़ाइल चुनें</button></div><input type="file" id="bxF" accept=".xlsx,.xls" class="hidden"><div id="bxR"></div>', function (b) {
    $('#bxT', b).onclick = function () { loadX().then(function (X) { var wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([BULK_VT, ['VT_AGRA_01', 'Ram Kumar', '9876543210', '']]), 'VT_Users'); if (!vtp) X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([BULK_AD, ['dist_agra', 'DIOS Agra', '', '', 'DistrictViewer', 'AGRA', '']]), 'Dashboard_Users'); X.writeFile(wb, 'KP_users_template.xlsx'); }).catch(function () { toast('Excel लोड नहीं हुआ – इंटरनेट जाँचें'); }); };
    $('#bxU', b).onclick = function () { $('#bxF', b).click(); };
    $('#bxF', b).onchange = function () {
      var f = this.files[0]; if (!f) return;
      loadX().then(function (X) { return f.arrayBuffer().then(function (buf) { return X.read(buf, { type: 'array' }); }).then(function (wb) {
        function rows(n) { var ws = wb.Sheets[n]; if (!ws) return []; return X.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' }).slice(1).filter(function (r) { return String(r[0] || '').trim(); }); }
        var vts = rows('VT_Users').map(function (r) { return { uid: String(r[0]).trim(), name: String(r[1]).trim(), mobile: String(r[2]).trim(), password: String(r[3]).trim() }; });
        var ads = vtp ? [] : rows('Dashboard_Users').map(function (r) { return { uid: String(r[0]).trim(), name: String(r[1]).trim(), mobile: String(r[2]).trim(), email: String(r[3]).trim(), role: String(r[4]).trim(), scope: String(r[5]).trim(), password: String(r[6]).trim() }; });
        $('#bxR', b).innerHTML = '<div class="alert">VT: <b>' + vts.length + '</b> · डैशबोर्ड user: <b>' + ads.length + '</b></div><div class="btns"><button class="btn teal" id="bxGo">बनाएँ</button></div>';
        $('#bxGo', b).onclick = function () {
          this.disabled = true;
          api('adminBulkUsers', { vts: vts, admins: ads }).then(function (r) {
            if (!r.ok) return fail(r);
            var ok = r.results.filter(function (x) { return x.ok; }), bad = r.results.filter(function (x) { return !x.ok; });
            $('#bxR', b).innerHTML = '<div class="alert">बने: <b>' + ok.length + '</b> · छोड़े/गलत: <b>' + bad.length + '</b></div>' + (bad.length ? '<div class="small">' + bad.map(function (x) { return esc(x.uid + ': ' + x.msg); }).join('<br>') + '</div>' : '') + '<div class="btns"><button class="btn" id="bxDl">⇩ नतीजे (पासवर्ड सहित)</button></div>';
            $('#bxDl', b).onclick = function () { var X2 = window.XLSX, wb2 = X2.utils.book_new(); X2.utils.book_append_sheet(wb2, X2.utils.aoa_to_sheet([['प्रकार', 'UserID', 'नाम', 'पासवर्ड (पहले लॉगिन पर बदलना होगा)', 'स्थिति']].concat(r.results.map(function (x) { return [x.kind, x.uid, x.name || '', x.password || '', x.ok ? 'बना' : x.msg]; }))), 'Results'); X2.writeFile(wb2, 'KP_users_created_' + new Date().toISOString().slice(0, 10) + '.xlsx'); };
          });
        };
      }); }).catch(function (e) { toast('फ़ाइल नहीं पढ़ी जा सकी: ' + e.message); });
      this.value = '';
    };
  });
}

/* ---------- E2: new academic session wizard ---------- */
function tabSession() {
  api('adminSessionInfo').then(function (r) {
    if (!r.ok) return fail(r);
    body('<div class="card"><h2>नया शैक्षिक सत्र – 4 कदम</h2><p class="small muted">यह क्रम हर साल मार्च–अप्रैल में एक बार।</p>' +
      '<h3>① पिछले सत्र का संग्रह (Archive)</h3><p class="small">पूरे "KP Pilot Data" की एक प्रति अलग फ़ोल्डर में (रोज़ के backup की तरह मिटेगी नहीं)।</p><div class="row"><input id="sLbl" placeholder="जैसे 2026-27" style="max-width:200px"><button class="btn" id="sArc">संग्रह बनाएँ</button></div>' +
      (r.archives.length ? '<ul class="small">' + r.archives.slice(0, 6).map(function (x) { return '<li><a target="_blank" rel="noopener" href="' + esc(x[1]) + '">' + esc(x[0]) + '</a></li>'; }).join('') + '</ul>' : '<p class="tiny muted">अभी कोई संग्रह नहीं</p>') +
      '<h3>② नए सत्र की तिथियाँ (डिफ़ॉल्ट)</h3><div class="row wrap"><label class="grow">आरंभ (MM-DD)<input id="sTs" value="' + esc(r.termStart || '04-01') + '"></label><label class="grow">समाप्ति (MM-DD)<input id="sTe" value="' + esc(r.termEnd || '02-28') + '"></label></div>' +
      '<h3>③ सभी VT को सूचना</h3><textarea id="sNote" maxlength="300" placeholder="जैसे: नया सत्र शुरू – मास्टर्स → छात्र → छात्र कार्रवाई से कक्षा 9 के छात्रों को 10 में भेजें; कक्षा 10/12 को पास-आउट करें; नई कक्षा 9 के छात्र जोड़ें।">' + esc(r.notice || '') + '</textarea><p class="tiny muted">यह हर VT के ऐप के होम पर दिखेगी; खाली करके सहेजें तो हट जाएगी।</p>' +
      '<div class="btns"><button class="btn teal" id="sSave">② व ③ सहेजें</button></div>' +
      '<h3>④ प्रगति देखें</h3><p class="small">छात्र (कक्षा · स्थिति):</p><table class="tbl small">' + Object.keys(r.students).sort().map(function (k) { return '<tr><td>' + esc(k) + '</td><td>' + r.students[k] + '</td></tr>'; }).join('') + '</table>' +
      '<p class="tiny muted">VT ऐप में "छात्र कार्रवाई" करते ही यहाँ "passout / left" और नई कक्षा की संख्या बदलती दिखेगी।</p></div>');
    $('#sArc').onclick = function () { var b = this; confirmBox('संग्रह बनाएँ?', '<p>पूरे डेटा की प्रति बनेगी (1–2 मिनट)।</p>', 'हाँ').then(function (ok) { if (!ok) return; b.disabled = true; api('adminArchive', { label: $('#sLbl').value.trim() }).then(function (x) { b.disabled = false; if (!x.ok) return fail(x); toast('संग्रह बना ✓'); tabSession(); }); }); };
    $('#sSave').onclick = function () {
      var ts = $('#sTs').value.trim(), te = $('#sTe').value.trim(); if (!/^\d{2}-\d{2}$/.test(ts) || !/^\d{2}-\d{2}$/.test(te)) return toast('तिथि MM-DD रूप में');
      api('adminSaveRules', { values: { term_start_default: ts, term_end_default: te, vt_notice: $('#sNote').value.trim() } }).then(function (x) { if (!x.ok) return fail(x); toast('सहेजा ✓ – फ़ोन अगली sync पर ले लेंगे'); });
    };
  }).catch(function (e) { toast(e.message); });
}

/* ---------- E4: curriculum versions (shown under the curriculum tab) ---------- */
function curVersionsBlock() {
  if (A.tab !== 'cur' || $('#cvBox')) return;
  var host = $('#body'); if (!host) return;
  host.insertAdjacentHTML('beforeend', '<div class="card" id="cvBox"><div class="row between"><h2 style="margin:0">🗂 पाठ्यक्रम के संस्करण</h2><button class="btn ghost sm" id="cvSave">+ अभी संस्करण सहेजें</button></div><p class="tiny muted">हर दिन पहले बदलाव से पहले पूरा पाठ्यक्रम अपने-आप सहेजा जाता है। "लागू तिथि" सिर्फ़ रिकॉर्ड के लिए है – गणना हमेशा अभी के पाठ्यक्रम से होती है।</p><div id="cvL" class="small">लोड हो रहा है…</div></div>');
  function list() {
    api('adminCurVersions').then(function (r) {
      if (!r.ok) return fail(r);
      $('#cvL').innerHTML = r.rows.length ? '<table class="tbl"><tr><th>सहेजा</th><th>किसने</th><th>टिप्पणी</th><th>लागू तिथि</th><th></th></tr>' + r.rows.slice(0, 30).map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td><td>' + esc(x[2]) + '</td><td>' + esc(x[3]) + '</td><td class="nowrap"><a class="btn ghost sm" target="_blank" rel="noopener" href="' + esc(x[4]) + '">खोलें ↗</a> <button class="btn ghost sm" data-cvr="' + esc(x[5]) + '">↺ वापस लाएँ</button></td></tr>'; }).join('') + '</table>' : 'अभी कोई संस्करण नहीं';
      $$('[data-cvr]').forEach(function (b) { b.onclick = function () { confirmBox('यह संस्करण वापस लाएँ?', '<p>अभी का पाठ्यक्रम पहले अपने-आप सहेजा जाएगा, फिर चुना संस्करण लागू होगा। सभी फ़ोन अगली sync पर नया पाठ्यक्रम लेंगे।</p>', 'हाँ, वापस लाएँ', 'red').then(function (ok) { if (ok) api('adminCurRestore', { fileId: b.dataset.cvr }).then(function (x) { if (!x.ok) return fail(x); toast('पाठ्यक्रम वापस लाया गया ✓'); list(); }); }); }; });
    });
  }
  $('#cvSave').onclick = function () {
    modal('<h2>संस्करण सहेजें</h2><label>टिप्पणी</label><input id="cvN" maxlength="150" placeholder="जैसे: PSSCIVE 2026 संशोधन से पहले"><label>लागू तिथि (वैकल्पिक, रिकॉर्ड हेतु)</label><input id="cvD" type="date"><div class="btns"><button class="btn ghost" id="cvNo">रद्द करें</button><button class="btn" id="cvOk">सहेजें</button></div>', function (b) {
      $('#cvNo', b).onclick = closeModal;
      $('#cvOk', b).onclick = function () { this.disabled = true; api('adminCurVersionSave', { note: $('#cvN', b).value.trim(), from: $('#cvD', b).value }).then(function (x) { closeModal(); if (!x.ok) return fail(x); toast('संस्करण सहेजा ✓'); list(); }); };
    });
  };
  list();
}

/* ---------- E5: system health ---------- */
function tabHealth() {
  api('adminHealth').then(function (r) {
    if (!r.ok) return fail(r);
    var cp = Math.round(r.cells / r.cellLimit * 1000) / 10, dp = r.driveLimit ? Math.round(r.driveUsed / r.driveLimit * 1000) / 10 : 0, GB = function (x) { return Math.round(x / 1073741824 * 10) / 10 + ' GB'; };
    var snapAge = r.snapAt ? Math.round((Date.now() - r.snapAt) / 60000) : null, bkAge = r.lastBackup ? Math.round((Date.now() - r.lastBackup) / 36e5) : null;
    function st(bad, warn) { return bad ? '🔴' : warn ? '🟡' : '🟢'; }
    var rows = [
      [st(cp > 80, cp > 50), 'Sheet में cell (सीमा 1 करोड़)', r.cells.toLocaleString('en-IN') + ' (' + cp + '%)', cp > 50 ? 'सत्र-संग्रह बनाकर पुराने साल का डेटा अलग करने की योजना बनाएँ' : ''],
      [st(dp > 90, dp > 70), 'Drive की जगह (फ़ोटो)', GB(r.driveUsed) + ' / ' + (r.driveLimit ? GB(r.driveLimit) : '∞') + ' (' + dp + '%)', dp > 70 ? 'जगह भरने पर sync रुक जाएगा – Shared Drive / ज़्यादा जगह लें' : ''],
      [st(snapAge === null || snapAge > 180, snapAge > 90), 'डैशबोर्ड की आख़िरी गणना', snapAge === null ? '—' : snapAge + ' मिनट पहले' + (r.lastBuild ? ' · ' + r.lastBuild[1] + ' सेकंड' : ''), r.lastBuild && Number(r.lastBuild[1]) > 240 ? 'गणना 4 मिनट से ज़्यादा – 6 मिनट की सीमा के पास' : ''],
      [st(bkAge === null || bkAge > 48, bkAge > 26), 'आख़िरी रोज़ का backup', bkAge === null ? '—' : bkAge + ' घंटे पहले', ''],
      [st(r.errN > 50, r.errN > 0), 'पिछले 7 दिन में sync त्रुटियाँ', r.errN, ''],
      [st(r.triggers.indexOf('hourlySnapshot') < 0 || r.triggers.indexOf('dailyBackup') < 0, false), 'स्वचालित काम (triggers)', r.triggers.join(', ') || '—', r.triggers.indexOf('dailyBackup') < 0 ? 'setupSheet दोबारा चलाएँ' : ''],
      [st(r.stale.length > 5, r.stale.length > 0), '7 दिन से sync न करने वाले VT', r.stale.length, ''],
      ['ℹ', 'Script किसके खाते से चल रहा है', esc(r.owner || '—') + ' · v' + esc(r.appVersion), 'यह संस्था का खाता होना चाहिए, किसी व्यक्ति का निजी नहीं']
    ];
    body('<div class="card"><h2>सिस्टम स्वास्थ्य</h2><table class="tbl"><tr><th></th><th>जाँच</th><th>स्थिति</th><th>सुझाव</th></tr>' + rows.map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td><td>' + x[2] + '</td><td class="small">' + esc(x[3]) + '</td></tr>'; }).join('') + '</table></div>' +
      '<div class="card"><h3>सबसे बड़ी शीट</h3><table class="tbl small"><tr><th>शीट</th><th>पंक्तियाँ</th><th>cell</th></tr>' + r.tabs.map(function (t) { return '<tr><td>' + esc(t[0]) + '</td><td>' + t[1] + '</td><td>' + t[2].toLocaleString('en-IN') + '</td></tr>'; }).join('') + '</table></div>' +
      (r.stale.length ? '<div class="card"><h3>7 दिन से sync न करने वाले VT</h3><table class="tbl small"><tr><th>VT</th><th>नाम</th><th>आख़िरी sync</th><th>फ़ोन पर बाकी</th></tr>' + r.stale.map(function (v) { return '<tr><td>' + esc(v[0]) + '</td><td>' + esc(v[1]) + '</td><td>' + (v[2] ? new Date(v[2]).toLocaleString('en-IN') : 'कभी नहीं') + '</td><td>' + v[3] + '</td></tr>'; }).join('') + '</table></div>' : '') +
      (r.errs.length ? '<div class="card"><h3>हाल की sync त्रुटियाँ</h3><table class="tbl small"><tr><th>समय</th><th>VT</th><th>काम</th><th>त्रुटि</th></tr>' + r.errs.map(function (e) { return '<tr>' + e.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>' : '') +
      ((r.slow || []).length ? '<div class="card"><h3>⏱ सबसे धीमे 5 काम (पिछले 7 दिन)</h3><table class="tbl small"><tr><th>समय</th><th>User</th><th>काम</th><th>सेकंड</th></tr>' + r.slow.map(function (e) { return '<tr><td>' + esc(e[0]) + '</td><td>' + esc(e[1]) + '</td><td>' + esc(e[2]) + '</td><td><b>' + esc(e[3]) + '</b></td></tr>'; }).join('') + '</table><p class="tiny muted">5 सेकंड से ज़्यादा लेने वाले हर काम का समय Sync_Log के "Seconds" कॉलम में दर्ज होता है।</p></div>' : '<div class="card small muted">⏱ पिछले 7 दिन में कोई काम 5 सेकंड से धीमा दर्ज नहीं हुआ।</div>'));
  }).catch(function (e) { toast(e.message); });
}

/* ---------- v1.9.1 S6: data of a tab is fetched once and kept (10 min); any save clears it; ↻ fetches fresh ---------- */
var MEMO = {}, MEMO_READ = { adminOverview: 1, adminMe: 1, adminUsers: 1, adminGetRules: 1, adminGetLists: 1, adminLog: 1, adminLoginLog: 1, adminHealth: 1, adminSessionInfo: 1, adminCurVersions: 1, adminCurRoles: 1, adminCurRole: 1 };
var _apiNet = api;
api = function (action, body) {
  if (MEMO_READ[action]) {
    var k = action + '|' + JSON.stringify(body || {}), m = MEMO[k];
    if (m && Date.now() - m.t < 10 * 60000) return Promise.resolve(JSON.parse(m.v));
    var seq = A.seq;
    return _apiNet(action, body).then(function (j) {
      if (j && j.ok) MEMO[k] = { t: Date.now(), v: JSON.stringify(j) };
      if (seq !== A.seq) return new Promise(function () {});   // the user already moved to another tab – don't draw this one over it
      return j;
    });
  }
  if (action !== 'adminPreviewRules') MEMO = {};   // something is being changed → read fresh next time
  return _apiNet(action, body);
};
function memoClear() { MEMO = {}; }
(function () {
  var tr = document.querySelector('#topbar .top-right'); if (!tr || document.getElementById('kpRef')) return;
  var b = document.createElement('button'); b.id = 'kpRef'; b.className = 'sync-chip'; b.title = 'सर्वर से ताज़ा डेटा'; b.textContent = '↻';
  b.onclick = function () { memoClear(); if (A.user && typeof show === 'function') { show(); toast('ताज़ा डेटा लाया जा रहा है…'); } };
  tr.insertBefore(b, document.getElementById('logoutBtn'));
})();
var _logoutA = logout; logout = function () { memoClear(); _logoutA(); };
var _showSeq = show; show = function () { A.seq = (A.seq || 0) + 1; return _showSeq.apply(this, arguments); };
