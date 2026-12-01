/* Kaushal Pragati – Dashboard App (v1.4): the pages */
'use strict';

/* ======================= 1. Summary & LO status ======================= */
PAGE_FN.summary = function (c) {
  var S = SEC(), g = agg(S), schools = uniq(S.map(function (s) { return s.udise; })).length, vts = uniq(S.map(function (s) { return s.vt; })).length;
  var girls = sum(S, function (s) { return s.girls; }), V = A.data.vts.filter(function (v) { return S.some(function (s) { return s.vt === v.vt; }); });
  var cd = sum(V, function (v) { return v.checkinDays; }), wd = sum(V, function (v) { return v.workDays; });
  var tab = A.sub.summary || 'sec';
  c.innerHTML = '<div class="kpis">' +
    kpi(schools, L('विद्यालय', 'Schools'), 'VT ' + vts + ' · ' + L('सेक्शन ', 'Sections ') + S.length) +
    kpi(g.students, L('छात्र (सक्रिय)', 'Students (active)'), L('बालिकाएँ ', 'Girls ') + girls + ' (' + pct(girls, g.students) + '%)', 'purple') +
    kpi(g.cov + '%', L('पाठ्यक्रम कवरेज', 'Course coverage'), L('समय बीता ', 'Time elapsed ') + g.el + '%', 'teal', 'coverage', g.cov, g.el) +
    kpi((g.pace === null ? '—' : g.pace + '%'), L('Pace (उपयोगी घंटे बनाम अपेक्षित)', 'Pace (useful hours vs expected)'), r1(g.hours) + ' / ' + r1(g.expected) + ' h · ' + statusPill(g.status) + '<br>' + L('कुल शिक्षण ', 'Total teaching ') + r1(g.total) + ' h' + (g.rev ? ' (' + L('पुनरावृत्ति ', 'revision ') + r1(g.rev) + ')' : ''), g.status === 'ok' ? 'teal' : g.status === 'behind' ? 'red' : 'gold', 'pace') +
    kpi(pct(g.thA, g.thP) + '%', L('थ्योरी घंटे पूर्ण', 'Theory hours done'), r1(g.thA) + ' / ' + r1(g.thP) + ' h', '', 'thpr', pct(g.thA, g.thP)) +
    kpi(pct(g.prA, g.prP) + '%', L('प्रैक्टिकल घंटे पूर्ण', 'Practical hours done'), r1(g.prA) + ' / ' + r1(g.prP) + ' h', '', 'thpr', pct(g.prA, g.prP)) +
    kpi(g.v + ' / ' + g.loTotal, L('सत्यापित-पूर्ण LO', 'Verified LOs'), L('असत्यापित ', 'Unverified ') + g.c + ' · ' + L('जारी ', 'Going ') + g.g + ' · ' + L('शुरू हुआ ', 'Started ') + g.s + ' · ' + L('शुरू नहीं ', 'Not started ') + g.nn, 'teal', 'lostatus', pct(g.v, g.loTotal)) +
    kpi(pct(g.actDone, g.actTotal) + '%', L('गतिविधियाँ पूर्ण', 'Activities done'), g.actDone + ' / ' + g.actTotal, 'gold', 'activities', pct(g.actDone, g.actTotal)) +
    kpi(g.remedial, L('उपचारात्मक छात्र', 'Remedial students'), pct(g.remedial, g.students) + '% ' + L('छात्र', 'of students'), 'red', 'remedial') +
    kpi(g.schedP ? pct(g.heldP, g.schedP) + '%' : '—', L('सत्र आयोजन दर', 'Classes held rate'), g.schedP ? g.heldP + ' / ' + g.schedP + L(' पीरियड · छूटी एंट्री ', ' periods · missing entries ') + g.missN : L('टाइम-टेबल अभी नहीं भरा', 'No timetable yet') + ' (' + g.ttN + '/' + S.length + ')', g.missN ? 'red' : 'teal', 'tt', g.schedP ? pct(g.heldP, g.schedP) : undefined) +
    kpi(pct(cd, wd) + '%', L('VT check-in', 'VT check-in'), L('आज ', 'Today ') + V.filter(function (v) { return v.today; }).length + ' / ' + V.length, 'purple', 'checkin', pct(cd, wd)) +
    '</div><div class="grid g3" style="margin-bottom:14px">' + card('cStatus', L('सेक्शन स्थिति', 'Section status'), 'pace') + card('cLo', L('LO स्थिति', 'LO status'), 'lostatus') + card('cDist', L('कवरेज बनाम बीता समय', 'Coverage vs time elapsed'), 'coverage') + '</div>' +
    '<div class="chips" style="margin-bottom:10px">' + [['sec', 'सेक्शन सूची|Sections'], ['lo', 'LO स्थिति|LO status'], ['unit', 'इकाई स्थिति|Unit status']].map(function (t) { return '<button class="chip ' + (tab === t[0] ? 'on' : '') + '" data-st="' + t[0] + '">' + LL(t[1]) + '</button>'; }).join('') + '</div><div id="sumTab"></div>';
  bindInfo(c);
  $$('[data-st]', c).forEach(function (b) { b.onclick = function () { A.sub.summary = b.dataset.st; PAGE_FN.summary(c); }; });
  chart(body('cStatus'), 'st', { type: 'doughnut', data: { labels: ['🟢 ' + L('समय पर', 'On track'), '🟡 ' + L('थोड़ा पीछे', 'Slightly behind'), '🔴 ' + L('बहुत पीछे', 'Far behind'), '⚪ ' + L('अभी नहीं', 'Not yet')], datasets: [{ data: [g.st.ok, g.st.slow, g.st.behind, g.st.na], backgroundColor: [COL.teal, COL.slow, COL.red, COL.grey] }] }, options: { cutout: '60%' } }, 'short');
  chart(body('cLo'), 'lo', { type: 'doughnut', data: { labels: [LL(LV.v), LL(LV.c), LL(LV.g), LL(LV.s), LL(LV.n)], datasets: [{ data: [g.v, g.c, g.g, g.s, g.nn], backgroundColor: [COL.teal, COL.gold, COL.powder, '#c9b3d8', '#e3e3de'] }] }, options: { cutout: '60%' } }, 'short');
  var lvl = A.f.district ? (A.f.udise ? 'secLabel' : 'schoolLabel') : 'district', grp = groupBy(S, function (s) { return s[lvl]; }), keys = Object.keys(grp).sort();
  var ag = keys.map(function (k) { return agg(grp[k]); });
  chart(body('cDist'), 'dist', { type: 'bar', data: { labels: keys.map(function (k) { return k.length > 28 ? k.slice(0, 26) + '…' : k; }), datasets: [{ label: L('कवरेज %', 'Coverage %'), data: ag.map(function (a) { return a.cov; }), backgroundColor: COL.teal }, { label: L('बीता समय %', 'Time elapsed %'), data: ag.map(function (a) { return a.el; }), backgroundColor: COL.gold }] }, options: { indexAxis: keys.length > 6 ? 'y' : 'x', scales: { x: { beginAtZero: true }, y: { beginAtZero: true } } } }, 'short');
  var host = $('#sumTab');
  if (tab === 'sec') sectionTable(host, S);
  else if (tab === 'lo') loTable(host, S);
  else unitTable(host, S);
};
function sectionTable(host, S) {
  host.innerHTML = card('cSec', L('सेक्शन सूची (पंक्ति पर क्लिक = LO / इकाई विवरण)', 'Sections (click a row for LO / unit detail)'), 'coverage');
  bindInfo(host);
  table(body('cSec'), 'sections', [
    { l: L('ज़िला', 'District'), v: function (s) { return s.district; } }, { l: L('स्कूल', 'School'), v: function (s) { return s.schoolLabel; } }, { l: 'VT', v: function (s) { return s.vtLabel; } }, { l: 'VTP', v: function (s) { return s.vtp; } },
    { l: L('जॉब रोल', 'Job role'), v: function (s) { return s.jrName; }, h: function (s) { return esc(s.jrName) + (s.partial ? ' <span class="pill lv-c" title="' + L('सेक्शन की पंक्ति सर्वर पर नहीं – सत्रों से बनाया', 'Section row missing on server – rebuilt from entries') + '">⚠ ' + L('अधूरा', 'partial') + '</span>' : ''); } }, { l: L('कक्षा', 'Class'), v: function (s) { return s.cls + '-' + s.sec; } }, { l: L('छात्र', 'Students'), num: 1, v: function (s) { return s.students; } },
    { l: L('कवरेज %', 'Coverage %'), num: 1, v: function (s) { return s.cov; } }, { l: L('थ्योरी %', 'Theory %'), num: 1, v: function (s) { return pct(s.thA, s.thP); } }, { l: L('प्रैक्टिकल %', 'Practical %'), num: 1, v: function (s) { return pct(s.prA, s.prP); } },
    { l: 'Pace %', num: 1, v: function (s) { return s.pace; } }, { l: L('स्थिति', 'Status'), v: function (s) { return s.status; }, h: function (s) { return statusPill(s.status) + (s.fast ? ' <span class="pill lv-c">⬆ ' + L('बहुत तेज़', 'Too fast') + '</span>' : ''); } },
    { l: L('LO सत्या./असत्या./जारी/शुरू/शेष', 'LO V/U/G/S/N'), v: function (s) { return s.lo.v + '/' + s.lo.c + '/' + (s.lo.g || 0) + '/' + s.lo.s + '/' + s.lo.n; }, s: function (s) { return s.lo.v; } },
    { l: L('गतिविधि', 'Activities'), v: function (s) { return (s.actTotal - s.actPending) + '/' + s.actTotal; }, s: function (s) { return pct(s.actTotal - s.actPending, s.actTotal); } },
    { l: L('लैब', 'Lab'), v: function (s) { return s.lab === 'yes' ? L('हाँ', 'Yes') : s.lab === 'no' ? L('नहीं', 'No') : '—'; }, h: function (s) { return s.lab === 'no' ? '<span class="flag">' + L('नहीं', 'No') + '</span>' + (s.noLabPrac ? ' <span class="tag" title="' + L('बिना लैब प्रायोगिक सत्र', 'practical without lab') + '">⚑ ' + s.noLabPrac + '</span>' : '') : s.lab === 'yes' ? L('हाँ', 'Yes') : '—'; } },
    { l: L('अंतिम सत्र', 'Last session'), v: function (s) { return s.last; }, h: function (s) { return fmtD(s.last); } }, { l: L('अनुमानित समाप्ति', 'Est. finish'), v: function (s) { return s.eta; }, h: function (s) { return fmtD(s.eta); } }
  ], S, { sort: 10, dir: 1, key: function (s) { return s.id; }, expand: sectionDetail });
}
function sectionDetail(td, s) {
  var U = unitsOf(s);
  td.innerHTML = '<div class="grid"><div><h3>' + esc(s.secLabel) + ' · ' + esc(s.schoolLabel) + '</h3><div class="small muted">' + L('सत्र: ', 'Term: ') + fmtD(s.ts) + ' → ' + fmtD(s.te) + ' · ' + L('बीता ', 'elapsed ') + s.el + '% · ' + L('घंटे ', 'hours ') + s.hours + ' / ' + s.P + ' · ' + L('अपेक्षित ', 'expected ') + s.expected + '</div>' +
    '<div class="small" style="margin-top:6px">Part A: ' + pct(s.CA, s.PA) + '% · Part B: ' + pct(s.CB, s.PB) + '% · ' + L('उपस्थिति ', 'Attendance ') + s.att + '% · ' + L('एक्सपोज़र ', 'Exposure ') + (s.exp === null ? '—' : s.exp + '%') + ' · ' + L('विज़िट ', 'Visits ') + s.fvDone + '/' + s.fvReq + ' · OJT ' + (s.hasOjt ? s.ojt : '—') + ' · ' + L('गेस्ट लेक्चर ', 'Guest lect. ') + s.gl + '</div>' +
    '<div class="legend" style="margin:8px 0"><span><i class="h-v"></i>' + LL(LV.v) + '</span><span><i class="h-c"></i>' + LL(LV.c) + '</span><span><i class="h-g"></i>' + LL(LV.g) + '</span><span><i class="h-s"></i>' + LL(LV.s) + '</span><span><i class="h-n"></i>' + LL(LV.n) + '</span></div>' + (s.partial ? '<div class="alert">⚠ ' + L('इस सेक्शन की पंक्ति सर्वर (Sections tab) पर नहीं है – आँकड़े सत्रों से बनाए गए हैं, छात्र-संख्या अधूरी हो सकती है। VT का ऐप इसे अपने-आप दोबारा भेजेगा।', 'This section row is missing on the server – figures rebuilt from entries; student data may be incomplete. The VT app re-sends it automatically.') + '</div>' : '') + '<div class="small" style="margin-bottom:6px">' + L('कुल शिक्षण ', 'Total teaching ') + (s.total || s.hours) + ' h · ' + L('उपयोगी ', 'useful ') + s.hours + ' h · ' + L('पुनरावृत्ति ', 'revision ') + (s.rev || 0) + ' h · ' + L('निर्धारित से अधिक ', 'over plan ') + (s.extra || 0) + ' h' + (s.inactive ? ' · ' + L('निष्क्रिय LO ', 'inactive LOs ') + s.inactive + ' h' : '') + '</div>' +
    U.map(function (u) { return '<div class="unitrow"><b>' + u.part + '-' + u.u + '</b><div><div class="small">' + esc(u.name) + ' <span class="tiny muted">' + L('थ्यो ', 'Th ') + pctTxt(u.thPct) + ' · ' + L('प्रै ', 'Pr ') + pctTxt(u.prPct) + '</span></div><div class="heat">' + u.los.map(function (r) { var l = A.data.los[r[1]]; return '<i class="h-' + r[4] + '" title="LO ' + l[3] + ': ' + esc(l[4]) + ' · ' + r[2] + '/' + l[6] + ' h (' + L('थ्यो ', 'th ') + (r[11] || 0) + ' · ' + L('प्रै ', 'pr ') + (r[12] || 0) + ') · ' + LL(LV[r[4]]) + (r[7] ? ' · ' + whyText(r[7]) : '') + '"></i>'; }).join('') + '</div></div><div><div class="bar"><i style="width:' + u.pct + '%"></i></div><span class="tiny">' + u.pct + '%</span></div>' + unitPill(u.status) + '</div>'; }).join('') +
    '</div><div><div class="tools" style="justify-content:flex-end"><button class="btn ghost sm" data-prof="' + esc(s.udise) + '">🏫 ' + L('स्कूल प्रोफ़ाइल', 'School profile') + '</button><button class="btn teal sm" data-cm="' + esc(s.id) + '">💬 ' + L('टिप्पणी लिखें', 'Add comment') + '</button></div><div id="loT_' + s.id + '"></div></div></div>';
  var rows = (A.data.loBySec[s.id] || []);
  table($('#loT_' + s.id, td), 'lo_' + s.id, [
    { l: 'LO', v: function (r) { var l = A.data.los[r[1]]; return l[0] + '-' + l[1] + '.' + l[3]; }, s: function (r) { var l = A.data.los[r[1]]; return (l[0] === 'A' ? 0 : 1000) + l[1] * 50 + l[3]; } },
    { l: L('Learning outcome', 'Learning outcome'), v: function (r) { var l = A.data.los[r[1]]; return LANG === 'hi' && l[5] ? l[5] : l[4]; } },
    { l: L('घंटे', 'Hours'), num: 1, v: function (r) { return r[2]; }, h: function (r) { return r[2] + ' / ' + A.data.los[r[1]][6]; } }, { l: L('प्रगति %', 'Progress %'), num: 1, v: function (r) { return r[5]; } },
    { l: L('थ्योरी %', 'Theory %'), num: 1, v: function (r) { return r[13]; }, h: function (r) { return pctTxt(r[13]) + ' <span class="tiny muted">' + (r[11] || 0) + '/' + A.data.los[r[1]][7] + '</span>'; } },
    { l: L('प्रैक्टिकल %', 'Practical %'), num: 1, v: function (r) { return r[14]; }, h: function (r) { return pctTxt(r[14]) + ' <span class="tiny muted">' + (r[12] || 0) + '/' + A.data.los[r[1]][8] + '</span>'; } },
    { l: L('स्थिति', 'Status'), v: function (r) { return LL(LV[r[4]]); }, h: function (r) { return lvPill(r[4]) + (r[10] === 'full' ? ' <span class="tag">⏱</span>' : ''); } }, { l: L('कारण', 'Reason'), v: function (r) { return whyText(r[7]); } }
  ], rows, { sort: 0, dir: 1, search: false, limit: 300 });
  bindDetailButtons(td);
}
function bindDetailButtons(root) {
  $$('[data-prof]', root).forEach(function (b) { b.onclick = function () { A.sub.profile = { kind: 'school', id: b.dataset.prof }; go('profile'); }; });
  $$('[data-cm]', root).forEach(function (b) { b.onclick = function () { commentModal(b.dataset.cm); }; });
}
function loTable(host, S) {
  var f = A.sub.loF || { st: '', ver: '', part: '' }, set = secSet(S);
  host.innerHTML = '<div class="card"><div class="card-h"><h2>' + L('LO स्थिति (सभी चुने गए सेक्शन)', 'LO status (selected sections)') + '</h2><button class="info" data-info="lostatus">i</button></div>' +
    '<div class="tools" style="margin-bottom:8px"><select id="lfS">' + opt('', L('सभी स्थिति', 'All statuses'), f.st) + opt('n', LL(LV.n), f.st) + opt('s', LL(LV.s), f.st) + opt('g', LL(LV.g), f.st) + opt('done', L('पूर्ण (दोनों)', 'Completed (both)'), f.st) + '</select>' +
    '<select id="lfV">' + opt('', L('सत्यापित + असत्यापित', 'Verified + unverified'), f.ver) + opt('v', L('सिर्फ़ सत्यापित', 'Verified only'), f.ver) + opt('u', L('सिर्फ़ असत्यापित', 'Unverified only'), f.ver) + '</select>' +
    '<select id="lfP">' + opt('', 'Part A + B', f.part) + opt('A', 'Part A', f.part) + opt('B', 'Part B', f.part) + '</select></div><div id="loAll"></div></div>';
  bindInfo(host);
  function redraw() { A.sub.loF = f; loTable(host, S); }
  $('#lfS').onchange = function () { f.st = this.value; redraw(); }; $('#lfV').onchange = function () { f.ver = this.value; redraw(); }; $('#lfP').onchange = function () { f.part = this.value; redraw(); };
  var rows = A.data.lo.filter(function (r) {
    if (!set[r[0]]) return false; var l = A.data.los[r[1]]; if (!l) return false;
    if (f.part && l[0] !== f.part) return false;
    if (f.st === 'n' && r[4] !== 'n') return false; if (f.st === 's' && r[4] !== 's') return false; if (f.st === 'g' && r[4] !== 'g') return false; if (f.st === 'done' && r[4] !== 'v' && r[4] !== 'c') return false;
    if (f.ver === 'v' && r[4] !== 'v') return false; if (f.ver === 'u' && r[4] === 'v') return false;
    return true;
  });
  table($('#loAll'), 'loall', [
    { l: L('स्कूल', 'School'), v: function (r) { return set[r[0]].schoolLabel; } }, { l: 'VT', v: function (r) { return set[r[0]].vtLabel; } }, { l: L('सेक्शन', 'Section'), v: function (r) { return set[r[0]].secLabel; } },
    { l: 'Part', v: function (r) { return A.data.los[r[1]][0]; } }, { l: L('इकाई', 'Unit'), v: function (r) { var l = A.data.los[r[1]]; return l[1] + '. ' + l[2]; } }, { l: 'LO', num: 1, v: function (r) { return A.data.los[r[1]][3]; } },
    { l: 'Learning outcome', v: function (r) { var l = A.data.los[r[1]]; return LANG === 'hi' && l[5] ? l[5] : l[4]; } },
    { l: L('निर्धारित घंटे', 'Planned h'), num: 1, v: function (r) { return A.data.los[r[1]][6]; } }, { l: L('दर्ज घंटे', 'Logged h'), num: 1, v: function (r) { return r[2]; } }, { l: L('प्रगति %', 'Progress %'), num: 1, v: function (r) { return r[5]; } },
    { l: L('थ्योरी घंटे', 'Theory h'), num: 1, v: function (r) { return r[11]; }, h: function (r) { return (r[11] || 0) + '/' + A.data.los[r[1]][7]; } }, { l: L('थ्योरी %', 'Theory %'), num: 1, v: function (r) { return r[13]; } },
    { l: L('प्रैक्टिकल घंटे', 'Practical h'), num: 1, v: function (r) { return r[12]; }, h: function (r) { return (r[12] || 0) + '/' + A.data.los[r[1]][8]; } }, { l: L('प्रैक्टिकल %', 'Practical %'), num: 1, v: function (r) { return r[14]; } },
    { l: L('पुनरावृत्ति घंटे', 'Revision h'), num: 1, v: function (r) { return r[15] || 0; } },
    { l: L('टॉपिक टिक %', 'Topic tick %'), num: 1, v: function (r) { return r[6]; } }, { l: L('गतिविधि टिक %', 'Activity tick %'), num: 1, v: function (r) { return r[16]; } }, { l: L('स्थिति', 'Status'), v: function (r) { return LL(LV[r[4]]); }, h: function (r) { return lvPill(r[4]); } },
    { l: L('सत्यापन', 'Verification'), v: function (r) { return r[4] === 'v' ? L('सत्यापित', 'Verified') : r[4] === 'c' ? L('असत्यापित', 'Unverified') : ''; } },
    { l: L('असत्यापित कारण', 'Why unverified'), v: function (r) { return whyText(r[7]); } }, { l: L('पहला / अंतिम सत्र', 'First / last'), v: function (r) { return r[8] ? fmtD(r[8]) + ' → ' + fmtD(r[9]) : ''; } }
  ], rows, { sort: 0, dir: 1 });
}
function unitTable(host, S) {
  var rows = []; S.forEach(function (s) { unitsOf(s).forEach(function (u) { rows.push({ s: s, u: u }); }); });
  var f = A.sub.unitF || '';
  host.innerHTML = '<div class="card"><div class="card-h"><h2>' + L('इकाई स्थिति', 'Unit status') + '</h2><button class="info" data-info="lostatus">i</button></div><div class="tools" style="margin-bottom:8px"><select id="ufS">' + opt('', L('सभी स्थिति', 'All statuses'), f) + opt('n', LL(ULV.n), f) + opt('s', LL(ULV.s), f) + opt('g', LL(ULV.g), f) + opt('c', LL(ULV.c), f) + opt('v', LL(ULV.v), f) + '</select></div><div id="unAll"></div></div>';
  bindInfo(host); $('#ufS').onchange = function () { A.sub.unitF = this.value; unitTable(host, S); };
  table($('#unAll'), 'units', [
    { l: L('स्कूल', 'School'), v: function (x) { return x.s.schoolLabel; } }, { l: 'VT', v: function (x) { return x.s.vtLabel; } }, { l: L('सेक्शन', 'Section'), v: function (x) { return x.s.secLabel; } },
    { l: 'Part', v: function (x) { return x.u.part; } }, { l: L('इकाई', 'Unit'), num: 1, v: function (x) { return x.u.u; } }, { l: L('इकाई का नाम', 'Unit name'), v: function (x) { return x.u.name; } },
    { l: 'LO', num: 1, v: function (x) { return x.u.los.length; } }, { l: L('सत्यापित LO', 'Verified LOs'), num: 1, v: function (x) { return x.u.st.v || 0; } },
    { l: L('इकाई प्रगति %', 'Unit progress %'), num: 1, v: function (x) { return x.u.pct; }, h: function (x) { return '<div class="bar" style="width:90px;display:inline-block;vertical-align:middle"><i style="width:' + x.u.pct + '%"></i></div> ' + x.u.pct + '%'; } },
    { l: L('थ्योरी %', 'Theory %'), num: 1, v: function (x) { return x.u.thPct; }, h: function (x) { return pctTxt(x.u.thPct); } }, { l: L('प्रैक्टिकल %', 'Practical %'), num: 1, v: function (x) { return x.u.prPct; }, h: function (x) { return pctTxt(x.u.prPct); } },
    { l: L('स्थिति', 'Status'), v: function (x) { return LL(ULV[x.u.status]); }, h: function (x) { return unitPill(x.u.status); } }
  ], rows.filter(function (x) { return !f || x.u.status === f; }), { sort: 0, dir: 1 });
}

