/* Saved progress: the state on this device, the review schedule for words, and the private copy in the person's account.

   k:    word -> [box, due day, last change, times seen, times right]
   star: word -> time saved (negative: removed)          les:  lesson -> [furthest step, time finished]
   runs: finished full exams                             bk:   exercise set -> last attempt { d, r, n, best, a, u, c }
   days: date -> [words, lesson steps, questions]        miss: question -> time of the mistake (negative: solved since)
   dr:   question -> 1 right / 0 wrong (last answer)     set:  choices for this device     cur: the exam in progress
   z:    when the person last started again from zero */
'use strict';
const KEY = 'amirnet2';
const SET0 = { wl: 'auto', voice: 1, fx: 0, slow: 0, clk: 'real', pool: '', len: 20, best: 0, draft: {}, plan: null };
const fresh = () => ({ v: 2, z: 0, k: {}, star: {}, les: {}, runs: [], bk: {}, days: {}, miss: {}, dr: {}, set: { ...SET0, draft: {} }, cur: null });
let S = fresh();

function loadState() {
  const j = store.get(KEY);
  if (j && j.v === 2) {
    S = { ...fresh(), ...j, set: { ...fresh().set, ...j.set } };
    if (j.set?.ar === 0 && !j.set.wl) S.set.wl = 'none';                       // the earlier site had one switch for Arabic
    delete S.set.ar; delete S.set.snd; if (S.cur && (!Array.isArray(S.cur.secs?.[S.cur.i]?.a) || (S.cur.n === 'random' && !S.cur.secs.every(s => Array.isArray(s?.k))))) S.cur = null;      // a damaged exam in progress must not leave an empty page
    return;
  }
  const o = store.get('amirnet'); if (!o) return;                             // progress from the very first version of the site
  const now = Date.now();
  for (const [w, v] of Object.entries(o.k || {})) S.k[w] = v === 2 ? [3, dayNo() + 4, now, 1, 1] : [1, dayNo(), now, 1, 0];
  for (const [w, v] of Object.entries(o.star || {})) if (v) S.star[w] = now;
  S.runs = (o.runs || []).map((r, i) => ({ id: 'v1-' + (r.d || i), n: (r.i | 0) + 1, d: r.d || now, s: r.s | 0, old: 1 }));
  save();
}
const saveLocal = () => store.set(KEY, S);
function save() { saveLocal(); pushSoon(); }
const count = (kind, n = 1) => { (S.days[day()] ||= [0, 0, 0])[kind] += n; };   // 0 words, 1 lesson steps, 2 questions

/* ---------- words: a spaced-repetition ladder ----------
   Each right answer moves a word up a box and the next review further away; a wrong one brings it back today. */
const STEP = [0, 1, 2, 4, 8, 16, 35, 70];
const kw = w => S.k[w[0]];
const status = w => { const k = kw(w); return !k ? 'new' : k[0] >= 3 ? 'known' : 'learning'; };
const saved = w => (S.star[w[0]] || 0) > 0;
const due = w => { const k = kw(w); return !!k && k[1] <= dayNo(); };
const boxAfter = (b, g) => g === 0 ? 0 : g === 1 ? Math.max(1, b) : Math.min(STEP.length - 1, g === 2 ? Math.max(2, b + 1) : Math.max(3, b + 2));
function grade(w, g) {                                                          // g: 0 again, 1 hard, 2 good, 3 easy
  const k = kw(w) || [0, 0, 0, 0, 0], b = boxAfter(k[0], g);
  S.k[w[0]] = [b, dayNo() + STEP[b], Date.now(), k[3] + 1, k[4] + (g > 0 ? 1 : 0)]; count(0); save();
}
function setKnown(w, on) {
  const k = kw(w) || [0, 0, 0, 0, 0];
  S.k[w[0]] = on ? [4, dayNo() + STEP[4], Date.now(), k[3] + 1, k[4] + 1] : [1, dayNo() + 1, Date.now(), k[3], k[4]]; count(0); save();
}
function toggleStar(w) { S.star[w[0]] = saved(w) ? -Date.now() : Date.now(); save(); return saved(w); }

/* ---------- questions ---------- */
function markItem(it, ok) {                                                     // remember the last answer, and collect mistakes until they are solved
  if (!it.key || it.k === 'w' || it.k === 'st') return;
  S.dr[it.key] = ok ? 1 : 0;
  if (!ok) S.miss[it.key] = Date.now(); else if (S.miss[it.key] > 0) S.miss[it.key] = -Date.now();
}

/* ---------- plan ---------- */
function plan() {
  const p = S.set.plan, left = p?.date ? Math.round((new Date(p.date + 'T12:00') - new Date(day() + 'T12:00')) / 864e5) : null;
  const unseen = WORDS.filter(w => !kw(w)).length, per = left > 0 ? clamp(Math.ceil(unseen / Math.max(1, left - 3)), 5, 40) : 8;
  return { left, per, unseen };
}

/* ---------- merging two copies of the progress ----------
   Every device merges what it receives and sends back only what changed, so two devices can't undo each other's work. */
