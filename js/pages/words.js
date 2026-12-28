/* Words: a searchable list, one word in detail, and a hands-free listening mode. */
'use strict';
const WPAGE = 40;
let WF = { q: '', t: '', l: '', s: '', src: '', n: WPAGE, open: -1 };
const LEVELS = [1, 2, 3], STATES = ['new', 'learning', 'known', 'saved'], SOURCES = [1, 2, 4];

function wordList() {
  const q = flat(WF.q.trim()), out = [], script = isAr(q) || isHe(q);
  WORDS.forEach((w, i) => {
    if (WF.t !== '' && w[WC.topic] !== +WF.t || WF.l !== '' && w[WC.level] !== +WF.l || WF.src !== '' && !(w[WC.src] & +WF.src)) return;
    if (WF.s === 'saved' ? !saved(w) : WF.s && status(w) !== WF.s) return;
    if (!q) { out.push([0, i]); return; }
    const e = w[0].toLowerCase(), g = script ? flat(arOf(i) + ' ، ' + heOf(i)) : '';
    const rank = script ? (g.split(/[،,؛;]\s*/).includes(q) ? 0 : g.includes(q) ? 1 : 9) : e === q ? 0 : e.startsWith(q) ? 1 : e.includes(q) ? 2 : (' ' + w[WC.syn] + ' ' + w[WC.def]).toLowerCase().includes(' ' + q) ? 3 : 9;
    if (rank < 9) out.push([rank, i]);
  });
  return (q ? out.sort((a, b) => a[0] - b[0] || a[1] - b[1]) : out).map(x => x[1]);
}
const stateDot = w => { const s = status(w); return `<span class="st ${s}">${t('st_' + s)}</span>`; };
const wordRow = i => `<li class="wr ${WF.open === i ? 'sel' : ''}" id="wr${i}">${wordSound(i)}<button type="button" class="wrb" data-do="word ${i}">${en(esc(WORDS[i][0]), 'b')}<span class="wrg">${glossLang() === 'none' ? en(esc(WORDS[i][WC.def])) : wordGloss(i, 'span')}</span></button>${status(WORDS[i]) === 'new' ? '' : stateDot(WORDS[i])}${starBtn(i)}</li>`;
function wordCardHTML(i) {
  const w = WORDS[i], k = kw(w), st = status(w), left = k ? k[1] - dayNo() : 0;
  return `<article class="wcard"><div class="wq">${wordSound(i, 'big')}<div>${en(esc(w[0]), 'h2', 'bigw')}<p class="sub">${ipa(i)} ${posName(w[WC.pos])}</p></div>${starBtn(i)}</div>
    ${wordGloss(i, 'p', 'biggl')}${en(esc(w[WC.def]), 'p', 'def')}${w[WC.full] ? en(esc(w[WC.full]), 'p', 'sub full') : ''}
    <div class="exs">${[0, 1, 2].filter(j => exampleOf(i, j)).map(j => exampleRow(i, j)).join('')}</div>
    ${w[WC.syn] ? `<p class="syn"><span class="sub">${t('similar')}</span> ${en(esc(w[WC.syn]))}</p>` : ''}
    <p class="tags"><span class="chip">${esc(topicName(w[WC.topic]))}</span><span class="chip">${t('level_' + w[WC.level])}</span></p>
    <div class="acts start">${btn(t(st === 'known' ? 'known' : 'iKnow'), 'know ' + i, { cls: st === 'known' ? 'on s' : 's', icon: st === 'known' ? 'check' : '', attrs: `aria-pressed="${st === 'known'}"` })}${btn(t('slowly'), `play w${i} .7`, { cls: 's' })}${btn(t('nav_ask'), 'askword ' + i, { icon: 'chat', cls: 's ai' })}</div>
    ${k ? `<p class="sub sched">${left <= 0 ? t('dueNow') : t('dueIn', { n: cnt('inday', left) })}</p>` : ''}</article>`;
}
function drawWords(keep) {
  const L = wordList(), more = L.length > WF.n, wide = innerWidth >= 1100; $('#wcount').textContent = cnt('word', L.length);
  if (!L.length) { $('#wlist').innerHTML = `<li class="nores"><b>${t('noWordsT')}</b><p class="sub">${t(WF.s === 'saved' ? 'noWordsSaved' : WF.s === 'known' ? 'noWordsKnown' : WF.s === 'learning' ? 'noWordsLearning' : 'noWordsP')}</p>${btn(t('showAll'), 'wclear', { cls: 's' })}</li>`; $('#wmore').innerHTML = ''; }
  else { $('#wlist').innerHTML = L.slice(0, WF.n).map(wordRow).join(''); $('#wmore').innerHTML = more ? btn(t('showMore', { n: num(L.length - WF.n) }), 'wmore', { cls: 's' }) : ''; }
  if (wide) { if (!L.includes(WF.open) && !keep) WF.open = L[0] ?? -1; drawWordCard(); }
  uniq(L.slice(0, WF.n).map(i => i / DATA.audio.wn | 0)).slice(0, 3).forEach(p => warm('w' + p * DATA.audio.wn));
}
function drawWordCard() { const b = $('#wside'); if (!b) return; b.innerHTML = WF.open >= 0 ? wordCardHTML(WF.open) : ''; $$('.wr.sel').forEach(x => x.classList.remove('sel')); $('#wr' + WF.open)?.classList.add('sel'); }

