/* Study material: loading the data files, and turning a question's key into the question.

   Keys never change, because saved progress refers to them:
   sc-12, rc-2-1            practice questions (text 2, question 1)
   x:3:s2h:1                full exam 3, section 2 in its harder version, question 1
   x:1:X0:2:0               full exam 1, first extra section, recording 2, question 0
   bs:4:7  br:4:7  bc:4:7   Exam Book: sentence set, restatement set, reading part 4, question 7
   p:t5:2:3                 TBT exam 5, or an exam of an added pack: section 2, question 3 (both counted from 0)
   w:abandon                a word */
'use strict';
const DATA = {}, loading = {};
let WORDS = [];                                    // rows: see the column names in WC
const WC = { word: 0, pos: 1, topic: 2, level: 3, ipa: 4, src: 5, def: 6, syn: 7, ex: 8, full: 11 };
const WIX = new Map();                             // lower-case word -> row number
const PACKS = {};                                  // the TBT exams and exams added by this person: id -> exam

function load(names) {
  return Promise.all([].concat(names).filter(f => !DATA[f]).map(f => loading[f] ||= fetch(`data/${f}.json`).then(r => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); }).then(j => {
    DATA[f] = j; if (f === 'words') { WORDS = j; j.forEach((w, i) => WIX.set(w[0].toLowerCase(), i)); } if (f === TBT) putPack(j); spokenTexts(f, j);
  }).finally(() => { delete loading[f]; })));
}

/* What each recording says: the device's own voice reads it if a recording can't load. */
function spokenTexts(f, j) {
  const T = TEXTS, lines = l => l.map(x => x[1]).join(' '), said = s => plain(s).replace(GAP, 'blank');
  if (f === 'lessons') j.forEach(l => l.steps.forEach(s => { if (s.a && s.k === 'say') T[s.a] = s.s[0]; (s.k === 'demo' ? s.d : []).forEach(d => { T[d.a] = d.s[0]; }); if (s.k === 'clip') T['x' + s.id] = lines(s.l); }));
  if (f === 'exams') j.forEach(x => x.x.forEach(e => { if (e.k === 'LC') e.clips.forEach((c, i) => { T[`l${x.n}_${i}`] = lines(c.l); }); if (e.k === 'TC') e.q.forEach((q, i) => { T[`c${x.n}_${i}`] = said(q.s); }); }));
  if (f === 'practice') { j.lc.forEach((c, i) => { T['l0_' + i] = lines(c.l); }); j.tc.forEach((q, i) => { T['c0_' + i] = said(q.s); }); }
  if (f === 'library') {
    for (const k of ['con', 'pat']) j[k].forEach(g => g.r.forEach(r => { T[r.a] = plain(r.x); if (r.b) T[r.b] = plain(r.y); }));
    for (const k of ['pre', 'suf', 'root']) j[k].forEach(r => { T[r.a] = plain(r.x); }); j.fam.forEach(r => { T[r.a] = r.w.join(', '); });
    j.gr.forEach(g => g.r.forEach(r => { T[r.a] = plain(r.x); })); j.conf.forEach(r => r.a.forEach((a, i) => { T[a] = plain(r.x[i]).replace(GAP, r.w[i]); })); j.col.forEach(r => { T[r.a] = plain(r.w); });
  }
}

