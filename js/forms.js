/* Kaushal Pragati – data entry: check-in, daily session, academic event, OJT, visit, guest lecture */
'use strict';
var NOT_HELD = [['Holiday', 'अवकाश|Holiday'], ['Exam', 'परीक्षा|Exam'], ['VT leave', 'VT अवकाश पर|VT on leave'], ['VT other duty', 'VT अन्य ड्यूटी पर|VT on other duty'], ['No students', 'छात्र उपस्थित नहीं|No students'], ['Lab not available', 'लैब/कक्ष उपलब्ध नहीं|Lab not available'], ['Other', 'अन्य|Other']];
var ATYPES = { event: ['🧪', 'शैक्षणिक गतिविधि|Academic event', 'प्रायोगिक परीक्षा, लिखित परीक्षा, वाइवा, पोर्टफोलियो, CCE|Practical exam, written test, viva, portfolio, CCE'], ojt: ['🏭', 'OJT / इंटर्नशिप|OJT / Internship', 'ऑन-द-जॉब ट्रेनिंग|On-the-job training'], visit: ['🚌', 'फ़ील्ड / एक्सपोज़र विज़िट|Field / Exposure visit', 'उद्योग/कार्यस्थल भ्रमण (3 आवश्यक)|Industry/workplace visit (3 required)'], guest: ['🎤', 'अतिथि व्याख्यान|Guest lecture', 'विशेषज्ञ द्वारा सत्र|Session by an expert'] };
function secOptions(sel) { return mySections().map(function (s) { return opt(s.id, secLabel(s), sel); }).join(''); }
function minDate(days) { return addDays(today(), -(days === undefined ? CFG.BACKDATE_DAYS : days)); }

/* ================= ➕ HUB ================= */
function viewNew() {
  var done = isSetupDone(), ci = checkinToday();
  var tiles = [
    ['checkin', '📍', 'आज का Check-in|Today\'s check-in', ci ? L('✓ ', '✓ ') + ci.time : L('Selfie + लोकेशन', 'Selfie + location')],
    ['session', '📘', 'दैनिक सत्र|Daily session', L('उपस्थिति + LO + टॉपिक', 'Attendance + LO + topics')]
  ].concat(Object.keys(ATYPES).map(function (k) { return [k, ATYPES[k][0], ATYPES[k][1], LL(ATYPES[k][2])]; }));
  render('<h1>' + L('नई एंट्री', 'New entry') + '</h1>' +
    (!done ? '<div class="alert">🔒 ' + L('पहले सभी मास्टर डेटा (सेटअप) पूरा करें, तभी फॉर्म खुलेंगे।', 'Complete all master data (setup) first; forms open after that.') + ' <a href="#setup/1">' + L('सेटअप खोलें', 'Open setup') + '</a></div>' : '') +
    (done && !ci ? '<div class="alert">' + L('आज का Check-in अभी नहीं हुआ है। दैनिक सत्र से पहले Check-in करें।', 'Today\'s check-in is pending. Check in before the daily session.') + '</div>' : '') +
    '<div class="grid2">' + tiles.map(function (t) { return '<button class="tile' + (done ? '' : ' locked') + '" data-go="' + t[0] + '"><span class="ic">' + t[1] + '</span><b>' + LL(t[2]) + '</b><span class="small muted">' + esc(t[3]) + '</span></button>'; }).join('') + '</div>');
  $$('[data-go]').forEach(function (b) {
    b.onclick = function () {
      if (!done) return toast(L('पहले सेटअप पूरा करें', 'Complete setup first'));
      route(b.dataset.go === 'checkin' ? '#checkin' : '#form/' + b.dataset.go);
    };
  });
}

/* ================= CHECK-IN ================= */
function viewCheckin() {
  if (!isSetupDone()) return route('#new');
  var ci = checkinToday();
  if (ci) {
    return render('<h1>' + L('आज का Check-in', 'Today\'s check-in') + '</h1><div class="card"><div class="alert ok">✓ ' + L('आज ', 'Checked in today at ') + esc(ci.time) + L(' बजे Check-in हो चुका है', '') + '</div>' +
      (ci.selfie ? '<img class="photo-prev" src="' + esc(ci.selfie) + '" alt="selfie" onerror="this.remove()">' : '') +
      '<p class="small">' + (ci.lat ? L('लोकेशन: ', 'Location: ') + ci.lat + ', ' + ci.lng + ' (±' + ci.acc + ' m)' : L('लोकेशन उपलब्ध नहीं', 'Location not available')) + '</p>' +
      '<p class="small"><span class="badge ' + (ci.sync === 'synced' ? 'synced' : 'pending') + '">' + (ci.sync === 'synced' ? 'Synced' : L('Sync बाकी', 'Sync pending')) + '</span></p>' +
      '<a class="btn block" href="#form/session">' + L('दैनिक सत्र भरें', 'Fill daily session') + ' →</a></div>');
  }
  var c = { id: newId('CHK'), type: 'checkin', udise: S.profile.udise, date: today(), selfie: null, loc: null, tries: 0 };
  render('<h1>' + L('आज का Check-in', 'Today\'s check-in') + '</h1><div class="card">' +
    '<p class="small muted">' + fmtDate(c.date) + ' · ' + esc(S.profile.school) + '</p>' +
    '<label>1. ' + L('सेल्फ़ी लें', 'Take a selfie') + ' <span class="req">*</span></label>' +
    '<input type="file" id="ciCam" accept="image/*" capture="user" class="hidden"><button class="btn ghost block" id="ciShot">📷 ' + L('कैमरा खोलें', 'Open camera') + '</button><div id="ciPrev"></div>' +
    '<label>2. ' + L('लोकेशन', 'Location') + ' <span class="req">*</span></label><div id="ciLoc" class="small muted">' + L('लोकेशन ली जा रही है…', 'Getting location…') + '</div><button class="btn ghost sm" id="ciRetry" style="margin-top:6px">↻ ' + L('दोबारा लोकेशन लें', 'Retry location') + '</button>' +
    '<button class="btn teal block" id="ciSave" style="margin-top:16px">✓ ' + L('Check-in दर्ज करें', 'Record check-in') + '</button></div>');
  function locate() {
    $('#ciLoc').textContent = L('लोकेशन ली जा रही है…', 'Getting location…');
    getLocation().then(function (g) {
      c.tries++; c.loc = g;
      $('#ciLoc').innerHTML = g.error ? '<span style="color:var(--red)">' + (g.error === 'denied' ? L('लोकेशन की अनुमति नहीं दी गई – फ़ोन की सेटिंग में Location चालू करें।', 'Location permission denied – enable Location in phone settings.') : L('लोकेशन नहीं मिली – खुली जगह में दोबारा प्रयास करें।', 'Location not found – retry in an open area.')) + '</span>'
        : '✓ ' + g.lat + ', ' + g.lng + ' (±' + g.acc + ' m)';
    });
  }
  locate();
  $('#ciRetry').onclick = locate;
  $('#ciShot').onclick = function () { $('#ciCam').click(); };
  $('#ciCam').onchange = function () {
    var f = this.files[0]; if (!f) return;
    compressImage(f, 640, 0.6).then(function (d) { c.selfie = d; $('#ciPrev').innerHTML = '<img class="photo-prev" src="' + d + '">'; });
  };
  $('#ciSave').onclick = function () {
    if (!c.selfie) return toast(L('सेल्फ़ी लें', 'Take a selfie'));
    if (!c.loc || c.loc.error) {
      if (R('checkin_gps_required')) return gpsHelp(c.loc && c.loc.error);
      if (c.tries < 2) return toast(L('लोकेशन आवश्यक है – दोबारा प्रयास करें', 'Location required – please retry'));
    }
    var now = new Date();
    var rec = { id: c.id, type: 'checkin', udise: c.udise, date: c.date, time: pad(now.getHours()) + ':' + pad(now.getMinutes()), lat: c.loc && c.loc.lat || '', lng: c.loc && c.loc.lng || '', acc: c.loc && c.loc.acc || '', locError: c.loc && c.loc.error || '', selfie: c.selfie, created: now.toISOString(), sync: 'pending' };
    S.checkins.push(rec);
    DB.put('checkins', rec).then(function () { return enqueue({ kind: 'record', ref: { store: 'checkins', id: rec.id } }); })
      .then(function () { toast(L('Check-in दर्ज ✓', 'Checked in ✓')); route('#form/session'); });
  };
}

