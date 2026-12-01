/* Kaushal Pragati v1.9 – C1 student competency per unit · C2 remedial follow-up · C3 alumni (tracer) · C4 industry linkage */
'use strict';
var LVL = { C: ['सक्षम|Competent', 'synced'], N: ['अभी नहीं|Not yet', 'void'], A: ['अनुपस्थित|Absent', 'draft'] };
function recsOf(type, sec) { return S.forms.filter(function (f) { return f.type === type && f.status === 'submitted' && (!sec || f.secId === sec.id); }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.submittedAt || 0) - (b.submittedAt || 0); }); }
function compUnits(sec) { return kpUnits(loTable(sec)).filter(function (u) { return u.part === 'B'; }); }

/* ---------- C1: which units are complete but have no competency entry yet ---------- */
function unitsDueComp(sec) {
  var done = {}; recsOf('competency', sec).forEach(function (r) { if (!r.re) done[r.unit] = 1; });
  return compUnits(sec).filter(function (u) { return (u.status === 'c' || u.status === 'v') && !done[u.part + '|' + u.u]; });
}
function viewCompetency(secId, unit) {
  var sec = findSec(secId); if (!sec) return route('#dashboard');
  var u = compUnits(sec).filter(function (x) { return x.part + '|' + x.u === unit; })[0], list = activeStudents(sec), lv = {}, t0 = Date.now();
  var pa = [], seen = {}; (u ? u.ids : []).forEach(function (id) { var lo = loById(sec, id); (lo && lo.pa || []).forEach(function (t) { t = String(t).trim(); if (t && !seen[t] && pa.length < 12) { seen[t] = 1; pa.push(t); } }); });
  function draw() {
    var n = Object.keys(lv).length;
    render('<h1>🎯 ' + L('छात्र-दक्षता', 'Student competency') + '</h1><div class="card"><p class="small"><b>' + esc(secLabel(sec)) + '</b><br>' + L('इकाई ', 'Unit ') + esc(unit.replace('|', '-')) + (u ? ' ' + esc(u.name) : '') + '</p>' +
      '<details class="small"><summary>' + L('किस आधार पर तय करें (इकाई की प्रायोगिक गतिविधियाँ)', 'Basis for the decision (practical activities of the unit)') + '</summary><ul>' + pa.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></details>' +
      '<p class="tiny muted">' + L('हर छात्र के लिए चुनें – पहले से कुछ नहीं चुना है। छात्र ने इकाई का काम खुद करके दिखाया = सक्षम।', 'Choose for every student – nothing is pre-selected. Student did the unit work on their own = competent.') + ' <b>' + n + '/' + list.length + '</b></p>' +
      '<table class="tbl">' + list.map(function (s) { return '<tr><td>' + esc(s.roll) + '</td><td>' + esc(s.name) + '</td><td><div class="seg sm" data-cs="' + s.id + '">' + ['C', 'N', 'A'].map(function (k) { return '<button type="button" data-v="' + k + '" class="' + (lv[s.id] === k ? 'on' : '') + '">' + LL(LVL[k][0]) + '</button>'; }).join('') + '</div></td></tr>'; }).join('') + '</table>' +
      '<div class="btns"><button class="btn teal" id="cpGo">' + L('सबमिट करें', 'Submit') + '</button></div></div>');
    $$('[data-cs] button').forEach(function (b) { b.onclick = function () { lv[b.parentNode.dataset.cs] = b.dataset.v; draw(); }; });
    $('#cpGo').onclick = function () {
      if (Object.keys(lv).length < list.length) return showErrors([L('सभी छात्रों के लिए चुनें (' + (list.length - Object.keys(lv).length) + ' बाकी)', 'Choose for all students (' + (list.length - Object.keys(lv).length) + ' left)')]);
      var vals = Object.keys(lv).map(function (k) { return lv[k]; }), pres = vals.filter(function (x) { return x !== 'A'; }), secs = Math.round((Date.now() - t0) / 1000), w = [];
      if (pres.length >= 5 && pres.every(function (x) { return x === 'C'; })) w.push(L('सभी उपस्थित छात्र "सक्षम" – कृपया दोबारा देखें', 'All present students "competent" – please re-check'));
      if (secs < 60 && list.length >= 5) w.push(L('फ़ॉर्म 1 मिनट से कम में भरा गया', 'Filled in less than 1 minute'));
      var nC = vals.filter(function (x) { return x === 'C'; }).length, nN = vals.filter(function (x) { return x === 'N'; }).length;
      confirmBox(L('सबमिट करें?', 'Submit?'), '<p class="small">' + L('सक्षम ', 'Competent ') + nC + ' · ' + L('अभी नहीं ', 'Not yet ') + nN + ' · ' + L('अनुपस्थित ', 'Absent ') + (vals.length - nC - nN) + '</p>' + (nN ? '<p class="tiny">' + L('"अभी नहीं" वाले छात्र उपचारात्मक सूची में जाएँगे।', '"Not yet" students go to the remedial list.') + '</p>' : '') + (w.length ? '<div class="alert">' + w.map(esc).join('<br>') + '</div>' : ''), L('हाँ', 'Yes'), 'teal').then(function (ok) {
        if (!ok) return;
        var f = { id: newId('CMP'), type: 'competency', secId: sec.id, unit: unit, date: today(), perStudent: lv, durationSec: secs, warnings: w, created: new Date().toISOString() };
        stampSec(f, sec); submitForm(f).then(function () { toast(L('सबमिट हुआ ✓', 'Submitted ✓')); route('#dashboard'); });
      });
    };
  }
  draw();
}