/* ======================= 2. Ranking & pending ======================= */
var LEVELS = [['district', 'ज़िला|District'], ['block', 'ब्लॉक|Block'], ['schoolLabel', 'स्कूल|School'], ['vtLabel', 'VT'], ['vtp', 'VTP'], ['jrName', 'जॉब रोल|Job role'], ['sector', 'सेक्टर|Sector']];
PAGE_FN.ranking = function (c) {
  var S = SEC(), lv = A.sub.rankLv || (A.f.district ? 'schoolLabel' : 'district'), by = A.sub.rankBy || 'pace', tab = A.sub.rankTab || 'rank';
  c.innerHTML = '<div class="chips" style="margin-bottom:10px">' + [['rank', 'रैंकिंग|Ranking'], ['plo', 'शेष LO|Pending LOs'], ['pact', 'शेष गतिविधियाँ|Pending activities']].map(function (t) { return '<button class="chip ' + (tab === t[0] ? 'on' : '') + '" data-rt="' + t[0] + '">' + LL(t[1]) + '</button>'; }).join('') + '</div><div id="rk"></div>';
  $$('[data-rt]', c).forEach(function (b) { b.onclick = function () { A.sub.rankTab = b.dataset.rt; PAGE_FN.ranking(c); }; });
  var host = $('#rk');
  if (tab === 'rank') {
    var grp = groupBy(S, function (s) { return s[lv]; }), rows = Object.keys(grp).map(function (k) { var a = agg(grp[k]); a.key = k; a.schools = uniq(grp[k].map(function (s) { return s.udise; })).length; a.vts = uniq(grp[k].map(function (s) { return s.vt; })).length; return a; });
    rows.sort(function (a, b) { return (b[by] === null ? -1 : b[by]) - (a[by] === null ? -1 : a[by]); }); rows.forEach(function (r, i) { r.rank = i + 1; });
    host.innerHTML = '<div class="tools" style="margin-bottom:10px"><b class="small">' + L('स्तर:', 'Level:') + '</b><select id="rkL">' + LEVELS.map(function (x) { return opt(x[0], LL(x[1]), lv); }).join('') + '</select><b class="small">' + L('क्रम:', 'Rank by:') + '</b><select id="rkB">' + opt('pace', 'Pace %', by) + opt('cov', L('कवरेज %', 'Coverage %'), by) + '</select></div>' +
      '<div class="grid g2"><div class="span2">' + card('cRk', L('रैंकिंग चार्ट', 'Ranking chart'), 'ranking') + '</div><div class="span2">' + card('cRkT', L('रैंकिंग तालिका', 'Ranking table'), 'ranking') + '</div></div>';
    bindInfo(host);
    $('#rkL').onchange = function () { A.sub.rankLv = this.value; PAGE_FN.ranking(c); }; $('#rkB').onchange = function () { A.sub.rankBy = this.value; PAGE_FN.ranking(c); };
    var top = rows.slice(0, 30);
    chart(body('cRk'), 'rk', { type: 'bar', data: { labels: top.map(function (r) { return r.key.length > 30 ? r.key.slice(0, 28) + '…' : r.key; }), datasets: [{ label: by === 'pace' ? 'Pace %' : L('कवरेज %', 'Coverage %'), data: top.map(function (r) { return r[by]; }), backgroundColor: top.map(function (r) { return by === 'pace' ? ({ ok: COL.teal, slow: COL.slow, behind: COL.red, na: COL.grey })[r.status] : COL.teal; }) }] },
      options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } } }, top.length > 10 ? 'tall' : '');
    table(body('cRkT'), 'rank_' + lv, [
      { l: '#', num: 1, v: function (r) { return r.rank; } }, { l: LL(LEVELS.filter(function (x) { return x[0] === lv; })[0][1]), v: function (r) { return r.key; } },
      { l: L('स्कूल', 'Schools'), num: 1, v: function (r) { return r.schools; } }, { l: 'VT', num: 1, v: function (r) { return r.vts; } }, { l: L('सेक्शन', 'Sections'), num: 1, v: function (r) { return r.n; } }, { l: L('छात्र', 'Students'), num: 1, v: function (r) { return r.students; } },
      { l: L('कवरेज %', 'Coverage %'), num: 1, v: function (r) { return r.cov; } }, { l: L('घंटे', 'Hours'), num: 1, v: function (r) { return r1(r.hours); } }, { l: L('अपेक्षित', 'Expected'), num: 1, v: function (r) { return r1(r.expected); } },
      { l: 'Pace %', num: 1, v: function (r) { return r.pace; } }, { l: L('स्थिति', 'Status'), v: function (r) { return r.status; }, h: function (r) { return statusPill(r.status); } },
      { l: '🟢/🟡/🔴', v: function (r) { return r.st.ok + '/' + r.st.slow + '/' + r.st.behind; } }, { l: L('सत्यापित LO %', 'Verified LO %'), num: 1, v: function (r) { return pct(r.v, r.loTotal); } },
      { l: L('गतिविधि %', 'Activity %'), num: 1, v: function (r) { return pct(r.actDone, r.actTotal); } }, { l: L('उपचारात्मक', 'Remedial'), num: 1, v: function (r) { return r.remedial; } }
    ], rows, { sort: 0, dir: 1 });
  } else if (tab === 'plo') {
    var set = secSet(S), rows2 = A.data.lo.filter(function (r) { return set[r[0]] && r[4] !== 'v' && A.data.los[r[1]]; });
    host.innerHTML = card('cPlo', L('शेष LO (सत्यापित-पूर्ण को छोड़कर सभी)', 'Pending LOs (all except verified)'), 'lostatus'); bindInfo(host);
    table(body('cPlo'), 'plo', [
      { l: L('ज़िला', 'District'), v: function (r) { return set[r[0]].district; } }, { l: L('स्कूल', 'School'), v: function (r) { return set[r[0]].schoolLabel; } }, { l: 'VT', v: function (r) { return set[r[0]].vtLabel; } }, { l: L('सेक्शन', 'Section'), v: function (r) { return set[r[0]].secLabel; } },
      { l: 'Part', v: function (r) { return A.data.los[r[1]][0]; } }, { l: L('इकाई', 'Unit'), v: function (r) { var l = A.data.los[r[1]]; return l[1] + '. ' + l[2]; } }, { l: 'LO', num: 1, v: function (r) { return A.data.los[r[1]][3]; } },
      { l: 'Learning outcome', v: function (r) { var l = A.data.los[r[1]]; return LANG === 'hi' && l[5] ? l[5] : l[4]; } }, { l: L('घंटे', 'Hours'), v: function (r) { return r[2] + ' / ' + A.data.los[r[1]][6]; }, s: function (r) { return r[5]; } },
      { l: L('स्थिति', 'Status'), v: function (r) { return LL(LV[r[4]]); }, h: function (r) { return lvPill(r[4]); } }, { l: L('कारण', 'Reason'), v: function (r) { return whyText(r[7]); } }
    ], rows2, { sort: 1, dir: 1 });
  } else {
    var set2 = secSet(S), rows3 = A.data.pact.filter(function (r) { return set2[r[0]]; });
    host.innerHTML = card('cPact', L('शेष गतिविधियाँ', 'Pending activities'), 'activities'); bindInfo(host);
    table(body('cPact'), 'pact', [
      { l: L('ज़िला', 'District'), v: function (r) { return set2[r[0]].district; } }, { l: L('स्कूल', 'School'), v: function (r) { return set2[r[0]].schoolLabel; } }, { l: 'VT', v: function (r) { return set2[r[0]].vtLabel; } }, { l: L('सेक्शन', 'Section'), v: function (r) { return set2[r[0]].secLabel; } },
      { l: L('गतिविधि', 'Activity'), v: function (r) { return r[1] === 'visit' ? L('फ़ील्ड / एक्सपोज़र विज़िट', 'Field / exposure visit') : r[1] === 'ojt' ? 'OJT / ' + L('इंटर्नशिप', 'Internship') : r[2]; } },
      { l: L('हुई', 'Done'), num: 1, v: function (r) { return r[3]; } }, { l: L('आवश्यक', 'Required'), num: 1, v: function (r) { return r[4]; } }, { l: L('शेष', 'Pending'), num: 1, v: function (r) { return r[4] - r[3]; } }
    ], rows3, { sort: 7, dir: -1 });
  }
};