/* ================= shared pieces ================= */
function attendanceBlock(sec, absent, date) {
  var list = rosterOn(sec, date || today()).filter(function (s) { return s.active !== false || (s.leftOn && s.leftOn >= date); }).sort(byRoll);
  var ab = {}; (absent || []).forEach(function (id) { ab[id] = 1; });
  return '<label>' + L('छात्र उपस्थिति', 'Student attendance') + ' <span class="req">*</span></label>' +
    '<p class="tiny muted">' + L('सभी उपस्थित मान लिए गए हैं – अनुपस्थित छात्र पर टैप करें।', 'All are marked present – tap the absent students.') + '</p>' +
    '<div class="row wrap" style="margin-bottom:6px"><span id="attCount" class="pill-num"></span><span class="grow"></span><button type="button" class="btn ghost sm" id="attAllP">' + L('सभी उपस्थित', 'All present') + '</button><button type="button" class="btn ghost sm" id="attAllA">' + L('सभी अनुपस्थित', 'All absent') + '</button></div>' +
    '<div class="att" id="attGrid">' + list.map(function (s) { return '<button type="button" data-sid="' + s.id + '" class="' + (ab[s.id] ? 'ab' : '') + '"><b>' + esc(s.roll) + '</b><small>' + esc(s.name) + '</small></button>'; }).join('') + '</div>';
}
function bindAttendance(f, onChange) {
  function count() { var n = $$('#attGrid button').length, a = $$('#attGrid button.ab').length; $('#attCount').textContent = L('उपस्थित ', 'Present ') + (n - a) + '/' + n; f.enrolled = n; f.present = n - a; f.absent = $$('#attGrid button.ab').map(function (b) { return b.dataset.sid; }); if (onChange) onChange(); }
  $$('#attGrid button').forEach(function (b) { b.onclick = function () { b.classList.toggle('ab'); count(); }; });
  $('#attAllP').onclick = function () { $$('#attGrid button').forEach(function (b) { b.classList.remove('ab'); }); count(); };
  $('#attAllA').onclick = function () { $$('#attGrid button').forEach(function (b) { b.classList.add('ab'); }); count(); };
  count();
}
function photoBlock(f, required, label) {
  return '<label>' + esc(label || L('फ़ोटो', 'Photo')) + (required ? ' <span class="req">*</span>' : ' (' + L('वैकल्पिक', 'optional') + ')') + '</label>' +
    '<input type="file" id="phCam" accept="image/*" capture="environment" class="hidden"><button type="button" class="btn ghost block" id="phShot">📷 ' + (f.photo ? L('फ़ोटो बदलें', 'Change photo') : L('फ़ोटो लें', 'Take photo')) + '</button>' +
    '<div id="phPrev">' + (f.photo ? '<img class="photo-prev" src="' + esc(f.photo) + '" onerror="this.remove()">' : '') + '</div>';
}
function bindPhoto(f) {
  $('#phShot').onclick = function () { $('#phCam').click(); };
  $('#phCam').onchange = function () { var file = this.files[0]; if (!file) return; compressImage(file, 1024, 0.6).then(function (d) { f.photo = d; $('#phPrev').innerHTML = '<img class="photo-prev" src="' + d + '">'; $('#phShot').textContent = '📷 ' + L('फ़ोटो बदलें', 'Change photo'); }); };
}
function formActions(f) {
  return '<div class="btns fab-row"><button class="btn ghost" id="fDraft">💾 ' + L('ड्राफ्ट सहेजें', 'Save draft') + '</button><button class="btn teal" id="fSubmit">✓ ' + L('सबमिट करें', 'Submit') + '</button></div>' +
    '<p class="tiny muted center">' + L('सबमिट के बाद फॉर्म सिर्फ़ देखा जा सकेगा; गलती होने पर उसे Void करके नई एंट्री करें।', 'After submit the form is view-only; if wrong, void it and make a new entry.') + '</p>' +
    (S.forms.some(function (x) { return x.id === f.id && x.status === 'draft'; }) ? '<button class="btn red block sm" id="fDel" style="margin-top:6px">🗑 ' + L('ड्राफ्ट डिलीट करें', 'Delete draft') + '</button>' : '');
}
function bindDelete(f) {
  var b = $('#fDel'); if (!b) return;
  b.onclick = function () { confirmBox(L('ड्राफ्ट डिलीट करें?', 'Delete draft?'), '<p>' + L('यह ड्राफ्ट स्थायी रूप से हट जाएगा।', 'This draft will be removed permanently.') + '</p>', L('डिलीट करें', 'Delete'), 'red').then(function (ok) { if (ok) deleteDraft(f.id).then(function () { toast(L('ड्राफ्ट डिलीट हुआ', 'Draft deleted')); route('#forms'); }); }); };
}
function loadForm(id) { return S.forms.filter(function (x) { return x.id === id; })[0]; }
function stampSec(f, sec) { f.udise = S.profile.udise; f.secId = sec.id; f.jr = sec.jr; f.jrName = sec.jrName; f.cls = sec.cls; f.sec = sec.sec; }
function lateFlag(f) { var d = new Date(); return f.date < today() || d.getHours() >= CFG.LATE_HOUR; }
function finishSubmit(f, warnings) {
  f.warnings = warnings || []; f.late = lateFlag(f); f.created = f.created || new Date().toISOString();
  return submitForm(f).then(function () { toast(L('सबमिट हुआ ✓', 'Submitted ✓')); route('#view/' + f.id); });
}
function saveDraft(f) { f.created = f.created || new Date().toISOString(); f.status = 'draft'; f.sync = 'none'; return saveForm(f).then(function () { toast(L('ड्राफ्ट सहेजा ✓', 'Draft saved ✓')); route('#forms'); }); }
function showErrors(errs) { return alertBox(L('कृपया सुधारें', 'Please fix'), '<div class="alert err">' + errs.map(esc).join('<br>') + '</div>'); }

/* ================= DAILY SESSION ================= */
/* split a session's periods across its LOs from the chosen session type (VT can then change it) */
function autoSplit(f) {
  f.split = {}; var los = f.los.filter(Boolean), n = los.length, per = Math.max(0, Math.round(num(f.periods)));
  if (!n || f.stype === 'Revision') return;
  los.forEach(function (id, i) {
    var share = Math.floor(per / n) + (i < per % n ? 1 : 0), th = 0, pr = 0;
    if (f.stype === 'Practical') pr = share; else if (f.stype === 'Mixed') { pr = Math.ceil(share / 2); th = share - pr; } else th = share;
    f.split[id] = { th: th, pr: pr };
  });
}
function splitSum(f) { var t = 0, p = 0; Object.keys(f.split || {}).forEach(function (id) { if (f.los.indexOf(id) >= 0) { t += num(f.split[id].th); p += num(f.split[id].pr); } }); return { th: t, pr: p }; }
function deriveType(f) { if (f.stype === 'Revision' || !f.los.filter(Boolean).length) return; var s = splitSum(f); if (s.th + s.pr === 0) return; f.stype = s.th > 0 && s.pr > 0 ? 'Mixed' : s.pr > 0 ? 'Practical' : 'Theory'; }
function sessionHasPractical(f) { return f.held && f.stype !== 'Revision' && splitSum(f).pr > 0; }