/* ---------- words ---------- */
const arOf = i => DATA['words.ar']?.[i] || '', heOf = i => DATA['words.he']?.[i] || '';
const wordGloss = (i, tag = 'p', cls = '') => glossOf(arOf(i), heOf(i), tag, cls);
const wordMeaning = i => { const g = glossLang(); return g === 'none' ? WORDS[i][WC.def] : g === 'he' ? heOf(i) : arOf(i); };   // one short meaning, for answers and lists
const topicName = i => inLang(DATA.topics[i]);
const PARTS = /^(up|down|out|in|on|off|over|away|back|through|into|with|for|to|of|after|across|about|apart|along|by|from|at|as|forward|behind|together|around)$/;
const IRREG = { take: 'took|taken|takes|taking', give: 'gave|given', make: 'made|making', come: 'came', go: 'went|goes|gone', get: 'got|getting', run: 'ran|running', break: 'broke|broken', bring: 'brought', find: 'found', fall: 'fell|fallen', keep: 'kept', lose: 'lost', pay: 'paid', set: 'setting', stand: 'stood', think: 'thought', throw: 'threw|thrown', wear: 'wore|worn', write: 'wrote|written', put: 'putting', cut: 'cutting', do: 'did|does|done', draw: 'drew|drawn', grow: 'grew|grown', hold: 'held', lead: 'led', leave: 'left', see: 'saw|seen', deal: 'dealt', tear: 'tore|torn', rise: 'rose|risen', freeze: 'froze|frozen', steal: 'stole|stolen', spread: 'spread', seek: 'sought', build: 'built', buy: 'bought', catch: 'caught', choose: 'chose|chosen', drive: 'drove|driven', feel: 'felt', forget: 'forgot|forgotten', know: 'knew|known', mean: 'meant', speak: 'spoke|spoken', spend: 'spent', teach: 'taught', tell: 'told', be: 'is|are|was|were|been|being|am', bear: 'bore|borne', bind: 'bound', arise: 'arose|arisen', undergo: 'underwent|undergone', withdraw: 'withdrew|withdrawn', overcome: 'overcame', forbid: 'forbade|forbidden', undertake: 'undertook|undertaken', have: 'has|had|having', turn: 'turned', carry: 'carried|carries', rely: 'relied|relies', hide: 'hid|hidden', shrink: 'shrank|shrunk', sink: 'sank|sunk', swear: 'swore|sworn', weave: 'wove|woven', bend: 'bent', dig: 'dug', cling: 'clung', flee: 'fled', lend: 'lent', lay: 'laid', lie: 'lay|lain|lying', quit: 'quitting', shake: 'shook|shaken', wake: 'woke|woken', forgo: 'forwent|forgone', beget: 'begot|begotten', strive: 'strove|striven', slay: 'slew|slain', foresee: 'foresaw|foreseen', mislead: 'misled', befall: 'befell|befallen', uphold: 'upheld', withhold: 'withheld', override: 'overrode|overridden', oversee: 'oversaw|overseen' };
const wordStem = w => { const s = w.length > 4 ? w.replace(/(e|y)$/, '') : w; return `${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[a-z]*`; };
/* Where a word, or an inflected form of it, stands in a sentence: [start, length] or null */
function spot(word, s) {
  const p = word.split(' '), one = x => { const l = x.toLowerCase(), i = IRREG[l]; return PARTS.test(l) ? l : i ? `(?:${wordStem(x)}|${i})` : wordStem(x); };
  const m = s.match(new RegExp('\\b' + p.map(one).join("(?:\\s+[\\w']+){0,3}?\\s+") + '\\b', 'i')) || s.match(new RegExp('\\b' + wordStem(p[0]) + '\\b', 'i'));
  return m ? [m.index, m[0].length] : null;
}
const exampleOf = (i, j) => WORDS[i][WC.ex + j] || '';
const exampleHTML = (i, j) => { const s = exampleOf(i, j), m = spot(WORDS[i][0], s); return m ? `${esc(s.slice(0, m[0]))}<mark>${esc(s.substr(m[0], m[1]))}</mark>${esc(s.slice(m[0] + m[1]))}` : esc(s); };
/* The list entry behind an answer option ("abandoned" -> abandon), or -1 */
function findWord(option) {
  const o = option.toLowerCase(); if (WIX.has(o)) return WIX.get(o);
  for (const [a, b] of [[/ies$/, 'y'], [/ied$/, 'y'], [/es$/, ''], [/s$/, ''], [/ed$/, ''], [/ed$/, 'e'], [/ing$/, ''], [/ing$/, 'e'], [/(.)\1ed$/, '$1'], [/(.)\1ing$/, '$1'], [/ly$/, '']]) { const x = o.replace(a, b); if (x !== o && WIX.has(x)) return WIX.get(x); }
  return -1;
}

