/* Kaushal Pragati Dashboard v1.9 – B1 field verification page · C1 competency · C2 remedial cases · C3 alumni · C4 partnerships */
'use strict';
PAGES.splice(PAGES.length - 1, 0, ['verify', '🔎', 'ज़मीनी सत्यापन|Field verification']);
QT.vermis = ['सत्यापन में अंतर|Verification mismatch', COL.red];
QT.allcomp = ['सब छात्र "सक्षम"|All students "competent"', COL.gold];
QT.fastcomp = ['दक्षता 1 मिनट में भरी|Competency filled in < 1 min', COL.slow];
QGROUP[2][1].push('allcomp', 'fastcomp'); QGROUP[0][1].push('vermis'); QSEV.vermis = 3; QSEV.allcomp = 1;
var _ix = INFO_X;
INFO_X = function () {
  var o = _ix();
  o.verify = [L('ज़मीनी सत्यापन', 'Field verification'), L('<p>VC / DIOS / VTP / राज्य अधिकारी स्कूल जाकर <b>बिना VT की एंट्री देखे</b> भरते हैं: VT मौजूद, कक्षा चल रही, सिर गिनकर छात्र, LO, लैब, 3 छात्रों से सवाल। फिर सर्वर उसी दिन की VT एंट्री से मिलाता है।</p><p><b>मिलान स्कोर</b> 100 से शुरू: VT अनुपस्थित पर एंट्री −50 · कक्षा दिखी पर सत्र नहीं (या उल्टा) −30 · उपस्थिति अंतर &gt;20% −25 (&gt;10% −10) · LO अलग −15 · Check-in नहीं −10 · सत्यापनकर्ता स्कूल से 1 किमी से दूर −10। <b>70 से कम = फ़्लैग।</b> VT बाद में उसी दिन की एंट्री करे तो स्कोर अगली गणना में बदल जाता है।</p><p><b>छात्र जवाब %</b> = (सही + आंशिक÷2) ÷ पूछे गए – सीखने का स्वतंत्र प्रमाण।</p>',
    '<p>Officers visit and record <b>without seeing the VT entry</b>: VT present, class running, head count, LO, lab, 3 student questions. The server compares with the VT entry of that day.</p><p><b>Match score</b> starts at 100: VT absent but entry made −50 · class seen but no session (or reverse) −30 · attendance gap &gt;20% −25 (&gt;10% −10) · LO differs −15 · no check-in −10 · verifier &gt;1 km from school −10. <b>Below 70 = flagged.</b></p><p><b>Student answers %</b> = (right + partly÷2) ÷ asked.</p>')];
  o.comp = [L('छात्र-दक्षता, उपचार व पूर्व-छात्र', 'Competency, remedial & alumni'), L('<ul><li><b>% सक्षम</b> = इकाई पूरी होने पर VT द्वारा "सक्षम" चुने छात्र ÷ उपस्थित (अनुपस्थित छोड़कर)। सिर्फ़ भाग B की इकाइयाँ।</li><li><b>उपचारात्मक मामला</b> खुलता है जब छात्र किसी इकाई में "अभी नहीं" हो या किसी आकलन में 33% से कम अंक; बंद होता है जब दोबारा आकलन में "सक्षम"।</li><li><b>पूर्व-छात्र</b>: पास-आउट के 3 और 6 महीने बाद VT फ़ोन पर पूछते हैं। <b>प्रगति दर</b> = (आगे पढ़ाई + नौकरी + स्वरोज़गार + अप्रेंटिसशिप) ÷ संपर्क हुए। मोबाइल नंबर डैशबोर्ड पर कभी नहीं दिखते।</li></ul>',
    '<ul><li><b>% competent</b> = students marked competent ÷ present, when a unit is complete (Part B units only).</li><li>A <b>remedial case</b> opens when a student is "not yet" in a unit or scores below 33% in an assessment; it closes when re-assessed "competent".</li><li><b>Alumni</b>: VTs call 3 and 6 months after pass-out. <b>Progression</b> = (study + job + self-employed + apprenticeship) ÷ reached. Phone numbers never appear on the dashboard.</li></ul>')];
  o.partner = [L('साझेदारी', 'Partnerships'), L('<p>संस्था मास्टर में VT द्वारा भरे MoU, OJT सीटें। <b>OJT सीटें बनाम ज़रूरत</b>: ज़रूरत = उन सेक्शन के सक्रिय छात्र जिनकी कक्षा में OJT आवश्यक है और अभी OJT पूरी नहीं हुई। "दोबारा जुड़ेगी" = विज़िट/OJT के बाद VT का जवाब।</p>', '<p>MoU and OJT seats from the organisation master (filled by VTs). <b>Seats vs need</b>: need = active students of sections whose class requires OJT and has not completed it. "Join again" = VT answer after a visit / OJT.</p>')];
  return o;
};