function viewSessionForm(id) {
  if (!isSetupDone()) return route('#new');
  var f = id ? loadForm(id) : null;
  if (f && f.status !== 'draft') return route('#view/' + f.id);
  if (!f) {
    var first = mySections()[0];
    f = { id: newId('SES'), vt: S.user.uid, type: 'session', status: 'draft', date: today(), secId: first.id, held: true, periods: 1, mpp: first.mpp, stype: 'Theory', los: [], loStatus: {}, ticks: [], split: {}, absent: [], equip: [], remarks: '' };
  }
  f = JSON.parse(JSON.stringify(f)); f.split = f.split || {};
  if (f.held && f.los.length && !Object.keys(f.split).length) autoSplit(f);
  var pick = {}; // part/unit choices per LO slot
  f.los.forEach(function (lid, i) { var sec = findSec(f.secId), lo = loById(sec, lid); if (lo) pick[i] = { p: lo.p, u: lo.u }; });
  var loSlots = Math.max(1, f.los.length);

  function draw() {
    var sec = findSec(f.secId);
    var tab = loTable(sec, f.id), units = {}, rev = f.stype === 'Revision';
    losOf(sec).forEach(function (lo) { var k = lo.p + '|' + lo.u; if (!units[k]) units[k] = { p: lo.p, u: lo.u, name: lo.un, los: [] }; units[k].los.push(lo); });
    var mark = function (lo) { return { verified: '✓ ', claimed: '◉ ', going: '◑ ', started: '◔ ', not: '○ ' }[tab.map[lo.id].state]; };
    var html = '<h1>' + L('दैनिक सत्र', 'Daily session') + '</h1><div class="card">' +
      '<div class="grid2"><div><label>' + L('तारीख', 'Date') + ' <span class="req">*</span></label><input type="date" id="sDate" min="' + minDate() + '" max="' + today() + '" value="' + f.date + '"></div>' +
      '<div><label>' + L('सत्र हुआ?', 'Session held?') + '</label><div class="seg" id="sHeld"><button type="button" data-v="1" class="' + (f.held ? 'on' : '') + '">' + L('हाँ', 'Yes') + '</button><button type="button" data-v="0" class="' + (!f.held ? 'on' : '') + '">' + L('नहीं', 'No') + '</button></div></div></div>' +
      '<label>' + L('कक्षा-सेक्शन', 'Class-section') + ' <span class="req">*</span></label><select id="sSec">' + secOptions(f.secId) + '</select>';
    if (!f.held) {
      html += '<label>' + L('सत्र न होने का कारण', 'Reason not held') + ' <span class="req">*</span></label><select id="sReason"><option value="">—</option>' + listPairs('not_held_reasons', f.reason).map(function (r) { return opt(r[0], LL(r[1]), f.reason); }).join('') + '</select>' +
        '<div id="sROther" class="' + (f.reason === 'Other' ? '' : 'hidden') + '"><label>' + L('अन्य कारण लिखें', 'Write other reason') + '</label><input id="sReasonTxt" maxlength="100" value="' + esc(f.reasonOther || '') + '"></div>';
    } else {
      html += '<div class="grid3"><div><label>' + L('पीरियड', 'Periods') + ' <span class="req">*</span></label><input type="number" id="sPer" min="1" max="' + sec.ppw + '" inputmode="numeric" value="' + f.periods + '"></div>' +
        '<div><label>' + L('मिनट/पीरियड', 'Min/period') + '</label><input type="number" id="sMpp" min="20" max="90" inputmode="numeric" value="' + (f.mpp || sec.mpp) + '"></div>' +
        '<div><label>' + L('घंटे', 'Hours') + '</label><input id="sHrs" disabled value="' + r1(num(f.periods) * num(f.mpp || sec.mpp) / 60) + '"></div></div>' +
        '<label>' + L('सत्र का प्रकार', 'Session type') + ' <span class="req">*</span></label><div class="seg" id="sType">' + SESSION_TYPES.map(function (t) { return '<button type="button" data-v="' + t[0] + '" class="' + (f.stype === t[0] ? 'on' : '') + '">' + (LANG === 'hi' ? t[1].split(' (')[0] : t[0]) + '</button>'; }).join('') + '</div>' +
        '<p class="tiny muted">' + (rev ? L('पुनरावृत्ति: पहले पढ़ाए गए LO दोहराए। ये घंटे "कुल शिक्षण घंटे" में गिने जाते हैं, LO की प्रगति में नहीं।', 'Revision: repeat of LOs already taught. These hours count as teaching hours, not as LO progress.') : L('प्रकार चुनते ही नीचे हर LO के थ्योरी/प्रैक्टिकल पीरियड भर जाते हैं – ज़रूरत हो तो बदलें।', 'Choosing a type fills theory/practical periods for each LO below – change them if needed.')) + '</p>';
      for (var i = 0; i < loSlots; i++) {
        var pk = pick[i] || {}, lid = f.los[i], lo = lid ? loById(sec, lid) : null;
        html += '<div class="card tight" style="background:var(--pearl);margin-top:12px"><div class="row between"><b>' + L('पढ़ाया गया LO ', 'LO taught ') + (i + 1) + '</b>' + (i > 0 ? '<button type="button" class="btn ghost sm" data-rmlo="' + i + '">✕</button>' : '') + '</div>' +
          '<label>' + L('भाग', 'Part') + '</label><div class="seg" data-part="' + i + '"><button type="button" data-v="A" class="' + (pk.p === 'A' ? 'on' : '') + '">A · ' + L('रोज़गार कौशल', 'Employability') + '</button><button type="button" data-v="B" class="' + (pk.p === 'B' ? 'on' : '') + '">B · ' + L('व्यावसायिक कौशल', 'Vocational') + '</button></div>' +
          (pk.p ? '<label>' + L('इकाई (Unit)', 'Unit') + '</label><select data-unit="' + i + '"><option value="">—</option>' + Object.keys(units).filter(function (k) { return units[k].p === pk.p; }).map(function (k) { var un = units[k]; return opt(un.u, 'Unit ' + un.u + ': ' + un.name, pk.u); }).join('') + '</select>' : '') +
          (pk.p && pk.u ? '<label>' + L('लर्निंग आउटकम (LO)', 'Learning outcome (LO)') + '</label><select data-lo="' + i + '"><option value="">—</option>' + units[pk.p + '|' + pk.u].los.map(function (x) { return opt(x.id, mark(x) + 'LO' + x.n + ': ' + (LANG === 'hi' && x.h ? x.h : x.s) + ' (' + x.ph + 'h)', lid); }).join('') + '</select>' : '');
        if (lo) {
          var x = tab.map[lo.id], pl = x.plan, sp = f.split[lo.id] || { th: 0, pr: 0 };
          html += '<p class="tiny muted">' + esc(lo.s) + '<br>' + L('अब तक: ', 'So far: ') + L('थ्योरी ', 'theory ') + r1(x.thA) + '/' + r1(pl.th) + ' h · ' + L('प्रैक्टिकल ', 'practical ') + r1(x.prA) + '/' + r1(pl.pr) + ' h · <b>' + stateLabel(x.state) + '</b>' + (x.rev ? ' · ' + L('पुनरावृत्ति ', 'revision ') + r1(x.rev) + ' h' : '') + '</p>';
          if (!rev) {
            html += '<div class="grid2 split"><div><label>' + L('थ्योरी पीरियड', 'Theory periods') + '</label><div class="row"><button type="button" class="btn ghost sm" data-sp="' + lo.id + '|th|-1">−</button><input type="number" min="0" inputmode="numeric" data-spv="' + lo.id + '|th" value="' + num(sp.th) + '" style="text-align:center"><button type="button" class="btn ghost sm" data-sp="' + lo.id + '|th|1">+</button></div></div>' +
              '<div><label>' + L('प्रैक्टिकल पीरियड', 'Practical periods') + '</label><div class="row"><button type="button" class="btn ghost sm" data-sp="' + lo.id + '|pr|-1">−</button><input type="number" min="0" inputmode="numeric" data-spv="' + lo.id + '|pr" value="' + num(sp.pr) + '" style="text-align:center"><button type="button" class="btn ghost sm" data-sp="' + lo.id + '|pr|1">+</button></div></div></div>';
            var showT = num(sp.th) > 0, showP = num(sp.pr) > 0;
            if (!lo.tt.length && !lo.pa.length) { var ak = lo.id + '|x|0'; html += '<label class="tick"><input type="checkbox" data-tick="' + ak + '"' + (f.ticks.indexOf(ak) >= 0 || !f.ticks.some(function (t) { return t.indexOf(lo.id + '|') === 0; }) ? ' checked' : '') + '> ' + L('इस LO पर कार्य किया (पाठ्यक्रम में टॉपिक सूची नहीं है)', 'Worked on this LO (curriculum has no topic list)') + '</label>'; }
            if (showT && lo.tt.length) html += '<b class="small">' + L('सैद्धांतिक टॉपिक', 'Theory topics') + '</b>' + lo.tt.map(function (t, j) { var k = lo.id + '|t|' + j; return '<label class="tick"><input type="checkbox" data-tick="' + k + '"' + (f.ticks.indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(t) + (x.ticks[k] ? ' <span class="badge verified">✓</span>' : '') + '</label>'; }).join('');
            if (showP && lo.pa.length) html += '<b class="small">' + L('प्रायोगिक गतिविधियाँ', 'Practical activities') + '</b>' + lo.pa.map(function (t, j) { var k = lo.id + '|p|' + j; return '<label class="tick"><input type="checkbox" data-tick="' + k + '"' + (f.ticks.indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(t) + (x.ticks[k] ? ' <span class="badge verified">✓</span>' : '') + '</label>'; }).join('');
            if (showP && !lo.pa.length && lo.tt.length) html += '<p class="tiny muted">' + L('इस LO की प्रायोगिक गतिविधियाँ पाठ्यक्रम में नहीं हैं।', 'Curriculum lists no practical activities for this LO.') + '</p>';
            if (showT && !lo.tt.length && lo.pa.length) html += '<p class="tiny muted">' + L('इस LO के सैद्धांतिक टॉपिक पाठ्यक्रम में नहीं हैं।', 'Curriculum lists no theory topics for this LO.') + '</p>';
            html += '<label>' + L('आज के बाद इस LO की स्थिति', 'LO status after today') + ' <span class="req">*</span></label><div class="seg" data-lostat="' + lo.id + '">' + [['Started', 'शुरू हुआ|Started'], ['Continuing', 'जारी|Going'], ['Completed', 'पूर्ण|Completed']].map(function (s) { return '<button type="button" data-v="' + s[0] + '" class="' + (f.loStatus[lo.id] === s[0] ? 'on' : '') + '">' + LL(s[1]) + '</button>'; }).join('') + '</div>';
          }
        }
        html += '</div>';
      }
      if (!rev && f.los.length) { var ss = splitSum(f), tot = ss.th + ss.pr; html += '<p class="small" id="sSplitSum" style="margin-top:6px;' + (tot !== num(f.periods) ? 'color:var(--red);font-weight:700' : '') + '">' + L('पीरियड का बँटवारा: थ्योरी ', 'Periods split: theory ') + ss.th + ' + ' + L('प्रैक्टिकल ', 'practical ') + ss.pr + ' = ' + tot + ' / ' + num(f.periods) + '</p>'; }
      if (loSlots < R('max_lo_per_session')) html += '<button type="button" class="btn ghost sm" id="sAddLo" style="margin-top:8px">+ ' + L('एक और LO जोड़ें', 'Add another LO') + '</button>';
      var needPhoto = R('practical_photo_required') && sessionHasPractical(f);
      html += attendanceBlock(sec, f.absent, f.date) + photoBlock(f, needPhoto, L('प्रायोगिक कार्य की फ़ोटो', 'Practical work photo'));
      var eq = hasLab(sec.jr) ? equipmentFor(sec.jr).filter(function (e) { return e.status === 'available'; }) : [];
      if (!hasLab(sec.jr)) html += '<p class="tiny muted">🔬 ' + L('इस जॉब रोल की VE लैब नहीं है – उपकरण सूची नहीं दिखेगी, प्रायोगिक फ़ोटो फिर भी ज़रूरी है।', 'No VE lab for this job role – no equipment list; practical photo is still required.') + '</p>';
      if (eq.length && sessionHasPractical(f)) html += '<label>' + L('प्रयुक्त उपकरण', 'Equipment used') + '</label><div class="chips">' + eq.map(function (e) { return '<button type="button" class="chip' + (f.equip.indexOf(e.item) >= 0 ? ' on' : '') + '" data-eqp="' + esc(e.item) + '">' + esc(e.item) + '</button>'; }).join('') + '</div>';
    }
    html += '<label>' + L('टिप्पणी', 'Remarks') + '</label><textarea id="sRem" maxlength="200">' + esc(f.remarks) + '</textarea>' + formActions(f) + '</div>';
    render(html);
    bind(sec);
  }
  function collect() {
    f.date = $('#sDate').value; f.remarks = $('#sRem').value.trim();
    if (!f.held) { f.reason = $('#sReason').value; var o = $('#sReasonTxt'); f.reasonOther = o ? o.value.trim() : ''; f.hours = 0; return; }
    var sec = findSec(f.secId);
    f.periods = num($('#sPer').value); f.mpp = num($('#sMpp').value, sec.mpp); f.hours = r1(f.periods * f.mpp / 60);
    $$('[data-spv]').forEach(function (el) { var k = el.dataset.spv.split('|'); f.split[k[0]] = f.split[k[0]] || { th: 0, pr: 0 }; f.split[k[0]][k[1]] = Math.max(0, Math.round(num(el.value))); });
    Object.keys(f.split).forEach(function (k) { if (f.los.indexOf(k) < 0) delete f.split[k]; });
    deriveType(f);
    f.ticks = $$('[data-tick]').filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.tick; });
    f.equip = $$('[data-eqp].on').map(function (b) { return b.dataset.eqp; });
  }
  function bind(sec) {
    $('#sDate').onchange = function () { collect(); draw(); };
    $$('#sHeld button').forEach(function (b) { b.onclick = function () { collect(); f.held = b.dataset.v === '1'; draw(); }; });
    $('#sSec').onchange = function () { collect(); f.secId = this.value; var s = findSec(f.secId); f.mpp = s.mpp; f.los = []; f.loStatus = {}; f.ticks = []; f.split = {}; f.absent = []; f.equip = []; pick = {}; loSlots = 1; draw(); };
    var rs = $('#sReason'); if (rs) rs.onchange = function () { $('#sROther').classList.toggle('hidden', this.value !== 'Other'); };
    if (!f.held) return bindCommon();
    $('#sPer').oninput = $('#sMpp').oninput = function () { $('#sHrs').value = r1(num($('#sPer').value) * num($('#sMpp').value) / 60); };
    $('#sPer').onchange = function () { collect(); autoSplit(f); draw(); };
    $$('#sType button').forEach(function (b) { b.onclick = function () { collect(); f.stype = b.dataset.v; autoSplit(f); draw(); }; });
    $$('[data-sp]').forEach(function (b) { b.onclick = function () { collect(); var k = b.dataset.sp.split('|'); var o = f.split[k[0]] = f.split[k[0]] || { th: 0, pr: 0 }; o[k[1]] = Math.max(0, num(o[k[1]]) + Number(k[2])); deriveType(f); draw(); }; });
    $$('[data-spv]').forEach(function (el) { el.onchange = function () { collect(); draw(); }; });
    $$('[data-part]').forEach(function (g) { $$('button', g).forEach(function (b) { b.onclick = function () { collect(); var i = +g.dataset.part; pick[i] = { p: b.dataset.v }; dropLo(i); autoSplit(f); draw(); }; }); });
    $$('[data-unit]').forEach(function (s) { s.onchange = function () { collect(); var i = +s.dataset.unit; pick[i].u = Number(s.value) || null; dropLo(i); autoSplit(f); draw(); }; });
    $$('[data-lo]').forEach(function (s) {
      s.onchange = function () {
        collect(); var i = +s.dataset.lo, v = s.value;
        if (v && f.los.some(function (x, j) { return x === v && j !== i; })) { toast(L('यह LO पहले से चुना है', 'This LO is already selected')); return draw(); }
        dropLo(i); if (v) { f.los[i] = v; var st = loTable(sec, f.id).map[v]; f.loStatus[v] = st && st.n ? 'Continuing' : 'Started'; } autoSplit(f); draw();
      };
    });
    $$('[data-lostat]').forEach(function (g) { $$('button', g).forEach(function (b) { b.onclick = function () { $$('button', g).forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); f.loStatus[g.dataset.lostat] = b.dataset.v; }; }); });
    var add = $('#sAddLo'); if (add) add.onclick = function () { collect(); loSlots = Math.min(R('max_lo_per_session'), loSlots + 1); draw(); };
    $$('[data-rmlo]').forEach(function (b) { b.onclick = function () { collect(); var i = +b.dataset.rmlo; dropLo(i); for (var j = i; j < loSlots; j++) pick[j] = pick[j + 1]; delete pick[loSlots - 1]; loSlots = Math.max(1, loSlots - 1); autoSplit(f); draw(); }; });
    $$('[data-eqp]').forEach(function (b) { b.onclick = function () { b.classList.toggle('on'); }; });
    bindAttendance(f); bindPhoto(f); bindCommon();
  }
  function dropLo(i) { var old = f.los[i]; if (old) { delete f.loStatus[old]; delete f.split[old]; f.ticks = f.ticks.filter(function (t) { return t.indexOf(old + '|') !== 0; }); } f.los.splice(i, 1); f.los = f.los.filter(Boolean); }
  function bindCommon() {
    $('#fDraft').onclick = function () { collect(); stampSec(f, findSec(f.secId)); saveDraft(f); }; bindDelete(f);
    $('#fSubmit').onclick = function () { collect(); var sec = findSec(f.secId); stampSec(f, sec); validateSession(f, sec); };
  }
  draw();
}