/* ---------- C2: remedial cases = latest "not yet" per unit, or marks below 33% in an assessment ---------- */
function remCases(sec) {
  var ev = [];
  recsOf('competency', sec).forEach(function (r) { Object.keys(r.perStudent || {}).forEach(function (s) { var l = r.perStudent[s]; if (l !== 'A') ev.push({ s: s, k: r.unit, t: l === 'C' ? 'C' : 'N', d: r.date }); }); });
  S.forms.filter(function (f) { return f.type === 'activity' && f.status === 'submitted' && f.secId === sec.id && f.atype === 'event' && Number(f.maxMarks) > 0; }).forEach(function (f) {
    Object.keys(f.perStudent || {}).forEach(function (s) { var m = Number(f.perStudent[s]); if (!isNaN(m) && m < Number(f.maxMarks) * 0.33) ev.push({ s: s, k: 'EV:' + f.eventId, t: 'N', d: f.date, label: f.eventName + ' ' + m + '/' + f.maxMarks }); });
  });
  ev.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
  var st = {}; ev.forEach(function (e) { var k = e.s + '|' + e.k, o = st[k]; if (e.t === 'N') { if (!o || o.closed) st[k] = { s: e.s, k: e.k, from: e.d, label: e.label || '', closed: null }; } else if (o && !o.closed) o.closed = e.d; });
  var active = {}; activeStudents(sec).forEach(function (s) { active[s.id] = s; });
  return Object.keys(st).map(function (k) { var o = st[k]; o.stu = active[o.s]; o.sessions = recsOf('remedial', sec).filter(function (r) { return (r.students || []).indexOf(o.s) >= 0 && r.units.indexOf(o.k) >= 0 && r.date >= o.from; }).length; return o; }).filter(function (o) { return o.stu; });
}
function caseLabel(sec, k) { if (k.indexOf('EV:') === 0) { var e = eventsOf(sec).filter(function (x) { return 'EV:' + x.id === k; })[0]; return '📝 ' + (e ? e.name : k.slice(3)); } return L('इकाई ', 'Unit ') + k.replace('|', '-'); }
function viewRemedial() {
  var secs = mySections(), html = '';
  secs.forEach(function (sec) {
    var open = remCases(sec).filter(function (o) { return !o.closed; });
    if (!open.length) return;
    var by = {}; open.forEach(function (o) { (by[o.k] = by[o.k] || []).push(o); });
    html += '<div class="card"><h2 style="margin-top:0">' + esc(secLabel(sec)) + ' <span class="muted small">· ' + open.length + '</span></h2>' + Object.keys(by).map(function (k) {
      return '<h3>' + esc(caseLabel(sec, k)) + '</h3><table class="tbl small">' + by[k].map(function (o) { var days = daysBetween(o.from, today()); return '<tr><td>' + esc(o.stu.roll + ' · ' + o.stu.name) + (o.label ? '<div class="tiny muted">' + esc(o.label) + '</div>' : '') + '</td><td class="tiny">' + L('से ', 'since ') + fmtDate(o.from) + (days > 30 ? ' <span style="color:var(--red)">(' + days + L(' दिन', ' d') + ')</span>' : '') + '<br>' + L('सत्र: ', 'sessions: ') + o.sessions + '</td><td><button class="btn ghost sm" data-rre="' + sec.id + '|' + o.s + '|' + esc(k) + '">' + L('दोबारा आकलन', 'Re-assess') + '</button></td></tr>'; }).join('') + '</table>' +
        '<div class="btns"><button class="btn teal sm" data-rses="' + sec.id + '|' + esc(k) + '">+ ' + L('उपचारात्मक सत्र दर्ज करें', 'Record a remedial session') + '</button></div>';
    }).join('') + '</div>';
  });
  render('<h1>🩹 ' + L('उपचारात्मक सूची', 'Remedial list') + '</h1><p class="small muted">' + L('इकाई में "अभी नहीं" या किसी आकलन में 33% से कम अंक वाले छात्र। अतिरिक्त सत्र के बाद "दोबारा आकलन" से "सक्षम" चुनने पर मामला बंद होता है। उपचारात्मक सत्र के घंटे LO प्रगति में नहीं जुड़ते।', 'Students "not yet" in a unit or below 33% in an assessment. After extra sessions, "Re-assess" → "Competent" closes the case. Remedial hours do not add to LO progress.') + '</p>' + (html || '<div class="card muted">' + L('कोई खुला मामला नहीं ✓', 'No open cases ✓') + '</div>'));
  $$('[data-rses]').forEach(function (b) { b.onclick = function () { var p = b.dataset.rses.split('|'), k = p.slice(1).join('|'); remedialModal(findSec(p[0]), k); }; });
  $$('[data-rre]').forEach(function (b) { b.onclick = function () { var p = b.dataset.rre.split('|'); reassessModal(findSec(p[0]), p[1], p.slice(2).join('|')); }; });
}
function remedialModal(sec, k) {
  var open = remCases(sec).filter(function (o) { return !o.closed && o.k === k; });
  modal('<h2>' + L('उपचारात्मक सत्र', 'Remedial session') + '</h2><p class="small muted">' + esc(secLabel(sec)) + ' · ' + esc(caseLabel(sec, k)) + '</p>' +
    '<label>' + L('तारीख', 'Date') + '</label><input type="date" id="rmD" max="' + today() + '" min="' + minDate(R('activity_backdate_days')) + '" value="' + today() + '">' +
    '<label>' + L('समय (मिनट)', 'Time (minutes)') + '</label><input type="number" id="rmM" min="10" max="240" value="40" inputmode="numeric">' +
    '<label>' + L('शामिल छात्र', 'Students') + '</label>' + open.map(function (o) { return '<label class="tick"><input type="checkbox" class="rmS" value="' + o.s + '" checked> ' + esc(o.stu.roll + ' · ' + o.stu.name) + '</label>'; }).join('') +
    '<label>' + L('क्या करवाया', 'What was done') + '</label><textarea id="rmT" maxlength="200"></textarea>' +
    '<div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="mOk">' + L('सहेजें', 'Save') + '</button></div>', function (b) {
    $('#mNo', b).onclick = closeModal;
    $('#mOk', b).onclick = function () {
      var ids = $$('.rmS', b).filter(function (x) { return x.checked; }).map(function (x) { return x.value; }), m = num($('#rmM', b).value);
      if (!ids.length) return toast(L('छात्र चुनें', 'Select students')); if (!(m >= 10 && m <= 240)) return toast(L('समय 10–240 मिनट', 'Time 10–240 min'));
      var f = { id: newId('RMD'), type: 'remedial', secId: sec.id, units: [k], students: ids, date: $('#rmD', b).value || today(), minutes: m, notes: $('#rmT', b).value.trim(), created: new Date().toISOString() };
      stampSec(f, sec); submitForm(f).then(function () { closeModal(); toast(L('सहेजा ✓', 'Saved ✓')); viewRemedial(); });
    };
  });
}
function reassessModal(sec, stuId, k) {
  var s = S.students.filter(function (x) { return x.id === stuId; })[0];
  modal('<h2>' + L('दोबारा आकलन', 'Re-assess') + '</h2><p class="small">' + esc(s.roll + ' · ' + s.name) + '<br>' + esc(caseLabel(sec, k)) + '</p><div class="seg" id="raV"><button data-v="C">' + LL(LVL.C[0]) + '</button><button data-v="N">' + LL(LVL.N[0]) + '</button></div>' +
    '<div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="mOk">' + L('सहेजें', 'Save') + '</button></div>', function (b) {
    var v = ''; $$('#raV button', b).forEach(function (x) { x.onclick = function () { v = x.dataset.v; $$('#raV button', b).forEach(function (y) { y.classList.toggle('on', y === x); }); }; });
    $('#mNo', b).onclick = closeModal;
    $('#mOk', b).onclick = function () {
      if (!v) return toast(L('चुनें', 'Choose'));
      var p = {}; p[stuId] = v;
      var f = { id: newId('CMP'), type: 'competency', re: true, secId: sec.id, unit: k, date: today(), perStudent: p, created: new Date().toISOString() };
      stampSec(f, sec); submitForm(f).then(function () { closeModal(); toast(v === 'C' ? L('मामला बंद ✓', 'Case closed ✓') : L('सहेजा', 'Saved')); viewRemedial(); });
    };
  });
}

