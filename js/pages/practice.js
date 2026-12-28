/* Practice: the overview, flashcards, matching, and the writing studio. */
'use strict';
const typeStat = k => { const K = poolKeys(k), d = K.filter(x => S.dr[x] !== undefined), r = d.filter(x => S.dr[x]).length; return { n: K.length, d: d.length, r }; };
PAGE.practice = {
  live: true, needs: () => ['practice', 'book-sc', 'book-rs', 'book-rc'],
  html() {
    const m = missed().length, D = dueList().length, p = S.set.pool || '';
    const words = [['cards', 'cards', t('mode_cards'), D ? t('dueWords', { n: cnt('word', D) }) : t('cardsP')], ...WORD_MODES.map(k => ['quiz-' + k, { mean: 'words', arab: 'same', hear: 'ear', gap: 'gap', spell: 'type' }[k], t('mode_' + k), t('modep_' + k)]), ['match', 'grid', t('mode_match'), t('modep_match')], ['words-listen', 'sound', t('listenMode'), t('modep_listen')]];
    return `${pageHead(t('nav_practice'), t('practiceP'))}
      <section class="sect grid c2 even"><a class="card tile big" href="#quiz-mix"><span class="ricon">${ic('layers')}</span><div><h2 class="hh">${t('mode_mix')}</h2><p class="sub">${t('modep_mix')}</p></div>${chevron()}</a><a class="card tile big" href="#quiz-miss"><span class="ricon">${ic('redo')}</span><div><h2 class="hh">${t('mode_miss')}</h2><p class="sub">${m ? cnt('mistake', m) : t('missNone')}</p></div>${chevron()}</a></section>
      <section class="sect"><div class="secth"><h2>${t('examQuestions')}</h2><p class="sub">${t('poolNote')}</p></div><div class="card list">${TYPES.map(k => { const s = typeStat(k); return `<a class="row-i" href="#quiz-${k}"><span class="ricon">${ic(TICON[k])}</span><span class="rtext"><b>${typeName(k)}</b><small>${t('modep_' + k)}</small></span><span class="end pst">${bar(s.d / s.n)}<small>${s.d ? t('triedRight', { a: num(s.d), b: num(s.n), p: Math.round(s.r / s.d * 100) }) : cnt('question', s.n)}</small></span>${chevron()}</a>`; }).join('')}<a class="row-i" href="#write"><span class="ricon">${ic('pen')}</span><span class="rtext"><b>${t('type_WR')}</b><small>${t('modep_write')}</small></span>${chevron()}</a></div></section>
      <section class="sect"><div class="secth"><h2>${t('nav_words')}</h2>${select('pool', [['', t('pool_auto')], ['learning', t('pool_learning')], ['saved', t('pool_saved')], ['s2', t('src_2')], ['s4', t('src_4')], ...DATA.topics.map((x, i) => ['t' + i, inLang(x)])], p, t('poolLabel'))}</div><div class="grid c4">${words.map(w => `<a class="card tile lib" href="#${w[0]}"><span class="ricon">${ic(w[1])}</span><div><h3>${w[2]}</h3><p class="sub">${w[3]}</p></div></a>`).join('')}</div></section>${footer()}`;
  },
  after() { $('#pool').onchange = e => { S.set.pool = e.target.value; save(); if (R && WORD_MODES.includes(R.m)) { R = null; store.del('amirnet-round'); } FC = null; }; }
};

