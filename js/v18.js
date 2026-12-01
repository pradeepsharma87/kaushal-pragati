/* Kaushal Pragati v1.8 – VT app: compact home (A1), text size & contrast (A2), in-app help (A3), student next class / pass-out / left (A4, A5),
 * phone storage clean-up (A6), complaint / suggestion (A7), "what's new" (A8), device id (B6), monthly VT survey (H2) */
'use strict';

/* ---------- A1: folding blocks on home (state remembered) ---------- */
function fold(key, title, html, defOpen) {
  var st = localStorage.getItem('kp_fold_' + key), open = st === null ? !!defOpen : st === '1';
  return '<details class="fold" data-fold="' + key + '"' + (open ? ' open' : '') + '><summary>' + title + '</summary><div class="fold-b">' + html + '</div></details>';
}
function bindFolds() { $$('[data-fold]').forEach(function (d) { d.addEventListener('toggle', function () { localStorage.setItem('kp_fold_' + d.dataset.fold, d.open ? '1' : '0'); }); }); }

/* ---------- A2: text size & high contrast ---------- */
function applyDisplay() {
  var fs = localStorage.getItem('kp_fs') || 'n', hc = localStorage.getItem('kp_hc') === '1';
  var de = document.documentElement; de.removeAttribute('data-fs'); de.removeAttribute('data-hc');   // v1.9.1: old names clashed with the My-forms filter buttons
  de.setAttribute('data-kpfs', fs); de.toggleAttribute('data-kphc', hc);
}
function displaySettingsHtml() {
  var fs = localStorage.getItem('kp_fs') || 'n', hc = localStorage.getItem('kp_hc') === '1';
  return '<label>' + L('अक्षर का आकार', 'Text size') + '</label><div class="seg" id="setFs">' + [['n', 'सामान्य|Normal'], ['l', 'बड़ा|Large'], ['xl', 'और बड़ा|Larger']].map(function (x) { return '<button data-v="' + x[0] + '" class="' + (fs === x[0] ? 'on' : '') + '">' + LL(x[1]) + '</button>'; }).join('') + '</div>' +
    '<label class="tick" style="margin-top:10px"><input type="checkbox" id="setHc"' + (hc ? ' checked' : '') + '> ' + L('ज़्यादा contrast (तेज़ धूप / कम रोशनी में पढ़ने के लिए)', 'High contrast (for bright sun / dim rooms)') + '</label>';
}
function bindDisplaySettings() {
  $$('#setFs button').forEach(function (b) { b.onclick = function () { localStorage.setItem('kp_fs', b.dataset.v); applyDisplay(); viewSettings(); }; });
  var hc = $('#setHc'); if (hc) hc.onchange = function () { localStorage.setItem('kp_hc', this.checked ? '1' : '0'); applyDisplay(); };
}
applyDisplay();