/* ---------- B1 page ---------- */
PAGE_FN.verify = function (c) {
  var S = SEC(), set = secSet(S), rows = (A.data.verif || []).filter(function (r) { return set[r[1]]; }), month = (A.data.meta.today || '').slice(0, 7);
  var vts = uniq(S.map(function (s) { return s.vt; })), vtDone = uniq(rows.map(function (r) { return r[18]; })), thisM = rows.filter(function (r) { return String(r[2]).slice(0, 7) === month; });
  var avg = rows.length ? r1(sum(rows, function (r) { return r[5]; }) / rows.length) : null, asked = sum(rows, function (r) { return r[15]; });
  var stu = asked ? r1(sum(rows, function (r) { return (r[14] || 0) * r[15]; }) / asked) : null, low = rows.filter(function (r) { return r[5] < 70; }).length;
  c.innerHTML = '<div class="kpis">' + kpi(thisM.length + ' / ' + rows.length, L('दौरे (इस महीने / कुल)', 'Visits (this month / total)'), '', 'teal', 'verify') + kpi(pct(vtDone.length, vts.length) + '%', L('VT जिनका सत्यापन हुआ', 'VTs verified'), vtDone.length + ' / ' + vts.length, 'purple', 'verify', pct(vtDone.length, vts.length)) +
    kpi(avg === null ? '—' : avg, L('औसत मिलान स्कोर', 'Average match score'), low + L(' दौरे 70 से कम', ' visits below 70'), avg !== null && avg < 70 ? 'red' : 'teal', 'verify', avg) + kpi(stu === null ? '—' : stu + '%', L('छात्रों के सही जवाब', 'Students answering right'), asked + L(' छात्रों से पूछा', ' students asked'), 'gold', 'verify', stu) + '</div>' +
    card('cVer', L('सत्यापन दौरे', 'Verification visits'), 'verify') + '<p class="tiny muted" style="margin-top:8px">' + L('सत्यापन पेज (मोबाइल): ', 'Verification page (mobile): ') + '<a href="../verify/" target="_blank">../verify/</a></p>';
  bindInfo(c);
  var Y = function (v) { return v === 'yes' ? '✓' : v === 'no' ? '✕' : '—'; }, LB = { ok: L('चालू', 'working'), partial: L('आंशिक', 'partial'), not: L('बंद', 'not working'), none: L('लैब नहीं', 'no lab') };
  table(body('cVer'), 'verif', [
    { l: L('तारीख', 'Date'), v: function (r) { return r[2]; }, h: function (r) { return fmtD(r[2]); } }, { l: L('ज़िला', 'District'), v: function (r) { return set[r[1]].district; } }, { l: L('स्कूल', 'School'), v: function (r) { return set[r[1]].schoolLabel; } },
    { l: L('सेक्शन', 'Section'), v: function (r) { return set[r[1]].secLabel; } }, { l: 'VT', v: function (r) { return set[r[1]].vtLabel; } }, { l: L('किसने', 'By'), v: function (r) { return r[3] + (r[4] ? ' (' + LL(ROLE[r[4]] || r[4]) + ')' : ''); } },
    { l: L('स्कोर', 'Score'), num: 1, v: function (r) { return r[5]; }, h: function (r) { return r[5] < 70 ? '<span class="flag">' + r[5] + '</span>' : '<b>' + r[5] + '</b>'; } },
    { l: L('VT · कक्षा', 'VT · class'), v: function (r) { return Y(r[6]) + ' · ' + Y(r[7]); } },
    { l: L('छात्र: देखे / ऐप', 'Students: seen / app'), v: function (r) { return (r[8] === '' ? '—' : r[8]) + ' / ' + (r[9] === '' ? '—' : r[9]); } },
    { l: 'LO', v: function (r) { return r[10] === 1 ? '✓' : r[10] === 0 ? '✕' : '—'; } }, { l: L('लैब', 'Lab'), v: function (r) { return LB[r[20]] || '—'; } },
    { l: L('छात्र जवाब', 'Student answers'), v: function (r) { return r[14] === null ? '—' : r[14] + '% (' + r[15] + ')'; } },
    { l: L('अंतर का कारण', 'Gaps'), v: function (r) { return r[19] || '—'; } }, { l: L('टिप्पणी', 'Remarks'), v: function (r) { return r[17]; } },
    { l: L('फ़ोटो', 'Photo'), v: function () { return ''; }, h: function (r) { return r[16] ? '<button class="btn ghost sm" data-vph="' + esc(r[16]) + '">📷</button>' : '—'; } }
  ], rows, { sort: 0, dir: -1, after: function (t) { $$('[data-vph]', t).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); modal('<div style="max-width:520px">' + photoBox(b.dataset.vph, '') + '</div>', function (bx) { bindPhotos(bx); var p = bx.querySelector('.ph'); if (p) p.click(); }); }; }); } });
};