/* ---------- questions ---------- */
const TYPES = ['sc', 'rs', 'rc', 'lc', 'tc', 'gc', 'wf'];
const XKIND = { LC: 'lc', TC: 'tc', GC: 'gc', WF: 'wf' };
const item = (key, k, q, more) => ({ key, k, s: q.s.replace(/ -$/, '\u00a0-'), o: q.o, a: q.a, e: q.e, g: q.g, ev: q.ev, w: q.w, fl: q.fl, ...(k === 'wf' ? { base: q.b, ans: q.a } : {}), ...more });
function itemOf(key) {
  try {
    const [h, n, s, a, b] = key.split(':');
    if (h === 'w') return wordItem('mean', WIX.get(key.slice(2)));
    if (h === 'bs') return item(key, 'sc', DATA['book-sc'][n - 1].q[s]);
    if (h === 'br') return item(key, 'rs', DATA['book-rs'][n - 1].q[s]);
    if (h === 'bc') { const P = DATA['book-rc'][n - 1], q = P.q[s], x = P.t[q.t]; return item(key, 'rc', q, { t: x.t, p: x.p, ti: q.t }); }
    if (h === 'p') { const X = PACKS[n], [k, Q] = X.sec[s], q = Q[a]; return item(key, k, { ...q, s: q.q }, { ...(k === 'rc' ? { lines: X.pas } : {}), ...(q.fl ? { fl: q.fl } : {}) }); }
    if (h === 'x') {
      const X = DATA.exams[n - 1], v = s.slice(-1);
      if (s === 's1') return item(key, 'sc', X.s1[a]);
      if (/^s[26]/.test(s)) return item(key, 'sc', X[s.slice(0, 2)][v][a]);
      if (/^r[45]/.test(s)) return item(key, 'rs', X[s.slice(0, 2)][v][a]);
      if (s.startsWith('rc')) return item(key, 'rc', X.rc[v].q[a], { t: X.rc[v].t, p: X.rc[v].p });
      const x = X.x[+s[1]], k = XKIND[x.k];
      if (k === 'lc') return item(key, k, x.clips[a].q[b], { clip: `l${n}_${a}`, c: x.clips[a].t, l: x.clips[a].l });
      return item(key, k, x.q[a], k === 'tc' ? { clip: `c${n}_${a}`, c: x.q[a].c } : {});
    }
    const P = DATA.practice, [k, i, j] = key.split('-');
    if (k === 'rc') return item(key, k, P.rc[i].q[j], { t: P.rc[i].t, p: P.rc[i].p });
    if (k === 'lc') return item(key, k, P.lc[i].q[j], { clip: 'l0_' + i, c: P.lc[i].t, l: P.lc[i].l });
    if (k === 'tc') return item(key, k, P.tc[i], { clip: 'c0_' + i, c: P.tc[i].c });
    return item(key, k, P[k][i]);
  } catch (e) { return null; }
}
/* Question type and needed files, read from the key alone */
function kindOf(key) {
  const [h, n, s] = key.split(':');
  if (h === 'w') return 'w'; if (h === 'bs') return 'sc'; if (h === 'br') return 'rs'; if (h === 'bc') return 'rc';
  if (h === 'p') return PACKS[n]?.sec[s]?.[0] || (TBTID.test(n) ? FLOW[s] : undefined);
  if (h === 'x') return s[0] === 'X' ? XKIND[DATA.exams?.[n - 1]?.x[+s[1]]?.k] : s.startsWith('rc') ? 'rc' : s[0] === 'r' ? 'rs' : 'sc';
  return key.split('-')[0];
}
const fileOf = key => { const [h, n] = key.split(':'); return h === 'p' ? (TBTID.test(n) ? TBT : 'words') : { bs: 'book-sc', br: 'book-rs', bc: 'book-rc', x: 'exams', w: 'words' }[h] || 'practice'; };   // added packs are here already

const accept = (it, v) => (it.ans || []).some(a => low(a) === low(v));
const rightOf = it => it.ans ? it.ans[0] : it.o[it.a];
const isRight = (it, a) => it.ans ? !!a && accept(it, a) : a === it.a;

