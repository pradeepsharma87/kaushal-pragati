/* Kaushal Pragati v1.8 – G2: student personal details are kept ENCRYPTED on the phone (AES-GCM, Web Crypto).
 * A random device key (DK) encrypts name / parent / mobile / PEN / date of birth. The DK itself is stored only wrapped:
 *   wPw  – with a key derived from the VT password (PBKDF2, 150 000 rounds)
 *   wPin – with a key derived from the 4-digit app PIN (if a PIN is set)
 * So after the app is closed it opens only with the PIN or the password. Data on the server is not affected. */
'use strict';
var SEC = { dk: null, raw: null };
var SENS = ['name', 'parent', 'mobile', 'pen', 'dob', 'tracerMobile'];
function encOn() { return !!(S.user && !S.user.demo && window.crypto && crypto.subtle); }
function te_(s) { return new TextEncoder().encode(s); }
function b64e_(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
function b64d_(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
function kdf_(secret, salt) {
  return crypto.subtle.importKey('raw', te_(secret), 'PBKDF2', false, ['deriveKey']).then(function (k) {
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: te_(salt), iterations: 150000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  });
}
function aesEnc_(key, u8) { var iv = crypto.getRandomValues(new Uint8Array(12)); return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, u8).then(function (ct) { var o = new Uint8Array(12 + ct.byteLength); o.set(iv); o.set(new Uint8Array(ct), 12); return b64e_(o); }); }
function aesDec_(key, s) { var u = b64d_(s); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12)).then(function (b) { return new Uint8Array(b); }); }
function dkUse_(raw) { SEC.raw = raw; return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']).then(function (k) { SEC.dk = k; return true; }); }
function pwSalt_(uid) { return 'kp-dk-pw:' + String(uid).toLowerCase(); }
function pinSalt_(uid) { return 'kp-dk-pin:' + String(uid).toLowerCase(); }

/* after a password login: open the existing DK (or create one). false = DK exists but this password cannot open it */
function dkLoadPw(uid, pw) {
  if (!encOn() || !pw) return Promise.resolve(true);
  return kvGet('dk').then(function (dk) {
    return kdf_(uid.toLowerCase() + ':' + pw, pwSalt_(uid)).then(function (kp) {
      if (dk && dk.uid === uid.toLowerCase() && dk.wPw) {
        return aesDec_(kp, dk.wPw).then(dkUse_, function () {
          // password changed elsewhere: the PIN may still open it, otherwise start a new key (students are re-downloaded)
          return null;
        });
      }
      var raw = crypto.getRandomValues(new Uint8Array(32));
      return aesEnc_(kp, raw).then(function (w) { return kvSet('dk', { uid: uid.toLowerCase(), wPw: w, at: Date.now() }); }).then(function () { return dkUse_(raw); });
    });
  }).then(function (r) {
    if (r !== null) return true;
    var raw = crypto.getRandomValues(new Uint8Array(32));
    return kdf_(uid.toLowerCase() + ':' + pw, pwSalt_(uid)).then(function (kp) { return aesEnc_(kp, raw); })
      .then(function (w) { return kvSet('dk', { uid: uid.toLowerCase(), wPw: w, at: Date.now() }); }).then(function () { return dkUse_(raw); }).then(function () { return false; });
  });
}
function dkRewrapPw(uid, pw) {
  if (!SEC.raw) return Promise.resolve();
  return Promise.all([kvGet('dk'), kdf_(uid.toLowerCase() + ':' + pw, pwSalt_(uid))]).then(function (r) { return aesEnc_(r[1], SEC.raw).then(function (w) { var d = r[0] || { uid: uid.toLowerCase() }; d.wPw = w; return kvSet('dk', d); }); });
}
function dkHasPin() { return kvGet('dk').then(function (d) { return !!(d && d.wPin && S.user && d.uid === S.user.uid.toLowerCase()); }); }
function dkSetPin(pin) {
  if (!SEC.raw || !S.user) return Promise.resolve();
  return Promise.all([kvGet('dk'), kdf_(S.user.uid.toLowerCase() + ':' + pin, pinSalt_(S.user.uid))]).then(function (r) { return aesEnc_(r[1], SEC.raw).then(function (w) { var d = r[0] || { uid: S.user.uid.toLowerCase() }; d.wPin = w; return kvSet('dk', d); }); });
}
function dkClearPin() { return kvGet('dk').then(function (d) { if (d) { delete d.wPin; return kvSet('dk', d); } }); }
function dkLoadPin(pin) {
  return kvGet('dk').then(function (d) {
    if (!d || !d.wPin) return false;
    return kdf_(S.user.uid.toLowerCase() + ':' + pin, pinSalt_(S.user.uid)).then(function (k) { return aesDec_(k, d.wPin); }).then(dkUse_, function () { return false; });
  });
}

/* one student record ↔ stored form */
function sealStudent(rec) {
  if (!SEC.dk || !rec || rec.enc) return Promise.resolve(rec);
  var o = {}, out = {}; SENS.forEach(function (k) { if (rec[k] !== undefined) o[k] = rec[k]; });
  Object.keys(rec).forEach(function (k) { if (SENS.indexOf(k) < 0 && k.charAt(0) !== '_') out[k] = rec[k]; });
  return aesEnc_(SEC.dk, te_(JSON.stringify(o))).then(function (e) { out.enc = e; return out; });
}
function openStudent(rec) {
  if (!rec || !rec.enc) return Promise.resolve(rec);
  if (!SEC.dk) { var p = Object.assign({}, rec); p.name = '🔒'; p._locked = true; return Promise.resolve(p); }
  return aesDec_(SEC.dk, rec.enc).then(function (u8) { var o = JSON.parse(new TextDecoder().decode(u8)), r = Object.assign({}, rec, o); delete r.enc; return r; }, function () { var p = Object.assign({}, rec); p.name = '🔒'; p._locked = true; return p; });
}
function openStudents(arr) { return Promise.all((arr || []).map(openStudent)); }
/* reload students from the phone DB (decrypt), and encrypt any that are still stored in plain text */
function reloadStudents() {
  return DB.all('students').then(function (raw) {
    var plain = raw.filter(function (r) { return !r.enc; });
    return openStudents(raw).then(function (list) { S.students = list; S._locked = list.some(function (x) { return x._locked; }); if (SEC.dk && plain.length) return DB.putMany('students', plain); });
  });
}