/* ======================= 3. VT compliance & remedial ======================= */
PAGE_FN.vt = function (c) {
  var S = SEC(), vtSet = {}; S.forEach(function (s) { vtSet[s.vt] = 1; });
  var V = A.data.vts.filter(function (v) { return vtSet[v.vt] || (!A.f.jr && !A.f.cls && passF({ district: v.district, block: v.block, udise: v.udise, vt: v.vt, vtp: v.vtp, jr: '', cls: '' }, 5)); });
  var set = secSet(S), rem = A.data.rem.filter(function (r) { return set[r[0]]; }), RH = RL.reminder_hours || 48;
  var noEntry = V.filter(function (v) { return v.hoursSince === null || v.hoursSince > RH; }).length;
  c.innerHTML = '<div class="kpis">' + kpi(V.length, 'VT', '') + kpi(V.filter(function (v) { return v.today; }).length + ' / ' + V.length, L('आज check-in', 'Checked in today'), '', 'teal', 'checkin') +
    kpi(pct(sum(V, function (v) { return v.checkinDays; }), sum(V, function (v) { return v.workDays; })) + '%', L('Check-in % (कार्य-दिवस)', 'Check-in % (work days)'), '', 'purple', 'checkin') +
    kpi(noEntry, L(RH + ' घंटे से एंट्री नहीं', 'No entry for ' + RH + ' h'), '', noEntry ? 'red' : 'teal', 'checkin') +
    kpi(pct(sum(V, function (v) { return v.late; }), sum(V, function (v) { return v.entries; })) + '%', L('देर से एंट्री', 'Late entries'), '', 'gold', 'checkin') +
    kpi(rem.length, L('उपचारात्मक छात्र', 'Remedial students'), '', 'red', 'remedial') + '</div>' +
    '<div class="grid g3" style="margin-bottom:14px">' + card('cChk', L('VT-वार check-in %', 'Check-in % by VT'), 'checkin') + card('cWhy', L('कक्षा न लगने के कारण (पीरियड)', 'Why classes were not held (periods)'), 'tt') + card('cRemD', L('उपचारात्मक छात्र – सेक्शन-वार', 'Remedial students by section'), 'remedial') + '</div>' +
    card('cVt', L('VT अनुपालन', 'VT compliance'), 'checkin') + '<div style="height:14px"></div>' + card('cRem', L('उपचारात्मक छात्र (KP ID)', 'Remedial students (KP ID)'), 'remedial');
  bindInfo(c);
  var vs = V.slice().sort(function (a, b) { return a.checkinPct - b.checkinPct; }).slice(0, 40);
  chart(body('cChk'), 'chk', { type: 'bar', data: { labels: vs.map(function (v) { return v.vt + ' ' + (v.name || ''); }), datasets: [{ label: 'Check-in %', data: vs.map(function (v) { return v.checkinPct; }), backgroundColor: vs.map(function (v) { return v.checkinPct >= 90 ? COL.teal : v.checkinPct >= 70 ? COL.slow : COL.red; }) }] }, options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, max: 100 } } } });
  var why = {}; S.forEach(function (s) { Object.keys(s.reasons || {}).forEach(function (k) { var lb = listLabel('not_held_reasons', k); why[lb] = (why[lb] || 0) + s.reasons[k]; }); }); var wk = Object.keys(why);
  chart(body('cWhy'), 'why', { type: 'doughnut', data: { labels: wk.length ? wk : [L('कोई नहीं', 'None')], datasets: [{ data: wk.length ? wk.map(function (k) { return why[k]; }) : [1], backgroundColor: [COL.gold, COL.red, COL.purple, COL.primary, COL.powder, COL.teal, COL.grey, COL.slow, '#9c6b98'] }] } });
  var rs = S.filter(function (s) { return s.remedial; }).sort(function (a, b) { return b.remedial - a.remedial; }).slice(0, 25);
  chart(body('cRemD'), 'remd', { type: 'bar', data: { labels: rs.map(function (s) { return s.secLabel + ' · ' + s.udise; }), datasets: [{ label: L('उपचारात्मक', 'Remedial'), data: rs.map(function (s) { return s.remedial; }), backgroundColor: COL.red }, { label: L('कुल छात्र', 'Students'), data: rs.map(function (s) { return s.students; }), backgroundColor: COL.powder }] }, options: { indexAxis: 'y', scales: { x: { beginAtZero: true } } } });
  table(body('cVt'), 'vts', [
    { l: 'VT', v: function (v) { return v.vt + ' – ' + v.name; } }, { l: L('मोबाइल', 'Mobile'), v: function (v) { return v.mobile; }, h: function (v) { return v.mobile ? '<a href="tel:' + esc(v.mobile) + '">' + esc(v.mobile) + '</a>' : ''; } },
    { l: L('ज़िला', 'District'), v: function (v) { return v.district; } }, { l: L('स्कूल', 'School'), v: function (v) { return (v.school || '') + ' (' + v.udise + ')'; } }, { l: 'VTP', v: function (v) { return v.vtp; } }, { l: L('सेक्शन', 'Sections'), num: 1, v: function (v) { return v.sections; } },
    { l: L('आज check-in', 'Today'), v: function (v) { return v.today ? L('हाँ', 'Yes') : L('नहीं', 'No'); }, h: function (v) { return v.today ? '✅' : '<span class="flag">✕</span>'; } },
    { l: 'Check-in %', num: 1, v: function (v) { return v.checkinPct; }, h: function (v) { return v.checkinPct + '% <span class="tiny muted">(' + v.checkinDays + '/' + v.workDays + ')</span>'; } },
    { l: L('अंतिम सत्र', 'Last session'), v: function (v) { return v.last; }, h: function (v) { return fmtD(v.last) + (v.hoursSince === null || v.hoursSince > RH ? ' <span class="flag">⚑</span>' : ''); } },
    { l: L('टाइम-टेबल पीरियड', 'Timetabled periods'), num: 1, v: function (v) { return v.tt ? v.schedP : ''; } }, { l: L('लगे', 'Held'), num: 1, v: function (v) { return v.tt ? v.heldP : ''; } },
    { l: L('आयोजन %', 'Held %'), num: 1, v: function (v) { return v.tt && v.schedP ? pct(v.heldP, v.schedP) : null; }, h: function (v) { return v.tt ? (v.schedP ? pct(v.heldP, v.schedP) + '%' : '—') : '<span class="tiny muted">' + L('टाइम-टेबल नहीं', 'no timetable') + '</span>'; } },
    { l: L('छूटी एंट्री', 'Missing entries'), num: 1, v: function (v) { return v.missN || 0; }, h: function (v) { return v.missN ? '<span class="flag">' + v.missN + '</span>' : '0'; } },
    { l: L('दैनिक एंट्री', 'Entries'), num: 1, v: function (v) { return v.entries; } }, { l: L('देर से %', 'Late %'), num: 1, v: function (v) { return v.latePct; } }, { l: 'Void', num: 1, v: function (v) { return v.voids; } },
    { l: L('अंतिम sync', 'Last sync'), v: function (v) { return v.lastSync; }, h: function (v) { return fmtDT(v.lastSync); } }, { l: L('फ़ोन पर बाकी', 'Pending on phone'), num: 1, v: function (v) { return v.pending; } },
    { l: L('ऐप वर्ज़न', 'App version'), v: function (v) { return v.appVer || ''; }, h: function (v) { return v.appVer ? (verLt(v.appVer, A.data.appLatest) ? '<span class="flag">' + esc(v.appVer) + ' ⬆</span>' : esc(v.appVer)) : '<span class="tiny muted">—</span>'; } },
    { l: '', v: function () { return ''; }, h: function (v) { return '<button class="btn ghost sm" data-pvt="' + esc(v.vt) + '">' + L('प्रोफ़ाइल', 'Profile') + '</button>'; } }
  ], V, { sort: 7, dir: 1, after: function (t) { $$('[data-pvt]', t).forEach(function (b) { b.onclick = function () { A.sub.profile = { kind: 'vt', id: b.dataset.pvt }; go('profile'); }; }); } });
  table(body('cRem'), 'rem', [
    { l: L('ज़िला', 'District'), v: function (r) { return set[r[0]].district; } }, { l: L('स्कूल', 'School'), v: function (r) { return set[r[0]].schoolLabel; } }, { l: 'VT', v: function (r) { return set[r[0]].vtLabel; } }, { l: L('सेक्शन', 'Section'), v: function (r) { return set[r[0]].secLabel; } },
    { l: 'KP ID', v: function (r) { return r[1]; } }, { l: L('लिंग', 'Gender'), v: function (r) { return r[2]; } }, { l: L('एक्सपोज़र %', 'Exposure %'), num: 1, v: function (r) { return r[3]; } }, { l: L('उपस्थिति %', 'Attendance %'), num: 1, v: function (r) { return r[4]; } },
    { l: L('छूटे LO', 'LOs missed'), num: 1, v: function (r) { return r[5]; } }, { l: L('लगातार छूटे', 'Max consecutive'), num: 1, v: function (r) { return r[6]; } }
  ], rem, { sort: 6, dir: 1 });
};