/* ---------- flashcards ---------- */
let FC = null;                                     // { L: words, i, back, ok, n }
const inDays = d => d === 0 ? t('today') : d === 1 ? t('tomorrow') : cnt('day', d);
function cardsBuild() { const p = S.set.pool || '', D = mix(dueList().slice(0, 40)), N = p ? wordPool(20) : newOrder().slice(0, Math.max(8, plan().per - D.length)); FC = { L: p ? N : [...D, ...N], i: 0, back: false, ok: 0, n: 0 }; }
PAGE.cards = {
  focus: true, tab: () => 'practice', parent: () => 'practice',
  html() { if (!FC || FC.i >= FC.L.length) cardsBuild(); return `${studyHead('practice', t('mode_cards'))}<div class="stage" id="fcb"></div><div class="dockbar" id="fact"></div>`; },
  after() { cardShow(0); }
};
function cardShow(dir) {
  const i = FC.L[FC.i], box = $('#fcb'); if (!box) return;
  $('#rbar').style.setProperty('--p', FC.i / FC.L.length * 100 + '%'); $('#rnum').textContent = i === undefined ? '' : `${FC.i + 1} / ${FC.L.length}`;
  if (i === undefined) { flow(box, `<div class="card pad endc"><h2>${t('roundDone')}</h2><p class="sub">${t('cardsEnd', { a: FC.ok, b: cnt('card', FC.n) })}</p><div class="acts start">${btn(t('done'), '#practice')}${btn(t('moreCards'), 'fcmore', { cls: 's' })}</div></div>`, dir); $('#fact').innerHTML = ''; $('#fact').classList.remove('has'); setCtx(''); return; }
  const w = WORDS[i], k = kw(w);
  const html = `<div class="fcw"><div class="fc ${FC.back ? 'flip' : ''}" id="fc"><div class="card face" ${FC.back ? 'inert' : ''}><span class="st ${status(w)}">${t('st_' + status(w))}</span>${en(esc(w[0]), 'p', 'bigw')}<p class="sub">${ipa(i)} ${posName(w[WC.pos])}</p>${wordSound(i, 'big')}</div><div class="card face bk" ${FC.back ? '' : 'inert'}><div class="wlh">${wordSound(i)}${en(esc(w[0]), 'b', 'wlw')}${starBtn(i)}</div>${wordGloss(i, 'p', 'biggl')}${en(esc(w[WC.def]), 'p')}${exampleRow(i, 0)}${exampleRow(i, 1)}</div><span class="swl again">${t('again')}</span><span class="swl good">${t('good')}</span></div></div>`;
  flow(box, html, dir, () => { if (S.set.voice && !FC.back) play('w' + i, { btn: $('.face .spk') }); swipeCard(); }); cardActs(k);
  warm('a' + i); if (FC.L[FC.i + 1] !== undefined) warm('w' + FC.L[FC.i + 1]); setCtx(contextOf({ k: 'w', w: i }));
}
function cardActs(k) { const a = $('#fact'), b0 = k ? k[0] : 0; a.classList.add('has'); a.innerHTML = FC.back ? `<div class="grades">${['again', 'hard', 'good', 'easy'].map((g, j) => `<button type="button" class="btn ${j === 2 ? '' : 's'}" data-do="fcg ${j}"><span>${t(g)}</span><small>${inDays(STEP[boxAfter(b0, j)])}</small></button>`).join('')}</div>` : btn(t('showMeaning'), 'flip', { cls: 'big' }); }
DO.flip = () => { if (!FC || FC.back || FC.L[FC.i] === undefined) return; FC.back = true; $('#fc').classList.add('flip'); $('.face').inert = true; $('.bk').inert = false; cardActs(kw(WORDS[FC.L[FC.i]])); };
DO.fcg = (b, g) => { if (!FC.back) return; stopAudio(); g = +g; const i = FC.L[FC.i]; grade(WORDS[i], g); FC.n++; if (g) FC.ok++; else FC.L.splice(Math.min(FC.L.length, FC.i + 6), 0, i); tick(g ? 'ok' : 'no'); FC.i++; FC.back = false; cardShow(1); };
DO.fcmore = () => { cardsBuild(); cardShow(1); };
/* On a touch screen: tap to turn the card, then swipe it forward (good) or back (again). */
function swipeCard() {
  const c = $('#fc'); if (!c) return; let x0 = 0, y0 = 0, x = 0, on = false, id = 0;
  c.onclick = e => { if (!e.target.closest('button,a') && !FC.back) DO.flip(); };
  c.onpointerdown = e => { if (!FC.back || e.pointerType === 'mouse' || e.target.closest('button,a')) return; on = true; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; x = 0; };
  c.onpointermove = e => { if (!on) return; x = e.clientX - x0; if (Math.abs(x) < 8) return; if (Math.abs(e.clientY - y0) > Math.abs(x) * 1.2 && !c.classList.contains('drag')) { on = false; return; } if (!c.classList.contains('drag')) { c.classList.add('drag'); try { c.setPointerCapture(id); } catch (err) { } } const f = x * dirX(); c.style.setProperty('--x', x + 'px'); c.style.setProperty('--r', x / 26 + 'deg'); c.style.setProperty('--sg', clamp(f / 110, 0, 1)); c.style.setProperty('--sa', clamp(-f / 110, 0, 1)); };
  c.onpointerup = c.onpointercancel = e => { if (!on) return; on = false; c.classList.remove('drag'); const f = x * dirX(); c.style.setProperty('--sg', 0); c.style.setProperty('--sa', 0); if (e.type === 'pointerup' && Math.abs(f) > 95) DO.fcg(null, f > 0 ? 2 : 0); else { c.style.setProperty('--x', '0px'); c.style.setProperty('--r', '0deg'); } };
}
addEventListener('keydown', e => { if (here().name !== 'cards' || !FC || $('#sheet').open) return; if ((e.key === ' ' || e.key === 'Enter') && !FC.back && !/BUTTON|^A$/.test(e.target.tagName)) { e.preventDefault(); DO.flip(); } else if (/^[1-4]$/.test(e.key) && FC.back) $$('.grades .btn')[e.key - 1]?.click(); });