const keysOf = o => Object.keys(o).filter(k => o[k] !== undefined), isMap = o => !!o && typeof o === 'object' && !Array.isArray(o);
const same = (a, b) => a === b || (!!a && !!b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b) && keysOf(a).length === keysOf(b).length && keysOf(a).every(k => same(a[k], b[k])));
function delta(a, b) {
  const o = {};
  for (const k of keysOf(b)) { const x = a?.[k], y = b[k]; if (isMap(x) && isMap(y)) { const d = delta(x, y); if (d) o[k] = d; } else if (!same(x, y)) o[k] = y; }
  return keysOf(o).length ? o : null;
}
function since(o, z) {                                                          // only what was saved after moment z (the person started again from zero elsewhere)
  const f = (m, time) => Object.fromEntries(Object.entries(m || {}).filter(x => time(x[1]) > z)), d0 = day(new Date(z));
  return { ...o, k: f(o.k, v => v[2]), star: f(o.star, Math.abs), miss: f(o.miss, Math.abs), les: f(o.les, v => v[1]), bk: f(o.bk, v => v.d), runs: (o.runs || []).filter(r => r.d > z), days: Object.fromEntries(Object.entries(o.days || {}).filter(x => x[0] > d0)), dr: {} };
}
function merge(r) {
  if (!r || r.v !== 2) return;
  const rz = r.z || 0, sz = S.z || 0;
  if (rz > sz) S = { ...since(S, rz), z: rz, set: { ...S.set, plan: null } }; else if (rz < sz) r = { ...since(r, sz), plan: null };
  for (const [w, v] of Object.entries(r.k || {})) if (!S.k[w] || v[2] > S.k[w][2]) S.k[w] = [...v];
  for (const f of ['star', 'miss']) for (const [w, v] of Object.entries(r[f] || {})) if (!S[f][w] || Math.abs(v) > Math.abs(S[f][w])) S[f][w] = v;
  for (const [w, v] of Object.entries(r.les || {})) { const m = S.les[w] || [0, 0]; S.les[w] = [Math.max(m[0], v[0]), Math.max(m[1], v[1])]; }
  for (const [d, v] of Object.entries(r.days || {})) { const m = S.days[d] || [0, 0, 0]; S.days[d] = v.map((x, i) => Math.max(x, m[i] || 0)); }
  for (const [i, v] of Object.entries(r.dr || {})) if (S.dr[i] !== v) S.dr[i] = S.miss[i] === undefined ? v : S.miss[i] > 0 ? 0 : 1;   // the list of mistakes knows which answer came last
  for (const [i, v] of Object.entries(r.bk || {})) { const m = S.bk[i], best = Math.max(v.best || 0, m?.best || 0); if (!m || v.d > m.d) S.bk[i] = { ...v }; S.bk[i].best = best; }
  const mine = new Map(S.runs.map(x => [x.id, x]));
  for (const x of r.runs || []) { const m = mine.get(x.id); if (!m) S.runs.push(JSON.parse(JSON.stringify(x))); else if (x.w && !m.w) m.w = x.w; }
  S.runs.sort((a, b) => a.d - b.d);
  if (r.plan && (!S.set.plan || r.plan.t > S.set.plan.t)) S.set.plan = { ...r.plan };
}

/* ---------- the private copy in the account ----------
   Two documents per person (each may hold 256 KB): what they learned, and what they answered.
   On claude.ai only this person can read them. Everywhere else this part stays asleep. */
const SHARE = {
  progress() { const D = Object.keys(S.days).sort().slice(-400); return { v: 2, z: S.z || 0, k: S.k, star: S.star, les: S.les, days: Object.fromEntries(D.map(d => [d, S.days[d]])), plan: S.set.plan || null, prefs: prefs() }; },
  results() { const R = S.runs.slice(-50); return { v: 2, z: S.z || 0, runs: R.map((r, i) => r.w && i < R.length - 10 ? { ...r, w: undefined } : r), miss: S.miss, dr: S.dr, bk: S.bk }; }
};
const DOCS = {}; let canPush = false, pushTimer = 0, pushBy = 0;
const sync = { on: false };
let packsDue = null;                                                             // ends once the private packs of the account are here (or there are none)
const FINAL = ['invalid_argument', 'quota_exceeded', 'revoked', 'not_granted', 'capability_disabled', 'capability_removed'];

/* write a few seconds after the last change, at the latest after twenty, and at once when the page is put away */
function pushSoon(ms = 4000) { if (!canPush) return; const now = Date.now(); pushBy ||= now + 20000; clearTimeout(pushTimer); pushTimer = setTimeout(pushAll, Math.max(0, Math.min(ms, pushBy - now))); }
async function pushAll() { clearTimeout(pushTimer); pushBy = 0; await pushDoc('results'); await pushDoc('progress'); }   // results first: see pushDoc
document.addEventListener('visibilitychange', () => { if (document.hidden) pushAll(); });