/* ======================= 4. VE lab & equipment ======================= */
PAGE_FN.lab = function (c) {
  var S = SEC(), schools = {}; S.forEach(function (s) { schools[s.udise + '|' + s.jr] = s; });
  var pairs = Object.keys(schools), labMap = {}; A.data.labs.forEach(function (l) { labMap[l[0] + '|' + l[1]] = l; });
  var yes = 0, no = 0, unk = 0, reasons = {};
  pairs.forEach(function (k) { var l = labMap[k]; if (!l) unk++; else if (l[3] === 'yes') yes++; else { no++; var rs = listLabel('lab_reasons', l[4]); reasons[rs] = (reasons[rs] || 0) + 1; } });
  var nlp = sum(S, function (s) { return s.noLabPrac; });
  var eq = A.data.equip.filter(function (e) { return schools[e[0] + '|' + e[1]]; }), eqSt = { available: 0, missing: 0, broken: 0, '': 0 }; eq.forEach(function (e) { eqSt[e[3] || ''] = (eqSt[e[3] || ''] || 0) + 1; });
  c.innerHTML = '<div class="kpis">' + kpi(pairs.length, L('स्कूल × जॉब रोल', 'School × job role'), '') + kpi(yes, L('VE लैब है', 'Lab available'), pct(yes, pairs.length) + '%', 'teal', 'lab', pct(yes, pairs.length)) +
    kpi(no, L('VE लैब नहीं', 'No lab'), pct(no, pairs.length) + '%', 'red', 'lab') + kpi(unk, L('जानकारी नहीं', 'Not reported'), '', 'gold', 'lab') +
    kpi(nlp, L('बिना लैब प्रायोगिक सत्र', 'Practical sessions without lab'), L('अनुमति है – जाँच हेतु', 'allowed – for review'), nlp ? 'red' : 'teal', 'lab') +
    kpi(pct(eqSt.available, eq.length) + '%', L('उपकरण उपलब्ध', 'Equipment available'), eqSt.available + ' / ' + eq.length + ' · ' + L('अनुपलब्ध ', 'missing ') + eqSt.missing + ' · ' + L('खराब ', 'broken ') + eqSt.broken, 'purple', 'lab', pct(eqSt.available, eq.length)) + '</div>' +
    '<div class="grid g2" style="margin-bottom:14px">' + card('cLabR', L('लैब न होने के कारण', 'Reasons for no lab'), 'lab') + card('cEqJ', L('उपकरण स्थिति – जॉब रोल-वार', 'Equipment status by job role'), 'lab') + '</div>' +
    card('cLabT', L('स्कूल-जॉब रोल लैब स्थिति', 'Lab status by school & job role'), 'lab') + '<div style="height:14px"></div>' + card('cEqT', L('अनुपलब्ध / खराब उपकरण', 'Missing / broken equipment'), 'lab');
  bindInfo(c);
  var rk = Object.keys(reasons);
  chart(body('cLabR'), 'labr', { type: 'doughnut', data: { labels: rk.length ? rk : [L('कोई नहीं', 'None')], datasets: [{ data: rk.length ? rk.map(function (k) { return reasons[k]; }) : [1], backgroundColor: [COL.red, COL.gold, COL.purple, COL.powder, COL.primary, COL.grey, COL.teal] }] } });
  var byJr = {}; eq.forEach(function (e) { var s = schools[e[0] + '|' + e[1]]; var k = s ? s.jrName : e[1]; byJr[k] = byJr[k] || { available: 0, missing: 0, broken: 0 }; if (byJr[k][e[3]] !== undefined) byJr[k][e[3]]++; });
  var jk = Object.keys(byJr);
  chart(body('cEqJ'), 'eqj', { type: 'bar', data: { labels: jk, datasets: [{ label: L('उपलब्ध', 'Available'), data: jk.map(function (k) { return byJr[k].available; }), backgroundColor: COL.teal }, { label: L('अनुपलब्ध', 'Missing'), data: jk.map(function (k) { return byJr[k].missing; }), backgroundColor: COL.gold }, { label: L('खराब', 'Broken'), data: jk.map(function (k) { return byJr[k].broken; }), backgroundColor: COL.red }] }, options: { indexAxis: 'y', scales: { x: { stacked: true }, y: { stacked: true } } } });
  table(body('cLabT'), 'labs', [
    { l: L('ज़िला', 'District'), v: function (k) { return schools[k].district; } }, { l: L('स्कूल', 'School'), v: function (k) { return schools[k].schoolLabel; } }, { l: 'VT', v: function (k) { return schools[k].vtLabel; } }, { l: L('जॉब रोल', 'Job role'), v: function (k) { return schools[k].jrName; } },
    { l: L('VE लैब', 'VE lab'), v: function (k) { var l = labMap[k]; return !l ? L('जानकारी नहीं', 'Not reported') : l[3] === 'yes' ? L('हाँ', 'Yes') : L('नहीं', 'No'); }, h: function (k) { var l = labMap[k]; return !l ? '<span class="muted">—</span>' : l[3] === 'yes' ? '✅ ' + L('हाँ', 'Yes') : '<span class="flag">✕ ' + L('नहीं', 'No') + '</span>'; } },
    { l: L('कारण', 'Reason'), v: function (k) { var l = labMap[k]; return l && l[3] === 'no' ? listLabel('lab_reasons', l[4]) : ''; } }, { l: L('टिप्पणी', 'Remarks'), v: function (k) { var l = labMap[k]; return l ? l[5] : ''; } },
    { l: L('बिना लैब प्रायोगिक सत्र', 'Practical w/o lab'), num: 1, v: function (k) { return sum(S.filter(function (s) { return s.udise + '|' + s.jr === k; }), function (s) { return s.noLabPrac; }); } },
    { l: L('उपकरण उपलब्ध', 'Equipment available'), v: function (k) { var e = eq.filter(function (x) { return x[0] + '|' + x[1] === k; }); return e.filter(function (x) { return x[3] === 'available'; }).length + ' / ' + e.length; } }
  ], pairs, { sort: 4, dir: 1 });
  table(body('cEqT'), 'eq', [
    { l: L('स्कूल', 'School'), v: function (e) { return schools[e[0] + '|' + e[1]].schoolLabel; } }, { l: L('जॉब रोल', 'Job role'), v: function (e) { return schools[e[0] + '|' + e[1]].jrName; } }, { l: L('उपकरण', 'Item'), v: function (e) { return e[2] + (e[4] ? ' *' : ''); } },
    { l: L('स्थिति', 'Status'), v: function (e) { return { missing: L('अनुपलब्ध', 'Missing'), broken: L('खराब', 'Broken'), '': L('दर्ज नहीं', 'Not recorded') }[e[3]] || e[3]; } }
  ], eq.filter(function (e) { return e[3] !== 'available'; }), { sort: 0, dir: 1 });
};

