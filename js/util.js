/* Small helpers shared by the whole app. No dependencies. */
'use strict';
const DO = {}, PAGE = {};                          // actions of buttons, and pages: filled by the files that follow
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* numbers, dates, chance */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sum = a => a.reduce((x, y) => x + y, 0);
const rnd = n => Math.floor(Math.random() * n);
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => mix(a).slice(0, n);
const uniq = a => [...new Set(a)];
const pad2 = n => String(n).padStart(2, '0');
const day = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const dayNo = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5);
const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${pad2(s % 60)}`; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const num = n => Number(n).toLocaleString('en');

/* The person's choice in the app wins; otherwise the setting of the device decides. */
const calm = () => document.documentElement.dataset.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/* English study material keeps its direction inside an Arabic or Hebrew page. */
const en = (html, tag = 'span', cls = '') => `<${tag} class="en ${cls}" lang="en" dir="ltr">${html}</${tag}>`;
const iso = s => `\u2066${s}\u2069`, frac = (a, b) => iso(`${a} / ${b}`);     // the same for plain text, such as labels and "3 / 10"
const isAr = s => /[\u0600-\u06ff]/.test(s), isHe = s => /[\u0590-\u05ff]/.test(s);

/* Exercise sentences: *clue* marks a word that decides the answer, ____ is the gap. */
const plain = s => String(s).replace(/\*/g, '');
const marks = s => esc(s).replace(/\*([^*]+)\*/g, '<mark>$1</mark>');
const GAP = /_{4,5}/;
const blank = () => `<span class="gap" role="img" aria-label="${esc(t('blank'))}"></span>`;
const gap = (s, show) => (show ? marks(s) : esc(plain(s))).replace(GAP, blank());
const fill = (s, w) => marks(s).replace(GAP, `<b class="fill">${esc(w)}</b>`);

/* Mark whole phrases in a text, for the evidence behind an answer. */
function highlight(s, phrases) {
  s = plain(s);
  const hits = phrases.map(p => [s.indexOf(p), p.length]).filter(h => h[0] >= 0).sort((a, b) => a[0] - b[0]);
  let out = '', at = 0;
  for (const [i, l] of hits) { if (i < at) continue; out += esc(s.slice(at, i)) + '<mark>' + esc(s.slice(i, i + l)) + '</mark>'; at = i + l; }
  return (out + esc(s.slice(at))).replace(GAP, blank());
}

/* Search ignores case, accents, Arabic vowel signs and spelling variants, and Hebrew points. */
const flat = s => String(s).toLowerCase().normalize('NFD').replace(/[\u064b-\u0652\u0670\u0640\u0300-\u036f\u0591-\u05c7*]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const low = s => s.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');

/* Browser storage can be blocked. The app then still works for this visit. */
const store = {
  get(k, d = null) { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};

/* Larger things (a wallpaper photo, an added exam pack) live in IndexedDB on this device only. */
const vault = {
  open: () => new Promise((ok, no) => { try { const r = indexedDB.open('amirnet', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } }),
  async run(mode, fn) { const db = await vault.open(); try { return await new Promise((ok, no) => { const tx = db.transaction('files', mode), q = fn(tx.objectStore('files')); tx.oncomplete = () => ok(q?.result); tx.onerror = tx.onabort = () => no(tx.error); }); } finally { db.close(); } },
  get: k => vault.run('readonly', s => s.get(k)).catch(() => undefined),
  set: (k, v) => vault.run('readwrite', s => s.put(v, k)).then(() => true, () => false),
  del: k => vault.run('readwrite', s => s.delete(k)).then(() => true, () => false)
};