function validateSession(f, sec) {
  var e = [], w = [];
  if (!f.date || f.date > today() || f.date < minDate()) e.push(L('तारीख आज या पिछले ' + CFG.BACKDATE_DAYS + ' दिनों की ही हो सकती है (V1)', 'Date must be today or within the last ' + CFG.BACKDATE_DAYS + ' days (V1)'));
  var dup = S.forms.filter(function (x) { return x.type === 'session' && x.status === 'submitted' && x.secId === f.secId && x.date === f.date && x.id !== f.id; })[0];
  if (dup) e.push(L('इस सेक्शन की इस तारीख की एंट्री पहले से है (V4)', 'An entry for this section and date already exists (V4)'));
  if (R('checkin_required') && f.date === today() && !checkinToday()) e.push(L('पहले आज का Check-in (Selfie + लोकेशन) करें', 'First do today\'s check-in (selfie + location)'));
  if (!f.held) {
    if (!f.reason) e.push(L('कारण चुनें', 'Select reason'));
    if (f.reason === 'Other' && !f.reasonOther) e.push(L('अन्य कारण लिखें', 'Write the other reason'));
  } else {
    var maxH = sec.ppw * (f.mpp || sec.mpp) / 60;
    if (!(f.periods >= 1)) e.push(L('पीरियड संख्या भरें', 'Enter periods'));
    if (f.periods > sec.ppw || f.hours > maxH) e.push(L('घंटे स्कूल प्रोफ़ाइल से अधिक हैं (V5)', 'Hours exceed school profile (V5)'));
    if (!(f.present >= 1)) e.push(L('कम से कम 1 छात्र उपस्थित होना चाहिए (V6)', 'At least 1 student must be present (V6)'));
    if (!f.los.length) e.push(L('पढ़ाया गया LO चुनें (V7)', 'Select the LO taught (V7)'));
    var tab = loTable(sec, f.id), rev = f.stype === 'Revision';
    if (rev) { f.split = {}; f.loStatus = {}; f.ticks = []; }
    else {
      var ssum = splitSum(f);
      if (f.los.length && ssum.th + ssum.pr !== num(f.periods)) e.push(L('थ्योरी + प्रैक्टिकल पीरियड का जोड़ (' + (ssum.th + ssum.pr) + ') कुल पीरियड (' + f.periods + ') के बराबर होना चाहिए (V12)', 'Theory + practical periods (' + (ssum.th + ssum.pr) + ') must equal total periods (' + f.periods + ') (V12)'));
    }
    f.los.forEach(function (id) {
      var x = tab.map[id]; if (!x) return;
      if (x.verified && !rev) e.push(loName(x.lo) + ': ' + L('LO सत्यापित-पूर्ण है – सत्र प्रकार "पुनरावृत्ति" चुनें (V9)', 'LO verified-complete – choose "Revision" (V9)'));
      if (rev) { if (!x.n) e.push(loName(x.lo).slice(0, 40) + '…: ' + L('यह LO अभी पढ़ाया ही नहीं गया – पुनरावृत्ति नहीं हो सकती', 'This LO has not been taught yet – cannot be a revision')); return; }
      var sp = f.split[id] || {};
      if (num(sp.th) + num(sp.pr) < 1) e.push(loName(x.lo).slice(0, 40) + '…: ' + L('इस LO को कम से कम 1 पीरियड दें', 'give this LO at least 1 period'));
      if (!f.ticks.some(function (t) { return t.indexOf(id + '|') === 0; })) e.push(loName(x.lo).slice(0, 40) + '…: ' + L('कम से कम 1 टॉपिक/गतिविधि टिक करें (V10)', 'tick at least 1 topic/activity (V10)'));
      if (!f.loStatus[id]) e.push(L('LO की स्थिति चुनें', 'Select LO status'));
    });
    if (R('practical_photo_required') && sessionHasPractical(f) && !f.photo) e.push(L('प्रायोगिक सत्र के लिए फ़ोटो आवश्यक (V11)', 'Photo required for a practical session (V11)'));
    if (f.present > f.enrolled) e.push('V13');
    // soft warnings
    var after = loTable(sec, f.id, Object.assign({}, f, { status: 'submitted' }));
    f.los.forEach(function (id) {
      var x = after.map[id]; if (!x) return;
      if (f.stype === 'Revision') return;
      if (f.loStatus[id] === 'Completed' && x.whyCodes) w.push('W1 ' + loName(x.lo).slice(0, 30) + '…: ' + L('पूर्ण चुना, पर सत्यापन अधूरा रहेगा – ', 'Marked complete, but verification will stay incomplete – ') + x.why.join('; '));
      var earlier = after.order.filter(function (oid) { var y = after.map[oid]; return y.lo.p === x.lo.p && y.lo.u < x.lo.u && y.n === 0; });
      if (earlier.length && tab.map[id].n === 0) w.push('W2 ' + L('पिछली इकाई अभी शुरू नहीं हुई', 'Earlier unit not started'));
      if (x.full) w.push('W5 ' + L('इस LO के निर्धारित घंटे पूरे हो गए (' + r1(x.A) + '/' + x.plan.ph + ' h) – क्या यह पूर्ण है? स्थिति "पूर्ण" चुनें', 'Planned hours of this LO are done (' + r1(x.A) + '/' + x.plan.ph + ' h) – is it complete? Choose "Completed"'));
      if (x.plan.needPr && f.stype === 'Theory' && x.theoryStreak >= R('w4_theory_streak') && !x.prac) w.push('W4 ' + L('प्रायोगिक भाग बाकी है (' + R('w4_theory_streak') + ' बार सिर्फ़ Theory)', 'Practical part pending (' + R('w4_theory_streak') + ' theory-only sessions)'));
    });
    if (f.enrolled && f.present < R('attendance_warn_pct') / 100 * f.enrolled) w.push('W3 ' + L('आज उपस्थिति ' + R('attendance_warn_pct') + '% से कम', 'Attendance below ' + R('attendance_warn_pct') + '% today'));
  }
  if (lateFlag(f)) w.push('W7 ' + L('देर से एंट्री के रूप में दर्ज होगी', 'Will be recorded as a late entry'));
  if (e.length) return showErrors(e);
  var w2 = w.filter(function (x, i) { return w.indexOf(x) === i; });
  if (!w2.length) return finishSubmit(f, []);
  confirmBox(L('पुष्टि करें', 'Please confirm'), '<div class="alert">' + w2.map(esc).join('<br>') + '</div><p class="small">' + L('फिर भी सबमिट करें?', 'Submit anyway?') + '</p>', L('हाँ, सबमिट करें', 'Yes, submit'), 'teal').then(function (ok) { if (ok) finishSubmit(f, w2); });
}

