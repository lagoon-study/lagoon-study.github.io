/* How a question looks: the text, the recording, the four answers, and the explanation afterwards. Used by practice, lessons, exams and reviews. */
'use strict';
const typeName = k => t('type_' + k), taskOf = it => t('task_' + it.k);
const TICON = { sc: 'gap', rs: 'same', rc: 'read', lc: 'ear', tc: 'sound', gc: 'gram', wf: 'type', WR: 'pen' };

/* four answers. sel: chosen, a: the right one (only once it may be shown), x: crossed out, g: what each word means */
function answers(o, { sel = -1, a = -1, x = [], act = 'pick', off = false, g = null, own = false } = {}) {
  const shown = a >= 0, english = !own && !o.some(s => isAr(s) || isHe(s));                        // English answers read from left to right in every language, as in the exam
  return `<div class="opts" ${english ? 'dir="ltr"' : ''} role="group" aria-label="${esc(t('answers'))}">${o.map((s, j) => {
    const c = shown ? (j === a ? 'yes' : j === sel ? 'no' : 'dim') : x.includes(j) ? 'out' : j === sel ? 'sel' : '', ar = isAr(s), he = isHe(s), l = ar ? 'lang="ar" dir="rtl"' : he ? 'lang="he" dir="rtl"' : own ? '' : 'lang="en" dir="ltr"';
    const state = shown && j === a ? `<span class="sr">${t('rightAnswer')}</span>` : shown && j === sel ? `<span class="sr">${t('yourAnswer')}</span>` : '';
    return `<button type="button" class="opt ${c}" data-do="${act} ${j}" ${off || shown || x.includes(j) ? 'disabled' : ''} aria-pressed="${j === sel}"><span class="on">${shown && j === a ? ic('check') : shown && j === sel ? ic('x') : j + 1}</span><span class="ot" ${l}>${esc(plain(s))}</span>${state}${g && shown ? optionGloss(g[j]) : ''}</button>`;
  }).join('')}</div>`;
}
/* g: [Arabic, English definition, Hebrew, base form] */
const optionGloss = g => !g ? '' : `<span class="og">${g[3] ? en(esc(g[3]), 'i') : ''}${glossLang() === 'none' ? en(esc(g[1]), 'span', 'def') : glossOf(g[0], g[2], 'span')}</span>`;

/* texts */
const passage = (it, hits = []) => it.lines ? linedText(it, hits) : `<article class="text"><h2 class="en" lang="en" dir="ltr">${esc(it.t)}</h2>${it.p.map(p => en(highlight(p, hits), 'p', 'read')).join('')}</article>`;
/* Texts whose questions mention line numbers keep the printed lines; the number stands before every line. */
function linedText(it, hits = []) {
  const m = /\blines?\s+(\d+)(?:\s*[-–]\s*(\d+))?/i.exec(it.s || ''), from = m ? +m[1] : 0, to = m ? +(m[2] || m[1]) : 0; let no = 0;
  return `<article class="text lined" lang="en" dir="ltr">${it.lines.map(p => `<p class="read">${p.map(l => { no++; return `<span class="ln ${no >= from && no <= to ? 'hit' : ''}" data-n="${no}">${highlight(l, hits)} </span>`; }).join('')}</p>`).join('')}</article>`;
}
const clipBox = (id, title, note = t('clipHint')) => `<div class="clip">${playButton(id, t('hearRecording'), 'big')}<div><b>${en(esc(title))}</b><p class="sub">${note}</p></div></div>`;
const speaker = c => c === 'F' ? t('woman') : t('man');
const transcript = (lines, open) => `<details class="scr" ${open ? 'open' : ''}><summary>${t('transcript')}</summary>${lines.map(x => `<p>${lines.length > 1 ? `<b>${speaker(x[0])}</b> ` : ''}${en(esc(x[1]))}</p>`).join('')}</details>`;

