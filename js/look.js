/* Appearance: light and dark, wallpapers, the person's own picture, text size and motion. Every change is saved on this device at once.
   Text that stands directly on the wallpaper must stay readable, so the picture is measured first: the opacity slider ends
   where the text would drop below a contrast of 4.5 to 1. */
'use strict';
const LOOK0 = { theme: 'system', wall: 'lagoon', br: 0, blur: 0, op: 100, anim: 1, calm: 0, size: 1, t: 0 };
let LOOK = { ...LOOK0, ...store.get('amirnet-look', {}) };
const root = document.documentElement, SIZES = ['93.75%', '100%', '112.5%', '125%'];
const sysDark = matchMedia('(prefers-color-scheme: dark)');
const modeOf = () => LOOK.theme !== 'system' ? LOOK.theme : root.dataset.theme === 'dark' || root.dataset.theme === 'light' ? root.dataset.theme : sysDark.matches ? 'dark' : 'light';
const INK = { dark: { ink: [11, 27, 63], ink2: [44, 60, 98], base: [234, 244, 247] }, light: { ink: [242, 247, 255], ink2: [203, 216, 236], base: [6, 18, 38] } };   // text colours on the wallpaper, and the tone mixed into it

let live = null, wallNow = '', photoURL = '', wallTurn = 0, sample = null;
function keepLook() { LOOK.t = Date.now(); store.set('amirnet-look', LOOK); pushSoon(); }
function applyLook() {
  const m = modeOf(); root.dataset.mode = m; root.style.colorScheme = m; root.style.fontSize = SIZES[LOOK.size] || '100%';
  if (LOOK.calm) root.dataset.motion = 'off'; else delete root.dataset.motion;
  $$('meta[name=theme-color]').forEach(x => { x.content = m === 'dark' ? '#061226' : '#eaf4f7'; }); native('SystemBars', 'setStyle', { style: m === 'dark' ? 'DARK' : 'LIGHT' }); drawWall();
}
const wallFile = (w, m, small) => `img/wall/${w}-${m}${small ? '-s' : ''}.jpg`;
const fetchURL = async f => { const r = await fetch(f); if (!r.ok) throw new Error(f); return URL.createObjectURL(await r.blob()); };
const picture = src => new Promise((ok, no) => { const i = new Image(); i.alt = ''; i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; });