/* ---------- matching ---------- */
let MG = null;
function matchNew() { const P = []; for (const i of wordPool(40)) if (P.length < 6 && P.every(j => !clash(i, j))) P.push(i); MG = { P, l: mix(P), r: mix(P), sel: null, ok: [], t0: 0, bad: 0, time: 0 }; }
PAGE.match = {
  focus: true, tab: () => 'practice', parent: () => 'practice',
  html() { matchNew(); return `<div class="sh"><a class="icb" href="#practice" data-do="back practice" aria-label="${esc(t('leave'))}">${ic('x')}</a><div class="shb"><h1 class="mini" tabindex="-1">${t('mode_match')}</h1></div><span class="shc-n" id="mgt">0:00</span></div><p class="sub mid">${t('matchP')}</p><div class="stage" id="mg"></div>`; },
  after() { matchShow(); }, leave() { MG = null; }
};
function matchShow() { const c = (i, s) => `<button type="button" class="card mt" data-do="mg ${s} ${i}" ${s ? (glossLang() === 'none' ? 'lang="en" dir="ltr"' : `lang="${glossLang() === 'he' ? 'he' : 'ar'}" dir="rtl"`) : 'lang="en" dir="ltr"'}>${esc(s ? wordMeaning(i) : WORDS[i][0])}</button>`; $('#mg').innerHTML = `<div class="mg"><div>${MG.l.map(i => c(i, 0)).join('')}</div><div>${MG.r.map(i => c(i, 1)).join('')}</div></div>`; }
DO.mg = (b, s, i) => {
  s = +s; i = +i; if (!MG.t0) { MG.t0 = Date.now(); const g = MG, f = () => { if (MG !== g || g.time || !$('#mgt')) return; $('#mgt').textContent = mmss((Date.now() - g.t0) / 1000); setTimeout(f, 250); }; f(); }
  if (!s) play('w' + i); if (!MG.sel || MG.sel[0] === s) { MG.sel = [s, i]; $$('.mt').forEach(x => x.classList.toggle('sel', x === b)); return; }
  const j = MG.sel[1]; MG.sel = null; if (i !== j) { MG.bad++; tick('no'); $$('.mt.sel').concat(b).forEach(x => { x.classList.remove('sel'); x.classList.add('shake'); setTimeout(() => x.classList.remove('shake'), 420); }); return; }
  MG.ok.push(i); grade(WORDS[i], 1); tick('ok'); $$('.mt.sel').concat(b).forEach(x => { x.classList.remove('sel'); x.classList.add('gone'); x.disabled = true; });
  if (MG.ok.length === 6) { MG.time = Math.max(1, Math.round((Date.now() - MG.t0) / 1000)); const best = S.set.best, rec = !best || MG.time < best; if (rec) S.set.best = MG.time; save(); const g = MG; setTimeout(() => { if (MG !== g || !$('#mg')) return; flow($('#mg'), `<div><div class="card pad endc"><h2>${t('matchTime', { t: mmss(g.time) })}</h2><p class="sub">${rec ? t('matchBest') : t('matchBestWas', { t: mmss(best) })}${g.bad ? ' ' + t('matchBad', { n: cnt('mistake', g.bad) }) : ''}</p><div class="acts start">${btn(t('newRound'), 'mgagain')}${btn(t('done'), '#practice', { cls: 's' })}</div></div><section class="sect"><h2>${t('theseWords')}</h2><div class="card pad misslist">${g.P.map(x => wordLine(x)).join('')}</div></section></div>`, 1); }, 480); }
};
DO.mgagain = () => { matchNew(); $('#mgt').textContent = '0:00'; matchShow(); };

