/* Learn: the eight lessons, the lesson player, and the study library. */
'use strict';
const LES_ICON = { exam: 'exams', sc: 'gap', rs: 'same', rc: 'read', ls: 'ear', gr: 'gram', wf: 'type', wr: 'pen' };
const LES_DRILL = { exam: 'mix', sc: 'sc', rs: 'rs', rc: 'rc', ls: 'lc', gr: 'gc', wf: 'wf', wr: null };
const LIBS = { con: 'link', pre: 'plus', suf: 'plus', root: 'family', fam: 'family', pat: 'same', gr: 'gram', conf: 'layers', col: 'link', read: 'read' };
const libCount = k => { const v = LIB()[k]; return v[0]?.r ? sum(v.map(g => g.r.length)) : v.length; };

PAGE.learn = {
  live: true, needs: () => ['lessons', 'library'],
  html() {
    const L = DATA.lessons, nx = nextLesson(), done = L.filter(l => S.les[l.id]?.[1]).length;
    return `${pageHead(t('nav_learn'), t('learnP'))}
      <section class="sect"><div class="secth"><h2>${t('lessons')}</h2><p class="sub">${t('lessonsDone', { a: done, b: L.length })}</p></div><div class="card list lessons">${L.map((l, i) => { const s = S.les[l.id] || [0, 0], p = s[1] ? 1 : s[0] / l.steps.length; return `<a class="row-i" href="#lesson-${l.id}" ${nx?.id === l.id ? 'data-next' : ''}>${ring(p, p === 1 ? ic('check') : `<b>${i + 1}</b>`)}<span class="rtext"><b>${inLang(l.t)}</b><small>${inLang(l.sub)}</small></span><span class="end sub">${cnt('minute', l.min)}</span>${chevron()}</a>`; }).join('')}</div></section>
      <section class="sect"><div class="secth"><h2>${t('library')}</h2><p class="sub">${t('libraryP')}</p></div><div class="grid c-lib">${Object.entries(LIBS).map(([k, i]) => `<a class="card tile lib" href="#library-${k}"><span class="ricon">${ic(i)}</span><div><h3>${t('lib_' + k)}</h3><p class="sub">${cnt('entry', libCount(k))}</p></div></a>`).join('')}</div></section>${footer()}`;
  }
};