async function pushDoc(name) {
  const D = DOCS[name]; if (!D || !canPush || D.busy) return;
  const text = JSON.stringify(SHARE[name]()), all = JSON.parse(text);
  const old = name === 'progress' && D.srv && ['runs', 'dr', 'miss'].some(k => D.srv[k]);   // the earlier site kept everything in one document
  if (old && !DOCS.results?.made) return;                                       // never drop old results before they are safe in their new place
  const d = text === D.sent && !old ? null : D.made && !old ? delta(D.srv, all) : all; if (!d) return;
  D.busy = true; let next = 4000;
  try { await (D.made && !old ? D.ref.update(d) : D.ref.set(d)); D.made = true; D.sent = text; D.fails = 0; if (old) D.srv = all; sync.on = true; } catch (e) {
    sync.on = false; D.fails++; next = 15000 * D.fails;
    if (e?.code === 'invalid_argument' && D.made && D.fails === 1) D.made = false;   // the document is gone: write it again in full
    else if (D.fails > 4 || FINAL.includes(e?.code)) canPush = false;
  }
  D.busy = false; if (canPush && JSON.stringify(SHARE[name]()) !== D.sent) pushSoon(next);
}
function startSync() { if (window.claude?.use) packsDue = connect().finally(() => { packsDue = null; }); }
async function connect() {
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    let waiting = 2;
    for (const name of ['progress', 'results']) {
      const D = DOCS[name] = { ref: db.doc(`data/users/${id}/${name}`), srv: null, made: false, sent: '', busy: false, fails: 0, seen: false };
      D.ref.onSnapshot(sn => {
        if (sn.metadata?.fromCache) return;                                     // wait for the real answer before saving anything
        if (!sn.metadata?.hasPendingWrites) { D.srv = sn.exists ? sn.data() : null; D.made = sn.exists; }
        const before = JSON.stringify([SHARE.progress(), SHARE.results()]);
        if (sn.exists) { merge(sn.data()); takePrefs(sn.data().prefs); }
        if (!D.seen) { D.seen = true; waiting--; } if (!waiting) canPush = sync.on = true;
        if (JSON.stringify([SHARE.progress(), SHARE.results()]) !== before) { saveLocal(); refresh(); }
        if (canPush) pushSoon();
      }, () => { canPush = false; sync.on = false; });
    }
    await loadPrivatePacks(db, id);
  } catch (e) { /* no account copy here: progress stays on this device */ }
}

/* ---------- moving progress by hand ----------
   A code that can be copied to another device or to the installed app. */
const squeeze = async (bytes, kind, S_) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new S_(kind))).arrayBuffer());
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function exportCode() {
  const data = new TextEncoder().encode(JSON.stringify({ v: 2, z: S.z, k: S.k, star: S.star, les: S.les, days: S.days, runs: S.runs, dr: S.dr, miss: S.miss, bk: S.bk, plan: S.set.plan }));
  return window.CompressionStream ? 'AMIRNET2z.' + b64(await squeeze(data, 'deflate-raw', CompressionStream)) : 'AMIRNET2.' + b64(data);
}
async function importCode(code) {                                               // returns false if this isn't a valid code; never replaces newer progress
  const m = String(code).replace(/\s+/g, '').match(/^AMIRNET2(z?)\.([A-Za-z0-9+/=]+)$/); if (!m) return false;
  try {
    let u = unb64(m[2]); if (m[1]) u = await squeeze(u, 'deflate-raw', DecompressionStream);
    const j = JSON.parse(new TextDecoder().decode(u)); if (!validProgress(j)) return false;
    merge({ ...j, z: S.z || 0 }); save(); return true;                              // asked for by hand: a fresh start in between doesn't hold anything back
  } catch (e) { return false; }
}
function validProgress(j) {
  const arr = (m, len) => isMap(m || {}) && Object.values(m || {}).every(v => Array.isArray(v) && v.length === len && v.every(Number.isFinite)), nums = m => isMap(m || {}) && Object.values(m || {}).every(Number.isFinite);
  return isMap(j) && j.v === 2 && arr(j.k, 5) && nums(j.star) && arr(j.les, 2) && arr(j.days, 3) && nums(j.dr) && nums(j.miss) && isMap(j.bk || {}) && Object.values(j.bk || {}).every(v => isMap(v) && Number.isFinite(v.d) && Array.isArray(v.a)) && Array.isArray(j.runs || []) && (j.runs || []).every(r => isMap(r) && typeof r.id === 'string' && /^[\w-]+$/.test(r.id) && Number.isFinite(r.d) && Number.isFinite(r.s) && (r.old || Array.isArray(r.p)) && (r.n !== 'random' || (Array.isArray(r.x) && r.p.every(x => Array.isArray(x.k)))));
}
async function resetProgress() {
  const keep = S.set; S = { ...fresh(), z: Date.now(), set: { ...keep, plan: null, draft: {}, best: 0 } };
  store.del('amirnet'); store.del('amirnet-round'); saveLocal();
  if (canPush) for (const name of ['results', 'progress']) { const D = DOCS[name], text = JSON.stringify(SHARE[name]()); try { await D.ref.set(JSON.parse(text)); D.sent = text; D.made = true; D.srv = JSON.parse(text); } catch (e) { } }
}
