/* Results: the score, the path through the sections, advice, and a full review with the reason behind every answer. */
'use strict';
let freshRun = '', RV = { id: '', bad: false };
const PATHSUB = { h: 'harder', e: 'easier', m: 'medium' };
/* a finished set and a finished exam, in the same shape */
function resultOf(id) {
  const r = S.runs.find(x => x.id === id); if (r) return { r, D: r.old ? null : examDef(r.n, r) };
  const b = S.bk[id]; if (!b) return null; const D = examDef(id);
  return D && { D, set: b, r: { id, n: id, d: b.d, c: b.c, p: [{ id: D.kinds[0], v: 'm', a: b.a, r: b.r, n: b.n, u: b.u }] } };
}
const runFiles = id => { const r = S.runs.find(x => x.id === id); return !r ? examFiles(id) : r.old ? [] : r.n === 'random' ? uniq(r.p.flatMap(x => x.w ? [x.w] : x.k).map(fileOf)) : examFiles(String(r.n)); };
PAGE.result = {
  tab: () => 'exams', needs: runFiles, has: id => !!resultOf(id), list: 'progress', parent: id => { const r = S.runs.find(x => x.id === id); return PAGE.exam.parent(String(r ? r.n : id)); },
  html(id) {
    const { r, D, set } = resultOf(id), back = backLink(PAGE.result.parent(id), t('nav_exams'));
    if (r.old) return `${pageHead(t('examN', { n: r.n }), '', { back })}${empty('stand', `${r.s}`, t('oldRun'), btn(t('nav_exams'), '#exams', { cls: 's' }))}`;
    if (!D) return `${pageHead(t('results'), '', { back })}${empty('stand', String(r.s), t('packGone'))}`;
    if (RV.id !== id) RV = { id, bad: false };
    const core = r.p.filter(x => x.id[0] !== 'X'), right = sum(core.map(x => x.r)), n = sum(core.map(x => x.n)), prev = S.runs.filter(x => x.d < r.d && !x.old).pop(), nb = BANDS.find(b => b[0] > r.s);
    const T = {}; r.p.forEach(x => { const k = XKIND[D.type(x)] || D.type(x); if (x.n) { (T[k] ||= [0, 0])[0] += x.r; T[k][1] += x.n; } });
    const weak = Object.entries(T).filter(x => x[1][0] < x[1][1]).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0]?.[0], used = sum(r.p.map(x => x.u || 0));
    const top = set ? `<div class="card pad endc"><div class="endh">${ring(r.p[0].r / r.p[0].n, `<b class="num" id="score">${r.p[0].r}</b><span>${t('ofN', { n: r.p[0].n })}</span>`, 'xl')}<div><h2>${r.p[0].r === r.p[0].n ? t('roundAll') : t('setDone')}</h2><p class="sub">${fmtDate(r.d)}${used ? ` · ${t('timeUsed', { t: iso(mmss(used)) })}` : ''} · ${t('bestSet', { r: frac(set.best, set.n) })}</p><div class="acts start">${btn(t('takeAgain'), '#exam-' + id, { cls: 's' })}</div></div></div></div>`
      : `<div class="card pad endc res"><div class="endh">${ring((r.s - 50) / 100, `<b class="num" id="score">${r.s}</b><span>${t('of150')}</span>`, 'xxl')}<div><h2>${band(r.s)}</h2><p>${r.s >= 134 ? t('resTop') : t('resNext', { n: cnt('point', nb[0] - r.s), b: t(nb[1]), s: nb[0] })}</p><p class="sub">${t('resRight', { a: right, b: n })}${prev && D.kind === 'sim' ? ` ${r.s > prev.s ? t('resUp', { n: cnt('point', r.s - prev.s) }) : r.s < prev.s ? t('resDown', { n: cnt('point', prev.s - r.s) }) : t('resSame')}` : ''}${r.b ? ` ${t('resBonus', { n: cnt('point', r.b) })}` : ''} ${t(D.kind === 'pack' ? 'packScoreNote' : 'estimate')}</p>${D.id === 'random' ? `<div class="acts start">${btn(t('randomNew'), '#exam-random', { icon: 'shuffle', cls: 's' })}</div>` : ''}</div></div></div>`;
    const path = r.p.length > 1 ? `<section class="sect grid c2"><div class="card pad"><h2>${t('pathT')}</h2><p class="sub">${t(D.kind === 'sim' ? 'pathP' : 'pathP2')}</p><div class="path">${r.p.map((x, i) => { const k = D.type(x), ex = x.id[0] === 'X'; return `<button type="button" class="ps ${x.v} ${ex ? 'x' : ''}" data-do="rvgo ${i}"><span class="sr">${i + 1}. ${sectionName(k)}: </span><small>${ex ? t('extraTag') : D.kind === 'sim' ? t(PATHSUB[x.v]) : i + 1}</small><b>${x.n ? `${x.r}/${x.n}` : ic('pen')}</b><span>${t('short_' + (XKIND[k] || k))}</span></button>`; }).join('')}</div></div><div class="card pad"><h2>${t('byType')}</h2><div class="bars">${Object.entries(T).map(([k, v]) => `<div><span>${typeName(k)}</span>${bar(v[0] / v[1])}<b>${frac(v[0], v[1])}</b></div>`).join('')}</div></div></section>` : '';
    const advice = weak ? `<section class="sect"><div class="card pad adv"><h2>${t('nextStepT')}</h2><p>${t('workOn', { x: `<b>${typeName(weak)}</b>` })} ${t('tip_' + weak)}</p><div class="acts start">${btn(t('seeLesson'), '#lesson-' + LESSON_OF[weak])}${btn(t('practiseThis'), '#quiz-' + weak, { cls: 's' })}${T.sc ? btn(t('saveMissed'), 'rvwords ' + id, { icon: 'star', cls: 's' }) : ''}${btn(t('planWeek'), 'rvask ' + id, { icon: 'chat', cls: 's ai' })}</div></div></section>` : '';
    return `${pageHead(D.name, D.sub && D.kinds[0] !== 'sc' ? en(esc(D.sub)) : '', { back })}${top}${path}${advice}<section class="sect" id="rv"><div class="secth"><h2>${t('everyQ')}</h2>${seg([[0, t('allQ')], [1, t('onlyMiss')]], RV.bad ? 1 : 0, 'rvf', t('filter'))}</div><div class="stack">${r.p.map((x, i) => reviewSection(r, D, x, i)).join('') || ''}</div>${RV.bad && right === n ? `<p class="sub">${t('roundNone')}</p>` : ''}</section>`;
  },
  after(id) { const X = resultOf(id); if (X && id === freshRun) { freshRun = ''; const v = X.set ? X.r.p[0].r : X.r.s; if (v !== undefined) countUp($('#score'), v, X.set ? 0 : 50, 1300); } }
};
function reviewSection(r, D, x, i) {
  const k = D.type(x), K = D.keys(x), essay = D.essay?.(x), head = `<summary><h3>${r.p.length > 1 ? `${i + 1}. ` : ''}${sectionName(k)}</h3><span class="chip">${essay ? t('notScored') : frac(x.r, x.n)}</span>${ic('chev')}</summary>`;
  if (essay) return `<details class="card pad rs" id="rs${i}" open>${head}${en(esc(essay.s), 'p', 'q')}<div class="wrlay"><div><h4>${t('yourTextN', { n: cnt('word', wcount(r.w || '')) })}</h4>${r.w ? r.w.split(/\n+/).map(p => `<p class="read" dir="auto">${esc(p)}</p>`).join('') : `<p class="sub">${t('noText')}</p>`}${r.w ? checklist(r.w) + btn(t('getFeedback'), 'rvess ' + r.id, { icon: 'chat', cls: 's ai' }) + '<div id="essf"></div>' : ''}</div><div class="well">${essay.m ? `<h4>${t('modelAnswer')}</h4>${essay.m.map(p => en(esc(p), 'p', 'read')).join('')}` : `<h4>${t('ideas')}</h4>${en(essay.ideas.map(x => `<li>${esc(x)}</li>`).join(''), 'ul', 'dots')}`}</div></div></details>`;
  const from = D.id === 'random' ? sourceOf : null, I = K.map((key, j) => ({ it: itemOf(key), a: x.a[j], j, from: from && k !== 'rc' ? from(key) : '' })).filter(q => q.it && (!RV.bad || !isRight(q.it, q.a))); if (!I.length) return '';
  const texts = k === 'rc' ? uniq(I.map(q => textId(q.it))) : [''];
  return `<details class="card pad rs" id="rs${i}" open>${head}${texts.map(id => { const Q = k === 'rc' ? I.filter(q => textId(q.it) === id) : I; return `${k === 'rc' ? `<details class="well"><summary>${t('readAgainEv')}${from ? ` <small>${from(Q[0].it.key)}</small>` : ''}</summary>${passage({ ...Q[0].it, s: '' }, Q.map(q => q.it.ev).filter(Boolean))}</details>` : ''}<ol class="rq">${Q.map(q => reviewItem(r, q, i)).join('')}</ol>`; }).join('')}</details>`;
}
function reviewItem(r, { it, a, j, from }, i) {
  const ok = isRight(it, a);
  return `<li class="${it.fl ? 'fl' : ok ? 'ok' : 'no'}"><div class="qh"><span class="v">${ic(it.fl ? 'flag' : ok ? 'check' : 'x')}</span><b>${t('questionN', { n: j + 1 })}</b>${from ? `<small class="from">${from}</small>` : ''}${hasAnswer(a) ? '' : `<span class="chip">${t('noAnswer')}</span>`}<button type="button" class="chip ai" data-do="rvq ${r.id} ${i} ${j}">${ic('chat')}${t('explainMore')}</button></div>${stem(it, true, false)}${it.o ? answers(it.o, { sel: a ?? -1, a: it.a, g: it.g }) : `<p>${a ? `${t('youTyped')} ${en(esc(a), 'b')}. ` : ''}${t('accepted')} ${en(it.ans.map(esc).join(', '), 'b', 'okt')}</p>`}<div class="why">${explain(it)}${capitalNote(it, a)}${evidence(it)}</div></li>`;
}
DO.rvf = (b, v) => { RV.bad = v === '1'; segSet(b); const y = scrollY; route(true).then(() => scrollTo(0, y)); };
DO.rvgo = (b, i) => { const e = $('#rs' + i); if (e) { e.open = true; e.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); } };
DO.rvq = (b, id, i, j) => { const { r, D } = resultOf(id), x = r.p[i], it = itemOf(D.keys(x)[j]), a = x.a[j]; setCtx(contextOf(it, it.o ? (a ?? -1) : -1, it.o ? '' : a)); tutor(t(isRight(it, a) ? 'askWhyRight' : 'askWhyWrong')); };
DO.rvwords = (b, id) => {
  const { r, D } = resultOf(id), F = new Set();
  r.p.forEach(x => { if (D.type(x) !== 'sc') return; D.keys(x).forEach((key, j) => { const it = itemOf(key); if (isRight(it, x.a[j])) return; [it.o[it.a], it.o[x.a[j] ?? it.a]].forEach(o => { const i = findWord(o); if (i >= 0) F.add(i); }); }); });
  F.forEach(i => { const w = WORDS[i]; S.star[w[0]] = Date.now(); if (!kw(w)) S.k[w[0]] = [0, dayNo(), Date.now(), 0, 0]; }); save(); b.disabled = true; $('span', b).textContent = F.size ? t('savedN', { n: cnt('word', F.size) }) : t('noneMissed');
};
DO.rvess = (b, id) => { const { r, D } = resultOf(id), x = r.p.find(x => D.essay?.(x)); essayHelp(D.essay(x).s, r.w, $('#essf'), b); };
DO.rvask = (b, id) => { const { r, D } = resultOf(id), p = plan(); setCtx(`The student's result in ${D.name}: ${r.s ? `estimated score ${r.s} of 150 (${TEXT[BANDS.filter(b => r.s >= b[0]).pop()[1]][0]}). ` : ''}Sections: ${r.p.filter(x => x.n).map(x => `${TEXT['type_' + (XKIND[D.type(x)] || D.type(x))][0]}${x.v === 'h' ? ' (harder version)' : x.v === 'e' ? ' (easier version)' : ''} ${x.r}/${x.n}`).join('; ')}. ${p.left > 0 ? `The exam is in ${p.left} days. ` : ''}The site has: a daily mixed session with spaced repetition, flashcards, lessons for every question type, a study library (connectors, prefixes, suffixes, roots, word families, restatement patterns, grammar, confusing words, collocations), practice by question type, listening practice, a writing studio, ten full practice exams, random exams drawn from all questions of the site, fourteen more practice exams and an exam book with 80 sets.`); tutor(t('askPlan')); };