/* ---------- writing studio ---------- */
const TOPICS = [
  ['Some people prefer to study alone, and others prefer to study in a group. Which do you prefer? Explain why.', ['You can work at your own speed', 'It is quiet and you save time', 'Friends can explain what you missed', 'A fixed meeting makes you study']],
  ['Should public transportation be free for everyone? Explain your opinion.', ['Fewer cars and cleaner air', 'It helps people with a low income', 'Somebody has to pay for the buses', 'Better service may matter more than a low price']],
  ['Describe one skill that every young person should learn before leaving school. Explain why it is important.', ['Managing money', 'Cooking or first aid', 'Speaking in front of people', 'Checking whether information is true']],
  ['Do social networks bring people closer together or push them apart? Give reasons.', ['You keep in touch with people far away', 'Shy people find it easier to write', 'People look at the phone, not at each other', 'Many contacts are not real friends']],
  ['Many university courses can now be taken online. Is this a good development? Explain your opinion.', ['You save travel time and money', 'You can watch a lecture twice', 'It is hard to stay focused at home', 'Students miss meeting each other']],
  ['Should cities close their centers to private cars? Explain your opinion.', ['Safer streets for walkers', 'Less noise and pollution', 'Shops may lose customers', 'Older people may find it hard to get around']],
  ['Is it better to work for one company for many years or to change jobs often? Give reasons.', ['Security and good friends at work', 'You become an expert', 'New jobs teach new skills', 'Changing jobs often raises your salary']],
  ['Some people say that failure teaches us more than success. Do you agree? Explain, with an example.', ['Mistakes show us what to change', 'Failure makes us patient', 'Success gives us confidence', 'Too much failure can make people give up']]
];
const PHR = [['ph_opinion', ['In my opinion,', 'I believe that', 'I am convinced that']], ['ph_reasons', ['First of all,', 'In addition,', 'Another reason is that']], ['ph_example', ['For example,', 'For instance,', 'such as']], ['ph_other', ['It is true that', 'However,', 'On the other hand,']], ['ph_ending', ['To sum up,', 'For these reasons,', 'In conclusion,']]];
const wcount = s => (s.trim().match(/[^\s]*[\p{L}\p{N}][^\s]*/gu) || []).length;
const wcText = n => t(n < 90 ? 'wcLow' : n <= 120 ? 'wcOk' : 'wcHigh', { n: cnt('word', n), m: n < 90 ? 90 - n : n - 120 });
let WT = { i: 0, on: false, left: 720 }, wtTimer = 0;
PAGE.write = {
  tab: () => 'practice', parent: () => 'practice',
  html: () => `${pageHead(t('type_WR'), t('writeP'), { back: backLink('practice', t('nav_practice')) })}<div class="wrlay"><div class="card pad"><label class="fld enpick"><span>${t('topic')}</span>${select('wrs', TOPICS.map((x, i) => [i, `${i + 1}. ${x[0].slice(0, 54)}…`]), WT.i, t('topic'))}</label>${en('', 'p', 'q wrq')}<h2 class="hh">${t('ideas')}</h2><ul class="dots en" lang="en" dir="ltr" id="wri"></ul><h2 class="hh">${t('phrases')}</h2><p class="sub">${t('phrasesP')}</p>${PHR.map(p => `<div class="phr"><span>${t(p[0])}</span><div class="en" lang="en" dir="ltr">${p[1].map(x => `<button type="button" class="chip" data-do="phr" data-t="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>`).join('')}${btn(t('seeLesson'), '#lesson-wr', { cls: 's' })}</div>
    <div class="card pad"><div class="wrh"><b id="wrc"></b><div class="acts">${`<b class="clock" id="wrt">12:00</b>`}${btn(t('startClock'), 'wrgo', { cls: 's', attrs: 'id="wrg"' })}</div></div><div class="bar goal" id="wrb"><i></i></div><label><span class="sr">${t('yourText')}</span><textarea id="wrx" class="en" lang="en" dir="ltr" rows="14" spellcheck="false" placeholder="Write between 90 and 120 words."></textarea></label><div class="acts start">${btn(t('checkText'), 'wrchk', { cls: 's' })}${btn(t('getFeedback'), 'wrai', { icon: 'chat', cls: 'ai' })}</div><div id="wrf"></div></div></div>`,
  after() { writeLoad(); clearInterval(wtTimer); WT.on = false; WT.left = 720; $('#wrs').onchange = e => { WT.i = +e.target.value; writeLoad(); }; $('#wrx').oninput = e => { S.set.draft[WT.i] = e.target.value; writeCount(); save(); }; },
  leave() { clearInterval(wtTimer); WT.on = false; }
};
function writeLoad() { const x = TOPICS[WT.i]; $('.wrq').textContent = x[0]; $('#wri').innerHTML = x[1].map(s => `<li>${esc(s)}</li>`).join(''); $('#wrx').value = (S.set.draft ||= {})[WT.i] || ''; $('#wrf').innerHTML = ''; writeCount(); }
function writeCount() { const n = wcount($('#wrx').value), b = $('#wrb'); $('#wrc').textContent = wcText(n); b.style.setProperty('--p', Math.min(100, n / 1.2) + '%'); b.classList.toggle('good', n >= 90 && n <= 120); }
DO.phr = b => { const x = $('#wrx'), s = b.dataset.t, a = x.selectionStart ?? x.value.length, pre = x.value.slice(0, a), sp = pre && !/\s$/.test(pre) ? ' ' : ''; x.value = pre + sp + s + ' ' + x.value.slice(x.selectionEnd ?? a); const p = (pre + sp + s + ' ').length; x.focus(); x.setSelectionRange(p, p); x.oninput({ target: x }); };
DO.wrgo = b => { WT.on = !WT.on; $('span', b).textContent = t(WT.on ? 'pause' : 'goOn'); clearInterval(wtTimer); if (!WT.on) return; let last = Date.now(); wtTimer = setInterval(() => { const e = $('#wrt'); if (!e) { clearInterval(wtTimer); return; } WT.left -= (Date.now() - last) / 1000; last = Date.now(); if (WT.left <= 0) { WT.left = 0; WT.on = false; clearInterval(wtTimer); $('#wrg span').textContent = t('timeUp'); $('#wrg').disabled = true; } e.textContent = mmss(WT.left); }, 250); };
const checklist = s => {
  const n = wcount(s), P = s.split(/\n+/).filter(x => x.trim()).length, C = PHR.flatMap(p => p[1]).filter(x => low(s).includes(low(x).replace(/,$/, ''))).length, small = (s.match(/[.!?]\s+[a-z]/g) || []).length, i = (s.match(/\bi\b(?!\.)/g) || []).length;
  return `<h3>${t('checkTitle')}</h3><ul class="chk">${[[n >= 90 && n <= 120, wcText(n)], [P >= 3, t('chkPars', { n: P })], [C >= 3, t('chkLinks', { n: C })], [!small, small ? t('chkCapsNo', { n: small }) : t('chkCaps')], [!i, t(i ? 'chkINo' : 'chkI')]].map(x => `<li class="${x[0] ? 'ok' : 'no'}">${ic(x[0] ? 'check' : 'info')}<span>${x[1]}</span></li>`).join('')}</ul>`;
};
DO.wrchk = () => { $('#wrf').innerHTML = checklist($('#wrx').value); };
DO.wrai = b => { const s = $('#wrx').value; if (wcount(s) < 20) { $('#wrf').innerHTML = `<p class="note">${t('writeMore')}</p>`; return; } essayHelp(TOPICS[WT.i][0], s, $('#wrf'), b); };
