/* Random exams: every start draws a new exam from all the questions of this site. Only the questions are left to chance. The structure is the
   one of the real exam (LAWS and FLOW in pages/exams.js): two sections of four sentences, one text with five questions, two sections of three
   restatements, four more sentences, and then either the writing task or two short sections, which may be of the same type.

   The first section is of medium difficulty. Every later one is drawn around the ability shown so far, and inside a section the questions go
   from easier to harder. data/pool.json gives the difficulty of every question on the scale of the full exams: -0.9 is the middle of an easier
   section, 0 of a medium one, 0.9 of a harder one. It is written by tools/rate.py, which leaves out questions under review and texts without
   five sound questions. */
'use strict';
const DRAWFROM = ['pool', 'practice', 'exams', 'book-sc', 'book-rs', 'book-rc', 'tbt'];
const SHORT = ['LC', 'TC', 'GC', 'WF'], EASIEST = -.9, HARDEST = 1.6;          // the range in which sections are centred
const drawExtra = () => rnd(10) < 3 ? ['WR'] : [SHORT[rnd(4)], SHORT[rnd(4)]];

/* ---------- difficulty ---------- */
/* A text goes by the key of its questions without the last number; two texts share one part of the Exam Book. */
const textOf = key => { const [h, n, j] = key.split(':'); return h === 'bc' ? `bc:${n}:${DATA['book-rc'][n - 1].q[j].t}` : key.slice(0, key.lastIndexOf(':')); };
const textKeys = id => { const [h, n, x] = id.split(':'); return h === 'bc' ? DATA['book-rc'][n - 1].q.flatMap((q, j) => q.t === +x ? [`bc:${n}:${j}`] : []) : [...Array(LAWS.rc.q)].map((_, j) => `${id}:${j}`); };
const levels = K => { const { sc, rs, rc } = DATA.pool; return K.map((k, j) => sc[k] ?? rs[k] ?? rc[textOf(k)] + SPREAD[K.length][j]); };

/* ---------- chance ---------- */
/* 0: not answered yet, 1: answered at some time, 2: part of one of the last random exams */
function useOf() {
  const A = S.runs.filter(r => r.n === 'random').map(r => r.p.flatMap(x => x.w ? [x.w] : x.k)), all = new Set(A.flat()), late = new Set(A.slice(-6).flat());
  return key => late.has(key) ? 2 : S.dr[key] !== undefined || all.has(key) ? 1 : 0;
}
/* What two questions of one exam may not have in common: the right answer of a sentence, the base word of a word formation question */
const ANSWER = new Map();
const answerOf = key => { if (!ANSWER.has(key)) { const it = itemOf(key); ANSWER.set(key, it.k === 'sc' ? 'sc ' + low(it.o[it.a]) : it.k === 'wf' ? 'wf ' + low(it.base) : key); } return ANSWER.get(key); };
function freeAfter(K) {
  const keys = new Set(K), said = new Set(K.map(answerOf)); for (const [a, b] of DATA.pool.twins) { if (keys.has(a)) keys.add(b); else if (keys.has(b)) keys.add(a); }
  return key => !keys.has(key) && !said.has(answerOf(key));
}
/* One of the entries [key, difficulty] around a difficulty, each with the same chance. The circle grows until there are enough to choose from;
   at both ends of the scale it is open, so the easiest and the hardest questions come up too. New ones come first, those of the last random
   exams only if nothing else is near. */
function drawNear(L, at, reach, enough, use) {
  for (const u of [0, 1, 2]) {
    const A = L.filter(x => use(x[0]) <= u); let C = [];
    for (const w of [reach, reach * 1.6, reach * 2.4]) { C = A.filter(x => Math.abs(x[1] - at) <= w || (at >= 1.5 && x[1] > at) || (at <= -1.2 && x[1] < at)); if (C.length >= enough) break; }
    if (C.length) return C[rnd(C.length)][0];
  }
  return [...L].sort((a, b) => Math.abs(a[1] - at) - Math.abs(b[1] - at))[0][0];
}
const anyOf = (L, use) => { const u = Math.min(...L.map(use)), C = L.filter(x => use(x) === u); return C[rnd(C.length)]; };