/* ================= ACTIVITIES ================= */
function viewActivityForm(atype, id) {
  if (!isSetupDone()) return route('#new');
  var f = id ? loadForm(id) : null;
  if (f && f.status !== 'draft') return route('#view/' + f.id);
  if (!f) {
    var first = mySections()[0];
    f = { id: newId(atype.toUpperCase()), vt: S.user.uid, type: 'activity', atype: atype, status: 'draft', date: today(), secId: first.id, absent: [], perStudent: {}, remarks: '' };
  }
  f = JSON.parse(JSON.stringify(f)); atype = f.atype;
  var meta = ATYPES[atype];
  // masters are optional at setup – ask for them when the form needs them
  var needOrg = atype === 'visit' || atype === 'ojt', needExp = atype === 'guest';
  if (needOrg && !districtOrgs().length) return masterPrompt('org', function () { viewActivityForm(atype, id); });
  if (needExp && !districtExperts().length) return masterPrompt('expert', function () { viewActivityForm(atype, id); });

  function draw() {
    var sec = findSec(f.secId), html = '<h1>' + meta[0] + ' ' + LL(meta[1]) + '</h1><div class="card">' +
      '<label>' + L('कक्षा-सेक्शन', 'Class-section') + ' <span class="req">*</span></label><select id="aSec">' + secOptions(f.secId) + '</select>';
    var ev = null;
    if (atype === 'event') {
      var evs = eventsOf(sec).filter(function (e) { return e.name !== 'Field visit' && !/^On-the-job/.test(e.name); }), st = sectionStats(sec);
      ev = evs.filter(function (e) { return e.id === f.eventId; })[0];
      html += '<label>' + L('गतिविधि', 'Event') + ' <span class="req">*</span></label><select id="aEv"><option value="">—</option>' + evs.map(function (e) { var d = st ? st.events.filter(function (x) { return x.e.id === e.id; })[0] : null; return opt(e.id, e.part.split(' – ')[0] + ' · ' + e.name + (e.max ? ' (' + L('अधिकतम अंक ', 'max ') + e.max + ')' : '') + (d ? ' [' + d.done + '/' + d.req + ']' : ''), f.eventId); }).join('') + '</select>';
      if (ev) html += '<p class="tiny muted">' + L('प्रमाण: ', 'Evidence: ') + esc(ev.ev) + (ev.hrs ? ' · ' + L('निर्धारित ', 'planned ') + ev.hrs + ' h' : '') + '</p>';
    }
    if (needOrg) html += orgPicker(f, sec, atype === 'ojt' ? 'OJT' : 'Visit') + (atype === 'visit' ? '<p class="tiny muted">' + L('इस सेक्शन में अब तक विज़िट: ', 'Visits so far in this section: ') + activitiesOf(sec, 'visit').filter(function (a) { return a.id !== f.id; }).length + ' / 3</p>' : '');
    if (needExp) html += expertPicker(f);
    if (atype === 'ojt') {
      html += '<div class="grid2"><div><label>' + L('आरंभ तिथि', 'Start date') + ' <span class="req">*</span></label><input type="date" id="aDate" min="' + minDate(R('ojt_backdate_days')) + '" max="' + today() + '" value="' + f.date + '"></div><div><label>' + L('समाप्ति तिथि', 'End date') + ' <span class="req">*</span></label><input type="date" id="aEnd" min="' + minDate(R('ojt_backdate_days')) + '" max="' + today() + '" value="' + (f.endDate || today()) + '"></div></div>' +
        '<label>' + L('कुल OJT दिवस', 'Total OJT days') + ' <span class="req">*</span></label><input type="number" id="aDays" min="1" max="60" inputmode="numeric" value="' + (f.days || '') + '">';
    } else {
      html += '<div class="grid2"><div><label>' + L('तारीख', 'Date') + ' <span class="req">*</span></label><input type="date" id="aDate" min="' + minDate(R('activity_backdate_days')) + '" max="' + today() + '" value="' + f.date + '"></div>' +
        '<div><label>' + L('अवधि (घंटे)', 'Duration (hours)') + ' <span class="req">*</span></label><input type="number" id="aHrs" min="0.5" max="8" step="0.5" inputmode="decimal" value="' + (f.hours || (ev && ev.hrs) || '') + '"></div></div>';
    }
    if (atype === 'guest') {
      html += '<label>' + L('विषय', 'Topic') + ' <span class="req">*</span></label><input id="aTopic" maxlength="150" value="' + esc(f.topic || '') + '">' +
        '<label>' + L('संबंधित LO (वैकल्पिक)', 'Related LO (optional)') + '</label><select id="aLo"><option value="">—</option>' + losOf(sec).map(function (lo) { return opt(lo.id, lo.p + '-U' + lo.u + '-LO' + lo.n + ': ' + (LANG === 'hi' && lo.h ? lo.h : lo.s), f.loId); }).join('') + '</select>';
    }
    if (atype === 'event' && ev && /^Project title/.test(ev.ev)) html += '<label>' + L('प्रोजेक्ट का शीर्षक', 'Project title') + ' <span class="req">*</span></label><input id="aTopic" maxlength="150" value="' + esc(f.topic || '') + '">';
    // students
    var mode = atype === 'ojt' ? 'days' : (ev ? (/Marks|CCE/.test(ev.ev) ? 'marks' : /Portfolio/.test(ev.ev) ? 'yn' : '') : '');
    if (atype === 'ojt') {
      var list = activeStudents(sec);
      html += '<label>' + L('प्रत्येक छात्र के उपस्थित दिवस', 'Days attended per student') + ' <span class="req">*</span></label><button type="button" class="btn ghost sm" id="aFill">' + L('सभी को कुल दिवस भरें', 'Fill total days for all') + '</button><table class="tbl" style="margin-top:6px">' +
        list.map(function (s) { return '<tr><td>' + esc(s.roll) + '</td><td>' + esc(s.name) + '</td><td style="width:90px"><input type="number" min="0" max="60" inputmode="numeric" data-ps="' + s.id + '" value="' + esc(f.perStudent[s.id] !== undefined ? f.perStudent[s.id] : '') + '"></td></tr>'; }).join('') + '</table>';
    } else {
      html += attendanceBlock(sec, f.absent, f.date);
      if (mode) {
        var lst = rosterOn(sec, f.date).sort(byRoll);
        html += '<label>' + (mode === 'yn' ? L('पोर्टफोलियो जाँचा गया (उपस्थित छात्र)', 'Portfolio checked (present students)') : L('अंक (उपस्थित छात्र)', 'Marks (present students)') + (ev.max ? ' / ' + ev.max : '')) + '</label><table class="tbl">' +
          lst.map(function (s) { return '<tr data-psrow="' + s.id + '"><td>' + esc(s.roll) + '</td><td>' + esc(s.name) + '</td><td style="width:90px">' + (mode === 'yn' ? '<input type="checkbox" style="width:22px;min-height:22px" data-ps="' + s.id + '"' + (f.perStudent[s.id] === 'Y' ? ' checked' : '') + '>' : '<input type="number" min="0" max="' + (ev.max || 100) + '" step="0.5" inputmode="decimal" data-ps="' + s.id + '" value="' + esc(f.perStudent[s.id] !== undefined ? f.perStudent[s.id] : '') + '">') + '</td></tr>'; }).join('') + '</table>';
      }
    }
    var photoReq = atype === 'visit' || atype === 'ojt' || (ev && /photo/i.test(ev.ev));
    html += photoBlock(f, photoReq) + '<label>' + L('टिप्पणी', 'Remarks') + '</label><textarea id="aRem" maxlength="200">' + esc(f.remarks || '') + '</textarea>' + formActions(f) + '</div>';
    render(html);
    f._mode = mode; f._photoReq = photoReq; f._ev = ev;
    bind(sec);
  }
  function val(idq) { var el = $(idq); return el ? el.value.trim() : undefined; }
  function collect() {
    f.date = val('#aDate') || f.date; f.remarks = val('#aRem') || '';
    ['topic:#aTopic', 'loId:#aLo', 'endDate:#aEnd'].forEach(function (p) { var k = p.split(':'); var v = val(k[1]); if (v !== undefined) f[k[0]] = v; });
    if ($('#aHrs')) f.hours = num($('#aHrs').value);
    var og = $('#aOrg'); if (og) { var o = S.orgs.filter(function (x) { return x.id === og.value; })[0]; f.orgId = o ? o.id : ''; f.place = o ? o.name : ''; }
    var ex = $('#aExp'); if (ex) { var e2 = S.experts.filter(function (x) { return x.id === ex.value; })[0]; f.expertId = e2 ? e2.id : ''; f.person = e2 ? e2.name : ''; f.designation = e2 ? (e2.designation + (e2.orgName ? ', ' + e2.orgName : e2.shop ? ', ' + e2.shop : '')) : ''; }
    if ($('#aDays')) { f.days = num($('#aDays').value); }
    var ps = {};
    $$('[data-ps]').forEach(function (i) { if (i.type === 'checkbox') { if (i.checked) ps[i.dataset.ps] = 'Y'; } else if (i.value !== '') ps[i.dataset.ps] = num(i.value); });
    f.perStudent = ps;
    if (f.atype === 'ojt') { var ids = Object.keys(ps); f.enrolled = activeStudents(findSec(f.secId)).length; f.present = ids.filter(function (k) { return ps[k] > 0; }).length; f.hours = 0; }
  }
  function bind(sec) {
    $('#aSec').onchange = function () { collect(); f.secId = this.value; f.absent = []; f.perStudent = {}; f.eventId = ''; draw(); };
    var e = $('#aEv'); if (e) e.onchange = function () { collect(); f.eventId = this.value; var ev = eventsOf(sec).filter(function (x) { return x.id === f.eventId; })[0]; f.eventName = ev ? ev.name : ''; f.hours = ev && ev.hrs || f.hours; f.perStudent = {}; draw(); };
    var ao = $('#aOrgAdd'); if (ao) ao.onclick = function () { collect(); orgModal(null, function (o) { f.orgId = o.id; f.place = o.name; draw(); }); };
    var ae = $('#aExpAdd'); if (ae) ae.onclick = function () { collect(); expertModal(null, function (x) { f.expertId = x.id; draw(); }); };
    var d = $('#aDate'); if (d && f.atype !== 'ojt') d.onchange = function () { collect(); draw(); };
    var fill = $('#aFill'); if (fill) fill.onclick = function () { var t = $('#aDays').value; if (!t) return toast(L('पहले कुल दिवस भरें', 'Enter total days first')); $$('[data-ps]').forEach(function (i) { i.value = t; }); };
    if ($('#attGrid')) bindAttendance(f, function () { var ab = {}; f.absent.forEach(function (id) { ab[id] = 1; }); $$('[data-psrow]').forEach(function (r) { r.style.opacity = ab[r.dataset.psrow] ? .35 : 1; }); });
    bindPhoto(f);
    $('#fDraft').onclick = function () { collect(); stampSec(f, findSec(f.secId)); saveDraft(clean(f)); }; bindDelete(f);
    $('#fSubmit').onclick = function () { collect(); stampSec(f, findSec(f.secId)); validateActivity(f); };
  }
  draw();
}
function clean(f) { var c = Object.assign({}, f); delete c._mode; delete c._photoReq; delete c._ev; return c; }

