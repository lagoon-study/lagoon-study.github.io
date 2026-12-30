/* Exams: full simulations that adapt like the real test, random exams (drawn in draw.js), the Exam Book, the TBT exams, and packs added by the
   person. One engine runs them all. */
'use strict';
const LAWS = {                                     // the published structure of the exam: questions and minutes per section
  sc: { q: 4, m: 4 }, rc: { q: 5, m: 15 }, rs: { q: 3, m: 6 },
  LC: { q: 5, m: 7 }, TC: { q: 4, m: 4 }, GC: { q: 4, m: 4 }, WF: { q: 4, m: 3 }, WR: { q: 1, m: 12 }
};
const FLOW = ['sc', 'sc', 'rc', 'rs', 'rs', 'sc'], FLOWID = ['s1', 's2', 'rc', 'r4', 'r5', 's6'], IDKIND = { s1: 'sc', s2: 'sc', rc: 'rc', r4: 'rs', r5: 'rs', s6: 'sc' };
const BANDS = [[50, 'band0'], [70, 'band1'], [85, 'band2'], [100, 'band3'], [120, 'band4'], [134, 'band5']];
const band = s => t(BANDS.filter(b => s >= b[0]).pop()[1]);
const NITE = 'https://www.nite.org.il/other-tests/amirnet/practice-test/?lang=en';
const sectionName = k => t('type_' + (XKIND[k] || k));

/* A small model of ability. Every question has a difficulty; the estimate is the ability that best explains the answers
   so far, with a mild pull to the middle so that four answers can't send it to an extreme. */
const HARD = { m: 0, e: -.9, h: .9 }, SPREAD = { 3: [-.5, 0, .5], 4: [-.6, -.2, .2, .6], 5: [-.5, -.25, 0, .25, .5] };
function ability(A) { let x = 0; for (let n = 0; n < 60; n++) { let g = -x / 2.25, h = -1 / 2.25; for (const [b, r] of A) { const p = 1 / (1 + Math.exp(b - x)); g += r - p; h -= p * (1 - p); } x -= clamp(g / h, -1, 1); } return x; }
const scoreOf = (x, bonus = 0) => clamp(Math.round(100 + 17 * x) + bonus, 50, 150);
const answered = (D, secs) => secs.filter(s => s.id[0] !== 'X').flatMap(s => { const L = D.levels(s); return D.keys(s).map((k, j) => [L[j], isRight(itemOf(k), s.a[j]) ? 1 : 0]); });
function simKeys(n, id, v) {
  const X = DATA.exams[n - 1];
  if (id === 's1') return X.s1.map((_, j) => `x:${n}:s1:${j}`); if (id === 'rc') return X.rc[v].q.map((_, j) => `x:${n}:rc${v}:${j}`); if (id[0] !== 'X') return X[id][v].map((_, j) => `x:${n}:${id}${v}:${j}`);
  const x = X.x[+id[1]]; return x.k === 'WR' ? [] : x.k === 'LC' ? x.clips.flatMap((c, i) => c.q.map((_, j) => `x:${n}:${id}:${i}:${j}`)) : x.q.map((_, j) => `x:${n}:${id}:${j}`);
}

/* What the engine needs to know about an exam:
   { id, kind: 'sim' | 'set' | 'pack', name, count: sections, kinds, open(i, done) -> { id, v }, keys(section), type(section), minutes(section),
     levels(section): difficulty of its questions, for the score of a 'sim' }
   src: the exam in progress or the finished run. Only a random exam needs it, because its questions are stored there. */