/* Practice pools. Questions of the full exams never appear here, so an exam stays a real test. */
const BOOK = { sc: ['book-sc', 'bs'], rs: ['book-rs', 'br'], rc: ['book-rc', 'bc'] };
function poolKeys(k, book = true) {
  const P = DATA.practice, own = k === 'rc' || k === 'lc' ? P[k].flatMap((x, i) => x.q.map((_, j) => `${k}-${i}-${j}`)) : P[k].map((_, i) => `${k}-${i}`);
  const B = book && BOOK[k] && DATA[BOOK[k][0]]; return B ? [...own, ...B.flatMap(s => s.q.map((_, j) => `${BOOK[k][1]}:${s.n}:${j}`))] : own;
}
const poolFiles = k => ['practice', ...(BOOK[k] ? [BOOK[k][0]] : [])];
/* The Exam Book is harder than the practice questions, and its later sets are harder than the first ones. */
const hardness = key => { const m = /^b([src]):(\d+)/.exec(key); return !m ? 0 : m[1] === 's' ? 1 + (m[2] > 7) + (m[2] > 14) : 2; };
/* What comes next: questions not seen yet, from easier to harder; then those last answered wrongly; then the rest. */
const nextUp = (keys, n) => { const g = [[], [], []]; keys.forEach(x => g[S.dr[x] === undefined ? 0 : S.dr[x] ? 2 : 1].push(x)); return [...mix(g[0]).sort((a, b) => hardness(a) - hardness(b)), ...mix(g[1]), ...mix(g[2])].slice(0, n); };
const missed = () => Object.entries(S.miss).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0]);

/* ---------- exam packs ----------
   { id, title, by?, exams: [{ id, n, sec: [[type, [{ id, q, o, a, e, g?, fl? }]]], pas?: [[line]], tab?: [score for 0, 1, 2… mistakes] }] }
   The TBT exams (data/tbt.json, exams t1 to t14) belong to the site. Everybody can add further packs from a file. */
const TBT = 'tbt', TBTNAME = 'TBT Amirnet', TBTID = /^t\d+$/, OURS = /^(tbt|full|book|random|(t|sc|rs|rc)\d+)$/;          // names that an added pack can't use
const PACKINFO = {}, addedPacks = () => Object.values(PACKINFO).filter(p => p.id !== TBT);
function putPack(p) {
  PACKINFO[p.id] = { id: p.id, title: p.title, by: p.by || '', ids: p.exams.map(x => x.id) };
  p.exams.forEach(x => { PACKS[x.id] = { ...x, pack: p.id }; });
}
const addPack = p => validPack(p) && (putPack(p), true);
function validPack(p) {
  const str = s => typeof s === 'string', id = s => str(s) && /^[a-z][a-z0-9]{0,15}$/.test(s);
  return isMap(p) && id(p.id) && !OURS.test(p.id) && str(p.title) && Array.isArray(p.exams) && p.exams.length > 0 && p.exams.every(x => isMap(x) && id(x.id) && !OURS.test(x.id) && Array.isArray(x.sec) && x.sec.length > 0 && x.sec.every(s => Array.isArray(s) && ['sc', 'rs', 'rc'].includes(s[0]) && Array.isArray(s[1]) && s[1].length > 0 && s[1].every(q => isMap(q) && str(q.q) && Array.isArray(q.o) && q.o.length === 4 && q.o.every(str) && Number.isInteger(q.a) && q.a >= 0 && q.a < 4 && (str(q.e) || Array.isArray(q.e) && q.e.every(str)))) && (!x.pas || Array.isArray(x.pas) && x.pas.every(p => Array.isArray(p) && p.every(str))) && (!x.tab || Array.isArray(x.tab) && x.tab.every(Number.isFinite)));
}
async function loadLocalPacks() { const L = await vault.get('packs'); (L || []).forEach(addPack); return !!L?.length; }
async function keepPack(p) { const L = (await vault.get('packs') || []).filter(x => x.id !== p.id); return vault.set('packs', [...L, p]); }
/* Packs in the person's own private area of the account: data/users/<id>/pack-<name>-<part> */
async function loadPrivatePacks(db, uid) {
  try {
    const list = await db.doc(`data/users/${uid}/packs`).get(); if (!list.exists) return;
    for (const p of list.data().list || []) {
      if (p.id === TBT) continue;                                               // part of the site by now
      const parts = await Promise.all([...Array(p.parts)].map((_, i) => db.doc(`data/users/${uid}/pack-${p.id}-${i}`).get()));
      if (parts.every(d => d.exists)) addPack({ id: p.id, title: p.title, by: p.by, exams: parts.flatMap(d => JSON.parse(d.data().json)) });
    }
    refresh();
  } catch (e) { /* no private packs */ }
}