/* ---------- study library ---------- */
const exSay = (text, id) => `<div class="exm">${playButton(id, t('hearSentence'), 'sm')}${en(marks(text), 'p')}</div>`;
const mean = m => (LI ? `<p class="gl">${esc(m[LI])}</p>` : `${m[0] ? en(esc(m[0]), 'p') : ''}${glossOf(m[1], m[2])}`);
const term = s => en(esc(s), 'b', 'term');
const LROW = {
  con: r => `<div>${term(r.t)}${mean(r.m)}</div>${exSay(r.x, r.a)}`,
  pre: r => `<div>${term(r.t)}${mean(r.m)}</div>${exSay(r.x, r.a)}`,
  fam: r => `<div class="fam">${['verb', 'noun', 'adjective'].map((k, j) => `<div><small>${t('w_' + k)}</small>${term(r.w[j])}</div>`).join('')}</div><div class="fams">${playButton(r.a, t('hearWords'), 'sm')}<div>${mean(r.m)}</div></div>`,
  pat: r => `<div>${term(r.t)}${mean(r.m)}</div><div>${exSay(r.x, r.a)}<div class="exm eq">${playButton(r.b, t('hearSentence'), 'sm')}${en(esc(r.y), 'p')}</div></div>`,
  conf: r => [0, 1].map(j => `<div>${term(r.w[j])}${mean(r.m[j])}${exSay(r.x[j].replace(GAP, '*' + r.w[j] + '*'), r.a[j])}</div>`).join(''),
  col: r => `<div>${term(r.t)}${mean(r.m)}</div><div>${exSay(r.w, r.a)}<div class="exm eq"><span class="ricon s">${ic('bulb')}</span><div>${en(esc(r.p), 'p')}${mean(r.pm)}</div></div></div>`,
  read: r => `<div><b class="term">${esc(inLang(r.t))}</b>${en(esc(r.x), 'p', 'sub')}</div><p>${esc(inLang(r.m))}</p>`
};
LROW.suf = LROW.root = LROW.pre;
const searchable = r => flat([r.t, r.w, r.x, r.y, r.p, r.m, r.pm].flat(3).filter(x => typeof x === 'string').join(' '));
const quizOfLib = (g, i, j, sel = -1) => { const q = g.q[j]; return `${en(sel < 0 ? gap(q.s) : fill(q.s, q.o[q.a]), 'p', 'q')}${answers(q.o, { sel, a: sel < 0 ? -1 : q.a, act: `libq ${i} ${j}` })}${sel < 0 ? '' : `<div class="fb ${sel === q.a ? 'ok' : 'no'}"><p class="fbh">${ic(sel === q.a ? 'check' : 'info')}<b>${t(sel === q.a ? 'right' : 'notQuite')}</b></p>${tx(q.e, 'p')}</div>`}`; };
PAGE.library = {
  tab: () => 'learn', parent: () => 'learn', needs: () => ['library'], has: k => !!LIBS[k], list: 'learn',
  html(k) {
    const G = LIB()[k], ks = Object.keys(LIBS), nx = ks[(ks.indexOf(k) + 1) % ks.length];
    const body = k === 'gr' ? G.map((g, i) => `<details class="card pad topic" ${i ? '' : 'open'}><summary><h2>${esc(inLang(g.t))}</h2>${ic('chev')}</summary><div class="lrows">${g.r.map(r => `<div class="lr"><p>${esc(inLang(r.m))}</p>${exSay(r.x, r.a)}</div>`).join('')}</div>${g.q.map((q, j) => `<div class="well" id="g${i}-${j}">${quizOfLib(g, i, j)}</div>`).join('')}</details>`).join('')
      : (G[0].r ? G : [{ r: G }]).map(g => `<div class="card pad lgroup">${g.t ? `<h2>${esc(inLang(g.t))}</h2>` : ''}<div class="lrows ${k}">${g.r.map(r => `<div class="lr" data-f="${esc(searchable(r))}">${LROW[k](r)}</div>`).join('')}</div></div>`).join('');
    return `${pageHead(t('lib_' + k), t('libp_' + k), { back: backLink('learn', t('nav_learn')) })}<div class="tools">${k === 'gr' ? '' : `<label class="find">${ic('search')}<span class="sr">${t('search')}</span><input id="lfind" type="search" placeholder="${esc(t('searchList'))}" dir="auto"></label>`}${btn(t('quizMe'), '#quiz-' + (k === 'gr' ? 'gram' : k), { icon: 'practice' })}</div><div class="stack" id="llist">${body}<p class="sub none" id="lnone" hidden>${t('noneFound')}</p></div><div class="between">${btn(t('nextIs', { x: t('lib_' + nx) }), '#library-' + nx, { cls: 's', end: 'next' })}</div>`;
  },
  after() { const f = $('#lfind'); if (f) f.oninput = () => { const q = flat(f.value.trim()); let shown_ = 0; $$('#llist .lgroup').forEach(g => { let m = 0; $$('.lr', g).forEach(r => { r.hidden = !!q && !r.dataset.f.includes(q); if (!r.hidden) m++; }); g.hidden = !m; shown_ += m; }); $('#lnone').hidden = shown_ > 0; }; }
};
DO.libq = (b, i, j, v) => { const g = LIB().gr[i], ok = +v === g.q[j].a; tick(ok ? 'ok' : 'no'); count(2); save(); $(`#g${i}-${j}`).innerHTML = quizOfLib(g, i, j, +v); announce(t(ok ? 'right' : 'notQuite')); };

