/* Kaushal Pragati Dashboard v1.8 – D1 early warning, C5 LO-hours review, D3 comment → action, D6 grouped data quality,
 * D7 VT scorecard, D8 short mobile view, A7 VT complaints, H2 survey results, G4 download control + log */
'use strict';
PAGES.splice(0, 0, ['brief', '📱', 'संक्षेप (मोबाइल)|Brief (mobile)']);
QT.shareddev = ['एक फ़ोन से कई VT|One phone, several VTs', COL.red];
QT.oddtime = ['स्कूल समय से बाहर Check-in|Check-in outside school hours', COL.slow];
var QGROUP = [
  ['सत्र व उपस्थिति|Sessions & attendance', ['dup', 'late', 'rush', 'drag', 'full', 'miss', 'ttdiff', 'nolab', 'void', 'bulkback']],
  ['फ़ोटो, लोकेशन व फ़ोन|Photos, location & phone', ['nophoto', 'gps', 'nogps', 'dupphoto', 'visitnear', 'visitnogps', 'oddtime', 'shareddev']],
  ['गतिविधि व आकलन|Activities & assessment', ['lowcov', 'untaught', 'samemk', 'retest', 'durodd', 'ojtlate', 'visitlate']],
  ['तकनीकी|Technical', ['appdiff', 'oldapp', 'nosec']]];
var QSEV = { dupphoto: 3, shareddev: 3, samemk: 3, visitnear: 3, bulkback: 2, dup: 2, gps: 2, rush: 2, lowcov: 1, untaught: 1, oddtime: 1, late: 1, nophoto: 1, miss: 1 };
function INFO_X() { return {
  risk: [L('जोखिम सूची (समय पर पूरा होगा?)', 'Risk list (will it finish on time?)'), L('<p><b>अनुमानित कवरेज</b> = अब तक का कवरेज ÷ सत्र का बीता समय % × 100 (अधिकतम 100)। यानी मौजूदा रफ़्तार चलती रही तो सत्र के अंत तक कितना पाठ्यक्रम पूरा होगा। ' + '<b>' + (RL.risk_projected_pct || 85) + '% से कम</b> = जोखिम (सीमा Admin App के नियमों से)। सत्र का 10% समय बीतने से पहले अनुमान नहीं दिखाया जाता।</p>', '<p><b>Projected coverage</b> = coverage so far ÷ % of term elapsed × 100 (max 100) – what will be done by term end at the current speed. <b>Below the limit</b> = at risk (limit from Admin rules). Not shown before 10% of the term.</p>')],
  lohrs: [L('LO घंटे समीक्षा', 'LO hours review'), L('<p>जो LO "पूर्ण" हो चुके हैं, उनमें असल में लगे घंटे (थ्योरी + प्रैक्टिकल, पुनरावृत्ति छोड़कर) बनाम पाठ्यक्रम के निर्धारित घंटे। सभी सेक्शन का <b>माध्यिका (median)</b> अनुपात। निर्धारित से बहुत ज़्यादा या बहुत कम वाले LO पाठ्यक्रम (PSSCIVE) को सुझाव के लिए सबूत हैं। कम से कम 2 सेक्शन वाले LO ही गिने जाते हैं।</p>', '<p>For LOs already completed: actual hours (theory + practical, revision excluded) vs planned hours; the <b>median</b> ratio across sections. LOs far above or below plan are evidence for curriculum feedback. Only LOs completed in 2+ sections.</p>')],
  actions: [L('टिप्पणी → कार्रवाई', 'Comment → action'), L('<p>हर टिप्पणी पर <b>ज़िम्मेदार</b>, <b>अंतिम तिथि</b> और <b>क्या कार्रवाई हुई</b> लिखें। तिथि निकल गई और टिप्पणी खुली है = <b>बकाया</b>। VT को अंतिम तिथि अपने ऐप में दिखती है।</p>', '<p>For each comment set <b>who</b>, <b>by when</b> and <b>action taken</b>. Open after the due date = <b>overdue</b>. The VT sees the due date in the app.</p>')]
}; }