const SETKIND = { sc: ['book-sc', 'bs', 10], rs: ['book-rs', 'br', 16], rc: ['book-rc', 'bc', 30] };
function examDef(id, src) {
  id = String(id); let m; if (id === 'random') return randomDef(src);
  if (/^\d+$/.test(id)) {
    const X = DATA.exams?.[id - 1]; if (!X) return null;
    const ids = [...FLOWID, ...X.x.map((_, i) => 'X' + i)], type = s => s.id[0] === 'X' ? X.x[+s.id[1]].k : IDKIND[s.id];
    return { id, kind: 'sim', name: t('examN', { n: id }), count: ids.length, kinds: ids.map(i => type({ id: i })), open(i, done) { const x = i ? ability(answered(this, done)) : 0; return { id: ids[i], v: ids[i] === 's1' || ids[i][0] === 'X' ? 'm' : x >= .3 ? 'h' : 'e' }; }, keys: s => simKeys(+id, s.id, s.v), levels: s => SPREAD[LAWS[type(s)].q].map(d => HARD[s.v] + d), type, minutes: s => LAWS[type(s)].m, essay: s => type(s) === 'WR' ? X.x[+s.id[1]] : null };
  }
  if ((m = /^(sc|rs|rc)(\d+)$/.exec(id))) {
    const [file, h, min] = SETKIND[m[1]], B = DATA[file]?.[m[2] - 1]; if (!B) return null;
    return { id, kind: 'set', name: t('set_' + m[1], { n: m[2] }), sub: m[1] === 'rs' ? B.th : m[1] === 'rc' ? B.t.map(x => x.t).join(' · ') : t('blevel_' + B.lv), count: 1, kinds: [m[1]], open: () => ({ id: m[1], v: 'm' }), keys: () => B.q.map((_, j) => `${h}:${B.n}:${j}`), type: () => m[1], minutes: () => min };
  }
  const P = PACKS[id]; if (!P) return null;
  return { id, kind: 'pack', name: P.pack === TBT ? t('tbtExam', { n: P.n }) : t('packExam', { t: iso(PACKINFO[P.pack].title), n: P.n || id }), count: P.sec.length, kinds: P.sec.map(s => s[0]), open: i => ({ id: 'p' + i, v: 'm' }), keys: s => P.sec[+s.id.slice(1)][1].map((_, j) => `p:${id}:${s.id.slice(1)}:${j}`), type: s => P.sec[+s.id.slice(1)][0], minutes: s => { const k = P.sec[+s.id.slice(1)]; return Math.round(k[1].length * LAWS[k[0]].m / LAWS[k[0]].q); }, tab: P.tab };
}
const examFiles = id => id === 'random' ? DRAWFROM : /^\d+$/.test(id) ? ['exams'] : /^(sc|rs|rc)\d+$/.test(id) ? [SETKIND[id.slice(0, 2)][0]] : TBTID.test(id) ? [TBT] : [];
/* the name of a finished or open exam, also while its questions aren't loaded */
const examName = r => { const n = String(r.n); return /^\d+$/.test(n) ? t('examN', { n }) : n === 'random' ? t('randomN', { n: randomNo(r) }) : TBTID.test(n) ? t('tbtExam', { n: n.slice(1) }) : examDef(n)?.name || esc(n); };
const CLOCK = { real: 1, more: 1.25, off: 0 };