/* ---------- lesson player ---------- */
let LS = null;                                     // { id, i: step, p: stage of a worked example, bad: wrong tries, sel, hint, txt, ok, end }
const lesson = () => DATA.lessons.find(l => l.id === LS.id), lstep = () => lesson().steps[LS.i];
const lesAt = i => { LS = { id: LS.id, i, p: 0, bad: [], sel: -1, hint: false, txt: '', ok: false, end: false }; };
PAGE.lesson = {
  focus: true, tab: () => 'learn', parent: () => 'learn', needs: () => ['lessons'], has: id => DATA.lessons.some(l => l.id === id), list: 'learn',
  html(id) {
    const l = DATA.lessons.find(x => x.id === id);
    if (LS?.id !== id) { LS = { id }; const f = S.les[id]; lesAt(f && !f[1] ? Math.min(f[0], l.steps.length - 1) : 0); }
    return `<div class="sh"><a class="icb" href="#learn" data-do="back learn" aria-label="${esc(t('leave'))}">${ic('x')}</a><div class="segs" role="group" aria-label="${esc(t('lessonSteps'))}">${l.steps.map((_, j) => `<button type="button" data-do="lstep ${j}" aria-label="${esc(t('stepN', { n: j + 1 }))}"></button>`).join('')}</div>${`<button type="button" class="icb tgl" data-do="lvoice" aria-pressed="${!!S.set.voice}" aria-label="${esc(t('autoVoice'))}">${ic('sound')}</button>`}</div><h1 class="ltitle" tabindex="-1">${inLang(l.t)}</h1><div class="stage lesson" id="lstage"></div><div class="dockbar has" id="lact"></div>`;
  },
  after() { showLesson(0); }
};
const cell = (c, tag = 'span') => tx(c, tag);
const BOARD = {
  list: b => `<ul class="blist">${b.i.map(x => `<li>${cell(x[0], x.length > 1 ? 'b' : 'span')}${x.length > 1 ? cell(x[1]) : ''}</li>`).join('')}</ul>`,
  table: b => `<div class="tblw"><table class="tbl"><thead><tr>${b.r[0].map(c => `<th scope="col">${cell(c)}</th>`).join('')}</tr></thead><tbody>${b.r.slice(1).map(r => `<tr>${r.map((c, j) => `<td data-l="${esc(inLang(b.r[0][j] || ''))}">${cell(c, j ? 'span' : 'b')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
  ex: b => b.i.map(s => en(gap(s, 1), 'p', 'bigex')).join(''),
  text: b => `<article class="text"><h2 class="en" lang="en" dir="ltr">${esc(b.t)}</h2>${[].concat(b.p).map(p => en(esc(p), 'p', 'read')).join('')}</article>`
};
const lesText = (l, i) => { for (let j = i; j >= 0; j--) { const b = (l.steps[j].b || []).find(x => x.k === 'text'); if (b) return b; } return null; };
/* what is said, and what is on the board */
function lessonView() {
  const l = lesson(), st = lstep(), last = LS.i === l.steps.length - 1; let say = null, aud = '', board = '', next = t(last ? 'finish' : 'next');
  if (LS.end) {
    const nl = nextLesson(), d = LES_DRILL[l.id];
    return { say: TEXT.lessonDoneP, board: `<div class="ldone">${ring(1, ic('check'), 'xl')}<h2>${t('lessonDone')}</h2><div class="acts mid">${d ? btn(t('practiseThis'), '#quiz-' + d) : btn(t('openWriting'), '#write')}${nl ? btn(t('nextIs', { x: inLang(nl.t) }), '#lesson-' + nl.id, { cls: 's' }) : ''}</div></div>`, end: true };
  }
  if (st.k === 'say') {
    say = st.s; aud = st.a; let bs = st.b, j = LS.i;
    while (!bs?.length && j > 0) { j--; if (l.steps[j].k !== 'say') break; bs = l.steps[j].b; }
    board = bs?.length ? bs.map(b => `<div class="b-${b.k}">${BOARD[b.k](b)}</div>`).join('') : '';
  } else if (st.k === 'demo') {
    const D = st.d.slice(0, LS.p + 1), d = D[D.length - 1], H = D.flatMap(x => x.hl || []), X = uniq(D.flatMap(x => x.x || [])), solved = D.some(x => x.done); say = d.s; aud = d.a;
    const txt = l.id === 'rc' ? lesText(l, LS.i) : null, inText = txt ? [].concat(txt.p).join(' ') : '';
    board = `${txt ? `<div class="minitext">${[].concat(txt.p).map(p => en(highlight(p, H.filter(h => inText.includes(h))), 'p', 'read')).join('')}</div>` : ''}<p class="ask">${t('worked')}</p>${en(solved && GAP.test(st.s) ? highlight(st.s, H).replace(/<span class="gap"[^>]*><\/span>/, `<b class="fill">${esc(st.o ? st.o[st.c] : st.ans)}</b>`) : highlight(st.s, H), 'p', 'q')}${st.base ? `<p class="base">${t('baseWord')} ${en(esc(st.base), 'b')}</p>` : ''}${st.o ? answers(st.o, { x: X, a: solved ? st.c : -1, off: true }) : ''}`;
    if (LS.p < st.d.length - 1) next = t('nextStep');
  } else if (st.k === 'clip') board = `<p class="ask">${t('listenFirst')}</p>${clipBox('x' + st.id, inLang(st.t))}${transcript(st.l)}`;
  else if (st.k === 'try' || st.k === 'type') {
    const txt = l.id === 'rc' && st.k === 'try' ? lesText(l, LS.i) : null, done = LS.ok;
    board = `${txt ? `<details class="minitext"><summary>${t('readAgain')}</summary>${[].concat(txt.p).map(p => en(esc(p), 'p', 'read')).join('')}</details>` : ''}<p class="ask">${t('yourTurn')}</p>${en(done && GAP.test(st.s) ? fill(st.s, st.k === 'try' ? st.o[st.a] : st.a[0]) : gap(st.s, done), 'p', 'q')}${st.base ? `<p class="base">${t('baseWord')} ${en(esc(st.base), 'b')}</p>` : ''}${st.k === 'try' ? answers(st.o, { act: 'ltry', sel: LS.sel, a: done ? st.a : -1, x: LS.bad }) : typeBox(LS.txt, done, 'ltxt')}<div class="fbk" id="lfb">${done ? `<div class="fb ok"><p class="fbh">${ic('check')}<b>${t('right')}</b></p>${tx(st.e, 'p')}</div>` : LS.hint ? `<div class="fb hint"><p class="fbh">${ic('bulb')}<b>${t('hint')}</b></p>${tx(st.h, 'p')}</div>` : ''}</div>`;
    if (!done) next = '';
  }
  return { say, aud, board, next };
}
function showLesson(dir) {
  const l = lesson(), v = lessonView(), box = $('#lstage'); if (!box) return; const say = v.say, both = say && LI ? `<p class="said">${esc(say[LI])}</p>${en(esc(say[0]), 'p', 'orig')}` : say ? `${en(esc(say[0]), 'p', 'said')}${glossOf(say[1], say[2], 'p', 'orig')}` : '';
  flow(box, `<div class="lgrid ${v.board && say ? '' : 'one'}">${say ? `<aside class="card pad narr">${v.aud ? playButton(v.aud, t('hearNarration'), 'big') : ''}<div>${v.end ? `<p class="said">${t('lessonDoneP')}</p>` : both}</div></aside>` : ''}${v.board ? `<div class="card pad board" id="qcard">${v.board}</div>` : ''}</div>`, dir, () => {
    const f = $('#qform'); if (f) { f.onsubmit = e => { e.preventDefault(); DO.lcheck(); }; if (!LS.ok && finePointer()) $('#ltxt')?.focus({ preventScroll: true }); }
    if (S.set.voice && v.aud) play(v.aud, { btn: $('.narr .spk') });
  });
  $$('.segs button').forEach((b, j) => { b.className = LS.end || j < LS.i ? 'done' : j === LS.i ? 'now' : ''; if (j === LS.i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  const typing = lstep().k === 'type' && !LS.ok && !LS.end;
  $('#lact').innerHTML = v.end ? '' : `<button type="button" class="btn s" data-do="lback" ${LS.i || LS.p ? '' : 'disabled'}>${ic('back')}<span>${t('back')}</span></button>${btn(t('explainOther'), 'again', { icon: 'chat', cls: 's ai mid' })}${typing ? btn(t('checkIt'), 'lcheck', { cls: 'big' }) : v.next ? btn(v.next, 'lnext', { end: 'arrow', cls: 'big', attrs: 'id="lnext"' }) : ''}`;
  const st = lstep(); setCtx(`Lesson "${l.t[0]}". ${v.say ? 'The teacher just said: ' + v.say[0] + ' ' : ''}${st.s && !Array.isArray(st.s) ? `Question on the board: "${plain(st.s)}" ${st.o ? 'Options: ' + st.o.join(' / ') + '. Correct: ' + st.o[st.a ?? st.c] : ''}` : ''}`);
  if (dir && scrollY > 120) toTop(0); const nx = l.steps[LS.i + 1]; if (nx?.a) warm(nx.a); else if (nx?.d) warm(nx.d[0].a);
}
function lesMove(d) {
  const l = lesson(), st = lstep();
  if (d > 0 && st.k === 'demo' && LS.p < st.d.length - 1) { LS.p++; showLesson(0); return; }
  if (d < 0 && st.k === 'demo' && LS.p > 0) { LS.p--; showLesson(0); return; }
  if (d > 0) {
    const s = S.les[l.id] ||= [0, 0]; s[0] = Math.max(s[0], LS.i + 1); count(1);
    if (LS.i === l.steps.length - 1) { s[1] = s[1] || Date.now(); save(); LS.end = true; stopAudio(); showLesson(1); return; }
    save(); lesAt(LS.i + 1); showLesson(1);
  } else if (LS.i > 0) { lesAt(LS.i - 1); showLesson(-1); }
}
DO.lnext = () => lesMove(1); DO.lback = () => LS.end ? (LS.end = false, showLesson(-1)) : lesMove(-1);
DO.lstep = (b, j) => { const d = +j > LS.i ? 1 : -1; if (+j === LS.i && !LS.end) return; lesAt(+j); showLesson(d); };
DO.lvoice = b => { S.set.voice = S.set.voice ? 0 : 1; save(); b.setAttribute('aria-pressed', !!S.set.voice); if (!S.set.voice) stopAudio(); toast(t(S.set.voice ? 'voiceOn' : 'voiceOff')); };
function lesAnswer(ok, sel) {
  const st = lstep(); LS.sel = sel; tick(ok ? 'ok' : 'no'); if (!ok) { if (st.k === 'try') LS.bad.push(sel); LS.hint = true; if (st.k === 'try' && LS.bad.length >= 2) { LS.ok = true; } } else LS.ok = true;
  if (LS.ok) count(2); const v = lessonView(), y = scrollY; $('#qcard').innerHTML = v.board; scrollTo(0, y); announce(t(ok ? 'right' : 'notQuite'));
  const f = $('#qform'); if (f) f.onsubmit = e => { e.preventDefault(); DO.lcheck(); };
  if (LS.ok) { $('#lact').innerHTML = `<button type="button" class="btn s" data-do="lback">${ic('back')}<span>${t('back')}</span></button>${btn(t('explainOther'), 'again', { icon: 'chat', cls: 's ai mid' })}${btn(v.next, 'lnext', { end: 'arrow', cls: 'big', attrs: 'id="lnext"' })}`; if (finePointer()) $('#lnext').focus({ preventScroll: true }); if (!ok) $('.fb.ok .fbh b').textContent = t('notQuite'); }
  unfold($('#lfb'), $('#lact'));
}
DO.ltry = (b, j) => { if (!LS.ok) lesAnswer(+j === lstep().a, +j); };
DO.lcheck = () => { if (LS.ok) return; const v = $('#ltxt').value.trim(); if (!v) { $('#ltxt').focus(); return; } LS.txt = v; LS.tries = (LS.tries || 0) + 1; const ok = accept({ ans: lstep().a }, v); if (!ok && LS.tries >= 2) { LS.ok = true; const st = lstep(); LS.txt = st.a[0]; lesAnswer(true, -1); $('.fb.ok .fbh b').innerHTML = t('answerIs', { w: en(esc(st.a[0]), 'b') }); return; } lesAnswer(ok, -1); if (!ok) { const i = $('#ltxt'); i.value = v; if (finePointer()) i.focus(); } };
DO.again = () => tutor(t('askOther'));
addEventListener('keydown', e => { if (here().name !== 'lesson' || !LS || $('#sheet').open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const f = rtl() ? 'ArrowLeft' : 'ArrowRight', b = rtl() ? 'ArrowRight' : 'ArrowLeft'; if (e.key === f) $('#lnext')?.click(); else if (e.key === b) DO.lback(); else if (/^[1-4]$/.test(e.key) && !LS.ok) $$('#qcard .opt')[e.key - 1]?.click(); });