function projOf(s) { if (!(s.el >= 10)) return null; return Math.min(100, r1(s.cov / s.el * 100)); }
function riskList(S) { var lim = RL.risk_projected_pct || 85; return S.filter(function (s) { var p = projOf(s); return p !== null && p < lim; }).sort(function (a, b) { return projOf(a) - projOf(b); }); }
function today_() { return (A.data.meta.today || new Date().toISOString().slice(0, 10)); }
function overdue(c) { return c.status !== 'Closed' && c.due && c.due < today_(); }

/* ---------- D1: early warning on the summary page ---------- */
var _sum = PAGE_FN.summary;
PAGE_FN.summary = function (c) {
  _sum(c);
  var S = SEC(), R = riskList(S), k = c.querySelector('.kpis');
  if (!k) return;
  var box = document.createElement('div');
  box.innerHTML = card('cRisk', '⚠ ' + L('जोखिम: मौजूदा रफ़्तार से समय पर पूरा नहीं होगा', 'At risk: will not finish on time at the current speed') + ' (' + R.length + ')', 'risk') + '<div style="height:14px"></div>';
  k.parentNode.insertBefore(box, k.nextSibling); bindInfo(box);
  table(body('cRisk'), 'risk', [
    { l: L('ज़िला', 'District'), v: function (s) { return s.district; } }, { l: L('स्कूल', 'School'), v: function (s) { return s.schoolLabel; } }, { l: L('सेक्शन', 'Section'), v: function (s) { return s.secLabel; } }, { l: 'VT', v: function (s) { return s.vtLabel; } },
    { l: L('कवरेज %', 'Coverage %'), num: 1, v: function (s) { return s.cov; } }, { l: L('समय बीता %', 'Time elapsed %'), num: 1, v: function (s) { return s.el; } },
    { l: L('अनुमानित (सत्र-अंत) %', 'Projected (term end) %'), num: 1, v: projOf, h: function (s) { return '<span class="flag">' + projOf(s) + '%</span>'; } },
    { l: '', v: function () { return ''; }, h: function (s) { return '<button class="btn ghost sm" data-rcm="' + esc(s.id) + '">💬</button>'; } }
  ], R, { sort: 6, dir: 1, after: function (t) { $$('[data-rcm]', t).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); commentModal(b.dataset.rcm); }; }); } });
  // C5: LO hours review (bottom of the page)
  var h2 = document.createElement('div'); h2.innerHTML = '<div style="height:14px"></div>' + card('cLoh', L('LO घंटे समीक्षा – पाठ्यक्रम के लिए सबूत', 'LO hours review – evidence for the curriculum'), 'lohrs'); c.appendChild(h2); bindInfo(h2);
  var set = secSet(S), by = {};
  A.data.lo.forEach(function (r) { if (!set[r[0]] || (r[4] !== 'v' && r[4] !== 'c')) return; var l = A.data.los[r[1]]; if (!l || !(l[6] > 0)) return; (by[r[1]] = by[r[1]] || { id: r[1], l: l, jr: set[r[0]].jrName + ' · ' + set[r[0]].cls, x: [] }).x.push((Number(r[11]) || 0) + (Number(r[12]) || 0)); });
  var hi = RL.lo_hours_review_hi || 150, lo = RL.lo_hours_review_lo || 50;
  var rows = Object.keys(by).map(function (k2) { var o = by[k2], a = o.x.slice().sort(function (p, q) { return p - q; }), m = a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; o.n = a.length; o.med = r1(m); o.ratio = Math.round(m / o.l[6] * 100); return o; }).filter(function (o) { return o.n >= 2 && (o.ratio > hi || o.ratio < lo); });
  table(body('cLoh'), 'lohrs', [
    { l: L('जॉब रोल · कक्षा', 'Job role · class'), v: function (o) { return o.jr; } }, { l: 'LO', v: function (o) { return o.l[0] + '-' + o.l[1] + '.' + o.l[3] + ' ' + o.l[4]; } },
    { l: L('निर्धारित घंटे', 'Planned h'), num: 1, v: function (o) { return o.l[6]; } }, { l: L('असल (माध्यिका)', 'Actual (median)'), num: 1, v: function (o) { return o.med; } },
    { l: L('अनुपात %', 'Ratio %'), num: 1, v: function (o) { return o.ratio; }, h: function (o) { return '<span class="flag">' + o.ratio + '%</span> ' + (o.ratio > hi ? '⬆' : '⬇'); } }, { l: L('सेक्शन', 'Sections'), num: 1, v: function (o) { return o.n; } }
  ], rows, { sort: 4, dir: -1 });
};

