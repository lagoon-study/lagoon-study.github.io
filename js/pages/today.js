/* Today: one clear next step, what is still open, and how the week is going. */
'use strict';
const nextLesson = () => DATA.lessons.find(l => !S.les[l.id]?.[1]) || null;
const wordOfDay = () => (dayNo() * 577 + 210) % WORDS.length;
const greetingDate = () => fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' });

const planList = () => { const P = sessionPlan(); return [P.rev && ['redo', cnt('review', P.rev)], P.neu && ['plus', cnt('newword', P.neu)], P.q && ['practice', cnt('examq', P.q)]].filter(Boolean).map(p => `<li>${ic(p[0])}${p[1]}</li>`).join(''); };
function sessionCard() {
  const r = R && !R.end && R.m === 'today' ? { i: R.i, n: R.L.length } : (x => x?.m === 'today' ? { i: x.i, n: x.z.length } : null)(savedRound()), did = S.set.sess?.d === day();
  return `<section class="card hero" data-hero><div class="heroT"><p class="eyebrow">${greetingDate()}</p><h1 tabindex="-1">${t(r ? 'sessOpen' : did ? 'sessDoneT' : 'sessT')}</h1><p class="lead">${r ? t('sessOpenP', { n: frac(r.i + 1, r.n) }) : did ? t('sessDoneP') : t('sessP')}</p>
    ${r ? bar(r.i / r.n) : `<ul class="mixl">${planList()}</ul>`}
    <div class="heroA">${btn(t(r ? 'continue' : did ? 'sessMore' : 'start'), '#session', { cls: 'big' + (did && !r ? ' s' : ''), end: 'arrow' })}${r ? '' : seg([[10, cnt('minute', 10)], [20, cnt('minute', 20)], [30, cnt('minute', 30)]], S.set.len || 20, 'len', t('sessLen'))}</div></div>${pip(did && !r ? 'stand' : 'read', 'heroP')}</section>`;
}
function openCards() {
  const c = S.cur, nl = nextLesson(), D = c && examDef(c.n, c), rows = [];
  if (D) rows.push(`<a class="card tile" href="#exam-${c.n}">${ring((c.i + .4) / D.count, ic('exams'))}<div><p class="eyebrow">${t('openExam')}</p><h3>${D.name}</h3><p class="sub">${t('sectionOf', { i: c.i + 1, n: D.count })}</p></div>${chevron()}</a>`);
  if (nl) { const p = (S.les[nl.id]?.[0] || 0) / nl.steps.length; rows.push(`<a class="card tile" href="#lesson-${nl.id}">${ring(p, ic('learn'))}<div><p class="eyebrow">${t(p ? 'lessonOpen' : 'lessonNext')}</p><h3>${inLang(nl.t)}</h3><p class="sub">${cnt('minute', nl.min)}</p></div>${chevron()}</a>`); }
  const m = missed().length; if (m) rows.push(`<a class="card tile" href="#quiz-miss">${ring(0, ic('redo'))}<div><p class="eyebrow">${t('mode_miss')}</p><h3>${cnt('mistake', m)}</h3><p class="sub">${t('missTile')}</p></div>${chevron()}</a>`);
  return rows.length ? `<section class="sect"><h2>${t('continueT')}</h2><div class="grid c3">${rows.join('')}</div></section>` : '';
}
function weekCard() {
  const now = new Date(), start = (now.getDay()) % 7, D = [...Array(7)].map((_, i) => { const d = new Date(now); d.setDate(d.getDate() - start + i); const v = S.days[day(d)] || [0, 0, 0]; return { d, n: v[0] + v[1] * 5 + v[2], today: i === start, later: i > start }; });
  return `<div class="card pad week"><h3>${t('week')}</h3><div class="wdays">${D.map(x => `<div class="${x.today ? 'now' : ''} ${x.later ? 'later' : ''}"><i style="--h:${clamp(x.n / 60, x.n ? .12 : 0, 1)}"></i><span>${fmtDate(x.d, { weekday: 'narrow' })}</span><span class="sr">${x.n ? t('studied') : t('noStudy')}</span></div>`).join('')}</div></div>`;
}
function examDateCard() {
  const p = plan();
  return `<div class="card pad datec"><h3>${t('examDate')}</h3><p class="sub">${p.left > 0 ? t('daysLeft', { n: `<b>${cnt('day', p.left)}</b>`, w: cnt('newword', p.per) }) : p.left === 0 ? t('examToday') : t('examDateP')}</p><label class="datef"><span class="sr">${t('examDate')}</span><input type="date" id="xdate" min="${day()}" value="${esc(S.set.plan?.date || '')}"></label></div>`;
}
function wordCard() {
  const i = wordOfDay(), w = WORDS[i];
  return `<section class="sect"><h2>${t('wordOfDay')}</h2><div class="card pad wod"><div><div class="wq">${wordSound(i, 'big')}<div>${en(esc(w[0]), 'b', 'bigw')}<p class="sub">${ipa(i)} ${posName(w[WC.pos])}</p></div></div>${wordGloss(i, 'p', 'biggl')}${en(esc(w[WC.def]), 'p')}</div><div class="exs">${exampleRow(i, 0)}${exampleRow(i, 1)}</div></div></section>`;
}
const guideLinks = () => !GUIDES ? '' : `<nav class="gnav" aria-label="${t('guides')}"><b>${t('guides')}</b>${[['exam-preparation', 'guidePrep'], ['vocabulary', 'nav_words'], ['sentence-completion', 'type_sc'], ['restatements', 'type_rs'], ['reading-comprehension', 'type_rc']].map(([p, k]) => `<a href="${LANG}/${p}/">${t(k)}</a>`).join('')}</nav>`;
const footer = () => `<footer class="foot">${guideLinks()}<p>${t('footNote')}</p><p><a href="${NITE}">${t('officialTests')}</a><span aria-hidden="true"> · </span><a href="https://www.nite.org.il/other-tests/amirnet/tips/?lang=en">${t('officialTips')}</a></p></footer>`;

PAGE.home = {
  live: true, needs: () => ['lessons', ...(S.cur && S.cur.n !== 'random' ? examFiles(String(S.cur.n)) : [])],
  html: () => `${sessionCard()}${openCards()}<section class="sect grid c2 even">${examDateCard()}${weekCard()}</section>${wordCard()}${installCard()}${footer()}`,
  after() { warm('w' + wordOfDay()); $('#xdate').onchange = e => { S.set.plan = { date: e.target.value, t: Date.now() }; save(); route(true); }; requestIdle(() => load(['practice', 'book-sc', 'book-rs']).catch(() => { })); }
};
const requestIdle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 900);
DO.len = (b, v) => { S.set.len = +v; save(); segSet(b); const u = $('.mixl'); if (u) u.innerHTML = planList(); };