function validateActivity(f) {
  var e = [], sec = findSec(f.secId), ev = f._ev;
  if (!f.date || f.date > today()) e.push(L('सही तारीख भरें', 'Enter a valid date'));
  if (f.atype !== 'ojt' && f.date < minDate(R('activity_backdate_days'))) e.push(L('तारीख आज या पिछले ' + R('activity_backdate_days') + ' दिनों की ही हो सकती है', 'Date must be today or within the last ' + R('activity_backdate_days') + ' days'));
  if (f.atype === 'event' && !f.eventId) e.push(L('गतिविधि चुनें', 'Select event'));
  if (f.atype === 'event' && ev && /^Project title/.test(ev.ev) && !f.topic) e.push(L('प्रोजेक्ट शीर्षक भरें', 'Enter project title'));
  if ((f.atype === 'visit' || f.atype === 'ojt') && !f.orgId) e.push(L('संस्था चुनें (संस्था मास्टर से)', 'Select the organisation (from master)'));
  if (f.atype === 'guest') { if (!f.expertId) e.push(L('अतिथि वक्ता चुनें (वक्ता मास्टर से)', 'Select the resource person (from master)')); if (!f.topic) e.push(L('विषय भरें', 'Enter topic')); }
  if (f.atype !== 'ojt' && !(f.hours > 0)) e.push(L('अवधि (घंटे) भरें', 'Enter duration'));
  if (f.atype === 'ojt') {
    if (!f.endDate || f.endDate < f.date) e.push(L('समाप्ति तिथि आरंभ के बाद हो', 'End date must be after start'));
    if (!(f.days >= 1)) e.push(L('कुल OJT दिवस भरें', 'Enter total OJT days'));
    var over = Object.keys(f.perStudent).filter(function (k) { return f.perStudent[k] > f.days; });
    if (over.length) e.push(L('किसी छात्र के दिवस कुल दिवस से अधिक हैं', 'Some student days exceed total days'));
    if (!f.present) e.push(L('कम से कम 1 छात्र के दिवस भरें', 'Enter days for at least 1 student'));
  } else if (!(f.present >= 1)) e.push(L('कम से कम 1 छात्र उपस्थित होना चाहिए', 'At least 1 student must be present'));
  if (f._mode === 'marks') {
    var ab = {}; f.absent.forEach(function (id) { ab[id] = 1; });
    Object.keys(f.perStudent).forEach(function (k) { if (ab[k]) delete f.perStudent[k]; });
    if (ev.max && Object.keys(f.perStudent).some(function (k) { return f.perStudent[k] > ev.max; })) e.push(L('अंक अधिकतम अंक से अधिक नहीं हो सकते', 'Marks cannot exceed max marks'));
  }
  if (f._photoReq && !f.photo) e.push(L('फ़ोटो आवश्यक है', 'Photo is required'));
  if (e.length) return showErrors(e);
  if (f.atype === 'visit') f.visitNo = activitiesOf(sec, 'visit').length + 1;
  f.roster = f.atype === 'ojt' ? activeStudents(sec).map(function (x) { return x.id; }) : rosterOn(sec, f.date).map(function (x) { return x.id; });
  f.evKind = f.atype === 'event' && ev ? (/CCE/.test(ev.ev) ? 'cce' : /Marks/.test(ev.ev) ? 'marks' : /Portfolio/.test(ev.ev) ? 'yn' : /^Project title/.test(ev.ev) ? 'project' : '') : '';
  f.maxMarks = ev && ev.max ? ev.max : '';
  finishSubmit(clean(f), lateFlag(f) ? ['W7 late entry'] : []);
}