/* ---------- D6: data-quality page grouped into 4 boxes + 5 most serious VTs ---------- */
var _qual = PAGE_FN.quality;
PAGE_FN.quality = function (c) {
  _qual(c);
  var k = c.querySelector('.kpis'); if (!k) return;
  var cnt = {}; $$('[data-qt]', k).forEach(function (d) { cnt[d.dataset.qt] = Number(d.querySelector('.v').textContent) || 0; });
  var S = SEC(), set = secSet(S), vtSet = {}; S.forEach(function (s) { vtSet[s.vt] = 1; });
  var Q = A.data.quality.filter(function (q) { return q[1] ? set[q[1]] : vtSet[String(q[4]).split(' · ')[0]]; }), sev = {};
  Q.forEach(function (q) { var w = QSEV[q[0]]; if (!w) return; var vt = q[1] ? set[q[1]].vt : String(q[4]).split(' · ')[0]; sev[vt] = (sev[vt] || 0) + w; });
  var top = Object.keys(sev).sort(function (a, b) { return sev[b] - sev[a]; }).slice(0, 5);
  k.className = 'grid g3 qgroups'; k.style.marginBottom = '14px';
  k.innerHTML = QGROUP.map(function (g) {
    var tot = sum(g[1], function (t) { return cnt[t] || 0; }), lst = g[1].filter(function (t) { return cnt[t]; }).sort(function (a, b) { return cnt[b] - cnt[a]; });
    return '<div class="card qg"><div class="qg-h">' + esc(LL(g[0])) + '<b>' + tot + '</b></div>' + (lst.length ? lst.map(function (t) { return '<div class="qg-r" data-qt="' + t + '" style="border-left-color:' + QT[t][1] + '"><span>' + esc(QL(t)) + '</span><b class="v">' + cnt[t] + '</b></div>'; }).join('') : '<div class="tiny muted">' + L('कोई मुद्दा नहीं ✓', 'No issues ✓') + '</div>') + '</div>';
  }).join('') + '<div class="card qg"><div class="qg-h">🚩 ' + L('सबसे गंभीर 5 VT', '5 most serious VTs') + '</div>' + (top.length ? top.map(function (v) { var x = A.data.vtById[v] || {}; return '<div class="qg-r" data-pvt2="' + esc(v) + '"><span>' + esc(v + ' ' + (x.name || '')) + '</span><b>' + sev[v] + '</b></div>'; }).join('') + '<div class="tiny muted">' + L('अंक = गंभीर फ़्लैग का भारित जोड़', 'score = weighted serious flags') + '</div>' : '<div class="tiny muted">—</div>') + '</div>';
  $$('[data-qt]', k).forEach(function (b) { b.onclick = function () { A.sub.qType = A.sub.qType === b.dataset.qt ? '' : b.dataset.qt; A.sub.qTab = 'issues'; PAGE_FN.quality(c); }; });
  $$('[data-pvt2]', k).forEach(function (b) { b.onclick = function () { A.sub.profile = { kind: 'vt', id: b.dataset.pvt2 }; go('profile'); }; });
};

