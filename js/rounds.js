/* Rounds: building sets of questions (words, exam questions, study library, today's session) and going through them one at a time with instant feedback. */
'use strict';
const WORD_MODES = ['mean', 'arab', 'hear', 'gap', 'spell'];

/* ---------- word questions ---------- */
const meanings = i => { const s = new Set(); for (const g of [arOf(i), heOf(i)]) flat(g).split(/[،,؛;(]/).forEach(x => { x = x.trim(); if (x) s.add(x); }); return s; };
const synList = i => (', ' + WORDS[i][WC.syn] + ',').toLowerCase();
/* two words may not stand side by side as answers when they share a meaning */
function clash(a, b) {
  const A = meanings(a); for (const x of meanings(b)) if (A.has(x)) return true;
  return synList(a).includes(', ' + WORDS[b][0].toLowerCase() + ',') || synList(b).includes(', ' + WORDS[a][0].toLowerCase() + ',') || WORDS[a][WC.def] === WORDS[b][WC.def];
}
function near(i, n) {                                                           // wrong answers of the same kind and level
  const w = WORDS[i], c = WORDS.map((_, j) => j).filter(j => j !== i && WORDS[j][WC.pos] === w[WC.pos]), a = c.filter(j => WORDS[j][WC.level] === w[WC.level]), out = [];
  for (const j of mix(a.length > 12 ? a : c)) { if (!clash(i, j) && out.every(k => !clash(j, k))) out.push(j); if (out.length === n) break; }
  return out;
}
function soundalike(i, n) {
  const w = WORDS[i][0], like = x => { let p = 0; while (p < 4 && x[p] === w[p]) p++; return p * 2 + (x.slice(-3) === w.slice(-3) ? 3 : x.slice(-2) === w.slice(-2) ? 1.5 : 0) - Math.abs(x.length - w.length) * .7 + Math.random(); };
  const twin = x => (WORDS[x][WC.ipa] || '').replace(/[ˈˌ]/g, '') === (WORDS[i][WC.ipa] || '').replace(/[ˈˌ]/g, '');   // homophones can't be told apart by ear
  return WORDS.map((x, j) => [like(x[0]), j]).filter(x => x[1] !== i && !WORDS[x[1]][0].includes(w) && !w.includes(WORDS[x[1]][0]) && !twin(x[1])).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
}
/* an example sentence that contains the word exactly as it is in the list */
const gapIn = i => { for (const j of [1, 0, 2]) { const s = exampleOf(i, j), m = s && spot(WORDS[i][0], s); if (m && s.substr(m[0], m[1]).toLowerCase() === WORDS[i][0].toLowerCase()) return [j, s.slice(0, m[0]) + '____' + s.slice(m[0] + m[1])]; } return null; };
function wordItem(m, i, order) {
  const w = WORDS[i], it = { k: 'w', key: 'w:' + w[0], m, w: i, e: '' };
  if (m === 'spell') return { ...it, ans: [w[0]] };
  if (m === 'gap' && !gapIn(i)) m = it.m = 'arab';
  if (m === 'arab' && glossLang() === 'none') m = it.m = 'mean';
  const J = order || mix([i, ...(m === 'hear' ? soundalike(i, 3) : near(i, 3))]);
  return { ...it, J, a: J.indexOf(i), o: J.map(j => m === 'mean' ? wordMeaning(j) : WORDS[j][0]), ...(m === 'gap' ? { s: gapIn(i)[1], from: gapIn(i)[0] } : {}) };
}
/* new words: the most useful level first, topics mixed */
const newOrder = () => WORDS.map((w, i) => [w[WC.level] * 1e5 + (i * 577) % WORDS.length, i]).filter(x => !kw(WORDS[x[1]])).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const dueList = () => WORDS.map((_, i) => i).filter(i => due(WORDS[i])).sort((a, b) => kw(WORDS[a])[1] - kw(WORDS[b])[1] || kw(WORDS[a])[0] - kw(WORDS[b])[0]);
function wordPool(n) {                                                          // which words come up: due first, then new; or the chosen topic or list
  const p = S.set.pool || '', all = WORDS.map((_, i) => i), D = mix(dueList()); let A;
  const from = T => [...mix(T.filter(i => due(WORDS[i]))), ...mix(T.filter(i => !kw(WORDS[i]))), ...mix(T.filter(i => kw(WORDS[i]) && !due(WORDS[i])))];
  if (/^t\d/.test(p)) A = from(all.filter(i => WORDS[i][WC.topic] === +p.slice(1)));
  else if (/^s\d/.test(p)) A = from(all.filter(i => WORDS[i][WC.src] & +p.slice(1)));
  else if (p === 'saved') A = mix(all.filter(i => saved(WORDS[i]))); else if (p === 'learning') A = mix(all.filter(i => status(WORDS[i]) === 'learning'));
  else A = [...D.slice(0, Math.ceil(n * .7)), ...newOrder()];
  if (A.length < n) { const has = new Set(A); A = [...A, ...[...D, ...newOrder(), ...mix(all)].filter(i => !has.has(i))]; }
  return uniq(A).slice(0, n);
}

/* ---------- questions from the study library ---------- */
const LIB = () => DATA.library;
const mean3 = m => LI ? m[LI] : m[0] || (glossLang() === 'he' ? m[2] : m[1]);    // a library meaning in the interface language; for English, English if there is one
const study = (s, o, e, more) => { const right = o[0], O = mix(o); return { k: 'st', s, o: O, a: O.indexOf(right), e, ...more }; };
const cap = s => s[0].toUpperCase() + s.slice(1), three = (A, r) => pick(uniq(A).filter(x => x !== r), 3);
const affix = (k, ask) => () => pick(LIB()[k], 10).map(r => study(r.t, [mean3(r.m), ...three(LIB()[k].filter(x => !(/^not/.test(x.m[0]) && /^not/.test(r.m[0]))).map(x => mean3(x.m)), mean3(r.m))], [0, 1, 2].map(l => `\u2066${r.t}\u2069: ${r.m[l]}. ${TEXT.forExample[l]} \u2066${r.x}\u2069`), { ask: t(ask), big: 1, ui: 1 }));
const SETS = {
  con: () => {
    const G = LIB().con, A = G.flatMap((g, i) => g.r.map(r => ({ r, i }))).filter(x => x.r.x.toLowerCase().includes(x.r.t.toLowerCase()) && !x.r.t.includes('...'));
    return pick(A, 10).map(({ r, i }) => {
      const at = r.x.toLowerCase().indexOf(r.t.toLowerCase()), f = x => at ? x : cap(x), O = [], used = new Set([i]);
      for (const x of mix(A)) if (!used.has(x.i) && O.length < 3) { O.push(f(x.r.t)); used.add(x.i); }
      return study(r.x.slice(0, at) + '____' + r.x.slice(at + r.t.length), [f(r.t), ...O], [0, 1, 2].map(l => TEXT.conShows[l].replace('{w}', `\u2066${r.t}\u2069`).replace('{g}', l ? G[i].t[l] : G[i].t[0].toLowerCase()) + (r.m[l] ? ` (${r.m[l]})` : '')), { ask: t('ask_con') });
    });
  },
  pre: affix('pre', 'ask_pre'), root: affix('root', 'ask_root'),
  suf: () => pick(LIB().suf.filter(r => !r.m[0].includes(' ')), 10).map(r => study(r.t, [t('w_' + r.m[0]), ...['noun', 'verb', 'adjective', 'adverb'].filter(x => x !== r.m[0]).map(x => t('w_' + x))], [0, 1, 2].map(l => TEXT.sufIs[l].replace('{s}', `\u2066${r.t}\u2069`).replace('{k}', TEXT['w_' + r.m[0]][l]) + ` \u2066${r.x}\u2069`), { ask: t('ask_suf'), big: 1, ui: 1 })),
  fam: () => pick(LIB().fam, 10).map(r => { const [f, g] = pick([[0, 1], [0, 2], [2, 1], [1, 2], [1, 0]], 1)[0], N = ['verb', 'noun', 'adjective']; return { k: 'st', ask: t('ask_fam', { k: t('w_' + N[g]) }), s: r.w[f], sub: t('w_' + N[f]), big: 1, ans: [r.w[g]], e: [0, 1, 2].map(l => `\u2066${r.w[0]}\u2069 (${TEXT.w_verb[l]}), \u2066${r.w[1]}\u2069 (${TEXT.w_noun[l]}), \u2066${r.w[2]}\u2069 (${TEXT.w_adjective[l]})${r.m[l || 1] ? ': ' + r.m[l || 1] : ''}`) }; }),
  pat: () => { const A = LIB().pat.flatMap(g => g.r); return pick(A, 10).map(r => study(r.x, [mean3(r.m), ...three(A.filter(x => !(r.m[0] === 'not at all' && /^not/.test(x.m[0]))).map(x => mean3(x.m)), mean3(r.m))], [0, 1, 2].map(l => `\u2066${r.t}\u2069: ${r.m[l]}. ${TEXT.otherWords[l]} \u2066${r.y}\u2069`), { ask: t('ask_pat', { p: iso(r.t) }), ui: 1 })); },
  gram: () => pick(LIB().gr.flatMap(g => g.q.map(q => ({ k: 'st', s: q.s, o: q.o, a: q.a, e: q.e, ask: inLang(g.t) }))), 11),
  conf: () => pick(LIB().conf.flatMap(r => [[r.x[0], 0, r], [r.x[1], 1, r]]), 10).map(([s, j, r]) => study(s, [r.w[j], r.w[1 - j]], [0, 1, 2].map(l => `\u2066${r.w[j]}\u2069: ${r.m[j][l || 1]}`), { ask: t('ask_conf') })),
  col: () => { const A = LIB().col.flatMap(r => r.w.split(', ').map(p => [p, r.t, r])); return pick(A, 10).map(([p, v, r]) => { const also = A.filter(x => x[0] === p).map(x => x[1]); return study(`____ ${p}`, [v, ...three(A.map(x => x[1]).filter(x => !also.includes(x)), v)], [0, 1, 2].map(l => `\u2066${v} ${p}\u2069. ${v === r.t ? `\u2066${v}\u2069: ${r.m[l || 1]}` : ''}`), { ask: t('ask_col') }); }); },
  read: () => { const A = LIB().read; return pick(A.flatMap(r => r.x.split(' / ').map(s => [s, r])), 8).map(([s, r]) => study(s, [inLang(r.t), ...three(A.map(x => inLang(x.t)), inLang(r.t))], [0, 1, 2].map(l => `${r.t[l]}: ${r.m[l]}`), { ask: t('ask_read'), ui: 1 })); }
};

/* ---------- a round ----------
   R = { m: kind of round, L: questions, i, sel, txt, ok: null before the answer, res: [right?], end } */
let R = null;
const roundTitle = m => m === 'today' ? t('session') : WORD_MODES.includes(m) ? t('mode_' + m) : TYPES.includes(m) ? typeName(m) : m === 'mix' ? t('mode_mix') : m === 'miss' ? t('mode_miss') : m === 'gram' ? t('lib_gr') : SETS[m] ? t('lib_' + m) : '';
const roundFiles = m => SETS[m] ? ['library'] : m === 'miss' ? uniq(['practice', ...missed().map(fileOf)]) : m === 'today' ? ['practice', 'book-sc', 'book-rs', ...missed().slice(0, 12).map(fileOf)] : m === 'mix' ? ['practice', 'book-sc', 'book-rs'] : TYPES.includes(m) ? poolFiles(m) : [];
const roundParent = m => SETS[m] ? 'library-' + (m === 'gram' ? 'gr' : m) : m === 'today' ? 'home' : 'practice';
function build(m) {
  if (m.startsWith('set:')) { const D = examDef(m.slice(4)); return D.keys(D.open(0)).map(itemOf); }
  if (WORD_MODES.includes(m)) return (m === 'gap' ? wordPool(40).filter(gapIn).slice(0, 10) : wordPool(10)).map(i => wordItem(m, i));
  if (SETS[m]) return SETS[m]();
  if (m === 'miss') return missed().map(itemOf).filter(Boolean).slice(0, 12);
  if (m === 'mix') return mix([...nextUp(poolKeys('sc'), 4), ...nextUp(poolKeys('rs'), 2), ...nextUp(poolKeys('gc'), 2), ...nextUp(poolKeys('wf'), 2)]).map(itemOf);
  if (m === 'rc') { const g = {}; nextUp(poolKeys('rc'), 1e4).forEach((key, n) => { const it = itemOf(key), id = it.t; (g[id] ||= { n, L: [] }).L.push(key); }); const first = Object.values(g).sort((a, b) => a.n - b.n)[0]; return first.L.sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map(itemOf); }
  if (m === 'lc') { const g = {}; nextUp(poolKeys('lc'), 99).forEach((key, n) => { const c = key.split('-')[1]; (g[c] ||= { n, L: [] }).L.push(key); }); return Object.values(g).sort((a, b) => a.n - b.n).flatMap(x => x.L.sort()).map(itemOf); }
  return TYPES.includes(m) ? nextUp(poolKeys(m), m === 'tc' ? 5 : 10).map(itemOf) : [];
}

/* Today's session: reviews that are due, a few new words, and exam questions of different types, mixed.
   A new word is shown, asked for a few questions later, and asked once more near the end. */
const AMOUNT = { 10: { rev: 10, neu: 4, q: 4 }, 20: { rev: 20, neu: 6, q: 8 }, 30: { rev: 30, neu: 9, q: 12 } };
function sessionPlan(len = S.set.len || 20) {
  const A = AMOUNT[len] || AMOUNT[20], D = dueList(), rev = Math.min(A.rev, D.length), spare = A.rev - rev, neu = Math.min(newOrder().length, A.neu + Math.round(spare * .3), Math.max(A.neu, Math.min(plan().per, 20)));
  return { rev, neu, q: A.q, due: D.length };
}
function buildSession() {
  const P = sessionPlan(), modeFor = i => { const b = kw(WORDS[i])[0]; return b < 2 ? (rnd(2) ? 'mean' : 'arab') : b < 4 ? ['gap', 'arab', 'hear'][rnd(3)] : ['spell', 'gap', 'arab'][rnd(3)]; };
  const rev = mix(dueList().slice(0, P.rev)).map(i => wordItem(modeFor(i), i));
  const old = missed().filter(k => ['sc', 'rs', 'gc', 'wf', 'tc'].includes(kindOf(k))).slice(0, Math.ceil(P.q / 3)), left = P.q - old.length, share = { sc: .4, rs: .25, gc: .15, wf: .1, tc: .1 }, keys = [...old];
  for (const [k, s] of Object.entries(share)) keys.push(...nextUp(poolKeys(k).filter(x => !old.includes(x)), Math.max(1, Math.round(left * s))));
  const qs = spreadTypes(uniq(keys).slice(0, P.q).map(itemOf).filter(Boolean));
  const base = []; let a = 0, b = 0; while (a < rev.length || b < qs.length) { if (b >= qs.length || a / Math.max(1, rev.length) <= b / Math.max(1, qs.length) && a < rev.length) base.push(rev[a++]); else base.push(qs[b++]); }
  const all = base.map((it, i) => [i, it]), N = newOrder().slice(0, P.neu), gapSize = Math.max(1.5, base.length / (N.length + 1));
  N.forEach((i, j) => { const at = (rev.length ? .5 : -1) + j * gapSize; all.push([at, { k: 'new', w: i, key: 'w:' + WORDS[i][0] }], [at + 3.2, wordItem('mean', i)], [at + 9.4, wordItem(gapIn(i) ? 'gap' : 'arab', i)]); });
  return all.sort((x, y) => x[0] - y[0]).map(x => x[1]);
}
function spreadTypes(L) { const g = {}; mix(L).forEach(it => (g[it.k] ||= []).push(it)); const out = []; while (Object.values(g).some(x => x.length)) for (const k of mix(Object.keys(g))) if (g[k].length) out.push(g[k].pop()); return out; }

const startRound = (m, L) => { R = { m, L: L || (m === 'today' ? buildSession() : build(m)), i: 0, sel: -1, txt: '', ok: null, res: [], all: [], end: false, day: day() }; keepRound(); };
/* The round survives a closed tab: questions are stored by key, words with the order of their answers. */
const zip = it => it.k === 'new' ? ['n', WORDS[it.w][0]] : it.k === 'w' ? ['w', WORDS[it.w][0], it.m, (it.J || []).map(j => WORDS[j][0])] : it.key ? ['q', it.key] : ['s', it];
const unzip = z => { const [k, a, m, J] = z; if (k === 's') return a; if (k === 'q') return itemOf(a); const i = WIX.get(a.toLowerCase()); if (i === undefined) return null; if (k === 'n') return { k: 'new', w: i, key: 'w:' + a }; const O = J.map(w => WIX.get(w.toLowerCase())); return wordItem(m, i, O.length && O.every(x => x !== undefined) ? O : undefined); };
function keepRound() { if (!R || R.end) store.del('amirnet-round'); else store.set('amirnet-round', { m: R.m, z: R.L.map(zip), i: R.i, sel: R.sel, txt: R.txt, ok: R.ok, res: R.res, all: R.all, day: R.day }); }
const savedRound = () => { const r = store.get('amirnet-round'); return r && Array.isArray(r.z) && r.day === day() ? r : null; };
function openRound(m) {
  if (R && R.m === m && !R.end && R.L.length) return;
  const r = savedRound();
  if (r && r.m === m) { const L = r.z.map(unzip); if (L.every(Boolean)) { R = { m, L, i: r.i, sel: r.sel, txt: r.txt, ok: r.ok, res: r.res, all: r.all || [], end: false, day: r.day }; return; } }
  startRound(m);
}

/* ---------- the page ---------- */
const studyHead = (back, label, end = '') => `<div class="sh"><a class="icb" href="#${back}" data-do="back ${back}" aria-label="${esc(t('leave'))}">${ic('x')}</a><div class="shb"><div class="bar" id="rbar"><i></i></div></div><span class="shc-n" id="rnum" dir="ltr"></span>${end}</div><h1 class="sr" tabindex="-1">${label}</h1>`;
PAGE.quiz = {
  focus: true, tab: () => 'practice', parent: roundParent, needs: roundFiles, has: m => !!roundTitle(m), list: 'practice',
  html(m) {
    openRound(m);
    if (!R.L.length) return `${pageHead(t('mode_miss'), '', { back: backLink('practice', t('nav_practice')) })}${empty('read', t('noMissT'), t('noMissP'), btn(t('nav_practice'), '#practice', { cls: 's' }))}`;
    return `${studyHead(roundParent(m), esc(roundTitle(m)))}<div class="stage" id="stage"></div><div class="dockbar" id="act"></div>`;
  },
  after() { if (R?.L.length) showRound(0); }
};
PAGE.session = { focus: true, tab: () => 'home', needs: () => roundFiles('today'), html: () => PAGE.quiz.html('today'), after: () => PAGE.quiz.after() };

const twoPane = it => it.k === 'rc';
/* On a phone the text and the question take turns; on a wider screen they stand side by side. */
const panes = (text, q, side = 'text') => `<div class="two" data-side="${side}">${seg([['text', t('theText')], ['q', t('theQuestion')]], side, 'side', t('textOrQuestion'), 'only-s')}<div class="pane card" id="pas" tabindex="0">${text}</div><div class="qpane">${q}</div></div>`;
DO.side = (b, v) => { segSet(b); b.closest('.two').dataset.side = v; };
const showSide = v => { const w = $('.two'); if (!w || w.dataset.side === v) return; w.dataset.side = v; const s = $('.two > .seg'); if (s) segSet($$('button', s)[v === 'q' ? 1 : 0]); };

function showRound(dir) {
  const box = $('#stage'); if (!box) return; const it = R.L[R.i], done = R.ok !== null, total = R.L.length;
  $('#rbar').style.setProperty('--p', (R.end ? 100 : (R.i + (done ? 1 : 0)) / total * 100) + '%'); $('#rnum').textContent = R.end ? '' : `${R.i + 1} / ${total}`;
  if (R.end) { flow(box, `<div>${R.m === 'today' ? sessionEnd() : roundEnd()}</div>`, dir, () => countUp($('#pct'), R.res.filter(x => x === true).length, 0, 700)); $('#act').innerHTML = ''; setCtx(''); return; }
  const same = twoPane(it) && dir && $('#pas') && box.dataset.text === textId(it), card = `<div class="card pad qcard" id="qcard">${itemHTML(it, done)}</div>`, side = done || same ? 'q' : 'text';
  const ready = () => { bindRound(it, done); drawAct(); };
  if (same) flow($('.qpane'), card, dir, ready); else flow(box, twoPane(it) ? panes(passage(it, done && it.ev ? [it.ev] : []), card, side) : card, dir, ready);
  box.dataset.text = twoPane(it) ? textId(it) : ''; if (dir && scrollY > 120) toTop(0);
  setCtx(it.k === 'new' ? contextOf({ k: 'w', w: it.w }) : contextOf(it, R.sel, R.txt));
  const nx = R.L[R.i + 1]; if (nx?.w !== undefined) warm('w' + nx.w); else if (nx?.clip) warm(nx.clip);
}
const textId = it => it.t || it.key?.split(':').slice(0, 3).join(':') || '';
const itemHTML = (it, done) => it.k === 'new' ? newWord(it.w) : `${stem(it, done)}${it.o ? answers(it.o, { ...(done ? { sel: R.sel, a: it.a, g: it.g } : {}), own: it.ui }) : typeBox(R.txt, done)}<div class="fbk" id="fbk">${done ? feedback(it) : ''}</div>`;
const newWord = i => `<p class="ask">${t('newWord')}</p><div class="nw">${wordSound(i, 'big')}<div>${en(esc(WORDS[i][0]), 'b', 'bigw')}<p class="sub">${ipa(i)} ${posName(WORDS[i][WC.pos])}</p></div>${starBtn(i)}</div>${wordGloss(i, 'p', 'biggl')}${en(esc(WORDS[i][WC.def]), 'p')}<div class="exs">${exampleRow(i, 0)}${exampleRow(i, 1)}</div>${btn(t('alreadyKnow'), 'knownew', { cls: 'quiet' })}`;
function feedback(it) {
  const ok = R.ok, line = ok ? t('right') : it.o ? t('notQuite') : t('answerIs', { w: en(esc(rightOf(it)), 'b') });
  return `<div class="fb ${ok ? 'ok' : 'no'}"><p class="fbh">${ic(ok ? 'check' : 'info')}<b>${line}</b></p>${capitalNote(it, R.txt)}${it.k === 'w' ? wordLine(it.w, it.m === 'gap' ? it.from : 0) : `<div class="why">${explain(it)}${evidence(it)}</div>${it.w !== undefined ? wordLine(it.w, 1) : ''}`}</div>`;
}
function drawAct() {
  const it = R.L[R.i], done = R.ok !== null, last = R.i === R.L.length - 1, a = $('#act'); let h = '';
  if (it.k === 'new') h = btn(t('continue'), 'rnext', { end: 'arrow', cls: 'big', attrs: 'id="rnext"' });
  else if (done) h = `${btn(t('explainMore'), 'explain', { icon: 'chat', cls: 's ai' })}${btn(last ? t('seeResult') : t('next'), 'rnext', { end: 'arrow', cls: 'big', attrs: 'id="rnext"' })}`;
  else if (!it.o) h = `${btn(t('dontKnow'), 'giveup', { cls: 's' })}${btn(t('checkIt'), 'rcheck', { cls: 'big' })}`;
  else if (twoPane(it)) h = '';
  a.innerHTML = h; a.classList.toggle('has', !!h);
}
function bindRound(it, done) {
  const f = $('#qform'); if (f) { f.onsubmit = e => { e.preventDefault(); DO.rcheck(); }; if (!done && finePointer()) $('#qtxt').focus({ preventScroll: true }); }
  if (done) { if (finePointer()) setTimeout(() => $('#rnext')?.focus({ preventScroll: true }), 0); return; }
  const btnOf = () => $('#qcard .spk');
  if (it.k === 'new') { if (S.set.voice) play('w' + it.w, { btn: btnOf() }); }
  else if (it.k === 'w' && (it.m === 'hear' || it.m === 'spell' || it.m === 'mean' && S.set.voice)) play('w' + it.w, { btn: btnOf() });
  else if (it.clip && it.clip !== R.L[R.i - 1]?.clip && S.set.voice) play(it.clip, { btn: btnOf() });
}
/* The card stays where it is: the answers change colour, and the explanation opens below them. */
function settle(ok) {
  const it = R.L[R.i]; R.ok = ok; R.res[R.i] = ok; R.all[R.i] = it.ans ? R.txt : R.sel;
  if (it.k === 'w') grade(WORDS[it.w], ok ? 2 : 0); else { markItem(it, ok); count(2); save(); }
  keepRound(); tick(ok ? 'ok' : 'no'); if (it.k !== 'w' || it.m !== 'spell') stopAudio();
  const c = $('#qcard'), y = scrollY, tmp = document.createElement('div'); tmp.innerHTML = itemHTML(it, true); c.replaceChildren(...tmp.childNodes); scrollTo(0, y);
  const p = $('#pas'); if (p && it.ev) p.innerHTML = passage(it, [it.ev]);
  bindRound(it, true); drawAct(); unfold($('#fbk'), $('#act')); $('#rbar').style.setProperty('--p', (R.i + 1) / R.L.length * 100 + '%'); setCtx(contextOf(it, R.sel, R.txt));
  announce(ok ? t('right') : `${t('notQuite')} ${plain(rightOf(it))}`);
}
DO.pick = (b, j) => { if (!R || R.ok !== null || R.end) return; R.sel = +j; settle(+j === R.L[R.i].a); };
DO.rcheck = () => { if (!R || R.ok !== null) return; const v = $('#qtxt').value.trim(); if (!v) { $('#qtxt').focus(); return; } R.txt = v; settle(accept(R.L[R.i], v)); };
DO.giveup = () => { if (!R || R.ok !== null) return; R.txt = ''; settle(false); };
DO.rnext = () => {
  if (!R || R.end) return; stopAudio(); const it = R.L[R.i];
  if (it.k === 'new') { const w = WORDS[it.w]; if (!kw(w)) { S.k[w[0]] = [0, dayNo(), Date.now(), 0, 0]; count(0); save(); } R.res[R.i] = null; }
  if (R.i < R.L.length - 1) { R.i++; R.sel = -1; R.txt = ''; R.ok = null; } else { R.end = true; closeRound(); }
  keepRound(); showRound(1);
};
DO.knownew = () => { const it = R.L[R.i]; setKnown(WORDS[it.w], true); R.L = R.L.filter((x, j) => j <= R.i || !(x.k === 'w' && x.w === it.w)); R.res[R.i] = null; if (R.i < R.L.length - 1) { R.i++; R.ok = null; R.sel = -1; } else { R.end = true; closeRound(); } keepRound(); showRound(1); };
DO.explain = () => tutor(t(R?.ok ? 'askWhyRight' : 'askWhyWrong'));

/* ---------- the end of a round ---------- */
function closeRound() {
  if (R.m === 'today') S.set.sess = { d: day(), n: (S.set.sess?.d === day() ? S.set.sess.n : 0) + 1 };
  else if (R.m.startsWith('set:')) { const id = R.m.slice(4), r = R.res.filter(x => x === true).length; S.bk[id] = { d: Date.now(), r, n: R.L.length, best: Math.max(r, S.bk[id]?.best || 0), a: R.all, u: 0, c: 'learn' }; }
  else return;
  save();
}
const LESSON_OF = { sc: 'sc', rs: 'rs', rc: 'rc', lc: 'ls', tc: 'ls', gc: 'gr', wf: 'wf' };
const missLine = it => it.k === 'w' ? wordLine(it.w) : `<div class="ml">${en(it.k === 'tc' ? `${esc(it.s)} <b class="fill">${esc(it.o[it.a])}</b>` : GAP.test(it.s) ? fill(it.s, rightOf(it)) : gap(it.s), 'p', 'q')}${GAP.test(it.s) || it.k === 'tc' ? '' : `<p class="okt">${ic('check')}${it.ui ? esc(rightOf(it)) : en(esc(plain(rightOf(it))))}</p>`}<div class="why sub">${explain(it)}</div></div>`;
function roundEnd() {
  const asked = R.L.filter(x => x.k !== 'new'), right = R.res.filter(x => x === true).length, bad = R.L.filter((x, i) => R.res[i] === false), p = right / asked.length, les = LESSON_OF[R.m];
  return `<div class="card pad endc"><div class="endh">${ring(p, `<b class="num" id="pct">0</b><span>${t('ofN', { n: asked.length })}</span>`, 'xl')}<div><h2>${t(bad.length ? 'roundDone' : 'roundAll')}</h2><p class="sub">${bad.length ? t('roundMiss', { n: cnt('mistake', bad.length) }) : t('roundNone')}</p><div class="acts start">${bad.length ? btn(t('repeatMissed'), 'rbad', { icon: 'redo' }) : ''}${btn(t('newRound'), 'ragain', { cls: bad.length ? 's' : '' })}${les && p < .7 ? btn(t('seeLesson'), '#lesson-' + les, { cls: 's' }) : ''}</div></div></div></div>${bad.length ? `<section class="sect"><h2>${t('lookAgain')}</h2><div class="card pad misslist">${bad.map(missLine).join('')}</div></section>` : ''}`;
}
function sessionEnd() {
  const W = R.L.map((x, i) => [x, R.res[i]]), rev = W.filter(([x, r]) => x.k === 'w' && r !== undefined), neu = R.L.filter(x => x.k === 'new'), qs = W.filter(([x]) => x.k !== 'w' && x.k !== 'new'), ok = a => a.filter(x => x[1] === true).length;
  const bad = [], had = new Set(); W.forEach(([x, r]) => { if (r === false && !had.has(x.key || x.s)) { had.add(x.key || x.s); bad.push(x); } }); const soon = WORDS.filter(w => { const k = kw(w); return k && k[1] === dayNo() + 1; }).length;
  return `<div class="card pad endc sess"><div class="endh">${pip('joy', 'endp')}<div><h2>${t('sessDone')}</h2><p class="sub">${soon ? t('sessTomorrow', { n: cnt('word', soon) }) : t('sessRest')}</p></div></div>
    <dl class="facts">${[[t('factRecalled'), rev.length ? `${ok(rev)} / ${rev.length}` : '–'], [t('factNew'), num(neu.length)], [t('factQuestions'), qs.length ? frac(ok(qs), qs.length) : '–']].map(x => `<div><dd>${x[1]}</dd><dt>${x[0]}</dt></div>`).join('')}</dl><div class="acts start">${btn(t('done'), '#home')}${bad.length ? btn(t('repeatMissed'), 'rbad', { icon: 'redo', cls: 's' }) : ''}</div></div>${bad.length ? `<section class="sect"><h2>${t('lookAgain')}</h2><div class="card pad misslist">${bad.map(missLine).join('')}</div></section>` : ''}`;
}
DO.ragain = () => { startRound(R.m); if (!R.L.length) route(true); else showRound(1); };
DO.rbad = () => { const bad = uniq(R.L.filter((x, i) => R.res[i] === false && x.k !== 'new')); startRound(R.m === 'today' || R.m.startsWith('set:') ? 'mix' : R.m, bad.map(it => it.k === 'w' ? wordItem(it.m, it.w) : it)); showRound(1); };

addEventListener('keydown', e => {
  if (!['quiz', 'session'].includes(here().name) || !R || R.end || $('#sheet').open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (/^[1-4]$/.test(e.key) && R.ok === null) $$('#qcard .opt')[e.key - 1]?.click();
  else if (e.key === (rtl() ? 'ArrowLeft' : 'ArrowRight') && (R.ok !== null || R.L[R.i].k === 'new')) DO.rnext();
});