/* ---------- C1–C3 on the assessment page ---------- */
var _as = PAGE_FN.assess;
PAGE_FN.assess = function (c) {
  _as(c);
  var S = SEC(), set = secSet(S), comp = (A.data.comp || []).filter(function (r) { return set[r[0]]; }), cases = (A.data.cases || []).filter(function (r) { return set[r[0]]; });
  var tr = (A.data.tracer || []).filter(function (r) { return set[r[0]]; }), al = (A.data.alumni || []).filter(function (r) { return set[r[0]]; });
  var cC = sum(comp, function (r) { return r[3]; }), cN = sum(comp, function (r) { return r[4]; }), open = cases.filter(function (r) { return !r[4]; }), closed = cases.filter(function (r) { return r[4]; });
  var reached = tr.filter(function (r) { return r[4] === 'yes'; }), prog = reached.filter(function (r) { return /^(study|job|self|apprentice)/.test(r[5]); }), same = reached.filter(function (r) { return r[6] === 'yes'; });
  var box = document.createElement('div');
  box.innerHTML = '<div style="height:14px"></div><div class="kpis">' + kpi(pct(cC, cC + cN) + '%', L('छात्र सक्षम (इकाई-स्तर)', 'Students competent (unit level)'), comp.length + L(' इकाई-आकलन', ' unit assessments'), 'teal', 'comp', pct(cC, cC + cN)) +
    kpi(open.length, L('खुले उपचारात्मक मामले', 'Open remedial cases'), open.filter(function (r) { return r[6] > 30; }).length + L(' 30 दिन से पुराने', ' older than 30 days'), open.length ? 'red' : 'teal', 'comp') +
    kpi(closed.length ? r1(sum(closed, function (r) { return r[6]; }) / closed.length) + L(' दिन', ' d') : '—', L('मामला बंद होने में औसत', 'Average days to close'), closed.length + L(' बंद', ' closed'), 'purple', 'comp') +
    kpi(reached.length ? pct(prog.length, reached.length) + '%' : '—', L('पूर्व-छात्र प्रगति दर', 'Alumni progression'), L('उसी क्षेत्र में ', 'same sector ') + (reached.length ? pct(same.length, reached.length) : 0) + '% · ' + L('संपर्क ', 'reached ') + reached.length + '/' + tr.length + ' · ' + L('पास-आउट ', 'passed out ') + al.length, 'gold', 'comp') + '</div>' +
    '<div class="grid g2">' + card('cCmp', L('इकाई-वार % सक्षम', 'Unit-wise % competent'), 'comp') + card('cCas', L('उपचारात्मक मामले (सेक्शन-वार)', 'Remedial cases by section'), 'comp') + '</div><div style="height:14px"></div>' + card('cTrc', L('पूर्व-छात्र – अभी क्या कर रहे हैं', 'Alumni – what they do now'), 'comp');
  c.appendChild(box); bindInfo(box);
  var U = {}; comp.forEach(function (r) { var s = set[r[0]], k = s.jrName + ' · ' + s.cls + '|' + r[1], o = U[k] = U[k] || { jr: s.jrName + ' · ' + s.cls, u: String(r[1]).replace('|', '-'), C: 0, N: 0, n: 0 }; o.C += r[3]; o.N += r[4]; o.n++; });
  table(body('cCmp'), 'comp', [{ l: L('जॉब रोल · कक्षा', 'Job role · class'), v: function (o) { return o.jr; } }, { l: L('इकाई', 'Unit'), v: function (o) { return o.u; } }, { l: L('सेक्शन', 'Sections'), num: 1, v: function (o) { return o.n; } }, { l: L('% सक्षम', '% competent'), num: 1, v: function (o) { return pct(o.C, o.C + o.N); } }],
    Object.keys(U).map(function (k) { return U[k]; }), { sort: 3, dir: 1, search: false });
  var bs = {}; cases.forEach(function (r) { var o = bs[r[0]] = bs[r[0]] || { s: set[r[0]], open: 0, closed: 0, old: 0, ses: 0 }; if (r[4]) o.closed++; else { o.open++; if (r[6] > 30) o.old++; } o.ses += r[5]; });
  table(body('cCas'), 'cases', [{ l: L('सेक्शन', 'Section'), v: function (o) { return o.s.secLabel + ' · ' + o.s.udise; } }, { l: L('खुले', 'Open'), num: 1, v: function (o) { return o.open; } }, { l: L('30+ दिन', '30+ days'), num: 1, v: function (o) { return o.old; } }, { l: L('बंद', 'Closed'), num: 1, v: function (o) { return o.closed; } }, { l: L('उपचारात्मक सत्र', 'Remedial sessions'), num: 1, v: function (o) { return o.ses; } }],
    Object.keys(bs).map(function (k) { return bs[k]; }), { sort: 1, dir: -1, search: false });
  var ST = { study_ve: L('आगे पढ़ाई – उसी VE विषय में', 'Study – same VE subject'), study_iti: 'ITI / ' + L('पॉलिटेक्निक', 'polytechnic'), study_other: L('आगे पढ़ाई – अन्य', 'Study – other'), job: L('नौकरी', 'Job'), self: L('स्वरोज़गार', 'Self-employed'), apprentice: L('अप्रेंटिसशिप', 'Apprenticeship'), seeking: L('काम खोज रहे', 'Looking for work'), other: L('अन्य', 'Other') };
  var bySt = {}; reached.forEach(function (r) { var k = (r[2] || '') + 'm|' + r[5]; bySt[k] = (bySt[k] || 0) + 1; });
  table(body('cTrc'), 'tracer', [{ l: L('दौर', 'Round'), v: function (o) { return o.k.split('|')[0].replace('m', L(' महीने', ' months')); } }, { l: L('स्थिति', 'Status'), v: function (o) { return ST[o.k.split('|')[1]] || o.k.split('|')[1]; } }, { l: L('छात्र', 'Students'), num: 1, v: function (o) { return o.n; } }, { l: '%', num: 1, v: function (o) { var r = o.k.split('|')[0]; return pct(o.n, reached.filter(function (x) { return x[2] + 'm' === r; }).length); } }],
    Object.keys(bySt).map(function (k) { return { k: k, n: bySt[k] }; }), { sort: 2, dir: -1, search: false });
};