/* ---------- A3: help ---------- */
var HELP = {
  home: ['होम', 'ऊपर आज के काम (Check-in, डायरी, बाकी गतिविधियाँ) हैं। "इस सप्ताह", "समग्र प्रगति" व "सेक्शन-वार" को टैप करके खोलें/बंद करें – ऐप याद रखता है।'],
  checkin: ['Check-in', 'स्कूल पहुँचकर रोज़ एक बार। लोकेशन (GPS) चालू रखें और अपनी सेल्फ़ी लें। लोकेशन न मिले तो फ़ोन की Settings → Location चालू करें और "फिर कोशिश" दबाएँ।'],
  session: ['दैनिक सत्र', '1) सेक्शन चुनें। 2) आज कितने पीरियड लगे – टाइम-टेबल से पहले से भरा है। 3) हर पीरियड का LO चुनें ("जारी" सबसे ऊपर) और थ्योरी / प्रैक्टिकल / आधा-आधा / पुनरावृत्ति चुनें। 4) पढ़ाए टॉपिक व गतिविधियाँ टिक करें। 5) LO पूरा हो तो "यह LO पूरा हुआ ✓"। 6) उपस्थिति – सब उपस्थित माने गए हैं, सिर्फ़ अनुपस्थित पर टैप करें। 7) प्रैक्टिकल हो तो फ़ोटो।'],
  visit: ['फ़ील्ड विज़िट', 'पहले "① योजना" भरें (संस्था, तारीख, इकाइयाँ)। विज़िट के बाद होम पर "पूर्ण करें" दबाएँ – निकलने/लौटने का समय, छात्रों ने क्या देखा, उपस्थिति और फ़ोटो (लोकेशन के साथ) भरें।'],
  guest: ['गेस्ट लेक्चर', 'वक्ता चुनें (नया हो तो "+ नया"), जुड़ी इकाइयाँ, अवधि, उपस्थिति और फ़ोटो जिसमें वक्ता व छात्र दिखें।'],
  ojt: ['OJT', '"① योजना" में संस्था, तारीखें, सुपरवाइज़र का नाम-मोबाइल और भेजे जाने वाले छात्र। OJT पूरी होने पर "पूर्ण करें" – हर छात्र के दिन, प्रमाण-पत्र की फ़ोटो और सुपरवाइज़र की राय।'],
  event: ['आकलन', 'साल के अंत वाले आकलन पूरे पाठ्यक्रम के होते हैं। अंक भरें – अनुपस्थित छात्र पर "अनु." दबाएँ। अधिकतम अंक से ज़्यादा नहीं भरे जा सकते। CCE में इकाइयाँ चुनें।'],
  students: ['छात्र', 'छात्र जोड़ें या Excel से अपलोड करें। साल के अंत में "छात्र कार्रवाई" से – अगली कक्षा में भेजें, पास-आउट करें या स्कूल छोड़ने का कारण दर्ज करें। KP ID कभी नहीं बदलती।'],
  timetable: ['टाइम-टेबल', 'हर दिन (सोम–शनि) उस सेक्शन के VE पीरियड भरें। बदलाव हो तो "कब से लागू" तारीख दें – पुराने दिन पुराने टाइम-टेबल से गिने जाएँगे।']
};
function helpBtn(key) { return '<button type="button" class="helpbtn" data-help="' + key + '" aria-label="help">?</button>'; }
function showHelp(key) {
  var h = HELP[key] || HELP.home, vids = listPairs('help_videos').filter(function (x) { return x[0] !== 'Other'; });
  alertBox('❓ ' + h[0], '<p class="small">' + esc(h[1]) + '</p>' + (vids.length ? '<p class="small"><b>' + L('वीडियो', 'Videos') + ':</b><br>' + vids.map(function (v) { var p = v[1].split('|'); return '▶ <a href="' + esc(p[1] || '#') + '" target="_blank" rel="noopener">' + esc(p[0]) + '</a>'; }).join('<br>') + '</p>' : ''));
}
document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-help]'); if (b) { e.preventDefault(); showHelp(b.dataset.help); } });
/* add a ? to every page title automatically */
var HELP_ROUTE = { dashboard: 'home', checkin: 'checkin', form: null, masters: 'students', timetable: 'timetable' };
function addHelpToTitle() {
  var h1 = document.querySelector('#main h1'); if (!h1 || h1.querySelector('.helpbtn')) return;
  var r = (location.hash || '#dashboard').slice(1).split('/'), k = r[0] === 'form' ? (r[1] === 'session' ? 'session' : r[1]) : HELP_ROUTE[r[0] || 'dashboard'];
  if (k && HELP[k]) h1.insertAdjacentHTML('beforeend', ' ' + helpBtn(k));
}
new MutationObserver(function () { clearTimeout(window._hlT); window._hlT = setTimeout(addHelpToTitle, 50); }).observe(document.documentElement, { childList: true, subtree: true });