/* ---------- D7: one-page VT scorecard (print / PDF) ---------- */
var _vtp = PAGE_FN.vt;
PAGE_FN.vt = function (c) {
  _vtp(c);
  var S = SEC(), vts = uniq(S.map(function (s) { return s.vt; })).sort();
  var d = document.createElement('div'); d.className = 'card no-print'; d.style.marginBottom = '14px';
  d.innerHTML = '<div class="tools"><b>🖨 ' + L('VT स्कोरकार्ड (1 पेज)', 'VT scorecard (1 page)') + '</b><select id="scV" style="width:auto">' + vts.map(function (v) { var x = A.data.vtById[v] || {}; return opt(v, v + ' – ' + (x.name || ''), ''); }).join('') + '</select><button class="btn teal sm" id="scGo">' + L('स्कोरकार्ड बनाएँ', 'Make scorecard') + '</button></div>';
  var k = c.querySelector('.kpis'); k.parentNode.insertBefore(d, k.nextSibling);
  $('#scGo').onclick = function () { scorecard($('#scV').value); };
};
function scorecard(vt) {
  var v = A.data.vtById[vt] || { vt: vt }, secs = A.data.sections.filter(function (s) { return s.vt === vt; }), set = secSet(secs);
  var Q = A.data.quality.filter(function (q) { return q[1] ? set[q[1]] : String(q[4]).split(' · ')[0] === vt; }), qc = {}; Q.forEach(function (q) { qc[q[0]] = (qc[q[0]] || 0) + 1; });
  var cm = A.data.comments.filter(function (x) { return x.vt === vt; }), g = agg(secs);
  var rows = secs.map(function (s) { var p = projOf(s); return '<tr><td>' + esc(s.secLabel) + '</td><td>' + s.students + '</td><td>' + s.cov + '%</td><td>' + (p === null ? '—' : p + '%') + '</td><td>' + (s.pace === null ? '—' : s.pace + '%') + '</td><td>' + s.att + '%</td><td>' + s.lo.v + '/' + s.loTotal + '</td><td>' + s.fvDone + '/' + s.fvReq + '</td><td>' + s.evDone + '/' + s.evReq + '</td><td>' + (s.schedP ? pct(s.heldP, s.schedP) + '%' : '—') + '</td></tr>'; }).join('');
  var w = window.open('', '_blank'); if (!w) return toast(L('पॉप-अप की अनुमति दें', 'Allow pop-ups'));
  w.document.write('<!DOCTYPE html><html lang="hi"><head><meta charset="utf-8"><title>VT Scorecard ' + esc(vt) + '</title><style>body{font-family:"Noto Sans Devanagari",Arial,sans-serif;margin:18mm 14mm;color:#1d2433;font-size:12px}h1{color:#1D3256;font-size:20px;margin:0}h2{font-size:14px;color:#5B1E6B;margin:16px 0 6px;border-bottom:2px solid #E7A740;padding-bottom:3px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px 6px;text-align:left}th{background:#eef2f8}.k{display:inline-block;border:1px solid #ccc;border-top:3px solid #1E8481;padding:6px 10px;margin:4px 6px 4px 0;min-width:110px}.k b{display:block;font-size:18px}.muted{color:#666}@page{size:A4;margin:10mm}</style></head><body>' +
    '<h1>कौशल प्रगति – VT स्कोरकार्ड</h1><div class="muted">' + esc(vt + ' · ' + (v.name || '')) + ' · ' + esc((secs[0] || {}).schoolLabel || '') + ' · ' + esc((secs[0] || {}).district || '') + ' · VTP: ' + esc((secs[0] || {}).vtp || '') + ' · ' + L('दिनांक ', 'Date ') + esc(today_()) + '</div>' +
    '<h2>' + L('मुख्य आँकड़े', 'Key figures') + '</h2><div><span class="k">' + L('कवरेज', 'Coverage') + '<b>' + g.cov + '%</b></span><span class="k">Pace<b>' + (g.pace === null ? '—' : g.pace + '%') + '</b></span><span class="k">' + L('Check-in', 'Check-in') + '<b>' + pct(v.checkinDays, v.workDays) + '%</b></span><span class="k">' + L('देर से एंट्री', 'Late entries') + '<b>' + (v.latePct || 0) + '%</b></span><span class="k">' + L('सत्यापित LO', 'Verified LOs') + '<b>' + g.v + '/' + g.loTotal + '</b></span><span class="k">' + L('ऐप वर्ज़न', 'App version') + '<b>' + esc(v.appVer || '—') + '</b></span></div>' +
    '<h2>' + L('सेक्शन-वार', 'By section') + '</h2><table><tr><th>' + L('सेक्शन', 'Section') + '</th><th>' + L('छात्र', 'Students') + '</th><th>' + L('कवरेज', 'Coverage') + '</th><th>' + L('अनुमानित', 'Projected') + '</th><th>Pace</th><th>' + L('उपस्थिति', 'Attendance') + '</th><th>' + L('सत्यापित LO', 'Verified LO') + '</th><th>' + L('विज़िट', 'Visits') + '</th><th>' + L('आकलन', 'Assess.') + '</th><th>' + L('कक्षा आयोजन', 'Held rate') + '</th></tr>' + rows + '</table>' +
    '<h2>' + L('डेटा गुणवत्ता फ़्लैग', 'Data-quality flags') + ' (' + Q.length + ')</h2>' + (Q.length ? '<table>' + Object.keys(qc).sort(function (a, b) { return qc[b] - qc[a]; }).map(function (t) { return '<tr><td>' + esc(QL(t)) + '</td><td>' + qc[t] + '</td></tr>'; }).join('') + '</table>' : '<p>' + L('कोई फ़्लैग नहीं ✓', 'No flags ✓') + '</p>') +
    '<h2>' + L('टिप्पणियाँ', 'Comments') + ' (' + L('खुली ', 'open ') + cm.filter(function (x) { return x.status !== 'Closed'; }).length + ' / ' + cm.length + ')</h2>' + (cm.length ? '<table>' + cm.slice(0, 8).map(function (x) { return '<tr><td>' + esc(new Date(x.at).toISOString().slice(0, 10)) + '</td><td>' + esc(x.text) + '</td><td>' + esc(x.status) + (x.due ? ' · ' + esc(x.due) : '') + '</td></tr>'; }).join('') + '</table>' : '<p>—</p>') +
    '<p class="muted" style="margin-top:18px">' + L('स्रोत: कौशल प्रगति डैशबोर्ड, आँकड़े ', 'Source: Kaushal Pragati dashboard, data as of ') + esc(fmtDT(A.data.meta.at)) + '</p><script>setTimeout(function(){print()},400)<\/script></body></html>');
  w.document.close();
}