/* ======================= 5. Weekly trend ======================= */
PAGE_FN.trend = function (c) {
  var S = SEC(), set = secSet(S), W = {};
  A.data.weeks.forEach(function (r) { if (!set[r[0]]) return; var w = W[r[1]] = W[r[1]] || { h: 0, th: 0, pr: 0, rev: 0, held: 0, not: 0, pres: 0, poss: 0 }; w.h += r[2]; w.th += r[3]; w.pr += r[4]; w.held += r[5]; w.not += r[6]; w.pres += r[7]; w.poss += r[8]; w.rev += r[9] || 0; });
  var weeks = Object.keys(W).sort(); if (!weeks.length) { c.innerHTML = '<div class="card empty">' + L('अभी कोई सत्र दर्ज नहीं।', 'No sessions yet.') + '</div>'; return; }
  var first = weeks[0], last = A.data.meta.today, all = []; for (var d = new Date(first + 'T00:00:00Z'); d.toISOString().slice(0, 10) <= last && all.length < 120; d.setUTCDate(d.getUTCDate() + 7)) all.push(d.toISOString().slice(0, 10));
  var cum = 0, rows = all.map(function (w) {
    var x = W[w] || { h: 0, th: 0, pr: 0, rev: 0, held: 0, not: 0, pres: 0, poss: 0 }; cum += x.h;
    var end = new Date(w + 'T00:00:00'); end.setDate(end.getDate() + 6); var e = end.getTime();
    var exp = sum(S, function (s) { var a = new Date(s.ts + 'T00:00:00').getTime(), b = new Date(s.te + 'T00:00:00').getTime(); return s.P * Math.max(0, Math.min(1, (e - a) / Math.max(864e5, b - a))); });
    return { w: w, h: r1(x.h), th: r1(x.th), pr: r1(x.pr), rev: r1(x.rev), held: x.held, not: x.not, poss: x.poss, att: pct(x.pres, x.poss), cum: r1(cum), exp: r1(exp), pace: exp > 0 ? Math.round(cum / exp * 100) : null };
  });
  c.innerHTML = '<div class="grid g2" style="margin-bottom:14px">' + card('cT1', L('हर सप्ताह के घंटे (थ्योरी / प्रैक्टिकल)', 'Hours per week (theory / practical)'), 'trend') + card('cT2', L('संचयी घंटे बनाम अपेक्षित', 'Cumulative hours vs expected'), 'trend') +
    card('cT3', L('सत्र आयोजित / नहीं हुए', 'Sessions held / not held'), 'trend') + card('cT4', L('उपस्थिति % व Pace %', 'Attendance % & pace %'), 'trend') + '</div>' + card('cTT', L('साप्ताहिक तालिका', 'Weekly table'), 'trend');
  bindInfo(c);
  var lab = rows.map(function (r) { return fmtD(r.w); });
  chart(body('cT1'), 't1', { type: 'bar', data: { labels: lab, datasets: [{ label: L('थ्योरी', 'Theory'), data: rows.map(function (r) { return r.th; }), backgroundColor: COL.primary }, { label: L('प्रैक्टिकल', 'Practical'), data: rows.map(function (r) { return r.pr; }), backgroundColor: COL.teal }, { label: L('पुनरावृत्ति', 'Revision'), data: rows.map(function (r) { return r.rev; }), backgroundColor: COL.grey }] }, options: { scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } } } });
  chart(body('cT2'), 't2', { type: 'line', data: { labels: lab, datasets: [{ label: L('दर्ज (संचयी)', 'Logged (cumulative)'), data: rows.map(function (r) { return r.cum; }), borderColor: COL.teal, backgroundColor: 'rgba(30,132,129,.12)', fill: true, tension: .2 }, { label: L('अपेक्षित (संचयी)', 'Expected (cumulative)'), data: rows.map(function (r) { return r.exp; }), borderColor: COL.gold, borderDash: [6, 4], tension: .2 }] } });
  chart(body('cT3'), 't3', { type: 'bar', data: { labels: lab, datasets: [{ label: L('आयोजित', 'Held'), data: rows.map(function (r) { return r.held; }), backgroundColor: COL.teal }, { label: L('नहीं हुए', 'Not held'), data: rows.map(function (r) { return r.not; }), backgroundColor: COL.red }] }, options: { scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } } } });
  chart(body('cT4'), 't4', { type: 'line', data: { labels: lab, datasets: [{ label: L('उपस्थिति %', 'Attendance %'), data: rows.map(function (r) { return r.poss ? r.att : null; }), borderColor: COL.purple, tension: .2, spanGaps: true }, { label: 'Pace %', data: rows.map(function (r) { return r.pace; }), borderColor: COL.primary, tension: .2 }] }, options: { scales: { y: { beginAtZero: true } } } });
  table(body('cTT'), 'weeks', [
    { l: L('सप्ताह (सोमवार)', 'Week (Mon)'), v: function (r) { return r.w; }, h: function (r) { return fmtD(r.w); } }, { l: L('घंटे', 'Hours'), num: 1, v: function (r) { return r.h; } }, { l: L('थ्योरी', 'Theory'), num: 1, v: function (r) { return r.th; } }, { l: L('प्रैक्टिकल', 'Practical'), num: 1, v: function (r) { return r.pr; } }, { l: L('पुनरावृत्ति', 'Revision'), num: 1, v: function (r) { return r.rev; } },
    { l: L('आयोजित', 'Held'), num: 1, v: function (r) { return r.held; } }, { l: L('नहीं हुए', 'Not held'), num: 1, v: function (r) { return r.not; } }, { l: L('उपस्थिति %', 'Attendance %'), num: 1, v: function (r) { return r.att; } },
    { l: L('संचयी घंटे', 'Cumulative'), num: 1, v: function (r) { return r.cum; } }, { l: L('अपेक्षित', 'Expected'), num: 1, v: function (r) { return r.exp; } }, { l: 'Pace %', num: 1, v: function (r) { return r.pace; } }
  ], rows, { sort: 0, dir: -1, search: false });
};

/* ======================= 6. Data quality ======================= */
var QT = { dup: ['दोहरी एंट्री|Duplicate', COL.red], late: ['देर से एंट्री|Late entry', COL.gold], nophoto: ['प्रायोगिक बिना फ़ोटो|Practical w/o photo', COL.purple], rush: ['जल्दी पूर्ण LO|Rushed LO', COL.red], drag: ['लंबा खिंचा LO|Dragging LO', COL.slow],
  gps: ['GPS कमज़ोर|Weak GPS', COL.powder], nogps: ['बिना लोकेशन check-in|Check-in without location', COL.red], miss: ['छूटी एंट्री (टाइम-टेबल)|Missing entry (timetable)', COL.red], ttdiff: ['टाइम-टेबल से अलग पीरियड|Periods differ from timetable', COL.gold], full: ['घंटे पूरे, स्थिति बाकी|Hours done, not marked complete', COL.gold], nosec: ['सेक्शन सर्वर पर नहीं|Section missing on server', COL.purple], nolab: ['बिना लैब प्रायोगिक|Practical w/o lab', COL.primary], appdiff: ['ऐप बनाम सर्वर अंतर|App vs server diff', COL.teal], void: ['Void एंट्री|Void entry', COL.grey],
  dupphoto: ['दोहराई फ़ोटो|Re-used photo', COL.red], bulkback: ['एक दिन में कई पुरानी तारीख की एंट्री|Many back-dated entries in a day', COL.slow], oldapp: ['पुराना ऐप वर्ज़न|Old app version', COL.powder],
  lowcov: ['कम कवरेज पर आकलन|Assessment at low coverage', COL.gold], untaught: ['बिना पढ़ाई इकाई का आकलन|Assessment of untaught unit', COL.gold], samemk: ['सबके एक जैसे अंक|Identical marks', COL.red], retest: ['पुनः आकलन|Re-test', COL.grey],
  visitnear: ['विज़िट फ़ोटो स्कूल के पास|Visit photo near school', COL.red], visitnogps: ['विज़िट बिना लोकेशन|Visit without location', COL.slow], durodd: ['असामान्य अवधि|Unusual duration', COL.gold], ojtlate: ['OJT पूर्ण नहीं भरी|OJT not completed', COL.red], visitlate: ['योजना वाली विज़िट बाकी|Planned visit pending', COL.slow] };