/* ---------- list ---------- */
const bestOf = id => { const A = S.runs.filter(r => !r.old && String(r.n) === String(id)); return A.length ? { best: Math.max(...A.map(r => r.s)), n: A.length, last: A[A.length - 1].id } : null; };
PAGE.exams = {
  live: true, needs: a => ['exams', ...(a === 'book' ? ['book-sc', 'book-rs', 'book-rc'] : a === TBT ? [TBT] : [])], parent: () => 'exams', tab: () => 'exams',
  html(arg) {
    const tabs = [['full', t('fullExams')], ['book', t('examBook')], [TBT, t('tbtName')], ...addedPacks().map(p => [p.id, esc(p.title)])], view = tabs.some(x => x[0] === arg) ? arg : 'full';
    return `${pageHead(t('nav_exams'), t({ full: 'examsP', book: 'bookP', [TBT]: 'tbtP' }[view] || 'packP'))}<div class="tools">${seg(tabs, view, 'xview', t('examKind'), 'wide')}</div>${view === 'book' ? bookView() : view === 'full' ? fullView() : packView(PACKINFO[view])}${footer()}`;
  }
};
DO.xview = (b, v) => go(v === 'full' ? 'exams' : 'exams-' + v, 'tab');
const clockSeg = () => `<div class="clockrow"><span class="sub">${ic('clock')}${t('clockLabel')}</span>${seg([['real', t('clk_real')], ['more', t('clk_more')], ['off', t('clk_off')]], S.set.clk || 'real', 'clk', t('clockLabel'))}</div>`;
DO.clk = (b, k) => { S.set.clk = k; save(); segSet(b); };
const examRow = (id, name, sub) => { const b = bestOf(id), on = String(S.cur?.n) === String(id); return `<a class="row-i xrow" href="#exam-${id}">${b ? ring((b.best - 50) / 100, `<b>${b.best}</b>`) : `<span class="ring none"><div>${ic(on ? 'pen' : 'exams')}</div></span>`}<span class="rtext"><b>${name}</b><small>${on ? t('sectionOf', { i: S.cur.i + 1, n: examDef(id).count }) : b ? `${t('bestScore', { s: b.best })} · ${band(b.best)}` : sub}</small></span>${on ? `<span class="end chip">${t('openTag')}</span>` : ''}${chevron()}</a>`; };
/* the way to a new random exam, or back into the one that is open */
function randomCard() { const on = S.cur?.n === 'random', b = bestOf('random'); return `<section class="sect"><div class="card pad rndc"><span class="ricon">${ic('shuffle')}</span><div><h2>${t('randomExam')}</h2><p>${t('randomP')}</p>${on || b ? `<p class="sub">${on ? t('sectionOf', { i: S.cur.i + 1, n: examDef('random', S.cur).count }) : `${cnt('exam', b.n)} · ${t('bestScore', { s: b.best })}`}</p>` : ''}</div>${btn(t(on ? 'continue' : 'randomGo'), '#exam-random')}</div></section>`; }
const fullView = () => `${randomCard()}<section class="sect"><div class="card list">${DATA.exams.map(X => examRow(X.n, t('examN', { n: X.n }), t('extraIs', { x: X.x.map(e => sectionName(e.k)).join(t('and')) }))).join('')}</div>${clockSeg()}</section>${examFacts()}`;
const packView = p => `<section class="sect"><div class="card list">${p.ids.map(id => examRow(id, t('examN', { n: PACKS[id].n || id }), cnt('question', sum(PACKS[id].sec.map(s => s[1].length))))).join('')}</div>${clockSeg()}<p class="gn">${p.id === TBT ? t('tbtNote') : t('packPrivate') + (p.by ? ' ' + t('packBy', { x: iso(esc(p.by)) }) : '')}</p></section>`;
function bookView() {
  const part = (k, title, sub) => { const B = DATA[SETKIND[k][0]], done = B.filter(b => S.bk[k + b.n]).length; return `<details class="card pad bookp" ${k === 'sc' ? 'open' : ''}><summary><div><h2>${title}</h2><p class="sub">${sub}</p></div><span class="chip">${frac(done, B.length)}</span>${ic('chev')}</summary>${k === 'sc' ? [1, 2, 3].map(l => `<h3 class="lvh">${t('blevel_' + l)}</h3><div class="sets">${B.filter(b => b.lv === l).map(b => setTile(k, b)).join('')}</div>`).join('') : `<div class="sets wide">${B.map(b => setTile(k, b)).join('')}</div>`}</details>`; };
  return `<section class="sect stack">${part('sc', typeName('sc'), t('bookSc'))}${part('rs', typeName('rs'), t('bookRs'))}${part('rc', typeName('rc'), t('bookRc'))}</section>`;
}
function setTile(k, b) { const id = k + b.n, r = S.bk[id], on = S.cur?.n === id, sub = k === 'rs' ? b.th : k === 'rc' ? b.t.map(x => x.t.split(':')[0]).join(' · ') : ''; return `<a class="set ${r ? 'done' : ''}" href="#exam-${id}"><b>${b.n}</b>${sub ? en(esc(sub), 'span', 'sub') : ''}${on || r ? `<small>${on ? t('openTag') : frac(r.best, r.n)}</small>` : `<span class="sr">${t('notYet')}</span>`}</a>`; }
const examFacts = () => `<section class="sect"><h2>${t('atGlance')}</h2><div class="card pad glance"><p>${t('glanceP')}</p><div class="track">${FLOW.map(k => `<div style="--m:${LAWS[k].m}"><b>${LAWS[k].m}</b><span>${typeName(k)}</span><small>${cnt('question', LAWS[k].q)}</small></div>`).join('')}<div class="x" style="--m:9"><b>7–12</b><span>${t('extraPart')}</span></div></div><p class="sub">${t('glanceX')}</p><h3>${t('scoreMeans')}</h3><div class="scale">${BANDS.map((b, i) => `<div style="--m:${(BANDS[i + 1]?.[0] || 151) - b[0]};--k:${i}"><i></i><b dir="ltr">${b[0]}–${(BANDS[i + 1]?.[0] || 151) - 1}</b><span>${t(b[1])}</span></div>`).join('')}</div><p class="sub">${t('estimateNote')}</p><div class="acts start">${btn(t('howExam'), '#lesson-exam', { cls: 's' })}</div></div></section>`;

