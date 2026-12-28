/* Interface parts that every page uses, page navigation, and motion. */
'use strict';

/* ---------- actions: every button names what it does in data-do="name argument argument" ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
  const [f, ...args] = b.dataset.do.split(' '); if (!DO[f]) return;
  if (b.tagName === 'A' || b.type === 'submit') e.preventDefault();
  DO[f](b, ...args);
});

/* ---------- parts ---------- */
const btn = (label, act, { icon = '', cls = '', end = '', attrs = '' } = {}) => {
  const body = `${icon ? ic(icon) : ''}<span>${label}</span>${end ? ic(end) : ''}`;
  return act.startsWith('#') ? `<a class="btn ${cls}" href="${act}" ${attrs}>${body}</a>` : `<button type="button" class="btn ${cls}" data-do="${act}" ${attrs}>${body}</button>`;
};
const iconBtn = (icon, label, act, cls = '') => act.startsWith('#') ? `<a class="icb ${cls}" href="${act}" aria-label="${esc(label)}">${ic(icon)}</a>` : `<button type="button" class="icb ${cls}" data-do="${act}" aria-label="${esc(label)}">${ic(icon)}</button>`;
const ring = (p, inner = '', cls = '') => `<div class="ring ${cls}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/><circle class="v" cx="50" cy="50" r="44" pathLength="100" style="--p:${(clamp(p, 0, 1) * 100).toFixed(1)}" ${p > 0 ? '' : 'data-none'}/></svg><div>${inner}</div></div>`;
const bar = (p, label = '', cls = '') => `<div class="bar ${cls}" style="--p:${(clamp(p, 0, 1) * 100).toFixed(1)}%" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}><i></i></div>`;
/* a segmented control: options [[value, label]], the thumb slides to the chosen one */
const seg = (options, value, act, label, cls = '') => `<div class="seg ${cls}" role="group" aria-label="${esc(label)}" style="--n:${options.length};--i:${Math.max(0, options.findIndex(o => String(o[0]) === String(value)))}"><i class="thumb"></i>${options.map(([v, l]) => `<button type="button" data-do="${act} ${v}" aria-pressed="${String(v) === String(value)}">${l}</button>`).join('')}</div>`;
function segSet(b) { const s = b.closest('.seg'), B = $$('button', s); B.forEach(x => x.setAttribute('aria-pressed', x === b)); s.style.setProperty('--i', B.indexOf(b)); }
const chevron = () => ic('next', 'chevr');
/* a line in a grouped list */
const row = ({ href, act, icon, lead, title, sub = '', end = '', cls = '', attrs = '' }) => {
  const tag = href ? 'a' : act ? 'button' : 'div', at = href ? `href="${href}"` : act ? `type="button" data-do="${act}"` : '';
  return `<${tag} class="row-i ${cls}" ${at} ${attrs}>${lead || (icon ? `<span class="ricon">${ic(icon)}</span>` : '')}<span class="rtext"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${end}${href ? chevron() : ''}</${tag}>`;
};
const toggleRow = (title, sub, on, act) => `<button type="button" class="row-i sw" role="switch" data-do="${act}" aria-checked="${!!on}"><span class="rtext"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span><i class="switch"></i></button>`;
const group = (rows, title = '', note = '') => `<section class="group">${title ? `<h2 class="gh">${title}</h2>` : ''}<div class="card list">${[].concat(rows).filter(Boolean).join('')}</div>${note ? `<p class="gn">${note}</p>` : ''}</section>`;
const backLink = (to, label) => `<a class="back" href="#${to}" data-do="back ${to}">${ic('back')}<span>${label}</span></a>`;
const pageHead = (title, sub = '', { back = '', end = '' } = {}) => `<header class="ph">${back}<div class="phr"><div><h1 tabindex="-1">${title}</h1>${sub ? `<p class="lead">${sub}</p>` : ''}</div>${end}</div></header>`;
const empty = (pose, title, text, action = '') => `<div class="card pad empty">${pip(pose)}<div><h2>${title}</h2><p>${text}</p>${action}</div></div>`;
const select = (id, options, value, label) => `<label class="pick"><span class="sr">${label}</span><select id="${id}">${options.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>${ic('chev')}</label>`;