/* ---------- sections ----------
   Every section keeps the keys of its questions (k), so the exam survives a reload and can be reviewed later. */
function drawCore(k, c, done) {
  const use = useOf(), P = DATA.pool[k], L = Object.entries(P), K = [];
  if (k === 'rc') return textKeys(drawNear(L, c, .6, 8, id => Math.max(...textKeys(id).map(use))));
  for (const d of mix(SPREAD[LAWS[k].q])) { const free = freeAfter([...done, ...K]); K.push(drawNear(L.filter(x => free(x[0])), c + d, .35, 6, use)); }
  return K.sort((a, b) => P[a] - P[b]);
}
const shortKeys = T => { const k = XKIND[T]; return [...DATA.practice[k].map((_, i) => `${k}-${i}`), ...DATA.exams.flatMap(X => X.x.flatMap((e, i) => e.k === T ? e.q.map((_, j) => `x:${X.n}:X${i}:${j}`) : []))]; };
/* the recordings: a conversation with one question, then a longer recording and a lecture with two questions each */
const clipKeys = () => { const f = (c, id) => [/^Lecture/.test(c.t) ? 2 : c.q.length - 1, c.q.map((_, j) => id + j)]; return [...DATA.practice.lc.map((c, i) => f(c, `lc-${i}-`)), ...DATA.exams.flatMap(X => X.x.flatMap((e, i) => e.k === 'LC' ? e.clips.map((c, j) => f(c, `x:${X.n}:X${i}:${j}:`)) : []))]; };
function drawShort(T, done) {
  const use = useOf(), K = [];
  if (T === 'LC') { const C = clipKeys().filter(c => !done.includes(c[1][0])); return [0, 1, 2].flatMap(part => anyOf(C.filter(c => c[0] === part).map(c => c[1]), c => use(c[0]))); }
  for (let j = 0; j < LAWS[T].q; j++) K.push(anyOf(shortKeys(T).filter(freeAfter([...done, ...K])), use));
  return K;
}
/* writing tasks: three with a model answer from the full exams, eight with ideas from the writing page */
const taskKeys = () => [...DATA.exams.flatMap(X => X.x.flatMap((e, i) => e.k === 'WR' ? [`x:${X.n}:X${i}`] : [])), ...TOPICS.map((_, i) => 'wr-' + i)];
const taskAt = key => { if (key.startsWith('wr-')) { const [s, ideas] = TOPICS[key.slice(3)]; return { s, ideas }; } const [, n, x] = key.split(':'); return DATA.exams[n - 1].x[+x[1]]; };

/* ---------- the exam, in the form that the engine expects (see examDef) ----------
   src: the exam in progress or a finished run; without it, the start page */
const randomNo = src => S.runs.filter(r => r.n === 'random' && r.d < src.d).length + 1;
function randomDef(src) {
  const x = src?.x || [], ids = [...FLOWID, ...x.map((_, i) => 'X' + i)], type = s => IDKIND[s.id] || x[+s.id[1]];
  return {
    id: 'random', kind: 'sim', name: src ? t('randomN', { n: randomNo(src) }) : t('randomExam'), count: ids.length, kinds: ids.map(id => type({ id })), type,
    minutes: s => LAWS[type(s)].m, keys: s => s.k || [], levels: s => levels(s.k), essay: s => s.w ? taskAt(s.w) : null,
    open(i, secs) {
      const s = { id: ids[i], v: 'm', k: [] }, T = type(s), done = secs.slice(0, i).flatMap(z => z.k);
      if (T === 'WR') s.w = anyOf(taskKeys(), useOf()); else if (i >= FLOW.length) s.k = drawShort(T, done);
      else { const c = i ? clamp(ability(answered(this, secs.slice(0, i))), EASIEST, HARDEST) : 0; s.v = c >= .3 ? 'h' : c < -.3 ? 'e' : 'm'; s.k = drawCore(T, c, done); }
      return s;
    }
  };
}
/* where a question of a random exam comes from */
const sourceOf = key => { const [h, n] = key.split(':'); return h === 'x' ? t('examN', { n }) : h === 'p' ? t('packExam', { t: iso(PACKINFO[PACKS[n].pack].title), n: PACKS[n].n }) : /^b/.test(h) ? t('examBook') : t('nav_practice'); };