/* ---------- A4 + A5: next class / pass-out / left school (Masters → Students) ---------- */
function studentActionModal(sec) {
  if (!needOnline()) return;
  var list = activeStudents(sec), r = role(sec.jr), cls = Number(sec.cls), canNext = r && r.classes.indexOf(cls + 1) >= 0;
  modal('<h2>' + L('छात्र कार्रवाई', 'Student action') + '</h2><p class="small muted">' + esc(secLabel(sec)) + '</p>' +
    '<label>' + L('क्या करना है?', 'What to do?') + '</label><div class="seg" id="saAct">' +
    (canNext ? '<button data-v="next" class="on">⇧ ' + L('अगली कक्षा', 'Next class') + ' (' + (cls + 1) + ')</button>' : '') +
    '<button data-v="pass"' + (canNext ? '' : ' class="on"') + '>🎓 ' + L('पास-आउट', 'Passed out') + '</button><button data-v="left">↩ ' + L('स्कूल/कोर्स छोड़ा', 'Left') + '</button></div>' +
    '<div id="saLeft" class="hidden"><label>' + L('कारण', 'Reason') + ' <span class="req">*</span></label><select id="saWhy"><option value="">—</option>' + listPairs('leave_reasons').map(function (x) { return opt(x[0], LL(x[1])); }).join('') + '</select><input id="saWhyO" class="hidden" maxlength="100" placeholder="' + L('कारण लिखें', 'Write reason') + '" style="margin-top:6px"></div>' +
    '<label>' + L('तारीख', 'Date') + '</label><input type="date" id="saDate" max="' + today() + '" value="' + today() + '">' +
    '<label class="tick"><input type="checkbox" id="saAll"> ' + L('सभी छात्र', 'All students') + ' (' + list.length + ')</label><div class="small" style="max-height:40vh;overflow:auto">' + list.map(function (s) { return '<label class="tick"><input type="checkbox" class="saS" value="' + s.id + '"> ' + esc(s.roll + ' · ' + s.name) + '</label>'; }).join('') + '</div>' +
    '<p class="tiny muted" id="saNote"></p><div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="mOk">' + L('लागू करें', 'Apply') + '</button></div>', function (b) {
    var act = canNext ? 'next' : 'pass';
    function note() {
      $('#saLeft', b).classList.toggle('hidden', act !== 'left');
      var nx = S.sections.filter(function (x) { return x.active !== false && x.jr === sec.jr && Number(x.cls) === cls + 1 && x.sec === sec.sec && isMine(x); })[0];
      $('#saNote', b).textContent = act === 'next' ? (nx ? L('छात्र ' + secLabel(nx) + ' में जाएँगे। KP ID व पुराना रिकॉर्ड वही रहेगा।', 'Students move to ' + secLabel(nx) + '. KP ID and history stay.') : L('कक्षा ' + (cls + 1) + '-' + sec.sec + ' का सेक्शन अपने-आप बन जाएगा (पीरियड इसी सेक्शन जैसे – बाद में बदल सकते हैं)।', 'Section ' + (cls + 1) + '-' + sec.sec + ' will be created automatically (same periods – change later).'))
        : act === 'pass' ? L('छात्र सक्रिय सूची से हट जाएँगे और "पास-आउट" दर्ज होंगे (आगे पूर्व-छात्र संपर्क के लिए)।', 'Students leave the active list as "passed out" (for alumni follow-up).')
        : L('छात्र सक्रिय सूची से हटेंगे; उस तारीख के बाद उपस्थिति में नहीं गिने जाएँगे।', 'Students leave the active list; not counted in attendance after that date.');
    }
    $$('#saAct button', b).forEach(function (x) { x.onclick = function () { act = x.dataset.v; $$('#saAct button', b).forEach(function (y) { y.classList.toggle('on', y === x); }); note(); }; });
    $('#saWhy', b).onchange = function () { $('#saWhyO', b).classList.toggle('hidden', this.value !== 'Other'); };
    $('#saAll', b).onchange = function () { var c = this.checked; $$('.saS', b).forEach(function (x) { x.checked = c; }); };
    $('#mNo', b).onclick = closeModal; note();
    $('#mOk', b).onclick = function () {
      var ids = $$('.saS', b).filter(function (x) { return x.checked; }).map(function (x) { return x.value; }), d = $('#saDate', b).value || today();
      if (!ids.length) return toast(L('छात्र चुनें', 'Select students'));
      var why = $('#saWhy', b).value, whyO = $('#saWhyO', b).value.trim();
      if (act === 'left' && (!why || (why === 'Other' && whyO.length < 3))) return toast(L('कारण चुनें', 'Choose the reason'));
      var recs = S.students.filter(function (s) { return ids.indexOf(s.id) >= 0; }), p = Promise.resolve(), to = null;
      if (act === 'next') {
        to = S.sections.filter(function (x) { return x.active !== false && x.jr === sec.jr && Number(x.cls) === cls + 1 && x.sec === sec.sec && isMine(x); })[0];
        if (!to) {
          to = { id: S.user.uid + '-S' + uid36(), created: Date.now(), ay: academicYear(addDays(d, 1)), udise: sec.udise, vt: S.user.uid, jr: sec.jr, jrName: sec.jrName, sector: sec.sector, cls: cls + 1, sec: sec.sec, ppw: sec.ppw, mpp: sec.mpp, start: '', active: true, updated: Date.now(), tt: sec.tt ? JSON.parse(JSON.stringify(sec.tt)) : undefined };
          S.sections.push(to); p = DB.put('sections', to).then(function () { return saveMasters('sections', [to]); });
        }
      }
      recs.forEach(function (s) {
        s.updated = Date.now();
        if (act === 'next') { s.prevSecs = (s.prevSecs || []).concat([s.secId]); s.secTo = s.secTo || {}; s.secTo[s.secId] = addDays(d, -1); s.secId = to.id; s.cls = to.cls; s.sec = to.sec; s.jr = to.jr; s.jrName = to.jrName; }
        else { s.active = false; s.leftOn = d; s.status = act === 'pass' ? 'passout' : 'left'; s.leftReason = act === 'left' ? (why === 'Other' ? whyO : why) : ''; s.passCls = act === 'pass' ? cls : undefined; s.passYear = act === 'pass' ? academicYear(d) : undefined; }
      });
      p.then(function () { return DB.putMany('students', recs); }).then(function () { return saveMasters('students', recs); })
        .then(function () { closeModal(); toast(recs.length + L(' छात्र – बदलाव सहेजा ✓', ' students updated ✓')); viewMasters(); if (act === 'pass') setTimeout(function () { tracerConsentModal(recs); }, 400); });
    };
  });
}