/* ---------- C3: alumni follow-up at 3 and 6 months after pass-out ---------- */
var TR_STATUS = [['study_ve', 'आगे पढ़ाई – उसी VE विषय में|Further study – same VE subject'], ['study_iti', 'ITI / पॉलिटेक्निक|ITI / polytechnic'], ['study_other', 'आगे पढ़ाई – अन्य|Further study – other'], ['job', 'नौकरी|Job'], ['self', 'स्वरोज़गार|Self-employed'], ['apprentice', 'अप्रेंटिसशिप|Apprenticeship'], ['seeking', 'काम खोज रहे|Looking for work'], ['other', 'अन्य|Other']];
var TR_INCOME = [['', 'नहीं बताया|Not told'], ['<5k', '5,000 से कम|Below 5,000'], ['5-10k', '5,000–10,000|5,000–10,000'], ['10-20k', '10,000–20,000|10,000–20,000'], ['>20k', '20,000 से ज़्यादा|Above 20,000']];
function myAlumni() { var mine = {}; S.sections.forEach(function (s) { if (isMine(s)) mine[s.id] = 1; }); return S.students.filter(function (s) { return s.status === 'passout' && mine[s.secId] && s.leftOn; }); }
function tracerTasks() {
  var done = {}; recsOf('tracer').forEach(function (r) { done[r.stuId + '|' + r.round] = r; });
  var out = []; myAlumni().forEach(function (s) { [3, 6].forEach(function (m) { var due = addDays(s.leftOn, m === 3 ? 90 : 180); out.push({ s: s, round: m, due: due, rec: done[s.id + '|' + m] || null, isDue: due <= today() }); }); });
  return out;
}
function tracerConsentModal(recs) {
  modal('<h2>🎓 ' + L('पूर्व-छात्र संपर्क', 'Alumni contact') + '</h2><p class="small">' + L('3 और 6 महीने बाद फ़ोन पर पूछा जाएगा कि छात्र आगे क्या कर रहा है। हर छात्र/अभिभावक का मोबाइल और संपर्क की सहमति दर्ज करें (नंबर किसी डैशबोर्ड पर नहीं दिखता)।', 'After 3 and 6 months you will call to ask what the student is doing. Record each student/guardian mobile and consent to contact (the number is not shown on any dashboard).') + '</p>' +
    recs.map(function (s) { return '<div class="lo-row"><b>' + esc(s.roll + ' · ' + s.name) + '</b><div class="grid2"><input class="trM" data-id="' + s.id + '" inputmode="numeric" maxlength="10" placeholder="' + L('मोबाइल', 'Mobile') + '" value="' + esc(s.tracerMobile || s.mobile || '') + '"><label class="tick"><input type="checkbox" class="trC" data-id="' + s.id + '"' + (s.tracerConsent ? ' checked' : '') + '> ' + L('संपर्क की सहमति', 'Consent to contact') + '</label></div></div>'; }).join('') +
    '<div class="btns"><button class="btn ghost" id="mNo">' + L('बाद में', 'Later') + '</button><button class="btn" id="mOk">' + L('सहेजें', 'Save') + '</button></div>', function (b) {
    $('#mNo', b).onclick = closeModal;
    $('#mOk', b).onclick = function () {
      var bad = $$('.trM', b).filter(function (i) { return i.value && !/^[6-9]\d{9}$/.test(i.value); }); if (bad.length) return toast(L('मोबाइल 10 अंक का हो', 'Mobile must be 10 digits'));
      recs.forEach(function (s) { s.tracerMobile = $('.trM[data-id="' + s.id + '"]', b).value; s.tracerConsent = $('.trC[data-id="' + s.id + '"]', b).checked; s.updated = Date.now(); });
      DB.putMany('students', recs).then(function () { return saveMasters('students', recs); }).then(function () { closeModal(); toast(L('सहेजा ✓', 'Saved ✓')); });
    };
  });
}
function viewTracer() {
  var t = tracerTasks(), due = t.filter(function (x) { return x.isDue && !x.rec; }), up = t.filter(function (x) { return !x.isDue && !x.rec; }), done = t.filter(function (x) { return x.rec; });
  function row(x, btn) { var s = x.s; return '<div class="lo-row"><div class="row between"><b>' + esc(s.name) + '</b><span class="tiny">' + x.round + L(' महीने', ' months') + ' · ' + fmtDate(x.due) + '</span></div><div class="small muted">' + esc(s.jrName + ' · ' + L('कक्षा ', 'Class ') + s.cls) + ' · ' + L('पास-आउट ', 'passed out ') + fmtDate(s.leftOn) + '</div>' +
    (btn ? '<div class="row" style="gap:6px;margin-top:4px">' + (s.tracerMobile && s.tracerConsent ? '<a class="btn ghost sm" href="tel:' + esc(s.tracerMobile) + '">📞 ' + esc(s.tracerMobile) + '</a>' : '<span class="tiny" style="color:var(--red)">' + L('मोबाइल/सहमति नहीं', 'no mobile/consent') + '</span> <button class="btn ghost sm" data-trm="' + s.id + '">' + L('जोड़ें', 'Add') + '</button>') + '<button class="btn sm" data-trf="' + s.id + '|' + x.round + '">' + L('दर्ज करें', 'Record') + '</button></div>' : (x.rec ? '<div class="tiny">✓ ' + esc(x.rec.contacted === 'yes' ? LL((TR_STATUS.filter(function (q) { return q[0] === x.rec.now; })[0] || ['', x.rec.now])[1]) : x.rec.contacted === 'no' ? L('संपर्क नहीं हुआ', 'Not reached') : L('नंबर गलत', 'Wrong number')) + '</div>' : '')) + '</div>'; }
  render('<h1>🎓 ' + L('पूर्व-छात्र संपर्क', 'Alumni follow-up') + '</h1><p class="small muted">' + L('पास-आउट के 3 और 6 महीने बाद फ़ोन करके दर्ज करें कि छात्र अभी क्या कर रहा है।', 'Call 3 and 6 months after pass-out and record what the student is doing now.') + '</p>' +
    '<div class="card"><h2 style="margin-top:0">' + L('अभी करना है', 'Due now') + ' (' + due.length + ')</h2>' + (due.map(function (x) { return row(x, true); }).join('') || '<p class="muted small">—</p>') + '</div>' +
    '<details class="fold"><summary>' + L('आने वाले', 'Upcoming') + ' (' + up.length + ')</summary><div class="fold-b">' + up.map(function (x) { return row(x, false); }).join('') + '</div></details>' +
    '<details class="fold"><summary>' + L('हो चुके', 'Done') + ' (' + done.length + ')</summary><div class="fold-b">' + done.map(function (x) { return row(x, false); }).join('') + '</div></details>');
  $$('[data-trf]').forEach(function (b) { b.onclick = function () { var p = b.dataset.trf.split('|'); tracerModal(p[0], Number(p[1])); }; });
  $$('[data-trm]').forEach(function (b) { b.onclick = function () { tracerConsentModal(S.students.filter(function (s) { return s.id === b.dataset.trm; })); }; });
}
function tracerModal(stuId, round) {
  var s = S.students.filter(function (x) { return x.id === stuId; })[0];
  modal('<h2>' + esc(s.name) + ' · ' + round + L(' महीने', ' months') + '</h2><label>' + L('संपर्क हुआ?', 'Reached?') + '</label><div class="seg" id="trC"><button data-v="yes">' + L('हाँ', 'Yes') + '</button><button data-v="no">' + L('नहीं', 'No') + '</button><button data-v="wrong">' + L('नंबर गलत', 'Wrong number') + '</button></div><div id="trY" class="hidden">' +
    '<label>' + L('अभी क्या कर रहा/रही है?', 'What now?') + '</label><select id="trS"><option value="">—</option>' + TR_STATUS.map(function (x) { return opt(x[0], LL(x[1])); }).join('') + '</select>' +
    '<label>' + L('क्या यह उसी क्षेत्र (' + s.jrName + ') से जुड़ा है?', 'Related to the same sector (' + s.jrName + ')?') + '</label><div class="seg" id="trSm"><button data-v="yes">' + L('हाँ', 'Yes') + '</button><button data-v="no">' + L('नहीं', 'No') + '</button></div>' +
    '<label>' + L('मासिक आय (वैकल्पिक)', 'Monthly income (optional)') + '</label><select id="trI">' + TR_INCOME.map(function (x) { return opt(x[0], LL(x[1])); }).join('') + '</select></div>' +
    '<div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="mOk">' + L('सहेजें', 'Save') + '</button></div>', function (b) {
    var c = '', same = '';
    $$('#trC button', b).forEach(function (x) { x.onclick = function () { c = x.dataset.v; $$('#trC button', b).forEach(function (y) { y.classList.toggle('on', y === x); }); $('#trY', b).classList.toggle('hidden', c !== 'yes'); }; });
    $$('#trSm button', b).forEach(function (x) { x.onclick = function () { same = x.dataset.v; $$('#trSm button', b).forEach(function (y) { y.classList.toggle('on', y === x); }); }; });
    $('#mNo', b).onclick = closeModal;
    $('#mOk', b).onclick = function () {
      if (!c) return toast(L('संपर्क हुआ या नहीं चुनें', 'Choose if reached'));
      var st = $('#trS', b).value; if (c === 'yes' && (!st || !same)) return toast(L('स्थिति और क्षेत्र चुनें', 'Choose status and sector'));
      var sec = findSec(s.secId) || {}, f = { id: newId('TRC'), type: 'tracer', stuId: s.id, secId: s.secId, jr: s.jr, jrName: s.jrName, cls: s.cls, round: round, date: today(), contacted: c, now: c === 'yes' ? st : '', sameSector: c === 'yes' ? same : '', income: c === 'yes' ? $('#trI', b).value : '', created: new Date().toISOString(), udise: s.udise };
      submitForm(f).then(function () { closeModal(); toast(L('सहेजा ✓', 'Saved ✓')); viewTracer(); });
    };
  });
}