/* ---------- D3 + A7 + H2: comments page with actions, VT complaints and the monthly survey ---------- */
PAGE_FN.comments = function (c) {
  var S = SEC(), set = secSet(S), f = A.sub.cmF || 'Open', tab = A.sub.cmTab || 'cm';
  var fbs = (A.data.feedback || []), openFb = fbs.filter(function (x) { return x.status !== 'Closed'; }).length;
  var all = A.data.comments.filter(function (x) { return set[x.secId]; }), od = all.filter(overdue).length;
  c.innerHTML = '<div class="chips" style="margin-bottom:10px">' + [['cm', 'टिप्पणियाँ|Comments', all.filter(function (x) { return x.status !== 'Closed'; }).length], ['fb', 'VT शिकायत / सुझाव|VT complaints', openFb], ['sv', 'VT मासिक सर्वे|VT monthly survey', 0]].map(function (t) { return '<button class="chip ' + (tab === t[0] ? 'on' : '') + '" data-ct="' + t[0] + '">' + LL(t[1]) + (t[2] ? ' (' + t[2] + ')' : '') + '</button>'; }).join('') + '</div><div id="cmHost"></div>';
  $$('[data-ct]', c).forEach(function (b) { b.onclick = function () { A.sub.cmTab = b.dataset.ct; PAGE_FN.comments(c); }; });
  var host = $('#cmHost');
  if (tab === 'cm') {
    var list = all.filter(function (x) { return f === 'all' || (f === 'over' ? overdue(x) : f === 'Open' ? x.status !== 'Closed' : x.status === 'Closed'); }).sort(function (a, b) { return b.at - a.at; });
    host.innerHTML = '<div class="card"><div class="card-h"><h2>' + L('टिप्पणियाँ व कार्रवाई', 'Comments & actions') + '</h2><div class="chips">' + [['Open', 'खुली|Open'], ['over', 'बकाया कार्रवाई|Overdue'], ['Closed', 'बंद|Closed'], ['all', 'सभी|All']].map(function (t) { return '<button class="chip ' + (f === t[0] ? 'on' : '') + '" data-cf="' + t[0] + '">' + LL(t[1]) + (t[0] === 'over' && od ? ' (' + od + ')' : '') + '</button>'; }).join('') + '</div><button class="info" data-info="actions">i</button></div><div id="cmL"></div></div>';
    bindInfo(host); $$('[data-cf]', host).forEach(function (b) { b.onclick = function () { A.sub.cmF = b.dataset.cf; PAGE_FN.comments(c); }; });
    renderComments($('#cmL'), list, null);
  } else if (tab === 'fb') {
    var fl = fbs.slice().sort(function (a, b) { return (a.status === 'Closed') - (b.status === 'Closed') || b.at - a.at; });
    var CAT = { bug: L('ऐप में दिक़्क़त', 'App problem'), data: L('डेटा / पाठ्यक्रम में गलती', 'Wrong data / curriculum'), idea: L('सुझाव', 'Suggestion'), other: L('अन्य', 'Other') };
    host.innerHTML = '<div class="card"><div class="card-h"><h2>' + L('VT शिकायत / सुझाव', 'VT complaints / suggestions') + '</h2></div>' + (fl.length ? fl.map(function (x) {
      return '<div class="cm ' + (x.status === 'Closed' ? 'closed' : '') + '"><div class="small"><b>' + esc(x.vt) + '</b> · ' + esc(x.district) + ' · ' + fmtDT(x.at) + ' · <span class="pill lv-c">' + esc(CAT[x.cat] || x.cat) + '</span> <span class="pill ' + (x.status === 'Closed' ? 'lv-n' : 'lv-c') + '">' + (x.status === 'Closed' ? L('बंद', 'Closed') : L('खुली', 'Open')) + '</span> <span class="tiny muted">v' + esc(x.appVer) + '</span></div>' +
        '<div style="margin-top:4px">' + esc(x.text) + '</div>' + (x.photo ? '<div style="max-width:220px;margin-top:6px">' + photoBox(x.photo, L('स्क्रीनशॉट', 'Screenshot')) + '</div>' : '') +
        (x.reply ? '<div class="rp"><b>' + esc(x.repliedBy) + ':</b> ' + esc(x.reply) + '</div>' : '') +
        '<div class="tools" style="margin-top:6px"><input data-fbt="' + esc(x.id) + '" placeholder="' + L('जवाब (VT के ऐप में दिखेगा)', 'Reply (shown in the VT app)') + '" value="' + esc(x.reply || '') + '" style="flex:1"><button class="btn sm" data-fbs="' + esc(x.id) + '">' + L('भेजें', 'Send') + '</button><button class="btn ghost sm" data-fbc="' + esc(x.id) + '">✓ ' + L('भेजें व बंद करें', 'Send & close') + '</button></div></div>';
    }).join('') : '<div class="empty">' + L('कोई शिकायत / सुझाव नहीं', 'None yet') + '</div>') + '</div>';
    bindPhotos(host);
    var send = function (id, close) { var t = $('[data-fbt="' + id + '"]', host).value.trim(); if (t.length < 2 && !close) return toast(L('जवाब लिखें', 'Write a reply')); api('dashFeedbackReply', { id: id, text: t, close: close }).then(function (r) { if (!r.ok) return fail(r); toast(L('सहेजा ✓', 'Saved ✓')); load(true); }); };
    $$('[data-fbs]', host).forEach(function (b) { b.onclick = function () { send(b.dataset.fbs, false); }; });
    $$('[data-fbc]', host).forEach(function (b) { b.onclick = function () { send(b.dataset.fbc, true); }; });
  } else {
    var sv = A.data.survey || {}, months = Object.keys(sv).sort().reverse(), m = A.sub.svM || months[0];
    var QN = { ease: L('रोज़ की एंट्री कितनी आसान', 'Ease of daily entry'), time: L('एक दिन की एंट्री का समय', 'Time per day'), net: L('इंटरनेट / sync की दिक़्क़त', 'Internet / sync problems'), use: L('पढ़ाने की योजना में मदद', 'Helps lesson planning') };
    host.innerHTML = '<div class="card"><div class="card-h"><h2>' + L('VT मासिक सर्वे', 'VT monthly survey') + '</h2>' + (months.length ? '<select id="svM" style="width:auto">' + months.map(function (x) { return opt(x, x + ' (' + sv[x].n + ')', m); }).join('') + '</select>' : '') + '</div><div id="svB"></div></div>';
    if (!months.length) { $('#svB').innerHTML = '<div class="empty">' + L('अभी कोई जवाब नहीं', 'No answers yet') + '</div>'; return; }
    $('#svM').onchange = function () { A.sub.svM = this.value; PAGE_FN.comments(c); };
    var o = sv[m];
    $('#svB').innerHTML = '<p class="small">' + L('जवाब देने वाले VT: ', 'VTs who answered: ') + '<b>' + o.n + '</b></p><div class="grid g2">' + Object.keys(QN).map(function (k) { return '<div><b class="small">' + esc(QN[k]) + '</b><canvas id="sv_' + k + '" height="150"></canvas></div>'; }).join('') + '</div>' +
      (o.texts && o.texts.length ? '<h3 style="margin-top:12px">' + L('सबसे ज़रूरी सुधार (VT के शब्दों में)', 'Most needed improvement (in VT words)') + '</h3><ul class="small">' + o.texts.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '');
    Object.keys(QN).forEach(function (k) { var q = o.q[k] || {}, labs = Object.keys(q); if (window.Chart) A.charts['sv' + k] = new Chart($('#sv_' + k), { type: 'bar', data: { labels: labs, datasets: [{ data: labs.map(function (x) { return q[x]; }), backgroundColor: COL.teal }] }, options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } } }); });
  }
};
var _rc = renderComments;
renderComments = function (host, list, secs) {
  _rc(host, list, secs);
  $$('.cm', host).forEach(function (el, i) {
    var x = list[i]; if (!x) return;
    var line = document.createElement('div'); line.className = 'tiny'; line.style.marginTop = '4px';
    line.innerHTML = '🎯 ' + (x.assignee ? L('ज़िम्मेदार: ', 'Owner: ') + '<b>' + esc(x.assignee) + '</b>' : '<span class="muted">' + L('ज़िम्मेदार तय नहीं', 'No owner') + '</span>') + ' · ' + (x.due ? L('अंतिम तिथि: ', 'Due: ') + (overdue(x) ? '<span class="flag">' + fmtD(x.due) + ' ⏰ ' + L('बकाया', 'overdue') + '</span>' : fmtD(x.due)) : '<span class="muted">' + L('तिथि नहीं', 'no date') + '</span>') + (x.action ? '<br>✅ ' + L('कार्रवाई: ', 'Action: ') + esc(x.action) : '') +
      ' <button class="btn ghost sm" data-cact="' + esc(x.id) + '">✎ ' + L('कार्रवाई', 'Action') + '</button>';
    el.appendChild(line);
  });
  $$('[data-cact]', host).forEach(function (b) { b.onclick = function () { actionModal(list.filter(function (x) { return x.id === b.dataset.cact; })[0]); }; });
};
function actionModal(x) {
  modal('<h2>🎯 ' + L('कार्रवाई', 'Action') + '</h2><div class="small muted">' + esc(x.text) + '</div><label>' + L('ज़िम्मेदार (नाम / पद)', 'Owner (name / role)') + '</label><input id="acA" maxlength="80" value="' + esc(x.assignee || '') + '"><label>' + L('अंतिम तिथि', 'Due date') + '</label><input id="acD" type="date" value="' + esc(x.due || '') + '"><label>' + L('क्या कार्रवाई हुई', 'Action taken') + '</label><textarea id="acT" maxlength="500">' + esc(x.action || '') + '</textarea>' +
    '<div class="btns"><button class="btn ghost" id="acNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="acOk">' + L('सहेजें', 'Save') + '</button></div>', function (b) {
    $('#acNo', b).onclick = closeModal;
    $('#acOk', b).onclick = function () { api('dashCommentAction', { id: x.id, assignee: $('#acA', b).value.trim(), due: $('#acD', b).value, actionTaken: $('#acT', b).value.trim() }).then(function (r) { if (!r.ok) return fail(r); closeModal(); toast(L('सहेजा ✓', 'Saved ✓')); load(true); }); };
  });
}
var _cmm = commentModal;
commentModal = function (secId) {
  _cmm(secId);
  var ta = $('#cmT'); if (!ta) return;
  ta.insertAdjacentHTML('afterend', '<div class="grid g2"><div><label>' + L('ज़िम्मेदार (वैकल्पिक)', 'Owner (optional)') + '</label><input id="cmA" maxlength="80"></div><div><label>' + L('अंतिम तिथि (वैकल्पिक)', 'Due date (optional)') + '</label><input id="cmD" type="date"></div></div>');
  var ok = $('#cmOk'); ok.onclick = function () {
    var t = $('#cmT').value.trim(); if (t.length < 3) return toast(ERR.text); ok.disabled = true;
    api('dashComment', { secId: secId, text: t, label: $('#cmL2').value.trim(), type: 'section', target: secId, assignee: $('#cmA').value.trim(), due: $('#cmD').value }).then(function (r) { if (!r.ok) return fail(r); closeModal(); toast(L('टिप्पणी भेजी ✓', 'Comment sent ✓')); load(true); });
  };
};