/* ---------- running an exam ---------- */
let exTimer = 0, exEnd = 0, exClip = '', exNote = '';
const DX = () => examDef(S.cur.n, S.cur), curSec = () => S.cur.secs[S.cur.i];
function newSection(i) { const c = S.cur, D = DX(), s = D.open(i, c.secs); s.a = Array(D.keys(s).length).fill(null); s.q = 0; s.left = Math.round(D.minutes(s) * 60 * (CLOCK[c.clk] || 1)); s.used = 0; c.i = i; c.secs[i] = s; exClip = ''; }
const saveExam = () => saveLocal();
PAGE.exam = {
  focus: id => String(S.cur?.n) === id, tab: () => 'exams', has: id => !!examDef(id), list: 'exams', parent: id => /^(\d+|random)$/.test(id) ? 'exams' : /^(sc|rs|rc)\d+$/.test(id) ? 'exams-book' : 'exams-' + (TBTID.test(id) ? TBT : PACKS[id]?.pack || ''), needs: id => uniq([...examFiles(id), ...(S.cur ? examFiles(String(S.cur.n)) : [])]),
  html(id) { const on = String(S.cur?.n) === id, D = examDef(id, on ? S.cur : undefined); return on ? `<h1 class="sr" tabindex="-1">${D.name}</h1><div id="xhd"></div><div class="stage" id="xb"></div><div class="dockbar has" id="xn"></div>` : startPage(D); },
  after(id) { clearInterval(exTimer); if (S.cur && String(S.cur.n) === id) { examShow(0, exNote); exNote = ''; examTick(); } },
  leave() { clearInterval(exTimer); if (S.cur) save(); }
};
function startPage(D) {
  const clk = S.set.clk || 'real', back = PAGE.exam.parent(D.id), r = S.bk[D.id], rnd_ = D.id === 'random', b = D.kind !== 'set' && !rnd_ && bestOf(D.id), min = sum(D.kinds.map((k, i) => D.kind === 'set' ? SETKIND[k][2] : LAWS[k].m)), other = S.cur ? `<p class="note">${t('otherOpen', { x: examName(S.cur) })}</p>` : '';
  const X = SHORT.map(k => LAWS[k].m), extra = [2 * Math.min(...X), 2 * Math.max(...X)], time = m => Math.round(m * CLOCK[clk]);                                    // a random exam: how long the last part can be
  const facts = D.kind === 'set' ? [cnt('question', D.keys().length), cnt('minute', min)] : [rnd_ ? cntRange('section', 7, 8) : cnt('section', D.count), clk === 'off' ? t('noLimit') : rnd_ ? cntRange('minute', time(min + extra[0]), time(min + extra[1])) : cnt('minute', time(min))];
  return `${pageHead(D.name, rnd_ ? t('randomFrom') : D.sub ? (D.kinds[0] === 'sc' ? D.sub : en(esc(D.sub))) : '', { back: backLink(back, t('nav_exams')) })}<div class="xstart"><div class="card pad"><p class="factl">${facts.map(f => `<span>${f}</span>`).join('')}</p>
    ${D.kind === 'set' ? '' : `<ol class="plan">${D.kinds.map((k, i) => `<li class="${i > 5 ? 'x' : ''}"><span>${sectionName(k)}</span><small>${cnt('minute', LAWS[k].m)}</small></li>`).join('')}${rnd_ ? `<li class="x"><span>${t('extraPart')}</span><small>${cntRange('minute', ...extra)}</small></li>` : ''}</ol>${rnd_ ? `<p class="sub">${t('randomExtra')}</p>` : ''}`}
    <ul class="dots">${(D.kind === 'set' ? ['ruleBoth', 'ruleGuess', 'ruleSaved'] : ['ruleMove', 'ruleGuess', D.kind === 'sim' ? 'ruleExtra' : 'ruleScore', 'ruleSaved']).map(k => `<li>${t(k)}</li>`).join('')}</ul>${other}
    ${clockSeg()}<div class="acts start">${btn(t(D.kind === 'set' ? 'startTimed' : 'startExam'), 'xstart ' + D.id, { icon: 'play', cls: 'big' })}${D.kind === 'set' ? btn(t('startLearn'), '#set-' + D.id, { cls: 's big' }) : ''}</div>${r ? `<p class="sub">${t('lastSet', { r: frac(r.r, r.n), d: fmtDate(r.d) })} <a href="#result-${D.id}">${t('review')}</a></p>` : b ? `<p class="sub">${t('bestScore', { s: b.best })}. <a href="#result-${b.last}">${t('reviewLast')}</a></p>` : ''}</div>${rnd_ ? randomList() : ''}</div>`;
}
/* the random exams taken so far, the latest first */
const randomList = () => { const A = S.runs.filter(r => r.n === 'random').reverse().slice(0, 20); return A.length ? `<section class="sect"><h2>${t('randomDone')}</h2><div class="card list">${A.map(r => `<a class="row-i xrow" href="#result-${r.id}">${ring((r.s - 50) / 100, `<b>${r.s}</b>`)}<span class="rtext"><b>${examName(r)}</b><small>${fmtDate(r.d)} · ${band(r.s)}</small></span>${chevron()}</a>`).join('')}</div></section>` : ''; };
DO.xstart = (b, id) => { S.cur = { n: /^\d+$/.test(id) ? +id : id, d: Date.now(), i: 0, secs: [], clk: S.set.clk || 'real', wr: '', ...(id === 'random' ? { x: drawExtra() } : {}) }; newSection(0); save(); paint(here(), PAGE.exam, 'push'); };