/* ---------- A6: phone storage ---------- */
function localPhotoCount() { var n = 0; S.forms.forEach(function (f) { if (f.photo && String(f.photo).indexOf('data:') === 0) n++; }); S.checkins.forEach(function (c) { if (c.selfie && String(c.selfie).indexOf('data:') === 0) n++; }); return n; }
/* synced records older than 30 days: picture data removed from the phone (it is safe on the server – the link opens it) */
function cleanOldPhotos(manual) {
  var lim = addDays(today(), -30), forms = [], chk = [];
  S.forms.forEach(function (f) { if (f.sync === 'synced' && f.date < lim && f.photo && String(f.photo).indexOf('data:') === 0) { f.photo = 'server'; forms.push(f); } });
  S.checkins.forEach(function (c) { if (c.sync === 'synced' && c.date < lim && c.selfie && String(c.selfie).indexOf('data:') === 0) { c.selfie = ''; chk.push(c); } });
  return Promise.all([forms.length ? DB.putMany('forms', forms) : null, chk.length ? DB.putMany('checkins', chk) : null]).then(function () {
    localStorage.setItem('kp_clean', String(Date.now()));
    if (manual) toast((forms.length + chk.length) + L(' पुरानी फ़ोटो फ़ोन से हटाई गईं ✓', ' old photos removed from the phone ✓'));
  });
}

/* ---------- B6: device id (same phone used by two VTs is flagged on the dashboard) ---------- */
function deviceId() { var d = localStorage.getItem('kp_dev'); if (!d) { d = 'D' + uid36() + Math.random().toString(36).slice(2, 6); localStorage.setItem('kp_dev', d); } return d; }

/* ---------- A7: complaint / suggestion ---------- */
var FB_TYPES = [['bug', 'ऐप में दिक़्क़त|App problem'], ['data', 'डेटा / पाठ्यक्रम में गलती|Wrong data / curriculum'], ['idea', 'सुझाव|Suggestion'], ['other', 'अन्य|Other']];
function feedbackModal() {
  modal('<h2>📨 ' + L('शिकायत / सुझाव', 'Complaint / suggestion') + '</h2><p class="small muted">' + L('यह Super Admin और आपके ज़िले के अधिकारी को दिखेगा। जवाब "टिप्पणियाँ" में आएगा।', 'Seen by the Super Admin and your district officer. Replies come in "Comments".') + '</p>' +
    '<label>' + L('प्रकार', 'Type') + '</label><div class="seg" id="fbT">' + FB_TYPES.map(function (t, i) { return '<button data-v="' + t[0] + '" class="' + (i ? '' : 'on') + '">' + LL(t[1]) + '</button>'; }).join('') + '</div>' +
    '<label>' + L('विवरण', 'Details') + ' <span class="req">*</span></label><textarea id="fbTx" maxlength="600" placeholder="' + L('क्या हुआ? किस स्क्रीन पर?', 'What happened? On which screen?') + '"></textarea>' +
    '<label>' + L('स्क्रीनशॉट / फ़ोटो (वैकल्पिक)', 'Screenshot / photo (optional)') + '</label><input type="file" id="fbPh" accept="image/*"><div id="fbPrev"></div>' +
    '<div class="btns"><button class="btn ghost" id="mNo">' + L('रद्द करें', 'Cancel') + '</button><button class="btn" id="mOk">' + L('भेजें', 'Send') + '</button></div>', function (b) {
    var typ = 'bug', ph = '';
    $$('#fbT button', b).forEach(function (x) { x.onclick = function () { typ = x.dataset.v; $$('#fbT button', b).forEach(function (y) { y.classList.toggle('on', y === x); }); }; });
    $('#fbPh', b).onchange = function () { var f = this.files[0]; if (f) compressImage(f, 1000, 0.6).then(function (d) { ph = d; $('#fbPrev', b).innerHTML = '<img class="photo-prev" src="' + d + '">'; }); };
    $('#mNo', b).onclick = closeModal;
    $('#mOk', b).onclick = function () {
      var t = $('#fbTx', b).value.trim(); if (t.length < 10) return toast(L('कम से कम 10 अक्षर लिखें', 'Write at least 10 characters'));
      var rec = { id: newId('FB'), type: 'feedback', fbType: typ, text: t, photo: ph, appVer: CFG.APP_VERSION, devId: deviceId(), screen: location.hash, created: new Date().toISOString(), date: today(), vt: S.user.uid, udise: S.profile && S.profile.udise };
      enqueue({ kind: 'record', record: rec }).then(function () { closeModal(); toast(L('भेज दिया ✓ – इंटरनेट मिलते ही पहुँच जाएगा', 'Sent ✓ – it goes as soon as there is internet')); syncNow(); });
    };
  });
}