/* ---------- motion ---------- */
const EASE = 'cubic-bezier(.32,.72,0,1)';          // quick start, long soft landing
const dirX = () => rtl() ? -1 : 1;                 // forward is to the left in Arabic and Hebrew
const animate = (el, frames, ms, o = {}) => calm() || !el?.animate ? null : el.animate(frames, { duration: ms, easing: EASE, ...o });
const enter = (el, d = 0) => animate(el, { opacity: [0, 1], transform: ['translateY(14px)', 'none'] }, 480, { delay: d, fill: 'backwards' });

/* Replace the content of a box: the old content leaves as a picture of itself while the new one can already be used. */
function flow(box, html, dir = 1, after) {
  if (!box) return;
  const old = box.firstElementChild;
  if (!old || !dir || calm() || document.hidden) { box.innerHTML = html; after?.(); return; }
  const h = old.offsetHeight, w = old.offsetWidth, x = 44 * dir * dirX();
  old.remove(); box.innerHTML = html;
  const ghost = document.createElement('div'); ghost.className = 'ghost'; ghost.inert = true; ghost.setAttribute('aria-hidden', 'true'); ghost.style.cssText = `width:${w}px;height:${h}px`;
  $$('[id]', old).forEach(e => e.removeAttribute('id')); old.removeAttribute('id'); ghost.append(old); box.append(ghost);
  ghost.animate({ opacity: [1, 0], transform: ['none', `translate3d(${-x}px,0,0)`] }, { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).finished.finally(() => ghost.remove());
  box.firstElementChild.animate({ opacity: [0, 1], transform: [`translate3d(${x}px,0,0)`, 'none'] }, { duration: 460, easing: EASE });
  after?.();
}
/* Opens an explanation: everything below glides down. Where it would end behind the bar with the buttons, the page moves along with it,
   just far enough, never past its first line, and never against the person's own scrolling. */
let ownMove = 0; for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, () => { ownMove = performance.now(); }, { passive: true });
function unfold(el, bar) {
  if (!el) return; const r = el.getBoundingClientRect(), y = scrollY, d = bar ? Math.max(0, Math.min(r.bottom + 28 - bar.getBoundingClientRect().top, r.top - 120)) : 0;
  const to = top => scrollTo({ top, behavior: 'instant' }); if (calm()) { if (d) to(y + d); return; }
  const a = el.animate({ height: ['0px', el.offsetHeight + 'px'], opacity: [0, 1], overflow: ['hidden', 'hidden'] }, { duration: 380, easing: EASE }), t0 = performance.now(); if (!d) return;
  (function step() { if (ownMove > t0 || !el.isConnected) return; to(y + d * (a.effect.getComputedTiming().progress ?? 1)); if (a.playState !== 'finished') requestAnimationFrame(step); })();
}
function countUp(el, to, from = 0, ms = 1000) { if (!el) return; if (calm()) { el.textContent = num(to); return; } const t0 = performance.now(), f = now => { const p = clamp((now - t0) / ms, 0, 1); el.textContent = num(Math.round(from + (to - from) * (1 - (1 - p) ** 4))); if (p < 1 && el.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); }
const toTop = y => scrollTo({ top: Math.max(0, y || 0), behavior: calm() ? 'auto' : 'smooth' });

/* ---------- pages ----------
   PAGE.name = { html(arg), after?(arg), needs?(arg) -> data files, parent?(arg) -> page to go back to, tab?, focus?, live?,
                 has?(arg) -> is there such an entry (checked once the data is here), list?: the page to show if not } */
const parse = h => { h = h.replace(/^#/, '') || 'home'; const i = h.indexOf('-'), name = i < 0 ? h : h.slice(0, i); return PAGE[name] ? { name, arg: i < 0 ? '' : h.slice(i + 1), key: h } : { name: 'home', arg: '', key: 'home' }; };
const here = () => parse(location.hash);
const NAV = [['home', 'today'], ['learn', 'learn'], ['words', 'words'], ['practice', 'practice'], ['exams', 'exams'], ['progress', 'progress']];
const TABS = NAV.map(x => x[0]);
let shown = null, trail = [], navKind = '', routeTurn = 0; const scrolls = new Map();
history.scrollRestoration = 'manual';
function go(h, kind = '') { navKind = kind; if (location.hash.replace(/^#/, '') === h) route(); else location.hash = h; }
DO.go = (b, h) => go(h);
DO.back = (b, h) => { if (trail.length > 1 && trail[trail.length - 2] === h) history.back(); else go(h, 'pop'); };
addEventListener('hashchange', () => route());

async function route(still) {
  if (!still && $('#sheet').open) { sheetGone?.(); sheetGone = null; $('#sheet').close(); }
  const to = here(), P = PAGE[to.name], turn = ++routeTurn, need = ['words', 'words.ar', 'words.he', 'topics', 'audio', ...(P.needs?.(to.arg) || [])].filter(f => !DATA[f]);
  if (need.length) {
    const slow = setTimeout(() => document.body.classList.add('busy'), 180);
    try { await load(need); } catch (e) { if (turn === routeTurn) paint(to, { html: () => `${pageHead(t('offTitle'))}<div class="card pad empty">${pip('stand')}<div><p>${t('offText')}</p>${btn(t('tryAgain'), 'retry')}</div></div>` }, 'tab'); return; } finally { clearTimeout(slow); document.body.classList.remove('busy'); }
    if (turn !== routeTurn) return;
  }
  if (P.has && !P.has(to.arg)) {                                                // an address nobody knows; exams of a private pack may still be on their way
    if (packsDue) { document.body.classList.add('busy'); await Promise.race([packsDue, wait(5000)]); document.body.classList.remove('busy'); if (turn !== routeTurn) return; }
    if (!P.has(to.arg)) { location.replace('#' + P.list); return; }
  }
  let kind = navKind; navKind = '';
  if (!shown || still) kind = 'none';
  else if (!kind) kind = shown.key === to.key ? 'tab' : trail[trail.length - 2] === to.key ? 'pop' : TABS.includes(to.key) && TABS.includes(shown.key) ? 'tab' : TABS.includes(to.key) ? 'pop' : 'push';
  if (shown?.key !== to.key) { if (kind === 'pop' && trail[trail.length - 2] === to.key) trail.pop(); else if (TABS.includes(to.key)) trail = [to.key]; else trail.push(to.key); }
  paint(to, P, kind);
}
DO.retry = () => route();
function paint(to, P, kind) {
  const from = shown, main = $('#main'); if (from && from.key !== to.key) { scrolls.set(from.key, scrollY); PAGE[from.name].leave?.(to); }
  if (kind !== 'none' || from?.key !== to.key) stopAudio();
  const run = () => {
    document.body.dataset.page = to.name; document.body.classList.toggle('focus', !!(typeof P.focus === 'function' ? P.focus(to.arg) : P.focus));
    main.innerHTML = `<div class="page p-${to.name}">${P.html(to.arg)}</div>`; shown = to; $('#bar-title').textContent = $('h1', main)?.textContent || '';
    const tab = TABS.includes(to.name) ? to.name : P.tab?.(to.arg) || ''; $$('[data-tab]').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); placePills();
    if (kind !== 'none') scrollTo(0, kind === 'pop' ? scrolls.get(to.key) || 0 : 0);
    P.after?.(to.arg); watchTitle(); setCtx(''); wallFocus();
    if (from && kind !== 'none' && !main.contains(document.activeElement)) $('h1', main)?.focus({ preventScroll: true });      // unless the page has put the cursor into its own field
  };
  swap(run, kind);
}
/* Draw the page again without moving, for example after the account copy arrived. */
function refresh() { const h = here(); if (shown && PAGE[h.name].live && $('#sheet').open !== true) route(true); }

/* A page change. The old page is lifted out of the flow and glides away while the new one arrives, so the new one can be used at once. */
let swiped = false; addEventListener('popstate', e => { swiped = !!e.hasUAVisualTransition; });              // a swipe from the edge has moved the page already
function swap(run, kind) {
  const main = $('#main'), old = main.firstElementChild, moved = swiped; swiped = false; $('.leaving')?.remove();
  if (!old || kind === 'none' || moved || calm() || document.hidden) { run(); return; }
  const r = old.getBoundingClientRect(), g = document.createElement('div'); g.className = 'leaving'; g.inert = true; g.setAttribute('aria-hidden', 'true'); g.style.cssText = `top:${r.top}px;left:${r.left}px;width:${r.width}px`;
  $$('[id]', old).forEach(e => e.removeAttribute('id')); g.append(old); run(); main.after(g);
  const phone = innerWidth < 700, x = { push: 1, pop: -1, tab: 0 }[kind] * dirX(), far = phone ? 34 : 5, el = main.firstElementChild;
  g.animate({ opacity: [1, 0], transform: ['none', x ? `translate3d(${-x * far * .7}%,0,0)` : 'scale(.992)'] }, { duration: x ? 240 : 150, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' }).finished.finally(() => g.remove());
  el.animate({ opacity: [0, 1], transform: [x ? `translate3d(${x * far}%,0,0)` : 'translate3d(0,14px,0)', 'none'] }, { duration: phone && x ? 480 : 420, easing: EASE, fill: 'backwards' });
}
/* the small title in the bar appears once the large one has scrolled away */
let titleSeen = null;
function watchTitle() { titleSeen?.disconnect(); const h = $('#main h1'), b = document.body; b.classList.remove('scrolled'); if (!h || !window.IntersectionObserver) return; titleSeen = new IntersectionObserver(([e]) => b.classList.toggle('scrolled', !e.isIntersecting && e.boundingClientRect.top < 80), { rootMargin: '-52px 0px 0px 0px' }); titleSeen.observe(h); }

/* ---------- frame: side bar on large screens, tab bar on phones ---------- */
function drawFrame() {
  const item = ([h, k], cls = '') => `<a class="nv ${cls}" href="#${h}" data-tab="${h}">${ic(k)}<span>${t('nav_' + k)}</span></a>`;
  $('#side').innerHTML = `<a class="brand" href="#home" aria-label="Amirnet Lagoon, ${esc(t('nav_today'))}"><span class="mark">${pip('stand')}</span><b>Amirnet<br>Lagoon</b></a><div class="nvs"><i class="pill"></i>${NAV.map(x => item(x)).join('')}</div><div class="nvs low"><button type="button" class="nv ask ai" data-do="ask">${ic('chat')}<span>${t('nav_ask')}</span></button><button type="button" class="nv" data-do="langs">${ic('globe')}<span lang="${LANG}">${LANGS[LANG].name}</span></button><a class="nv" href="#options" data-tab="options">${ic('gear')}<span>${t('nav_options')}</span></a></div>`;
  $('#tabs').innerHTML = `<i class="pill"></i>${NAV.slice(0, 5).map(x => item(x)).join('')}`;
  $('#bar').innerHTML = `<a class="mark" href="#home" aria-label="Amirnet Lagoon">${pip('stand')}</a><b id="bar-title"></b><div class="bend">${iconBtn('chat', t('nav_ask'), 'ask', 'ai')}${iconBtn('progress', t('nav_progress'), '#progress')}${iconBtn('globe', t('language'), 'langs')}${iconBtn('gear', t('nav_options'), '#options')}</div>`;
  $('#skip').textContent = t('skip'); $('#side').setAttribute('aria-label', t('mainMenu')); $('#tabs').setAttribute('aria-label', t('mainMenu'));
}
function placePills() { $$('.pill').forEach(p => { const box = p.parentElement, a = $('[aria-current]', box); if (!a || !a.offsetWidth) { p.style.opacity = 0; return; } p.style.cssText = `opacity:1;transform:translate(${a.offsetLeft}px,${a.offsetTop}px);width:${a.offsetWidth}px;height:${a.offsetHeight}px`; }); }
addEventListener('resize', placePills);
DO.skip = () => { const m = $('#main h1') || $('#main'); m.focus(); m.scrollIntoView({ block: 'center' }); };

DO.langs = () => sheet(`<h2>${t('language')}</h2><div class="card list flatc">${LCODES.map(c => `<button type="button" class="row-i" data-do="lang ${c}" lang="${c}" dir="${LANGS[c].dir}" aria-pressed="${c === LANG}"><span class="rtext"><b>${LANGS[c].name}</b></span>${c === LANG ? ic('check', 'acc') : ''}</button>`).join('')}</div><p class="gn">${t('langNote')}</p>`, 'small');
DO.lang = (b, c) => { closeSheet(); if (c === LANG) return; const f = () => { setLang(c); drawFrame(); const h = here(); shown = null; paint(h, PAGE[h.name], 'none'); }; if (document.startViewTransition && !calm()) { document.documentElement.dataset.nav = 'tab'; document.startViewTransition(f).finished.finally(() => delete document.documentElement.dataset.nav); } else f(); };

/* ---------- sheets: from the bottom on phones, in the middle on larger screens ---------- */
let sheetGone = null;
function sheet(html, cls = '', onClose = null) {
  const s = $('#sheet'); if (s.open) { sheetGone?.(); s.close(); } sheetGone = onClose;
  s.className = cls; s.innerHTML = `<div class="grab" aria-hidden="true"><i></i></div>${iconBtn('x', t('close'), 'close', 'shut')}<div class="shc">${html}</div>`;
  s.showModal(); $('.shc', s).scrollTop = 0; const phone = innerWidth < 700;
  animate(s, phone ? { transform: ['translateY(100%)', 'none'] } : { opacity: [0, 1], transform: ['translateY(18px) scale(.97)', 'none'] }, phone ? 460 : 340); dragToClose(s);
}
function closeSheet() {
  const s = $('#sheet'); if (!s.open || s.dataset.out) return; const f = sheetGone; sheetGone = null; f?.();
  const done = () => { delete s.dataset.out; s.close(); s.innerHTML = ''; s.style.transform = ''; };
  const from = s.style.transform || 'none', a = innerWidth < 700 ? animate(s, { transform: [from, 'translateY(100%)'] }, 240, { easing: 'cubic-bezier(.4,0,1,1)' }) : animate(s, { opacity: [1, 0], transform: [from, 'translateY(10px) scale(.98)'] }, 160, { easing: 'ease-in' });
  if (!a) { done(); return; } s.dataset.out = 1; a.finished.then(done, done);
}
DO.close = closeSheet;
function dragToClose(s) {                                                        // pull the sheet down by its top edge
  const g = $('.grab', s); let y0 = 0, t0 = 0, y = 0, on = false;
  g.onpointerdown = e => { on = true; y0 = e.clientY; t0 = e.timeStamp; y = 0; g.setPointerCapture(e.pointerId); };
  g.onpointermove = e => { if (!on) return; y = Math.max(0, e.clientY - y0); s.style.transform = `translateY(${y}px)`; };
  g.onpointerup = g.onpointercancel = e => { if (!on) return; on = false; if (y > 110 || y / (e.timeStamp - t0 + 1) > .6) closeSheet(); else { const from = s.style.transform; s.style.transform = ''; if (y) animate(s, { transform: [from, 'none'] }, 320); } };
}
let askYes = null;
function ask(title, text, yes, fn, { no = t('cancel'), danger = false } = {}) { askYes = fn; sheet(`<h2>${title}</h2><p>${text}</p><div class="acts">${btn(no, 'close', { cls: 's' })}${btn(yes, 'yes', { cls: danger ? 'danger' : '' })}</div>`, 'small ask'); }
DO.yes = () => { const f = askYes; closeSheet(); f?.(); };
let toastTimer = 0;
function toast(text) { const e = $('#toast'); e.textContent = text; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 2600); }
const announce = s => { $('#live').textContent = s; };