PAGE.words = {
  needs: () => [], parent: () => 'words', tab: () => 'words',
  html(arg) {
    if (arg === 'listen') return listenHTML();
    if (/^t\d+$/.test(arg)) WF = { q: '', t: arg.slice(1), l: '', s: '', src: '', n: WPAGE, open: -1 };
    const K = { new: 0, learning: 0, known: 0 }; WORDS.forEach(w => K[status(w)]++);
    return `${pageHead(t('nav_words'), t('wordsP', { n: cnt('word', WORDS.length), a: num(K.known), b: num(K.learning) }), { end: `<div class="acts">${btn(t('mode_cards'), '#cards', { icon: 'cards' })}${btn(t('listenMode'), '#words-listen', { icon: 'ear', cls: 's' })}</div>` })}
      <div class="tools sticky"><label class="find">${ic('search')}<span class="sr">${t('search')}</span><input id="wfind" type="search" placeholder="${esc(t('searchWords'))}" value="${esc(WF.q)}" dir="auto" enterkeyhint="search"></label>
      <div class="pills">${select('f-t', [['', t('allTopics')], ...DATA.topics.map((x, i) => [i, inLang(x)])], WF.t, t('topic'))}${select('f-l', [['', t('allLevels')], ...LEVELS.map(l => [l, t('level_' + l)])], WF.l, t('level'))}${select('f-s', [['', t('allStates')], ...STATES.map(s => [s, t('st_' + s)])], WF.s, t('state'))}${select('f-src', [['', t('allSources')], ...SOURCES.map(s => [s, t('src_' + s)])], WF.src, t('source'))}</div></div>
      <div class="wlay"><div><p class="sub wcount" id="wcount" aria-live="polite"></p><ul class="card wlist" id="wlist"></ul><div class="between mid" id="wmore"></div></div><aside class="card pad wside" id="wside"></aside></div>`;
  },
  after(arg) {
    if (arg === 'listen') { listenShow(); return; }
    drawWords(); let timer; $('#wfind').oninput = e => { clearTimeout(timer); timer = setTimeout(() => { WF.q = e.target.value; WF.n = WPAGE; drawWords(); }, 130); };
    for (const k of ['t', 'l', 's', 'src']) $('#f-' + k).onchange = e => { WF[k] = e.target.value; WF.n = WPAGE; drawWords(); e.target.closest('.pick').classList.toggle('on', !!e.target.value); };
    for (const k of ['t', 'l', 's', 'src']) $('#f-' + k).closest('.pick').classList.toggle('on', WF[k] !== '');
  },
  leave() { LM && (LM.run = 0); }
};
DO.word = (b, i) => { i = +i; if (innerWidth >= 1100 && $('#wside')) { WF.open = i; drawWordCard(); enter($('#wside .wcard')); } else sheet(wordCardHTML(i), 'word'); if (S.set.voice) play('w' + i, { btn: $(innerWidth >= 1100 && $('#wside') ? '#wside .spk' : '#sheet .spk') }); };
DO.wmore = () => { const y = scrollY; WF.n += WPAGE; drawWords(true); scrollTo(0, y); };
DO.wclear = () => { WF = { q: '', t: '', l: '', s: '', src: '', n: WPAGE, open: -1 }; route(true); };
DO.know = (b, i) => { const on = status(WORDS[i]) !== 'known'; setKnown(WORDS[i], on); const card = b.closest('.wcard'); if (card) card.outerHTML = wordCardHTML(+i); const r = $('#wr' + i); if (r) r.outerHTML = wordRow(+i); announce(t(on ? 'st_known' : 'st_learning')); };
DO.askword = (b, i) => { closeSheet(); setCtx(contextOf({ k: 'w', w: +i })); tutor(t('askWord', { w: WORDS[i][0] })); };
/* a star in the list and in the card stay the same */
const starDo = DO.star; DO.star = (b, i) => { starDo(b, i); $$(`[data-do="star ${i}"]`).forEach(x => { if (x !== b) { x.classList.toggle('on', saved(WORDS[i])); x.setAttribute('aria-pressed', saved(WORDS[i])); } }); };