function QL(k) { return LL((QT[k] || [k])[0]); }
PAGE_FN.quality = function (c) {
  var S = SEC(), set = secSet(S), vtSet = {}; S.forEach(function (s) { vtSet[s.vt] = 1; });
  var Q = A.data.quality.concat((A.data.miss || []).map(function (m) { return ['miss', m[0], '', m[1], m[2] + L(' पीरियड', ' period(s)')]; })).filter(function (q) { return q[1] ? set[q[1]] : vtSet[String(q[4]).split(' · ')[0]]; }), cnt = {}; Q.forEach(function (q) { cnt[q[0]] = (cnt[q[0]] || 0) + 1; });
  var ft = A.sub.qType || '', tab = A.sub.qTab || 'issues';
  c.innerHTML = '<div class="kpis">' + Object.keys(QT).map(function (k) { return '<div class="kpi" style="border-top-color:' + QT[k][1] + ';cursor:pointer" data-qt="' + k + '"><div class="v">' + (cnt[k] || 0) + '</div><div class="l">' + LL(QT[k][0]) + '</div></div>'; }).join('') + '</div>' +
    '<div class="chips" style="margin-bottom:10px">' + [['issues', 'सभी मुद्दे|All issues'], ['photos', 'साप्ताहिक फ़ोटो जाँच|Weekly photo check'], ['app', 'ऐप बनाम सर्वर|App vs server']].map(function (t) { return '<button class="chip ' + (tab === t[0] ? 'on' : '') + '" data-qtab="' + t[0] + '">' + LL(t[1]) + '</button>'; }).join('') + '</div><div id="qBody"></div>';
  $$('[data-qt]', c).forEach(function (b) { b.onclick = function () { A.sub.qType = A.sub.qType === b.dataset.qt ? '' : b.dataset.qt; A.sub.qTab = 'issues'; PAGE_FN.quality(c); }; });
  $$('[data-qtab]', c).forEach(function (b) { b.onclick = function () { A.sub.qTab = b.dataset.qtab; PAGE_FN.quality(c); }; });
  var host = $('#qBody');
  if (tab === 'issues') {
    host.innerHTML = card('cQ', L('मुद्दों की सूची', 'Issue list') + (ft ? ' – ' + LL(QT[ft][0]) : ''), 'quality', '<select id="qF" style="width:auto">' + opt('', L('सभी प्रकार', 'All types'), ft) + Object.keys(QT).map(function (k) { return opt(k, LL(QT[k][0]), ft); }).join('') + '</select>');
    bindInfo(host); $('#qF').onchange = function () { A.sub.qType = this.value; PAGE_FN.quality(c); };
    table(body('cQ'), 'quality', [
      { l: L('प्रकार', 'Type'), v: function (q) { return QL(q[0]); }, h: function (q) { var c2 = (QT[q[0]] || ['', COL.grey])[1]; return '<span class="pill" style="background:' + c2 + '22;color:' + c2 + '">' + esc(QL(q[0])) + '</span>'; } },
      { l: L('ज़िला', 'District'), v: function (q) { return q[1] ? set[q[1]].district : ''; } }, { l: L('स्कूल', 'School'), v: function (q) { return q[1] ? set[q[1]].schoolLabel : ''; } }, { l: 'VT', v: function (q) { return q[1] ? set[q[1]].vtLabel : String(q[4]).split(' · ')[0]; } },
      { l: L('सेक्शन', 'Section'), v: function (q) { return q[1] ? set[q[1]].secLabel : ''; } }, { l: L('तारीख', 'Date'), v: function (q) { return q[3]; }, h: function (q) { return fmtD(q[3]); } },
      { l: L('रिकॉर्ड / LO', 'Record / LO'), v: function (q) { var l = A.data.los[q[2]]; return l ? l[0] + '-' + l[1] + '.' + l[3] + ' ' + l[4] : q[2]; } }, { l: L('विवरण', 'Detail'), v: function (q) { return q[4]; } }
    ], Q.filter(function (q) { return !ft || q[0] === ft; }), { sort: 5, dir: -1 });
  } else if (tab === 'photos') {
    // fixed weekly sample: same 12 photos for everyone during a week, new set next week
    var T = A.data.meta.today || '', d0 = T ? new Date(T + 'T00:00:00') : new Date(), from = new Date(d0.getTime() - 7 * 864e5).toISOString().slice(0, 10), wk = Math.floor(d0.getTime() / (7 * 864e5));
    var hs = function (x) { var h = 2166136261; for (var i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    var pool = A.data.sessions.filter(function (r) { return r[9] && !r[12] && set[r[1]] && r[2] >= from; }).map(function (r) { return { ph: r[9], sec: r[1], date: r[2], what: L('दैनिक सत्र', 'Session') + (r[5] ? ' · ' + r[5] : '') }; })
      .concat(A.data.acts.filter(function (r) { return r[14] && !r[15] && set[r[1]] && r[3] >= from; }).map(function (r) { return { ph: r[14], sec: r[1], date: r[3], what: actLabel(r) }; }));
    pool.sort(function (a, b) { return hs(wk + a.ph) - hs(wk + b.ph); });
    var smp = pool.slice(0, 12);
    host.innerHTML = card('cPh', L('इस सप्ताह का फ़ोटो नमूना', "This week's photo sample") + ' (' + smp.length + '/' + pool.length + ')', 'photos'); bindInfo(host);
    body('cPh').innerHTML = smp.length ? '<div class="photos">' + smp.map(function (x) { var s2 = set[x.sec]; return '<div>' + photoBox(x.ph, fmtD(x.date) + ' · ' + x.what) + '<div class="tiny">' + esc(s2.schoolLabel) + '<br>' + esc(s2.secLabel) + ' · ' + esc(s2.vt) + '</div><button class="btn ghost sm" data-phc="' + esc(x.sec) + '">💬 ' + L('टिप्पणी', 'Comment') + '</button></div>'; }).join('') + '</div>' : '<div class="empty">' + L('पिछले 7 दिन में कोई फ़ोटो नहीं', 'No photos in the last 7 days') + '</div>';
    bindPhotos(host); $$('[data-phc]', host).forEach(function (b) { b.onclick = function () { commentModal(b.dataset.phc); }; });
  } else {
    host.innerHTML = card('cApp', L('ऐप बनाम सर्वर गणना', 'App vs server calculation'), 'appdiff'); bindInfo(host);
    table(body('cApp'), 'appdiff', [
      { l: L('स्कूल', 'School'), v: function (s) { return s.schoolLabel; } }, { l: 'VT', v: function (s) { return s.vtLabel; } }, { l: L('सेक्शन', 'Section'), v: function (s) { return s.secLabel; } },
      { l: L('मिलान', 'Match'), v: function (s) { return s.match; }, h: function (s) { return s.match === 'OK' ? '✅' : s.match === 'DIFF' ? '<span class="flag">⚠ ' + L('अंतर', 'Diff') + '</span>' : '<span class="muted">' + L('ऐप सारांश नहीं', 'No app summary') + '</span>'; } },
      { l: L('कवरेज ऐप/सर्वर', 'Coverage app/server'), v: function (s) { return (s.app ? s.app.cov : '—') + ' / ' + s.cov; } }, { l: L('घंटे ऐप/सर्वर', 'Hours app/server'), v: function (s) { return (s.app ? s.app.hours : '—') + ' / ' + s.hours; } },
      { l: L('Pace ऐप/सर्वर', 'Pace app/server'), v: function (s) { return (s.app ? s.app.pace : '—') + ' / ' + (s.pace === null ? '—' : s.pace); } }, { l: L('ऐप सारांश समय', 'App summary at'), v: function (s) { return s.app ? s.app.at : ''; }, h: function (s) { return s.app ? fmtDT(new Date(s.app.at).getTime()) : '—'; } },
      { l: L('ऐप संस्करण', 'App version'), v: function (s) { return s.app ? s.app.ver : ''; } }, { l: L('विवरण', 'Detail'), v: function (s) { return s.diff; } }
    ], S, { sort: 3, dir: 1 });
  }
};

/* ======================= 7. School / VT profile ======================= */
PAGE_FN.profile = function (c) {
  var S = SEC(), p = A.sub.profile || (A.f.vt ? { kind: 'vt', id: A.f.vt } : A.f.udise ? { kind: 'school', id: A.f.udise } : null);
  var schools = {}, vts = {}; S.forEach(function (s) { schools[s.udise] = s.schoolLabel; vts[s.vt] = s.vtLabel; });
  c.innerHTML = '<div class="card" style="margin-bottom:14px"><div class="tools"><b>' + L('प्रोफ़ाइल चुनें:', 'Choose profile:') + '</b><select id="pS" style="width:auto;max-width:360px"><option value="">— ' + L('स्कूल', 'School') + ' —</option>' + Object.keys(schools).sort(function (a, b) { return schools[a].localeCompare(schools[b]); }).map(function (k) { return opt(k, schools[k], p && p.kind === 'school' ? p.id : ''); }).join('') + '</select>' +
    '<select id="pV" style="width:auto;max-width:300px"><option value="">— VT —</option>' + Object.keys(vts).sort().map(function (k) { return opt(k, vts[k], p && p.kind === 'vt' ? p.id : ''); }).join('') + '</select></div></div><div id="pBody"></div>';
  $('#pS').onchange = function () { A.sub.profile = this.value ? { kind: 'school', id: this.value } : null; PAGE_FN.profile(c); };
  $('#pV').onchange = function () { A.sub.profile = this.value ? { kind: 'vt', id: this.value } : null; PAGE_FN.profile(c); };
  var host = $('#pBody');
  if (!p) { host.innerHTML = '<div class="card empty">' + L('ऊपर से कोई स्कूल या VT चुनें – या किसी तालिका में "प्रोफ़ाइल" दबाएँ।', 'Pick a school or VT above – or press "Profile" in any table.') + '</div>'; return; }
  var mine = A.data.sections.filter(function (s) { return p.kind === 'school' ? s.udise === p.id : s.vt === p.id; });
  if (!mine.length) { host.innerHTML = '<div class="card empty">' + L('इस प्रोफ़ाइल के सेक्शन नहीं मिले।', 'No sections for this profile.') + '</div>'; return; }
  var g = agg(mine), s0 = mine[0], vtIds = uniq(mine.map(function (s) { return s.vt; })), V = vtIds.map(function (v) { return A.data.vtById[v]; }).filter(Boolean), set = secSet(mine);
  var ses = A.data.sessions.filter(function (r) { return set[r[1]]; }).sort(function (a, b) { return a[2] < b[2] ? 1 : -1; });
  var acts = A.data.acts.filter(function (r) { return set[r[1]] && !r[15]; }).sort(function (a, b) { return a[3] < b[3] ? 1 : -1; });
  var chk = A.data.checkins.filter(function (r) { return vtIds.indexOf(r[0]) >= 0; }).sort(function (a, b) { return a[1] < b[1] ? 1 : -1; });
  var cms = A.data.comments.filter(function (x) { return set[x.secId]; });
  host.innerHTML = '<div class="card" style="margin-bottom:14px"><h2>' + esc(p.kind === 'school' ? s0.schoolLabel : s0.vtLabel) + '</h2><div class="small muted">' + esc(s0.district) + ' · ' + esc(s0.block) + ' · VTP: ' + esc(s0.vtp) + '</div>' +
    '<div class="small" style="margin-top:6px">' + V.map(function (v) { return '<b>' + esc(v.vt + ' – ' + v.name) + '</b> · 📞 ' + (v.mobile ? '<a href="tel:' + esc(v.mobile) + '">' + esc(v.mobile) + '</a>' : '—') + ' · ' + (p.kind === 'vt' ? esc(v.school) + ' (' + esc(v.udise) + ') · ' : '') + 'check-in ' + v.checkinPct + '% · ' + L('अंतिम सत्र ', 'last session ') + fmtD(v.last) + ' · ' + L('अंतिम sync ', 'last sync ') + fmtDT(v.lastSync); }).join('<br>') + '</div></div>' +
    '<div class="kpis">' + kpi(mine.length, L('सेक्शन', 'Sections'), '') + kpi(g.students, L('छात्र', 'Students'), '', 'purple') + kpi(g.cov + '%', L('कवरेज', 'Coverage'), L('समय बीता ', 'elapsed ') + g.el + '%', 'teal', 'coverage', g.cov, g.el) +
    kpi(g.pace === null ? '—' : g.pace + '%', 'Pace', statusPill(g.status), g.status === 'ok' ? 'teal' : 'red', 'pace') + kpi(g.v + ' / ' + g.loTotal, L('सत्यापित LO', 'Verified LOs'), '', 'teal', 'lostatus') + kpi(g.remedial, L('उपचारात्मक', 'Remedial'), '', 'red', 'remedial') + '</div>' +
    '<div class="card" style="margin-bottom:14px"><div class="card-h"><h2>' + L('सेक्शन व इकाई स्थिति', 'Sections & unit status') + '</h2><button class="info" data-info="lostatus">i</button></div><div id="pSec"></div></div>' +
    '<div class="grid g2" style="margin-bottom:14px">' + card('pSes', L('हाल के दैनिक सत्र (फ़ोटो सहित)', 'Recent sessions (with photos)'), 'quality') + card('pAct', L('गतिविधियाँ', 'Activities'), 'activities') + '</div>' +
    '<div class="grid g2">' + card('pCm', L('टिप्पणियाँ', 'Comments'), 'comments') + card('pChk', 'Check-in' + (A.user.role === 'SuperAdmin' ? ' (selfie)' : ''), 'checkin') + '</div>';
  bindInfo(host);
  sectionTable($('#pSec'), mine);
  var sp = ses.filter(function (r) { return r[9]; }).slice(0, 12);
  body('pSes').innerHTML = (sp.length ? '<div class="photos" style="margin-bottom:10px">' + sp.map(function (r) { return photoBox(r[9], fmtD(r[2]) + ' · ' + (set[r[1]] ? set[r[1]].secLabel : '')); }).join('') + '</div>' : '') + '<div id="pSesT"></div>';
  table($('#pSesT'), 'pses', [
    { l: L('तारीख', 'Date'), v: function (r) { return r[2]; }, h: function (r) { return fmtD(r[2]) + (r[10] ? ' <span class="tag">' + L('देर', 'late') + '</span>' : '') + (r[12] ? ' <span class="tag">Void</span>' : ''); } }, { l: L('सेक्शन', 'Section'), v: function (r) { return set[r[1]].secLabel; } },
    { l: L('हुआ', 'Held'), v: function (r) { return r[3] ? L('हाँ', 'Yes') + ' · ' + r[5] : L('नहीं', 'No') + (r[14] ? ' – ' + listLabel('not_held_reasons', r[14].split(':')[0]) : ''); } }, { l: L('घंटे', 'Hours'), num: 1, v: function (r) { return r[4]; } }, { l: L('थ्यो/प्रै/पुन', 'Th/Pr/Rev'), v: function (r) { return r[3] ? (r[16] || 0) + ' / ' + (r[17] || 0) + ' / ' + (r[18] || 0) : ''; } },
    { l: 'LO', v: function (r) { return String(r[6]).split(',').filter(Boolean).map(function (id) { var l = A.data.los[id]; return l ? l[0] + '-' + l[1] + '.' + l[3] : id; }).join(', '); } }, { l: L('उपस्थित', 'Present'), v: function (r) { return r[3] ? r[7] + '/' + r[8] : ''; } }, { l: L('चेतावनी', 'Warnings'), v: function (r) { return r[11]; } }
  ], ses, { sort: 0, dir: -1, search: false, limit: 30 });
  body('pAct').innerHTML = (acts.some(function (r) { return r[14]; }) ? '<div class="photos" style="margin-bottom:10px">' + acts.filter(function (r) { return r[14]; }).slice(0, 8).map(function (r) { return photoBox(r[14], fmtD(r[3]) + ' · ' + actLabel(r)); }).join('') + '</div>' : '') + '<div id="pActT"></div>';
  table($('#pActT'), 'pact_p', [
    { l: L('तारीख', 'Date'), v: function (r) { return r[3]; }, h: function (r) { return fmtD(r[3]); } }, { l: L('प्रकार', 'Type'), v: function (r) { return actLabel(r); } }, { l: L('सेक्शन', 'Section'), v: function (r) { return set[r[1]].secLabel; } },
    { l: L('संस्था / वक्ता', 'Org / expert'), v: function (r) { var o = A.data.orgById[r[6]], x = A.data.expById[r[8]]; return (o ? o[3] : r[7]) + (x ? ' · ' + x[2] : r[9] ? ' · ' + r[9] : ''); } }, { l: L('उपस्थित', 'Present'), v: function (r) { return r[11] + '/' + r[12]; } }
  ], acts, { sort: 0, dir: -1, search: false, limit: 30 });
  bindPhotos(host);
  renderComments(body('pCm'), cms, mine);
  body('pChk').innerHTML = (A.user.role === 'SuperAdmin' && chk.some(function (r) { return r[4]; }) ? '<div class="photos" style="margin-bottom:10px">' + chk.filter(function (r) { return r[4]; }).slice(0, 8).map(function (r) { return photoBox(r[4], r[0] + ' · ' + fmtD(r[1]) + ' ' + r[2]); }).join('') + '</div>' : '') + '<div id="pChkT"></div>';
  table($('#pChkT'), 'pchk', [{ l: 'VT', v: function (r) { return r[0]; } }, { l: L('तारीख', 'Date'), v: function (r) { return r[1]; }, h: function (r) { return fmtD(r[1]); } }, { l: L('समय', 'Time'), v: function (r) { return r[2]; } }, { l: L('GPS सटीकता (मी.)', 'GPS accuracy (m)'), num: 1, v: function (r) { return r[3] ? Math.round(r[3]) : ''; } }], chk, { sort: 1, dir: -1, search: false, limit: 20 });
  bindPhotos(body('pChk'));
};
function actLabel(r) { return r[2] === 'visit' ? L('फ़ील्ड विज़िट', 'Field visit') : r[2] === 'guest' ? L('गेस्ट लेक्चर', 'Guest lecture') : r[2] === 'ojt' ? 'OJT' : (r[5] || L('आकलन/कार्यक्रम', 'Event')); }

/* ======================= 8. Industry linkage ======================= */
PAGE_FN.industry = function (c) {
  var S = SEC(), set = secSet(S), dists = {}; S.forEach(function (s) { dists[String(s.district).toUpperCase()] = 1; });
  var filt = Object.keys(A.f).some(function (k) { return A.f[k]; });
  var acts = A.data.acts.filter(function (r) { return set[r[1]] && !r[15]; }), ind = acts.filter(function (r) { return r[2] === 'ojt' || r[2] === 'visit' || r[2] === 'guest'; });
  var orgs = A.data.orgs.filter(function (o) { return !filt || dists[String(o[1]).toUpperCase()]; }), exps = A.data.experts.filter(function (x) { return !filt || String(x[1]).toUpperCase().split(/,\s*/).some(function (d) { return dists[d]; }) || dists[String(x[7]).toUpperCase()]; });
  var byOrg = {}, byExp = {}; ind.forEach(function (r) { if (r[6]) { var o = byOrg[r[6]] = byOrg[r[6]] || { ojt: 0, visit: 0, guest: 0, students: 0 }; o[r[2]]++; o.students += Number(r[11]) || 0; } if (r[8]) { var e = byExp[r[8]] = byExp[r[8]] || { guest: 0, students: 0 }; e.guest++; e.students += Number(r[11]) || 0; } });
  var cnt = { ojt: 0, visit: 0, guest: 0 }, studs = { ojt: 0, visit: 0, guest: 0 }; ind.forEach(function (r) { cnt[r[2]]++; studs[r[2]] += Number(r[11]) || 0; });
  c.innerHTML = '<div class="kpis">' + kpi(orgs.length, L('संस्थाएँ (मास्टर)', 'Organisations'), L('सक्रिय (कम से कम 1 गतिविधि) ', 'Active (≥1 activity) ') + Object.keys(byOrg).length, 'teal', 'industry') + kpi(exps.length, L('वक्ता / विशेषज्ञ', 'Experts'), L('स्वतंत्र ', 'Independent ') + exps.filter(function (x) { return x[4] === 'Independent'; }).length, 'purple', 'industry') +
    kpi(cnt.visit, L('फ़ील्ड / एक्सपोज़र विज़िट', 'Field / exposure visits'), studs.visit + ' ' + L('छात्र-उपस्थिति', 'student attendances'), 'gold', 'industry') + kpi(cnt.ojt, 'OJT', studs.ojt + ' ' + L('छात्र', 'students'), 'teal', 'industry') + kpi(cnt.guest, L('गेस्ट लेक्चर', 'Guest lectures'), studs.guest + ' ' + L('छात्र-उपस्थिति', 'student attendances'), 'purple', 'industry') + '</div>' +
    '<div class="grid g2" style="margin-bottom:14px">' + card('cI1', L('ज़िला-वार उद्योग गतिविधियाँ', 'Industry activities by district'), 'industry') + card('cI2', L('संस्थाएँ – प्रकार', 'Organisations by type'), 'industry') + '</div>' +
    card('cIO', L('संस्थाएँ', 'Organisations'), 'industry') + '<div style="height:14px"></div>' + card('cIE', L('वक्ता / विशेषज्ञ', 'Experts'), 'industry');
  bindInfo(c);
  var bd = {}; ind.forEach(function (r) { var d = set[r[1]].district || '—'; bd[d] = bd[d] || { ojt: 0, visit: 0, guest: 0 }; bd[d][r[2]]++; }); var dk = Object.keys(bd).sort();
  chart(body('cI1'), 'i1', { type: 'bar', data: { labels: dk, datasets: [{ label: L('विज़िट', 'Visits'), data: dk.map(function (d) { return bd[d].visit; }), backgroundColor: COL.gold }, { label: 'OJT', data: dk.map(function (d) { return bd[d].ojt; }), backgroundColor: COL.teal }, { label: L('गेस्ट लेक्चर', 'Guest lectures'), data: dk.map(function (d) { return bd[d].guest; }), backgroundColor: COL.purple }] }, options: { scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } } } });
  var bt = {}; orgs.forEach(function (o) { var t = listLabel('org_types', o[4]) || '—'; bt[t] = (bt[t] || 0) + 1; }); var tk = Object.keys(bt);
  chart(body('cI2'), 'i2', { type: 'doughnut', data: { labels: tk.length ? tk : ['—'], datasets: [{ data: tk.length ? tk.map(function (k) { return bt[k]; }) : [1], backgroundColor: [COL.primary, COL.teal, COL.gold, COL.purple, COL.red, COL.powder, COL.grey, COL.slow, '#3d6e9e', '#9c6b98'] }] } });
  table(body('cIO'), 'orgs', [
    { l: L('ज़िला', 'District'), v: function (o) { return o[1]; } }, { l: L('ब्लॉक', 'Block'), v: function (o) { return o[2]; } }, { l: L('संस्था', 'Organisation'), v: function (o) { return o[3]; } }, { l: L('प्रकार', 'Type'), v: function (o) { return listLabel('org_types', o[4]); } },
    { l: L('सेक्टर', 'Sectors'), v: function (o) { return o[5]; } }, { l: L('दे सकते हैं', 'Can offer'), v: function (o) { return o[6]; } },
    { l: L('विज़िट', 'Visits'), num: 1, v: function (o) { return (byOrg[o[0]] || {}).visit || 0; } }, { l: 'OJT', num: 1, v: function (o) { return (byOrg[o[0]] || {}).ojt || 0; } }, { l: L('छात्र-उपस्थिति', 'Student attendances'), num: 1, v: function (o) { return (byOrg[o[0]] || {}).students || 0; } }, { l: L('जोड़ा (VT)', 'Added by'), v: function (o) { return o[7]; } }
  ], orgs, { sort: 6, dir: -1 });
  table(body('cIE'), 'experts', [
    { l: L('नाम', 'Name'), v: function (x) { return x[2]; } }, { l: L('पद', 'Designation'), v: function (x) { return x[3]; } }, { l: L('प्रकार', 'Type'), v: function (x) { return x[4] === 'Independent' ? L('स्वतंत्र', 'Independent') : L('संस्था से', 'From org'); } },
    { l: L('संस्था / दुकान', 'Org / shop'), v: function (x) { return x[5]; } }, { l: L('विशेषज्ञता', 'Expertise'), v: function (x) { return x[6]; } }, { l: L('ज़िला', 'District'), v: function (x) { return x[7]; } },
    { l: L('गेस्ट लेक्चर', 'Guest lectures'), num: 1, v: function (x) { return (byExp[x[0]] || {}).guest || 0; } }, { l: L('छात्र-उपस्थिति', 'Student attendances'), num: 1, v: function (x) { return (byExp[x[0]] || {}).students || 0; } }
  ], exps, { sort: 6, dir: -1 });
};