/* ---------- home: diary lines for C1 / C2 / C3 ---------- */
function c19DiaryBlock() {
  var rows = [];
  mySections().forEach(function (sec) {
    unitsDueComp(sec).forEach(function (u) { rows.push('<div class="row between small" style="margin:4px 0"><span>🎯 ' + esc(secLabel(sec)) + ': ' + L('इकाई ', 'unit ') + u.part + '-' + u.u + ' ' + L('पूरी – छात्र-दक्षता भरें', 'done – record student competency') + '</span><button class="btn sm" data-comp="' + sec.id + '|' + u.part + '|' + u.u + '">' + L('भरें', 'Fill') + '</button></div>'); });
  });
  var openN = 0, old = 0; mySections().forEach(function (sec) { remCases(sec).forEach(function (o) { if (!o.closed) { openN++; if (daysBetween(o.from, today()) > 30) old++; } }); });
  if (openN) rows.push('<div class="row between small" style="margin:4px 0"><span>🩹 ' + L('उपचारात्मक: ', 'Remedial: ') + openN + L(' छात्र-मामले', ' student cases') + (old ? ' (' + old + L(' 30 दिन से पुराने', ' older than 30 days') + ')' : '') + '</span><a class="btn ghost sm" href="#remedial">' + L('देखें', 'Open') + ' →</a></div>');
  var tr = tracerTasks().filter(function (x) { return x.isDue && !x.rec; }).length;
  if (tr) rows.push('<div class="row between small" style="margin:4px 0"><span>🎓 ' + L('पूर्व-छात्र संपर्क: ', 'Alumni calls: ') + tr + '</span><a class="btn ghost sm" href="#tracer">' + L('देखें', 'Open') + ' →</a></div>');
  if (!rows.length) return '';
  return fold('stu', '📋 ' + L('छात्र-स्तर के काम', 'Student-level tasks') + ' <span class="muted small">· ' + rows.length + '</span>' + (old ? ' <span class="badge void">⚠ ' + old + L(' पुराने', ' old') + '</span>' : ''), rows.join(''), true);
}
function bindC19Diary() { $$('[data-comp]').forEach(function (b) { b.onclick = function () { var p = b.dataset.comp.split('|'); location.hash = '#comp/' + p[0] + '/' + encodeURIComponent(p[1] + '|' + p[2]); }; }); }

/* ---------- C4: "will the organisation join again next year?" after a visit / OJT ---------- */
var AGAIN = [['yes', 'हाँ|Yes'], ['maybe', 'शायद|Maybe'], ['no', 'नहीं|No']];