/* ================= ORGANISATION & EXPERT MASTERS (shared by district) ================= */
var ORG_TYPES = [['Industry', 'उद्योग / फ़ैक्ट्री|Industry / factory'], ['Workshop', 'वर्कशॉप / सर्विस सेंटर|Workshop / service centre'], ['Retail', 'दुकान / शोरूम / मॉल|Shop / showroom / mall'], ['Office', 'कार्यालय / IT कंपनी|Office / IT company'], ['Hospital', 'अस्पताल / क्लिनिक|Hospital / clinic'], ['Hotel', 'होटल / रेस्टोरेंट|Hotel / restaurant'], ['Farm', 'खेत / डेयरी / कृषि इकाई|Farm / dairy / agri unit'], ['Govt', 'सरकारी संस्थान|Government institution'], ['Training', 'ITI / प्रशिक्षण संस्थान|ITI / training institute'], ['Other', 'अन्य|Other']];
var OFFERS = [['OJT', 'OJT / इंटर्नशिप|OJT / internship'], ['Visit', 'फ़ील्ड/एक्सपोज़र विज़िट|Field/exposure visit'], ['Guest', 'अतिथि व्याख्यान|Guest lecture']];
function districtOrgs() { var d = S.profile && S.profile.district; return S.orgs.filter(function (o) { return o.district === d && o.active !== false; }); }
function districtExperts() { var d = S.profile && S.profile.district; return S.experts.filter(function (o) { return o.district === d && o.active !== false; }); }
function allSectors() { var x = {}; S.jobroles.forEach(function (j) { x[j.sector] = 1; }); return Object.keys(x).sort(); }
function orgPicker(f, sec, offer) {
  var list = districtOrgs().map(function (o) { var fit = (o.sectors || []).indexOf(sec.sector) >= 0 && (o.offers || []).indexOf(offer) >= 0; return { o: o, fit: fit }; })
    .sort(function (a, b) { return (b.fit - a.fit) || a.o.name.localeCompare(b.o.name); });
  return '<label>' + L('संस्था / उद्योग', 'Organisation / industry') + ' <span class="req">*</span></label><div class="row"><select id="aOrg" class="grow"><option value="">— ' + L('चुनें', 'Select') + ' —</option>' +
    list.map(function (x) { return opt(x.o.id, x.o.name + (x.fit ? '' : ' (' + L('अन्य सेक्टर/सुविधा', 'other sector/offer') + ')'), f.orgId); }).join('') + '</select><button type="button" class="btn ghost sm" id="aOrgAdd">+ ' + L('नई', 'New') + '</button></div>';
}
function expertPicker(f) {
  return '<label>' + L('अतिथि वक्ता', 'Resource person') + ' <span class="req">*</span></label><div class="row"><select id="aExp" class="grow"><option value="">— ' + L('चुनें', 'Select') + ' —</option>' +
    districtExperts().sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (x) { return opt(x.id, x.name + ' – ' + x.designation + (x.orgName ? ', ' + x.orgName : ' (' + L('स्वतंत्र', 'independent') + (x.shop ? ': ' + x.shop : '') + ')'), f.expertId); }).join('') + '</select><button type="button" class="btn ghost sm" id="aExpAdd">+ ' + L('नया', 'New') + '</button></div>';
}
function masterPrompt(kind, after) {
  var isOrg = kind === 'org';
  render('<h1>' + (isOrg ? L('संस्था मास्टर', 'Organisation master') : L('अतिथि वक्ता मास्टर', 'Resource person master')) + '</h1><div class="card"><div class="alert">' +
    (isOrg ? L('आपके ज़िले में अभी कोई संस्था/उद्योग दर्ज नहीं है। OJT और विज़िट फॉर्म के लिए पहले संस्था जोड़ें।', 'No organisation is recorded in your district yet. Add one first for OJT and visit forms.') : L('आपके ज़िले में अभी कोई अतिथि वक्ता दर्ज नहीं है। पहले वक्ता जोड़ें।', 'No resource person is recorded in your district yet. Add one first.')) +
    '</div><button class="btn teal block" id="mpAdd">+ ' + (isOrg ? L('संस्था जोड़ें', 'Add organisation') : L('वक्ता जोड़ें', 'Add resource person')) + '</button><a class="btn ghost block" style="margin-top:8px" href="#new">' + L('वापस', 'Back') + '</a></div>');
  $('#mpAdd').onclick = function () { (isOrg ? orgModal : expertModal)(null, function () { after(); }); };
}
function chipsHtml(name, items, sel) { return '<div class="chips" data-chips="' + name + '">' + items.map(function (x) { var v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? LL(x[1]) : x; return '<button type="button" class="chip' + ((sel || []).indexOf(v) >= 0 ? ' on' : '') + '" data-v="' + esc(v) + '">' + esc(l) + '</button>'; }).join('') + '</div>'; }
function bindChips(b) { $$('[data-chips] .chip', b).forEach(function (c) { c.onclick = function () { c.classList.toggle('on'); }; }); }
function chipVals(b, name) { return $$('[data-chips="' + name + '"] .chip.on', b).map(function (c) { return c.dataset.v; }); }
function orgModal(o, onSaved) {
  if (!needOnline()) return;
  if (o && o.createdBy && o.createdBy !== S.user.uid) return toast(L('यह संस्था किसी अन्य VT ने जोड़ी है – सिर्फ़ वही बदल सकते हैं', 'Added by another VT – only they can edit it'));
  var mySec = mySections()[0];
  o = o || { sectors: mySec ? [mySec.sector] : [], offers: [] };
  modal('<h2>' + (o.id ? L('संस्था बदलें', 'Edit organisation') : L('नई संस्था / उद्योग', 'New organisation / industry')) + '</h2><p class="tiny muted">' + L('ज़िला: ', 'District: ') + esc(S.profile.district) + ' · ' + L('यह सूची ज़िले के सभी VT को दिखेगी', 'visible to all VTs of the district') + '</p>' +
    '<label>' + L('संस्था का नाम', 'Organisation name') + ' <span class="req">*</span></label><input id="oName" maxlength="120" value="' + esc(o.name || '') + '">' +
    '<label>' + L('मालिक / संपर्क व्यक्ति', 'Owner / contact person') + ' <span class="req">*</span></label><input id="oOwner" maxlength="80" value="' + esc(o.owner || '') + '">' +
    '<div class="grid2"><div><label>' + L('संपर्क नंबर', 'Contact no.') + ' <span class="req">*</span></label><input id="oMob" inputmode="numeric" maxlength="10" value="' + esc(o.contact || '') + '"></div><div><label>' + L('ईमेल (वैकल्पिक)', 'Email (optional)') + '</label><input id="oMail" type="email" maxlength="80" value="' + esc(o.email || '') + '"></div></div>' +
    '<label>' + L('संस्था का प्रकार', 'Type') + ' <span class="req">*</span></label><select id="oType"><option value="">—</option>' + listPairs('org_types', o.otype).map(function (t) { return opt(t[0], LL(t[1]), o.otype); }).join('') + '</select>' +
    '<label>' + L('किन सेक्टर से संबंधित', 'Related sectors') + ' <span class="req">*</span></label>' + chipsHtml('sec', allSectors(), o.sectors) +
    '<label>' + L('क्या-क्या करवा सकती है', 'Can offer') + ' <span class="req">*</span></label>' + chipsHtml('off', OFFERS, o.offers) +
    '<label>' + L('ब्लॉक', 'Block') + ' <span class="req">*</span></label><select id="oBlock"><option value="">' + L('लोड हो रहा है…', 'Loading…') + '</option></select>' +
    '<label>' + L('पूरा पता', 'Full address') + ' <span class="req">*</span></label><input id="oAddr" maxlength="150" value="' + esc(o.address || '') + '">' +
    '<label>' + L('पिन कोड', 'Pin code') + ' <span class="req">*</span></label><input id="oPin" inputmode="numeric" maxlength="6" value="' + esc(o.pin || '') + '">' +
    '<div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="mOk">' + L('सहेजें', 'Save') + '</button></div>', function (b) {
    bindChips(b); $('#mNo', b).onclick = closeModal;
    fillBlocks($('#oBlock', b), S.profile.district, o.block);
    $('#oPin', b).oninput = function () { this.value = this.value.replace(/\D/g, '').slice(0, 6); };
    $('#mOk', b).onclick = function () {
      var d = { name: $('#oName', b).value.trim(), owner: $('#oOwner', b).value.trim(), contact: $('#oMob', b).value.trim(), email: $('#oMail', b).value.trim(), otype: $('#oType', b).value, sectors: chipVals(b, 'sec'), offers: chipVals(b, 'off'), block: $('#oBlock', b).value, address: $('#oAddr', b).value.trim(), pin: $('#oPin', b).value.trim() };
      if (!d.name || !d.owner || !d.otype) return toast(L('नाम, संपर्क व्यक्ति और प्रकार भरें', 'Fill name, contact person and type'));
      if (!d.block) return toast(L('ब्लॉक चुनें', 'Select block'));
      if (d.address.length < 5) return toast(L('पूरा पता लिखें', 'Write the full address'));
      var pe = pinError(d.pin); if (pe) return toast(pe);
      var me = mobileError(d.contact, true); if (me) return toast(me);
      if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return toast(L('ईमेल सही नहीं है', 'Invalid email'));
      if (!d.sectors.length || !d.offers.length) return toast(L('कम से कम एक सेक्टर और एक सुविधा चुनें', 'Pick at least one sector and one offer'));
      var dup = districtOrgs().filter(function (x) { return x.id !== o.id && x.name.trim().toLowerCase() === d.name.toLowerCase(); })[0];
      if (dup) return toast(L('इस नाम की संस्था पहले से है', 'An organisation with this name exists'));
      var rec = Object.assign({}, o, d, { id: o.id || ('ORG-' + S.user.uid + '-' + uid36()), district: S.profile.district, createdBy: o.createdBy || S.user.uid, updated: Date.now() });
      S.orgs = S.orgs.filter(function (x) { return x.id !== rec.id; }).concat([rec]);
      DB.put('orgs', rec).then(function () { return saveMasters('org', [rec]); }).then(function () { closeModal(); toast(L('संस्था सहेजी ✓', 'Organisation saved ✓')); if (onSaved) onSaved(rec); });
    };
  });
}
function expertModal(x, onSaved) {
  if (!needOnline()) return;
  if (x && x.createdBy && x.createdBy !== S.user.uid) return toast(L('यह वक्ता किसी अन्य VT ने जोड़ा है – सिर्फ़ वही बदल सकते हैं', 'Added by another VT – only they can edit'));
  x = x || {};
  modal('<h2>' + (x.id ? L('वक्ता बदलें', 'Edit resource person') : L('नया अतिथि वक्ता', 'New resource person')) + '</h2>' +
    '<label>' + L('नाम', 'Name') + ' <span class="req">*</span></label><input id="xName" maxlength="80" value="' + esc(x.name || '') + '">' +
    '<label>' + L('पद', 'Designation') + ' <span class="req">*</span></label><input id="xDes" maxlength="80" value="' + esc(x.designation || '') + '">' +
    '<div class="grid2"><div><label>' + L('संपर्क नंबर', 'Contact no.') + ' <span class="req">*</span></label><input id="xMob" inputmode="numeric" maxlength="10" value="' + esc(x.contact || '') + '"></div><div><label>' + L('ईमेल (वैकल्पिक)', 'Email (optional)') + '</label><input id="xMail" type="email" maxlength="80" value="' + esc(x.email || '') + '"></div></div>' +
    '<label>' + L('वक्ता का प्रकार', 'Type') + ' <span class="req">*</span></label><div class="seg" id="xType"><button data-v="org" class="' + (x.id && !x.orgId ? '' : 'on') + '">' + L('संस्था से जुड़े', 'From an organisation') + '</button><button data-v="ind" class="' + (x.id && !x.orgId ? 'on' : '') + '">' + L('स्वतंत्र', 'Independent') + '</button></div>' +
    '<div id="xOrgBox"><label>' + L('संस्था', 'Organisation') + ' <span class="req">*</span></label><select id="xOrg"><option value="">— ' + L('चुनें', 'Select') + ' —</option>' + districtOrgs().map(function (o) { return opt(o.id, o.name, x.orgId); }).join('') + '</select></div>' +
    '<div id="xIndBox"><label>' + L('दुकान / संस्था का नाम', 'Shop / organisation name') + ' <span class="req">*</span></label><input id="xShop" maxlength="120" value="' + esc(x.shop || '') + '">' +
    '<label>' + L('ज़िला', 'District') + ' <span class="req">*</span></label><select id="xDist"><option value="">' + L('लोड हो रहा है…', 'Loading…') + '</option></select>' +
    '<label>' + L('पता', 'Address') + ' <span class="req">*</span></label><input id="xAddr" maxlength="150" value="' + esc(x.address || '') + '"></div>' +
    '<label>' + L('ब्लॉक', 'Block') + ' <span class="req">*</span></label><select id="xBlock"><option value="">…</option></select>' +
    '<label>' + L('विशेषज्ञता का सेक्टर', 'Expertise sector') + ' <span class="req">*</span></label><select id="xSec"><option value="">—</option>' + allSectors().map(function (s2) { return opt(s2, s2, x.expertise); }).join('') + '</select>' +
    '<div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="mOk">' + L('सहेजें', 'Save') + '</button></div>', function (b) {
    $('#mNo', b).onclick = closeModal;
    var type = x.id && !x.orgId ? 'ind' : 'org';
    function showType() {
      $('#xOrgBox', b).classList.toggle('hidden', type !== 'org'); $('#xIndBox', b).classList.toggle('hidden', type !== 'ind');
      $$('#xType button', b).forEach(function (q) { q.classList.toggle('on', q.dataset.v === type); });
      var dist = type === 'ind' ? ($('#xDist', b).value || x.indDistrict || S.profile.district) : S.profile.district;
      var orgSel = S.orgs.filter(function (o) { return o.id === $('#xOrg', b).value; })[0];
      fillBlocks($('#xBlock', b), dist, x.block || (type === 'org' && orgSel ? orgSel.block : ''));
    }
    $$('#xType button', b).forEach(function (q) { q.onclick = function () { type = q.dataset.v; showType(); }; });
    $('#xOrg', b).onchange = showType;
    loadSchools().then(function (list) {
      var ds = {}; list.forEach(function (r) { ds[r[2]] = 1; });
      $('#xDist', b).innerHTML = Object.keys(ds).sort().map(function (d2) { return opt(d2, d2, x.indDistrict || S.profile.district); }).join('');
      $('#xDist', b).onchange = function () { x.block = ''; showType(); };
      showType();
    }).catch(function () { showType(); });
    $('#mOk', b).onclick = function () {
      var oid = type === 'org' ? $('#xOrg', b).value : '', org = S.orgs.filter(function (o) { return o.id === oid; })[0];
      var d = { name: $('#xName', b).value.trim(), designation: $('#xDes', b).value.trim(), contact: $('#xMob', b).value.trim(), email: $('#xMail', b).value.trim(), orgId: oid, orgName: org ? org.name : '', expertise: $('#xSec', b).value, block: $('#xBlock', b).value,
        shop: type === 'ind' ? $('#xShop', b).value.trim() : '', indDistrict: type === 'ind' ? $('#xDist', b).value : '', address: type === 'ind' ? $('#xAddr', b).value.trim() : (org ? org.address : '') };
      if (!d.name || !d.designation || !d.expertise) return toast(L('नाम, पद और सेक्टर भरें', 'Fill name, designation and sector'));
      if (type === 'org' && !oid) return toast(L('संस्था चुनें, या "स्वतंत्र" चुनें', 'Select the organisation, or choose "Independent"'));
      if (type === 'ind' && (!d.shop || !d.indDistrict || d.address.length < 5)) return toast(L('दुकान/संस्था का नाम, ज़िला और पता भरें', 'Fill shop/organisation name, district and address'));
      if (!d.block) return toast(L('ब्लॉक चुनें', 'Select block'));
      var me = mobileError(d.contact, true); if (me) return toast(me);
      if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return toast(L('ईमेल सही नहीं है', 'Invalid email'));
      var rec = Object.assign({}, x, d, { id: x.id || ('EXP-' + S.user.uid + '-' + uid36()), district: S.profile.district, createdBy: x.createdBy || S.user.uid, updated: Date.now() });
      S.experts = S.experts.filter(function (y) { return y.id !== rec.id; }).concat([rec]);
      DB.put('experts', rec).then(function () { return saveMasters('expert', [rec]); }).then(function () { closeModal(); toast(L('वक्ता सहेजा ✓', 'Saved ✓')); if (onSaved) onSaved(rec); });
    };
  });
}