/* ======================= 9. Comments ======================= */
PAGE_FN.comments = function (c) {
  var S = SEC(), set = secSet(S), f = A.sub.cmF || 'Open';
  var list = A.data.comments.filter(function (x) { return set[x.secId] && (f === 'all' || (f === 'Open' ? x.status !== 'Closed' : x.status === 'Closed')); }).sort(function (a, b) { return b.at - a.at; });
  c.innerHTML = '<div class="card"><div class="card-h"><h2>' + L('टिप्पणियाँ', 'Comments') + '</h2><div class="chips">' + [['Open', 'खुली|Open'], ['Closed', 'बंद|Closed'], ['all', 'सभी|All']].map(function (t) { return '<button class="chip ' + (f === t[0] ? 'on' : '') + '" data-cf="' + t[0] + '">' + LL(t[1]) + '</button>'; }).join('') + '</div><button class="info" data-info="comments">i</button></div><div id="cmL"></div></div>';
  bindInfo(c); $$('[data-cf]', c).forEach(function (b) { b.onclick = function () { A.sub.cmF = b.dataset.cf; PAGE_FN.comments(c); }; });
  renderComments($('#cmL'), list, null);
};
function renderComments(host, list, secs) {
  host.innerHTML = (secs ? '<div class="tools" style="margin-bottom:8px"><select id="cmSec" style="width:auto">' + secs.map(function (s) { return opt(s.id, s.secLabel + ' · ' + s.vt, ''); }).join('') + '</select><button class="btn teal sm" id="cmAdd">💬 ' + L('टिप्पणी लिखें', 'Add comment') + '</button></div>' : '') +
    (list.length ? list.map(function (x) {
      var s = A.data.secById[x.secId] || {};
      return '<div class="cm ' + (x.status === 'Closed' ? 'closed' : '') + '"><div class="small"><b>' + esc(x.byName) + '</b> <span class="muted">(' + esc(LL(ROLE[x.byRole] || x.byRole)) + ') · ' + fmtDT(x.at) + '</span> · <span class="pill ' + (x.status === 'Closed' ? 'lv-n' : 'lv-c') + '">' + (x.status === 'Closed' ? L('बंद', 'Closed') : L('खुली', 'Open')) + '</span></div>' +
        '<div class="tiny muted">' + esc((s.schoolLabel || x.udise) + ' · ' + (s.secLabel || x.secId) + ' · VT ' + x.vt) + (x.label ? ' · ' + esc(x.label) : '') + '</div><div style="margin-top:4px">' + esc(x.text) + '</div>' +
        (x.reply ? '<div class="rp"><b>VT:</b> ' + esc(x.reply) + ' <span class="tiny muted">' + fmtDT(x.replyAt) + '</span></div>' : '<div class="tiny muted" style="margin-top:4px">' + L('VT का जवाब अभी नहीं', 'No VT reply yet') + '</div>') +
        ((x.by === A.user.uid || A.user.role === 'SuperAdmin') ? '<div class="btns" style="margin-top:6px"><button class="btn ghost sm" data-cst="' + esc(x.id) + '" data-to="' + (x.status === 'Closed' ? 'Open' : 'Closed') + '">' + (x.status === 'Closed' ? L('फिर खोलें', 'Reopen') : '✓ ' + L('बंद करें', 'Close')) + '</button></div>' : '') + '</div>';
    }).join('') : '<div class="empty">' + L('कोई टिप्पणी नहीं', 'No comments') + '</div>');
  var add = $('#cmAdd', host); if (add) add.onclick = function () { commentModal($('#cmSec', host).value); };
  $$('[data-cst]', host).forEach(function (b) { b.onclick = function () { api('dashCommentStatus', { id: b.dataset.cst, status: b.dataset.to }).then(function (r) { if (!r.ok) return fail(r); toast(L('सहेजा ✓', 'Saved ✓')); load(true); }); }; });
}
function commentModal(secId) {
  var s = A.data.secById[secId];
  modal('<h2>💬 ' + L('टिप्पणी लिखें', 'Add comment') + '</h2><div class="small muted">' + esc(s.schoolLabel + ' · ' + s.secLabel + ' · ' + s.vtLabel) + '</div><label>' + L('विषय (वैकल्पिक)', 'Subject (optional)') + '</label><input id="cmL2" maxlength="120" placeholder="' + L('जैसे: इकाई 3 के प्रायोगिक सत्र', 'e.g. Unit 3 practical sessions') + '">' +
    '<label>' + L('टिप्पणी', 'Comment') + '</label><textarea id="cmT" maxlength="1000"></textarea><p class="tiny muted">' + L('यह टिप्पणी VT के ऐप में दिखेगी और VT जवाब दे सकेगा।', 'The VT will see this in the app and can reply.') + '</p>' +
    '<div class="btns"><button class="btn ghost" id="cmNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="cmOk">' + L('भेजें', 'Send') + '</button></div>', function (b) {
    $('#cmNo', b).onclick = closeModal;
    $('#cmOk', b).onclick = function () {
      var t = $('#cmT', b).value.trim(); if (t.length < 3) return toast(ERR.text);
      this.disabled = true;
      api('dashComment', { secId: secId, text: t, label: $('#cmL2', b).value.trim(), type: 'section', target: secId }).then(function (r) { if (!r.ok) return fail(r); closeModal(); toast(L('टिप्पणी भेजी ✓', 'Comment sent ✓')); load(true); });
    };
  });
}