/* ---------- C4 on the industry page ---------- */
var _ind = PAGE_FN.industry;
PAGE_FN.industry = function (c) {
  _ind(c);
  var S = SEC(), dists = {}; S.forEach(function (s) { dists[String(s.district).toUpperCase()] = 1; });
  var filt = Object.keys(A.f).some(function (k) { return A.f[k]; }), X = A.data.orgx || {};
  var orgs = A.data.orgs.filter(function (o) { return !filt || dists[String(o[1]).toUpperCase()]; });
  var mou = orgs.filter(function (o) { return (X[o[0]] || [])[0] === 'yes'; }), seats = sum(orgs, function (o) { return Number((X[o[0]] || [])[2]) || 0; });
  var need = sum(S.filter(function (s) { return s.hasOjt && !s.ojt; }), function (s) { return s.students; });
  var ag = { yes: 0, maybe: 0, no: 0 }; orgs.forEach(function (o) { var g = (X[o[0]] || [])[4]; if (g) { ag.yes += g.yes; ag.maybe += g.maybe; ag.no += g.no; } }); var agN = ag.yes + ag.maybe + ag.no;
  var box = document.createElement('div');
  box.innerHTML = '<div style="height:14px"></div><div class="kpis">' + kpi(mou.length + ' / ' + orgs.length, L('MoU वाली संस्थाएँ', 'Organisations with MoU'), '', 'teal', 'partner', pct(mou.length, orgs.length)) +
    kpi(seats + ' / ' + need, L('OJT सीटें / ज़रूरत', 'OJT seats / need'), seats >= need ? L('पर्याप्त ✓', 'enough ✓') : L('कमी: ', 'gap: ') + (need - seats), seats >= need ? 'teal' : 'red', 'partner') +
    kpi(agN ? pct(ag.yes, agN) + '%' : '—', L('अगले साल भी जुड़ेगी (हाँ)', 'Will join again (yes)'), L('शायद ', 'maybe ') + ag.maybe + ' · ' + L('नहीं ', 'no ') + ag.no, 'gold', 'partner') + '</div>' + card('cPrt', L('साझेदार संस्थाएँ', 'Partner organisations'), 'partner');
  c.appendChild(box); bindInfo(box);
  table(body('cPrt'), 'partners', [{ l: L('ज़िला', 'District'), v: function (o) { return o[1]; } }, { l: L('संस्था', 'Organisation'), v: function (o) { return o[3]; } },
    { l: 'MoU', v: function (o) { var x = X[o[0]] || []; return x[0] === 'yes' ? '✓ ' + (x[1] || '') : x[0] === 'no' ? '✕' : '—'; } }, { l: L('OJT सीटें', 'OJT seats'), num: 1, v: function (o) { return (X[o[0]] || [])[2] === '' ? null : Number((X[o[0]] || [])[2]); } },
    { l: L('दोबारा जुड़ेगी', 'Join again'), v: function (o) { var g = (X[o[0]] || [])[4]; return g ? L('हाँ ', 'yes ') + g.yes + ' · ' + L('शायद ', 'maybe ') + g.maybe + ' · ' + L('नहीं ', 'no ') + g.no : '—'; } }],
    orgs, { sort: 3, dir: -1 });
};