function pinError(p) {
  if (!/^\d{6}$/.test(p)) return L('पिन कोड 6 अंकों का होना चाहिए', 'Pin code must have 6 digits');
  if (!/^2/.test(p)) return L('उत्तर प्रदेश का पिन कोड 2 से शुरू होता है', 'Uttar Pradesh pin codes start with 2');
  return '';
}
function fillBlocks(sel, district, current) {
  if (!sel) return;
  loadSchools().then(function (list) {
    var bl = blocksOf(list, district);
    sel.innerHTML = '<option value="">— ' + L('चुनें', 'Select') + ' (' + bl.length + ') —</option>' + bl.map(function (x) { return opt(x, x, current); }).join('');
  }).catch(function () { sel.innerHTML = '<option value="">' + L('ब्लॉक सूची के लिए इंटरनेट चाहिए', 'Internet needed for block list') + '</option>'; });
}

/* check-in without location is not accepted (rule checkin_gps_required) – explain how to fix it */
function gpsHelp(err) {
  alertBox(L('लोकेशन के बिना Check-in नहीं हो सकता', 'Check-in needs your location'),
    '<p class="small">' + (err === 'denied' ? L('इस ऐप को लोकेशन की अनुमति नहीं मिली है।', 'This app was not allowed to use location.') : L('फ़ोन से लोकेशन नहीं मिली।', 'The phone could not get a location.')) + '</p><ol class="small">' +
    '<li>' + L('फ़ोन की ऊपर वाली पट्टी नीचे खींचें और <b>Location / स्थान</b> चालू करें।', 'Pull down the top bar of the phone and turn <b>Location</b> on.') + '</li>' +
    '<li>' + L('Chrome में पते के बाईं ओर 🔒 या ⓘ दबाएँ → <b>अनुमतियाँ / Permissions</b> → <b>Location → Allow</b>।', 'In Chrome tap 🔒 or ⓘ left of the address → <b>Permissions</b> → <b>Location → Allow</b>.') + '</li>' +
    '<li>' + L('ऐप होम-स्क्रीन से खोला है तो: फ़ोन Settings → Apps → Chrome → Permissions → Location → Allow।', 'If opened from the home screen: phone Settings → Apps → Chrome → Permissions → Location → Allow.') + '</li>' +
    '<li>' + L('खुली जगह / खिड़की के पास जाकर "↻ दोबारा लोकेशन लें" दबाएँ।', 'Move to an open area / near a window and press "↻ Retry location".') + '</li></ol>');
}