function verLt(a, b) { var x = String(a || '0').split('.'), y = String(b || '0').split('.'); for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (Number(x[i]) || 0) - (Number(y[i]) || 0); if (d) return d < 0; } return false; }

/* ======================= 10. Assessments & activities (v1.7) ======================= */
PAGE_FN.assess = function (c) {
  var S = SEC(), set = secSet(S), sup = A.user.role === 'SuperAdmin';
  var acts = A.data.acts.filter(function (r) { return set[r[1]] && !r[15]; }), done = acts.filter(function (r) { return r[16] !== 'plan'; }), plans = acts.filter(function (r) { return r[16] === 'plan'; });
  var marks = A.data.marks.filter(function (m) { return set[m[0]]; }), low = A.data.low.filter(function (m) { return set[m[0]]; });
  var ye = done.filter(function (r) { return r[22]; }), covs = ye.filter(function (r) { return r[20] !== '' && r[20] !== undefined; }).map(function (r) { return Number(r[20]); });
  var minC = RL.exam_min_coverage || 80, evDone = sum(S, function (s) { return s.evDone; }), evReq = sum(S, function (s) { return s.evReq; });
  var fvDone = sum(S, function (s) { return s.fvDone; }), fvReq = sum(S, function (s) { return s.fvReq; });
  var avg = marks.filter(function (m) { return m[7] !== null; }), avgAll = avg.length ? r1(sum(avg, function (m) { return m[7] * m[6]; }) / Math.max(1, sum(avg, function (m) { return m[6]; }))) : null;
  c.innerHTML = '<div class="kpis">' + kpi(evDone + ' / ' + evReq, L('आकलन/कार्यक्रम पूरे', 'Assessments done'), pct(evDone, evReq) + '%', 'teal', 'assess', pct(evDone, evReq)) +
    kpi(covs.length ? r1(sum(covs, function (x) { return x; }) / covs.length) + '%' : '—', L('आकलन के दिन औसत कवरेज', 'Avg coverage on assessment day'), covs.filter(function (x) { return x < minC; }).length + L(' आकलन ' + minC + '% से कम पर', ' below ' + minC + '%'), 'gold', 'assess') +
    kpi(avgAll === null ? '—' : avgAll + '%', L('औसत अंक', 'Average marks'), low.length + L(' कम अंक (छात्र-आकलन)', ' low scores'), avgAll !== null && avgAll < 50 ? 'red' : 'purple', 'assess') +
    kpi(fvDone + ' / ' + fvReq, L('फ़ील्ड विज़िट', 'Field visits'), plans.filter(function (r) { return r[2] === 'visit'; }).length + L(' योजना में', ' planned'), 'gold', 'assess') +
    kpi(done.filter(function (r) { return r[2] === 'ojt'; }).length, 'OJT ' + L('पूर्ण', 'done'), plans.filter(function (r) { return r[2] === 'ojt'; }).length + L(' योजना में', ' planned'), 'teal', 'assess') +
    kpi(done.filter(function (r) { return r[2] === 'guest'; }).length, L('गेस्ट लेक्चर', 'Guest lectures'), '', 'purple', 'assess') + '</div>' +
    card('cAs', L('सेक्शन-वार आकलन व गतिविधि स्थिति', 'Assessment & activity status by section'), 'assess') + '<div style="height:14px"></div>' +
    '<div class="grid g2" style="margin-bottom:14px">' + card('cMk', L('आकलन – अंक', 'Assessments – marks'), 'assess') + card('cUn', L('इकाई-वार औसत अंक (CCE)', 'Unit-wise average marks (CCE)'), 'assess') + '</div>' +
    '<div class="grid g2">' + card('cLow', L('कम अंक वाले छात्र (KP ID)', 'Low-scoring students (KP ID)'), 'assess') + card('cOjt', L('OJT व विज़िट', 'OJT & visits'), 'industry') + '</div>';
  bindInfo(c);
  var mkBy = {}; marks.forEach(function (m) { var o = mkBy[m[0]] = mkBy[m[0]] || { t: 0, n: 0 }; if (m[7] !== null) { o.t += m[7] * m[6]; o.n += m[6]; } });
  table(body('cAs'), 'assess', [
    { l: L('ज़िला', 'District'), v: function (s) { return s.district; } }, { l: L('स्कूल', 'School'), v: function (s) { return s.schoolLabel; } }, { l: L('सेक्शन', 'Section'), v: function (s) { return s.secLabel; } }, { l: L('कवरेज', 'Coverage'), num: 1, v: function (s) { return s.cov; } },
    { l: L('आकलन', 'Assessments'), v: function (s) { return s.evDone + '/' + s.evReq; }, h: function (s) { return s.evDone >= s.evReq ? '✅ ' + s.evDone + '/' + s.evReq : s.evDone + '/' + s.evReq; } },
    { l: L('विज़िट', 'Visits'), v: function (s) { return s.fvDone + '/' + s.fvReq; }, h: function (s) { var p = plans.filter(function (r) { return r[1] === s.id && r[2] === 'visit'; }).length; return s.fvDone + '/' + s.fvReq + (p ? ' <span class="tiny muted">+' + p + ' ' + L('योजना', 'plan') + '</span>' : ''); } },
    { l: 'OJT', v: function (s) { return s.ojt; }, h: function (s) { var p = plans.filter(function (r) { return r[1] === s.id && r[2] === 'ojt'; }).length; return !s.hasOjt ? '—' : s.ojt ? '✅ ' + s.ojt : (p ? L('योजना', 'planned') : '<span class="flag">✕</span>'); } },
    { l: L('गेस्ट लेक्चर', 'Guest lect.'), num: 1, v: function (s) { return s.gl; } },
    { l: L('औसत अंक %', 'Avg marks %'), num: 1, v: function (s) { var o = mkBy[s.id]; return o && o.n ? r1(o.t / o.n) : null; } }
  ], S, { sort: 4, dir: 1 });
  table(body('cMk'), 'marks', [
    { l: L('तारीख', 'Date'), v: function (m) { return m[4]; }, h: function (m) { return fmtD(m[4]); } }, { l: L('सेक्शन', 'Section'), v: function (m) { return set[m[0]].secLabel + ' · ' + set[m[0]].udise; } },
    { l: L('आकलन', 'Assessment'), v: function (m) { return m[3] + (m[12] ? ' (' + L('पुनः', 're-test') + ')' : ''); } }, { l: L('छात्र', 'Students'), num: 1, v: function (m) { return m[6]; } },
    { l: L('औसत %', 'Avg %'), num: 1, v: function (m) { return m[7]; } }, { l: L('कम अंक', 'Low'), num: 1, v: function (m) { return m[8]; } },
    { l: L('उस दिन कवरेज', 'Coverage that day'), num: 1, v: function (m) { return m[9] === '' ? null : m[9]; }, h: function (m) { return m[9] === '' ? '—' : (m[9] < minC ? '<span class="flag">' + m[9] + '%</span>' : m[9] + '%'); } }
  ], marks, { sort: 0, dir: -1 });
  var U = {}; marks.filter(function (m) { return m[11] === 'cce' && m[7] !== null; }).forEach(function (m) { var jr = set[m[0]].jrName + ' · ' + set[m[0]].cls; String(m[10]).split(',').filter(Boolean).forEach(function (k) { var key = jr + '|' + k, o = U[key] = U[key] || { jr: jr, u: k.replace('|', '-'), t: 0, n: 0, a: 0 }; o.t += m[7] * m[6]; o.n += m[6]; o.a++; }); });
  table(body('cUn'), 'unitmarks', [{ l: L('जॉब रोल · कक्षा', 'Job role · class'), v: function (o) { return o.jr; } }, { l: L('इकाई', 'Unit'), v: function (o) { return o.u; } }, { l: L('आकलन', 'Assessments'), num: 1, v: function (o) { return o.a; } }, { l: L('औसत %', 'Avg %'), num: 1, v: function (o) { return o.n ? r1(o.t / o.n) : null; } }],
    Object.keys(U).map(function (k) { return U[k]; }), { sort: 3, dir: 1, search: false });
  table(body('cLow'), 'lowstu', [
    { l: 'KP ID', v: function (m) { return m[1]; } }, { l: L('सेक्शन', 'Section'), v: function (m) { return set[m[0]].secLabel + ' · ' + set[m[0]].udise; } }, { l: L('आकलन', 'Assessment'), v: function (m) { return m[2]; } },
    { l: L('अंक', 'Marks'), v: function (m) { return m[3] + '/' + m[4]; } }, { l: L('तारीख', 'Date'), v: function (m) { return m[5]; }, h: function (m) { return fmtD(m[5]); } }
  ], low, { sort: 4, dir: -1 });
  var RT = { good: L('अच्छा', 'Good'), ok: L('ठीक', 'OK'), improve: L('सुधार चाहिए', 'Needs improvement') };
  table(body('cOjt'), 'ojtv', [
    { l: L('प्रकार', 'Type'), v: function (r) { return actLabel(r) + (r[16] === 'plan' ? ' (' + L('योजना', 'plan') + ')' : ''); } }, { l: L('तारीख', 'Date'), v: function (r) { return r[3]; }, h: function (r) { return fmtD(r[3]) + (r[4] ? ' → ' + fmtD(r[4]) : ''); } },
    { l: L('सेक्शन', 'Section'), v: function (r) { return set[r[1]].secLabel + ' · ' + set[r[1]].udise; } }, { l: L('संस्था', 'Organisation'), v: function (r) { var o = A.data.orgById[r[6]]; return o ? o[3] : r[7]; } },
    { l: L('इकाइयाँ', 'Units'), v: function (r) { return String(r[17] || '').replace(/\|/g, '-'); } }, { l: L('छात्र / दिवस', 'Students / days'), v: function (r) { return r[16] === 'plan' ? '' : r[11] + '/' + r[12] + (r[13] ? ' · ' + r[13] + L(' दिन', ' d') : ''); } },
    { l: L('सुपरवाइज़र', 'Supervisor'), v: function (r) { return (r[23] || '') + (r[19] ? ' · ' + (RT[r[19]] || r[19]) : '') + (sup && A.data.sup[r[0]] ? ' · ' + A.data.sup[r[0]] : ''); } }
  ], acts.filter(function (r) { return r[2] === 'ojt' || r[2] === 'visit'; }), { sort: 1, dir: -1 });
};