/* The question itself. show = the answer may be seen. */
function stem(it, show, ask = true) {
  const q = (html, cls = '') => en(html, 'p', 'q ' + cls), line = s => `<p class="ask">${s}</p>`;
  if (it.k === 'w') {
    const w = WORDS[it.w];
    return {
      mean: () => `${line(t('ask_mean'))}<div class="wq">${wordSound(it.w, 'big')}${en(esc(w[0]), 'b', 'bigw')}</div>`,
      arab: () => `${line(t('ask_arab'))}${wordGloss(it.w, 'p', 'biggl')}${en(esc(w[WC.def]), 'p', 'sub')}`,
      hear: () => `${line(t('ask_hear'))}<div class="wq mid">${playButton('w' + it.w, t('hearTheWord'), 'big xl')}</div>`,
      gap: () => `${line(t('ask_gap'))}${q(show ? exampleHTML(it.w, it.from) : gap(it.s))}${wordGloss(it.w, 'p', 'sub')}`,
      spell: () => `${line(t('ask_spell'))}<div class="wq">${playButton('w' + it.w, t('hearTheWord'), 'big xl')}<div>${wordGloss(it.w)}${en(esc(w[WC.def]), 'p', 'sub')}</div></div>`
    }[it.m]();
  }
  if (it.k === 'st') return `${line(esc(it.ask))}${it.big ? en(esc(it.s), 'p', 'bigw') : q(show && GAP.test(it.s) ? fill(it.s, rightOf(it)) : gap(it.s))}${it.sub ? `<p class="sub">${esc(it.sub)}</p>` : ''}`;
  const head = ask ? line(taskOf(it)) : '', flag = it.fl ? `<p class="flagged">${ic('flag')}${t('underReview')}</p>` : '';
  if (it.k === 'tc') return `${head}${flag}${clipBox(it.clip, it.c)}${show ? `<p class="scr">${en(`${esc(it.s)} <b class="fill">${esc(it.o[it.a])}</b>`)}</p>` : ''}`;
  return `${head}${flag}${it.k === 'lc' ? clipBox(it.clip, it.c) : ''}${q(show && GAP.test(it.s) ? fill(it.s, rightOf(it)) : gap(it.s, show))}${it.k === 'wf' ? `<p class="base">${t('baseWord')} ${en(esc(it.base), 'b')}</p>` : ''}${it.k === 'lc' && show ? transcript(it.l) : ''}`;
}
const typeBox = (v = '', off = false, id = 'qtxt') => `<form class="tform" id="qform"><label><span class="sr">${t('yourAnswer')}</span><input id="${id}" class="en" lang="en" dir="ltr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${esc(t('typeHere'))}" value="${esc(v)}" ${off ? 'disabled' : ''}></label></form>`;

/* why the answer is right */
function explain(it) {
  const own = it.g && LI && it.g[it.a]?.[LI === 1 ? 0 : 2] && !Array.isArray(it.e) ? `<p>${t('meansLine', { w: en(esc(it.o[it.a]), 'b'), m: `<b>${esc(it.g[it.a][LI === 1 ? 0 : 2])}</b>` })}</p>` : '';
  return own + (it.e ? tx(it.e, 'p') : '');
}
const capitalNote = (it, v) => it.ans && /^\W*_{4}/.test(it.s || '') && v && v[0] !== v[0].toUpperCase() ? `<p>${t('capitalNote')}</p>` : '';
const evidence = it => it.ev ? `<p class="ev">${t('inText')} ${en('“' + esc(it.ev) + '”')}</p>` : '';

/* one word with everything needed to remember it */
const starBtn = i => `<button type="button" class="icb star ${saved(WORDS[i]) ? 'on' : ''}" data-do="star ${i}" aria-pressed="${saved(WORDS[i])}" aria-label="${esc(t('saveWord', { w: iso(WORDS[i][0]) }))}">${ic('star')}</button>`;
const ipa = i => en(`/${esc(WORDS[i][WC.ipa])}/`, 'span', 'ipa');
const posName = p => t('pos_' + p.replace(/\W/g, ''));
const wordLine = (i, j = 0) => `<div class="wl"><div class="wlh">${wordSound(i)}<div>${en(esc(WORDS[i][0]), 'b', 'wlw')} ${ipa(i)}</div>${starBtn(i)}</div>${wordGloss(i, 'p', 'wlg')}${en(esc(WORDS[i][WC.def]), 'p')}${exampleRow(i, j)}</div>`;
const exampleRow = (i, j) => `<div class="exm">${exampleSound(i, j)}${en(exampleHTML(i, j), 'p')}</div>`;
DO.star = (b, i) => { const on = toggleStar(WORDS[i]); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };

/* what the study assistant may know about the question on the screen */
function contextOf(it, sel = -1, txt = '') {
  if (it.k === 'w') { const w = WORDS[it.w]; return `Vocabulary question about the word "${w[0]}" (${w[WC.pos]}): ${w[WC.def]}. Arabic: ${arOf(it.w)}. Hebrew: ${heOf(it.w)}.`; }
  const e = Array.isArray(it.e) ? it.e[0] : it.e || '';
  return `${it.k === 'st' ? 'Study' : TEXT['type_' + it.k][0]} question. ${it.p ? 'Text: ' + it.p.join(' ') + ' ' : it.lines ? 'Text: ' + it.lines.flat().join(' ') + ' ' : ''}${it.l ? 'Recording: ' + it.l.map(x => x[1]).join(' ') + ' ' : ''}Question: "${plain(it.s)}" ${it.o ? 'Options: ' + it.o.map(plain).join(' / ') + '. ' : it.base ? `Base word: ${it.base}. ` : ''}Correct answer: ${plain(rightOf(it))}. ${sel >= 0 && it.o ? 'The student chose: ' + plain(it.o[sel]) + '. ' : txt ? 'The student typed: ' + txt + '. ' : ''}Explanation in the book: ${e}`;
}