/* ---------- listening mode: word, pause, word, example, next ---------- */
let LM = null;
const listenHTML = () => {
  const L = wordList(), key = L.length + '-' + L[0]; if (!LM || LM.key !== key) LM = { key, L: L.length ? L : WORDS.map((_, i) => i), i: 0, run: 0, twice: 1, ex: 1 }; LM.run = 0;
  return `${pageHead(t('listenMode'), t('listenP', { n: cnt('word', LM.L.length) }), { back: backLink('words', t('nav_words')) })}<div class="card pad listen"><div id="lmw"></div><div class="lmb"><button type="button" class="icb" data-do="lmgo -1" aria-label="${esc(t('prevWord'))}">${ic('back')}</button><button type="button" class="spk big xl" id="lmp" data-do="lmrun" aria-label="${esc(t('playPause'))}">${ic('play')}</button><button type="button" class="icb" data-do="lmgo 1" aria-label="${esc(t('nextWord'))}">${ic('next')}</button></div><div class="card list flatc">${toggleRow(t('sayTwice'), '', LM.twice, 'lmo twice')}${toggleRow(t('readExample'), '', LM.ex, 'lmo ex')}</div></div>`;
};
function listenShow() {
  const i = LM.L[LM.i], w = WORDS[i]; $('#lmw').innerHTML = `<p class="sub">${frac(LM.i + 1, num(LM.L.length))}</p>${en(esc(w[0]), 'p', 'bigw')}<p class="sub">${ipa(i)} ${posName(w[WC.pos])}</p>${wordGloss(i, 'p', 'biggl')}${en(esc(w[WC.def]), 'p')}${en(exampleHTML(i, 0), 'p', 'read')}`;
  try { if (navigator.mediaSession) navigator.mediaSession.metadata = new MediaMetadata({ title: w[0], artist: wordMeaning(i), album: 'Amirnet Lagoon' }); } catch (e) { }
}
async function listenLoop() {
  const me = LM.run = Date.now(), live = () => LM.run === me && here().arg === 'listen'; $('#lmp').innerHTML = ic('pause');
  try { navigator.mediaSession?.setActionHandler('nexttrack', () => DO.lmgo(null, 1)); navigator.mediaSession?.setActionHandler('previoustrack', () => DO.lmgo(null, -1)); navigator.mediaSession?.setActionHandler('pause', () => DO.lmrun()); navigator.mediaSession?.setActionHandler('play', () => DO.lmrun()); } catch (e) { }
  while (live()) {
    listenShow(); const i = LM.L[LM.i]; warm('a' + i); if (LM.i + 1 < LM.L.length) warm('w' + LM.L[LM.i + 1]);
    for (let k = 0; k <= LM.twice && live(); k++) { await play('w' + i); if (live()) await wait(850); }
    if (LM.ex && live()) { await play('a' + i); if (live()) await wait(1100); }
    if (!live()) return; if (LM.i === LM.L.length - 1) break; LM.i++;
  }
  LM.run = 0; const p = $('#lmp'); if (p) p.innerHTML = ic('play');
}
const listenStop = () => { LM.run = 0; stopAudio(); const p = $('#lmp'); if (p) p.innerHTML = ic('play'); };
DO.lmrun = () => LM.run ? listenStop() : listenLoop();
DO.lmgo = (b, d) => { const on = LM.run; listenStop(); LM.i = clamp(LM.i + +d, 0, LM.L.length - 1); listenShow(); if (on) listenLoop(); };
DO.lmo = (b, k) => { LM[k] = LM[k] ? 0 : 1; b.setAttribute('aria-checked', !!LM[k]); };
