/* Interface languages. Every text lives in strings.js as key: [English, Arabic, Hebrew]. */
'use strict';
const LANGS = { en: { name: 'English', dir: 'ltr', loc: 'en-GB' }, ar: { name: 'العربية', dir: 'rtl', loc: 'ar-IL-u-nu-latn-ca-gregory' }, he: { name: 'עברית', dir: 'rtl', loc: 'he-IL-u-nu-latn-ca-gregory' } };
const LCODES = Object.keys(LANGS);
let LANG = 'en', LI = 0, PR = new Intl.PluralRules('en');
const rtl = () => LANGS[LANG].dir === 'rtl';

/* t('key', { name: value }): the text in the current language */
function t(key, vars) {
  const row = TEXT[key]; if (!row) { console.warn('missing text', key); return key; }
  const s = row[LI] ?? row[0];
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : s;
}
/* cnt('word', 5): a number with its noun in the right plural form ("5 words", "5 كلمات", "5 מילים") */
function cnt(unit, count) {
  const f = UNIT[unit][LI], form = f[PR.select(count)] ?? f.other;
  return form.replace('{n}', num(count));
}
const cntRange = (unit, a, b) => cnt(unit, b).replace(num(b), iso(`${num(a)}–${num(b)}`));     // "7–8 sections"
/* Content that exists in several languages is stored as [English, Arabic, Hebrew]; a plain string is English only. */
const inLang = v => Array.isArray(v) ? v[LI] || v[0] : v;
const isEnglish = v => !Array.isArray(v) || LI === 0 || !v[LI];
const tx = (v, tag = 'span', cls = '') => isEnglish(v) ? en(esc(inLang(v)), tag, 'txt ' + cls) : `<${tag} class="${cls}">${esc(inLang(v))}</${tag}>`;

/* Translations of English words. 'auto' follows the interface: Arabic for the English and Arabic interface, Hebrew for the Hebrew one. */
const glossLang = () => { const w = S.set.wl || 'auto'; return w === 'auto' ? (LANG === 'he' ? 'he' : 'ar') : w; };
const glossOf = (ar, he, tag = 'p', cls = '') => {
  const g = glossLang(), one = (s, l) => s ? `<${tag} class="gl ${cls}" lang="${l}" dir="rtl">${esc(s)}</${tag}>` : '';
  return g === 'none' ? '' : g === 'both' ? one(ar, 'ar') + one(he, 'he') : g === 'he' ? one(he, 'he') : one(ar, 'ar');
};

const fmtDate = (d, o = { day: 'numeric', month: 'short' }) => new Intl.DateTimeFormat(LANGS[LANG].loc, o).format(new Date(d));

function setLang(code, quiet) {
  if (!LANGS[code]) code = 'en';
  LANG = code; LI = LCODES.indexOf(code); PR = new Intl.PluralRules(code);
  const d = document.documentElement; d.lang = code; d.dir = LANGS[code].dir;
  if (!quiet) { store.set('amirnet-lang', code); S.set.lang = code; save(); }
}
/* First visit: the language of the guide page that led here (/ar/…), else the language of the device, if the app speaks it. */
const guideLang = () => { try { const u = new URL(document.referrer); return u.origin === location.origin && u.pathname.match(/\/(en|ar|he)\//)?.[1]; } catch (e) { return null; } };
const firstLang = () => store.get('amirnet-lang') || guideLang() || (navigator.languages || [navigator.language || 'en']).map(l => l.slice(0, 2).replace('iw', 'he')).find(l => LANGS[l]) || 'en';