/* the same set with an answer after every question */
PAGE.set = {
  focus: true, tab: () => 'exams', has: id => examDef(id)?.kind === 'set', list: 'exams-book', parent: id => 'exam-' + id, needs: id => examFiles(id),
  html(id) { const D = examDef(id), m = 'set:' + id; if (!(R && R.m === m && !R.end)) { const r = savedRound(); if (r?.m === m) openRound(m); else startRound(m, D.keys(D.open(0)).map(itemOf)); } return `${studyHead('exam-' + id, D.name)}<div class="stage" id="stage"></div><div class="dockbar" id="act"></div>`; },
  after() { showRound(0); }
};
addEventListener('keydown', e => { if (here().name === 'set' && R && !R.end && !$('#sheet').open && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { if (/^[1-4]$/.test(e.key) && R.ok === null) $$('#qcard .opt')[e.key - 1]?.click(); else if (e.key === (rtl() ? 'ArrowLeft' : 'ArrowRight') && R.ok !== null) DO.rnext(); } });

function examTick() {
  clearInterval(exTimer); if (!CLOCK[S.cur.clk]) return; exEnd = Date.now() + curSec().left * 1000; let last = 0;
  exTimer = setInterval(() => {
    if (here().name !== 'exam' || !S.cur) { clearInterval(exTimer); return; } const s = curSec(), l = (exEnd - Date.now()) / 1000; s.left = Math.max(0, l);
    const e = $('#xt'); if (e) { const v = mmss(l); if (e.textContent !== v) e.textContent = v; e.parentElement.classList.toggle('late', l <= 60); }
    if (Date.now() - last > 4000) { last = Date.now(); saveExam(); }
    if (l <= 0) { clearInterval(exTimer); if ($('#sheet').open) closeSheet(); examNext(t('timeUpNote')); }
  }, 250);
}
const hasAnswer = v => v !== null && v !== undefined && v !== '';
function examShow(dir, note) {
  const c = S.cur, s = curSec(), D = DX(), k = D.type(s), K = D.keys(s), it = K.length ? itemOf(K[s.q]) : null, box = $('#xb'); if (!box) return; const essay = D.essay?.(s);
  $('#xhd').innerHTML = `<div class="sh xh"><button type="button" class="icb" data-do="xleave" aria-label="${esc(t('leave'))}">${ic('x')}</button><div class="xtt"><b>${D.count > 1 ? t('sectionOf', { i: c.i + 1, n: D.count }) : D.name}</b><small>${sectionName(k)}</small></div>${CLOCK[c.clk] ? `<div class="xclock ${s.left <= 60 ? 'late' : ''}" role="timer" aria-label="${esc(t('timeLeft'))}">${ic('clock')}<b id="xt" dir="ltr">${mmss(s.left)}</b></div>` : ''}</div>`;
  const card = essay ? '' : `<div class="card pad qcard" id="qcard">${stem(it, false)}${it.o ? answers(it.o, { sel: s.a[s.q] ?? -1, act: 'xpick' }) : typeBox(s.a[s.q] || '', false, 'xtype')}</div>`;
  const body = essay ? `<div class="wrlay"><div class="card pad"><p class="ask">${t('writeTask')}</p>${en(esc(essay.s), 'p', 'q')}<p class="sub">${t('writeJudged')}</p></div><div class="card pad"><b id="wrc"></b><div class="bar goal" id="wrb"><i></i></div><label><span class="sr">${t('yourText')}</span><textarea id="wrx" class="en" lang="en" dir="ltr" rows="13" spellcheck="false">${esc(c.wr)}</textarea></label></div></div>` : it.k === 'rc' ? panes(passage(it), card, dir && !note ? 'q' : 'text') : card;
  const ready = () => {
    if (essay) { writeCount(); $('#wrx').oninput = e => { c.wr = e.target.value; writeCount(); saveExam(); }; }
    const f = $('#qform'), x = $('#xtype'); if (x) { x.oninput = () => { s.a[s.q] = x.value; $$('.xq')[s.q].classList.toggle('has', !!x.value.trim()); saveExam(); }; f.onsubmit = e => { e.preventDefault(); save(); s.q < K.length - 1 ? DO.xgo(null, s.q + 1) : DO.xfin(); }; if (finePointer()) x.focus({ preventScroll: true }); }
    if (it?.clip && exClip !== it.clip) { exClip = it.clip; if (unlocked) play(it.clip, { btn: $('#qcard .spk') }); const nx = itemOf(K[Math.min(K.length - 1, s.q + 1)]); if (nx?.clip) warm(nx.clip); }
  };
  const same = it?.k === 'rc' && dir && !note && box.dataset.text === textId(it) && $('.qpane', box);
  if (same) { flow($('.qpane', box), card, dir, ready); const p = $('#pas'); if (it.lines && p) p.innerHTML = passage(it); showSide('q'); } else flow(box, (note ? `<div><p class="note" role="status">${note}</p>${body}</div>` : body), dir, ready);
  box.dataset.text = it?.k === 'rc' ? textId(it) : '';
  $('#xn').innerHTML = `<div class="xqs" role="group" aria-label="${esc(t('questionsT'))}">${K.map((_, j) => `<button type="button" class="xq ${hasAnswer(s.a[j]) ? 'has' : ''}" data-do="xgo ${j}" ${j === s.q ? 'aria-current="true"' : ''} aria-label="${esc(t(hasAnswer(s.a[j]) ? 'qAnswered' : 'qN', { n: j + 1 }))}">${j + 1}</button>`).join('')}</div><div class="xgo">${canSpeak() && !['LC', 'TC'].includes(k) ? `<button type="button" class="icb spk2" data-do="xread" aria-label="${esc(t('readAloud'))}">${ic('sound')}${ic('stop')}</button>` : ''}${s.q < K.length - 1 ? `${btn(t('finishSection'), 'xfin', { cls: 's lo' })}${btn(t('next'), 'xgo ' + (s.q + 1), { end: 'arrow' })}` : btn(t(c.i < D.count - 1 ? 'finishSection' : 'finishExam'), 'xfin')}</div>`;
  setCtx('');
}
DO.xpick = (b, j) => { const s = curSec(); s.a[s.q] = +j; $$('#qcard .opt').forEach((x, i) => { x.classList.toggle('sel', i === +j); x.setAttribute('aria-pressed', i === +j); }); $$('.xq')[s.q].classList.add('has'); save(); };
DO.xgo = (b, j) => { const s = curSec(), d = +j > s.q ? 1 : -1; if (+j === s.q) return; const K = DX().keys(s); if (itemOf(K[+j]).clip !== itemOf(K[s.q]).clip) stopAudio(); s.q = +j; save(); examShow(d); if (scrollY > 120) toTop(0); };
DO.xread = b => { if (playBtn === b) { stopAudio(); return; } const s = curSec(), D = DX(), e = D.essay?.(s), it = e ? null : itemOf(D.keys(s)[s.q]), side = $('.two')?.dataset.side; const text = e ? e.s : [...(it.p && (side === 'text' || !s.q) ? it.p : []), plain(it.s).replace(GAP, 'blank'), it.base ? 'Base word: ' + it.base : '', ...(it.o || []).map((o, i) => `${i + 1}: ${plain(o)}.`)].filter(Boolean).join(' '); say(text, b); };
DO.xfin = () => { const s = curSec(), D = DX(), e = D.essay?.(s) ? 0 : s.a.filter(x => !hasAnswer(x)).length, last = S.cur.i === D.count - 1; ask(t(last ? 'finishExamQ' : 'finishSectionQ'), D.essay?.(s) ? wcText(wcount(S.cur.wr)) : e ? t('emptyLeft', { n: cnt('question', e) }) : t(last ? 'finishNow' : 'noReturn'), t(last ? 'seeResult' : 'finishSection'), () => examNext(), { no: t('keepWorking') }); };
DO.xleave = () => { save(); sheet(`<h2>${t('leaveQ')}</h2><p>${t('leaveP')}</p><div class="acts stackb">${btn(t('leaveNow'), 'xout')}${btn(t('stay'), 'close', { cls: 's' })}${btn(t('deleteTry'), 'xdrop', { cls: 'quiet danger' })}</div>`, 'small ask'); };
DO.xout = () => { closeSheet(); clearInterval(exTimer); save(); go(PAGE.exam.parent(String(S.cur.n)), 'pop'); };
DO.xdrop = () => { const p = PAGE.exam.parent(String(S.cur.n)); closeSheet(); clearInterval(exTimer); S.cur = null; save(); go(p, 'pop'); };
function examNext(note) {
  const c = S.cur; if (!c) return; stopAudio(); const D = DX(), s = curSec(); s.used = Math.round(D.minutes(s) * 60 * (CLOCK[c.clk] || 1) - s.left);
  if (c.i < D.count - 1) { newSection(c.i + 1); save(); exNote = note || ''; paint(here(), PAGE.exam, 'push'); return; }
  clearInterval(exTimer); finishExam(D);
}
function finishExam(D) {
  const c = S.cur, now = Date.now(), p = c.secs.map(x => { const K = D.keys(x), r = K.filter((key, j) => { const it = itemOf(key); return !it.fl && isRight(it, x.a[j]); }).length, n = K.filter(key => !itemOf(key).fl).length; K.forEach((key, j) => { const it = itemOf(key); if (!it.fl) markItem(it, isRight(it, x.a[j])); }); return { id: x.id, v: x.v, a: x.a, r, n, u: x.used, ...(x.k ? { k: x.k } : {}), ...(x.w ? { w: x.w } : {}) }; });
  count(2, sum(p.map(x => x.a.length))); let to;
  if (D.kind === 'set') { const old = S.bk[D.id], x = p[0]; S.bk[D.id] = { d: now, r: x.r, n: x.n, best: Math.max(x.r, old?.best || 0), a: x.a, u: x.u, c: c.clk }; to = D.id; freshRun = D.id; }
  else {
    let s, b = 0;
    if (D.kind === 'sim') { const X = p.filter(x => x.id[0] === 'X' && x.n), xr = sum(X.map(x => x.r)), xn = sum(X.map(x => x.n)); b = xn ? (xr / xn >= .85 ? 2 : xr / xn >= .6 ? 1 : 0) : 0; s = scoreOf(ability(answered(D, c.secs)), b); }
    else { const r = sum(p.map(x => x.r)), n = sum(p.map(x => x.n)); s = packScore(D, r, n); }
    const run = { id: 'r' + c.d, n: c.n, d: now, s, b, p, c: c.clk, ...(c.x ? { x: c.x } : {}), ...(c.wr ? { w: c.wr } : {}) }; S.runs.push(run); to = run.id; freshRun = run.id;
  }
  S.cur = null; save(); go('result-' + to, 'push');
}
/* The printed table gives a score for every number of mistakes. Questions under review don't count, so the share of mistakes is applied to the table. */
const packScore = (D, r, n) => { const T = D.tab; if (!T) return clamp(Math.round(50 + 100 * r / n), 50, 150); const all = T.length - 1, e = (n - r) / n * all, i = Math.floor(e); return Math.round(T[i] + (T[Math.min(all, i + 1)] - T[i]) * (e - i)); };
addEventListener('keydown', e => { if (here().name !== 'exam' || !S.cur || $('#sheet').open || !$('#xb') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (/^[1-4]$/.test(e.key)) $$('#qcard .opt')[e.key - 1]?.click(); else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const s = curSec(), j = s.q + ((e.key === 'ArrowRight') !== rtl() ? 1 : -1); if (j >= 0 && j < s.a.length) DO.xgo(null, j); } });