/* ---------- A8: what's new (once per version) ---------- */
var WHATS_NEW = {
  '1.9.1': ['सुधार: होम या Settings में टैप करने पर "मेरे फॉर्म" खुल जाना और वहाँ फॉर्म न दिखना – ठीक किया', 'होम पर "बाकी गतिविधियाँ" और "छात्र-स्तर के काम" भी टैप करके खोलें/बंद करें', 'नया संस्करण आने पर पॉप-अप में "अभी अपडेट करें" बटन; Settings में "अपडेट जाँचें"'],
  '1.9.0': ['इकाई पूरी होने पर होम पर "छात्र-दक्षता भरें" – हर छात्र: सक्षम / अभी नहीं / अनुपस्थित।', '🩹 उपचारात्मक सूची: "अभी नहीं" या 33% से कम अंक वाले छात्र, उपचारात्मक सत्र और दोबारा आकलन।', '🎓 पास-आउट छात्रों से 3 और 6 महीने बाद संपर्क (मोबाइल और सहमति पास-आउट के समय)।', 'संस्था में MoU, OJT सीटें; विज़िट/OJT के बाद "अगले साल भी जुड़ेगी?"', 'होम छोटा, अक्षर का आकार, "?" मदद, छात्र कार्रवाई, शिकायत/सुझाव, फ़ोन में नाम सुरक्षित (PIN लगाएँ)।'],
  '1.8.0': ['होम छोटा: "इस सप्ताह", "समग्र प्रगति", "सेक्शन-वार" टैप करके खोलें/बंद करें।', 'Settings में अक्षर का आकार व ज़्यादा contrast।', 'हर पेज के शीर्षक पर "?" – मदद।', 'मास्टर्स → छात्र → "छात्र कार्रवाई": अगली कक्षा / पास-आउट / स्कूल छोड़ा (कारण सहित)।', 'Settings → "शिकायत / सुझाव" भेजें।', 'छात्रों के नाम फ़ोन में सुरक्षित (encrypted) – ऐप PIN या पासवर्ड से खुलेगा। PIN लगाएँ ताकि हर बार पासवर्ड न डालना पड़े।']
};
function whatsNew(force) {
  var seen = localStorage.getItem('kp_seen_ver'), v = CFG.APP_VERSION, items = WHATS_NEW[v];
  if (!items || (!force && seen === v)) return;
  localStorage.setItem('kp_seen_ver', v);
  if (!seen && !force) return;   // brand-new install: no "what's new"
  alertBox('✨ ' + L('नया क्या है – संस्करण ', "What's new – version ") + v, '<ul class="small">' + items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>');
}

/* ---------- H2: monthly VT survey (5 questions, once a month, can be skipped) ---------- */
var SURVEY_Q = [
  ['ease', 'ऐप से रोज़ की एंट्री करना कितना आसान है?', ['बहुत आसान', 'आसान', 'ठीक-ठाक', 'मुश्किल']],
  ['time', 'एक दिन की एंट्री (Check-in + सत्र) में कितना समय लगता है?', ['5 मिनट से कम', '5–10 मिनट', '10–20 मिनट', '20 मिनट से ज़्यादा']],
  ['net', 'इंटरनेट / sync की दिक़्क़त कितनी बार आती है?', ['कभी नहीं', 'कभी-कभी', 'अक्सर', 'हमेशा']],
  ['use', 'क्या ऐप से आपको पढ़ाने की योजना बनाने में मदद मिलती है (जारी / अगला LO)?', ['बहुत', 'थोड़ी', 'नहीं', 'पता नहीं']],
  ['need', 'सबसे ज़रूरी एक सुधार क्या चाहिए?', null]
];
function surveyDue() { var m = today().slice(0, 7); return isSetupDone() && localStorage.getItem('kp_survey') !== m && new Date().getDate() >= 5; }
function surveyCard() { return surveyDue() ? '<div class="alert info small row between"><span>📝 ' + L('इस महीने का 1 मिनट का सर्वे', "This month's 1-minute survey") + '</span><button class="btn sm" id="svGo">' + L('भरें', 'Fill') + '</button></div>' : ''; }
function surveyModal() {
  modal('<h2>📝 ' + L('मासिक सर्वे', 'Monthly survey') + '</h2><p class="tiny muted">' + L('आपके जवाब ऐप को बेहतर बनाने के लिए हैं – किसी मूल्यांकन के लिए नहीं।', 'Your answers help improve the app – not for any evaluation.') + '</p>' +
    SURVEY_Q.map(function (q) { return '<label>' + esc(q[1]) + '</label>' + (q[2] ? '<div class="chips" data-sq="' + q[0] + '">' + q[2].map(function (o) { return '<button type="button" class="chip" data-v="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>' : '<textarea data-sqt="' + q[0] + '" maxlength="300"></textarea>'); }).join('') +
    '<div class="btns"><button class="btn ghost" id="mNo">' + L('बाद में', 'Later') + '</button><button class="btn" id="mOk">' + L('भेजें', 'Send') + '</button></div>', function (b) {
    $$('[data-sq] .chip', b).forEach(function (c) { c.onclick = function () { $$('.chip', c.parentNode).forEach(function (x) { x.classList.toggle('on', x === c); }); }; });
    $('#mNo', b).onclick = closeModal;
    $('#mOk', b).onclick = function () {
      var ans = {}, miss = 0;
      SURVEY_Q.forEach(function (q) { if (q[2]) { var on = $('[data-sq="' + q[0] + '"] .chip.on', b); if (on) ans[q[0]] = on.dataset.v; else miss++; } else ans[q[0]] = $('[data-sqt="' + q[0] + '"]', b).value.trim(); });
      if (miss) return toast(L('सभी विकल्प वाले सवालों का जवाब दें', 'Answer all choice questions'));
      var rec = { id: newId('SV'), type: 'survey', month: today().slice(0, 7), answers: ans, appVer: CFG.APP_VERSION, created: new Date().toISOString(), date: today(), vt: S.user.uid, udise: S.profile && S.profile.udise };
      enqueue({ kind: 'record', record: rec }).then(function () { localStorage.setItem('kp_survey', today().slice(0, 7)); closeModal(); toast(L('धन्यवाद ✓', 'Thank you ✓')); syncNow(); if ((location.hash || '#dashboard') === '#dashboard') viewDashboard(); });
    };
  });
}

/* extra lines on home: survey + PIN suggestion */
function homeNotes() {
  return (R('vt_notice') ? '<div class="alert info">📢 ' + esc(R('vt_notice')) + '</div>' : '') + surveyCard() + (encOn() && !pinEnabled() ? '<div class="alert small row between"><span>🔒 ' + L('PIN लगाएँ – फिर ऐप खोलने पर पासवर्ड नहीं, सिर्फ़ PIN', 'Set a PIN – then the app opens with the PIN instead of the password') + '</span><button class="btn ghost sm" id="pinGoSet">PIN</button></div>' : '');
}
function bindHomeNotes() { var s = $('#svGo'); if (s) s.onclick = surveyModal; var p = $('#pinGoSet'); if (p) p.onclick = pinModal; }

/* run after the app opens / login */
function afterOpen() {
  setTimeout(function () { whatsNew(); }, 1200);
  if (Date.now() - Number(localStorage.getItem('kp_clean') || 0) > 7 * 864e5) cleanOldPhotos(false).catch(function () {});
}