async function drawWall() {
  const box = $('#wall'), m = modeOf(), w = LOOK.wall, id = `${w}|${w === 'photo' ? LOOK.photo || '' : m}|${isLive(w) ? LOOK.blur : ''}`; if (!box) return;
  if (id === wallNow) { tuneWall(); return; } const turn = ++wallTurn; let el = null, url = '';
  try {
    if (w === 'photo') { const b = await vault.get('photo'); if (!b) throw new Error('no photo'); if (photoURL) URL.revokeObjectURL(photoURL); url = photoURL = URL.createObjectURL(b); }
    else if (w !== 'plain') url = await fetchURL(wallFile(w, m));
    if (url) { el = await picture(url); if (turn !== wallTurn) return; sample = pixels(el); } else sample = null;
  } catch (e) { if (turn !== wallTurn) return; el = null; sample = null; }
  if (turn !== wallTurn) return; live?.end(); live = null;
  if (el && isLive(w)) { const c = document.createElement('canvas'); try { live = new LiveWall(c, w, m === 'dark', LOOK.blur); el = c; } catch (e) { live = null; } }   // without WebGL the still picture stays
  const old = $$('.wp', box); wallNow = id; tuneWall();
  if (el) { el.className = 'wp'; box.prepend(el); if (old.length) { old.forEach(x => box.insertBefore(x, el.nextSibling)); } }
  old.forEach(x => { const a = animate(x, { opacity: [1, 0] }, 700, { easing: 'ease', fill: 'forwards' }); a ? a.finished.finally(() => x.remove()) : x.remove(); });
  if (url && url !== photoURL) setTimeout(() => URL.revokeObjectURL(url), 1500); wallFocus();
}
/* a small copy of the picture, to measure it */
function pixels(img) { try { const c = document.createElement('canvas'); c.width = 56; c.height = 42; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 56, 42); return x.getImageData(0, 0, 56, 42).data; } catch (e) { return null; } }
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, lum = (r, g, b) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
const ratio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
/* how much of the picture may show through before text in this ink becomes hard to read */
function allowed(px, br, k) {
  const L = lum(...k.ink2), n = px.length / 4, fine = o => { let bad = 0; for (let i = 0; i < px.length; i += 4) { const f = j => Math.min(255, px[i + j] * br) * o + k.base[j] * (1 - o); if (ratio(lum(f(0), f(1), f(2)), L) < 4.5) bad++; } return bad <= n * .015; };
  if (fine(1)) return 1; let lo = 0, hi = 1; for (let i = 0; i < 7; i++) { const x = (lo + hi) / 2; if (fine(x)) lo = x; else hi = x; } return lo;
}
function tuneWall() {
  const m = modeOf(), br = 1 + LOOK.br / 100, own = m === 'dark' ? 'light' : 'dark'; let ink = own, max = 1, other = false;
  if (sample) { max = allowed(sample, br, INK[own]); if (LOOK.wall === 'photo' && max < .8) { const x = own === 'dark' ? 'light' : 'dark', y = allowed(sample, br, INK[x]); if (y > max + .15) { ink = x; max = y; other = true; } } }
  root.dataset.ink = ink; root.toggleAttribute('data-other', other); const box = $('#wall'), s = box.style, op = LOOK.op / 100 * max;
  s.setProperty('--veil', `rgb(${INK[ink].base})`); s.setProperty('--vo', (1 - op).toFixed(3)); s.setProperty('--vf', (1 - op * .72).toFixed(3)); const px = isLive(LOOK.wall) && live ? 0 : LOOK.blur; s.setProperty('--wblur', px + 'px'); s.setProperty('--wf', [br !== 1 && `brightness(${br})`, px && `blur(${px}px)`].filter(Boolean).join(' ') || 'none');       // no filter at all when nothing is changed: less work for the phone
}
/* the scene moves only when nobody is studying */
function wallFocus() { if (!live) return; if (LOOK.anim && !calm() && !document.hidden && !document.body.classList.contains('focus')) live.run(); else live.stop(); }
document.addEventListener('visibilitychange', wallFocus);
let sizeTimer = 0; addEventListener('resize', () => { clearTimeout(sizeTimer); sizeTimer = setTimeout(() => live?.size(), 160); });
sysDark.addEventListener?.('change', applyLook); matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', wallFocus);
const checkMode = () => { if (root.dataset.mode && root.dataset.mode !== modeOf()) { applyLook(); refreshLook(); } };   // the system can change while the page is busy or hidden, and then nobody tells us
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkMode(); });
new MutationObserver(checkMode).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
const refreshLook = () => { if (here().name === 'options') $('#gal')?.replaceWith(gallery()); };

/* the person's own picture: made smaller, then kept on this device only */
async function takePhoto(file) {
  if (!file || !/^image\//.test(file.type) && !/\.(jpe?g|png|webp|heic|gif)$/i.test(file.name)) throw new Error('type');
  const url = URL.createObjectURL(file);
  try {
    const i = await picture(url), k = Math.min(1, 2400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .86)); if (!b) throw new Error('canvas'); if (!await vault.set('photo', b)) throw new Error('store');
  } finally { URL.revokeObjectURL(url); }
}

/* a copy of the choices travels with the account; a device where the person chose something keeps its own */
const prefs = () => ({ look: { ...LOOK, photo: undefined }, lang: store.get('amirnet-lang') || '' });
function takePrefs(p) {
  if (!p) return; const l = p.look;
  if (l?.t && !LOOK.t && ['system', 'light', 'dark'].includes(l.theme)) { LOOK = { ...LOOK0, ...l, wall: l.wall === 'photo' || ![...WALLS.still, ...WALLS.live].includes(l.wall) ? 'lagoon' : l.wall }; store.set('amirnet-look', LOOK); applyLook(); }
  if (LANGS[p.lang] && !store.get('amirnet-lang') && p.lang !== LANG) { store.set('amirnet-lang', p.lang); setLang(p.lang, true); drawFrame(); route(true); }
}