/* ---------- D8: brief page for officials on a phone ---------- */
PAGE_FN.brief = function (c) {
  var S = SEC(), g = agg(S), V = A.data.vts.filter(function (v) { return S.some(function (s) { return s.vt === v.vt; }); }), R = riskList(S);
  var cm = A.data.comments.filter(function (x) { return S.some(function (s) { return s.id === x.secId; }); }), od = cm.filter(overdue);
  c.innerHTML = '<div class="kpis">' + kpi(g.cov + '%', L('कवरेज', 'Coverage'), L('समय बीता ', 'Elapsed ') + g.el + '%', 'teal') + kpi(g.pace === null ? '—' : g.pace + '%', 'Pace', statusPill(g.status), g.status === 'behind' ? 'red' : 'gold') +
    kpi(V.filter(function (v) { return v.today; }).length + ' / ' + V.length, L('आज Check-in', 'Check-in today'), '', 'purple') + kpi(R.length, L('जोखिम वाले सेक्शन', 'Sections at risk'), '', R.length ? 'red' : 'teal') + kpi(od.length, L('बकाया कार्रवाई', 'Overdue actions'), '', od.length ? 'red' : 'teal') + '</div>' +
    '<div class="card"><h2>⚠ ' + L('जोखिम वाले सेक्शन (सबसे पीछे पहले)', 'Sections at risk (worst first)') + '</h2>' + (R.length ? R.slice(0, 10).map(function (s) { return '<div class="brief-r"><b>' + esc(s.secLabel) + '</b> · ' + esc(s.schoolLabel) + '<br><span class="small">' + esc(s.vtLabel) + ' · ' + L('कवरेज ', 'cov ') + s.cov + '% · ' + L('अनुमान ', 'proj. ') + '<span class="flag">' + projOf(s) + '%</span></span></div>'; }).join('') : '<div class="empty">✓</div>') + '</div>' +
    '<div class="card" style="margin-top:12px"><h2>⏰ ' + L('बकाया कार्रवाई', 'Overdue actions') + '</h2>' + (od.length ? od.slice(0, 10).map(function (x) { return '<div class="brief-r">' + esc(x.text) + '<br><span class="small muted">' + esc(x.assignee || '—') + ' · ' + fmtD(x.due) + ' · VT ' + esc(x.vt) + '</span></div>'; }).join('') : '<div class="empty">✓</div>') + '</div>' +
    '<p class="small" style="margin-top:12px">' + L('पूरी जानकारी के लिए ☰ मेनू से दूसरे पेज खोलें।', 'Open other pages from the ☰ menu for full detail.') + '</p>';
};
/* phones open on the brief page */
var _load = load;
load = function (keepPage) { return _load(keepPage).then(function () { if (!keepPage && !location.hash.slice(1) && window.innerWidth < 760 && A.data && A.page !== 'brief') go('brief'); }); };

/* ---------- G4: student-level downloads only for Super Admin / State; every download is logged ---------- */
var STUDENT_TABLES = { rem: 1, lowstu: 1 };
var _exp = exportTable;
exportTable = function (id, kind) {
  var role = A.user.role;
  if (STUDENT_TABLES[id] && role !== 'SuperAdmin' && role !== 'StateViewer') return toast(L('छात्र-स्तर की सूची डाउनलोड करने की अनुमति सिर्फ़ राज्य / Super Admin को है', 'Only State / Super Admin may download student-level lists'), 4500);
  var st = TBL[id], n = st ? viewRows(st).length : '';
  api('dashLogDownload', { what: id + ' (' + kind + ')', rows: n }).catch(function () {});
  _exp(id, kind);
};
