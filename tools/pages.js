#!/usr/bin/env node
/* Writes the public pages that search engines and people can read without JavaScript:
     en/ ar/ he/ (home, five guides, sixteen word lists), 404.html, robots.txt, sitemap.xml, and the part of index.html between <!-- seo --> and <!-- /seo -->.
   Run it after a change to pages-text.js, words, lessons or library, then stamp.py:   node tools/pages.js && python3 tools/stamp.py
   A new address (own domain, Cloudflare Pages): change SITE below, run it again. Nothing else in the site contains the address. */
'use strict';
const SITE = 'https://lagoon-study.github.io/';
const VERIFY = '';                                   // optional: the content="..." code of Google's "HTML tag" verification

const fs = require('fs'), path = require('path'), vm = require('vm');
const T = path.join(__dirname, '..'), W = fs.existsSync(path.join(T, 'www')) ? path.join(T, 'www') : T;
const read = f => fs.readFileSync(path.join(W, f), 'utf8'), json = f => JSON.parse(read('data/' + f + '.json'));
const { UPDATED, UI, HOME, PREP, VOC, SC, RS, RC, LISTS, LIST, APP } = require('./pages-text.js');
const box = vm.createContext({ console }); vm.runInContext(read('js/strings.js') + read('js/pip.js') + ';this.TEXT = TEXT; this.pip = pip;', box);
const { TEXT, pip } = box, LESSON = Object.fromEntries(json('lessons').map(l => [l.id, l.steps])), LIB = json('library'), WORDS = json('words'), GL = { ar: json('words.ar'), he: json('words.he') }, TOPICS = json('topics');
const CODES = ['en', 'ar', 'he'], NAMES = ['English', 'العربية', 'עברית'], LOCALE = ['en_US', 'ar_IL', 'he_IL'], GUIDES = [PREP, VOC, SC, RS, RC];
if (LISTS.length !== TOPICS.length) throw new Error('one text for each word topic is needed');

/* ---------- small helpers; L is the language number: 0 English, 1 Arabic, 2 Hebrew ---------- */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const mk = s => esc(s).replace(/\*([^*]+)\*/g, '<mark>$1</mark>').replace(/____/g, '<span class="gap" role="img" aria-label="blank"></span>');
const eng = (s, tag = 'span', cls = '') => `<${tag} lang="en" dir="ltr"${cls ? ` class="${cls}"` : ''}>${mk(s)}</${tag}>`;
const other = (s, code) => `<span lang="${code}" dir="rtl">${esc(s)}</span>`;
const tri = v => Array.isArray(v) && v.length === 3;
const tx = (v, L) => tri(v) ? mk(v[L]) : L ? eng(v) : mk(v);                                              // a text, or an English example
const mean = (m, L) => L ? esc(m[L]) : m[0] ? esc(m[0]) : `${other(m[1], 'ar')}<br>${other(m[2], 'he')}`;   // on English pages both translations stand in for a missing definition
const nWords = (n, L) => L === 1 && n % 100 >= 3 && n % 100 <= 10 ? 'كلمات' : UI.words[L];
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const date = L => new Intl.DateTimeFormat(['en-GB', 'ar-IL-u-nu-latn-ca-gregory', 'he-IL'][L], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(UPDATED));
const table = (head, rows, cls = '') => `<div class="scroll" tabindex="0" role="region" aria-label="@"><table class="${cls}"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const lessonTable = (step, L) => { const [h, ...r] = step.b.find(b => b.k === 'table').r; return table(h.map(c => tx(c, L)), r.map(x => x.map(c => tx(c, L)))); };
const lessonList = (step, L) => `<ul class="ticks">${step.b.find(b => b.k === 'list').i.map(r => `<li>${r.length > 1 ? `<b>${tx(r[0], L)}</b>: ${tx(r[1], L)}` : tx(r[0], L)}</li>`).join('')}</ul>`;
const steps = (S, L) => `<ol class="steps">${S.map(([h, p]) => `<li><h3>${esc(h[L])}</h3><p>${esc(p[L])}</p></li>`).join('')}</ol>`;
const say = (s, L) => { const x = s.s[L], i = x.search(/[:.]\s/); return x.slice(0, i).length < 60 && /^(Step|الخطوة|צעד)/.test(x) ? `<li><p>${mk(x.slice(i + 1).trim())}</p></li>` : `<li><p>${mk(x)}</p></li>`; };
const sect = (h, body, id = '') => `<section class="card"${id ? ` id="${id}"` : ''}><h2>${esc(h)}</h2>${body}</section>`;

/* a question: the sentence, four answers, and the explanation behind a button that works without JavaScript */
function question(q, L, open) {
  const a = q.a ?? q.c, why = q.d ? q.d.map(d => `<li>${mk(d.s[L])}</li>`).join('') : '';
  return `<article class="q">${eng(q.s, 'p', 'qs')}<ol class="opts" type="A" lang="en" dir="ltr">${q.o.map(o => `<li>${mk(o)}</li>`).join('')}</ol><details${open ? ' open' : ''}><summary>${esc(UI.answer[L])}</summary><p><b>${esc(UI.right[L])}:</b> ${eng(`${'ABCD'[a]}. ${q.o[a]}`, 'span', 'ans')}</p>${why ? `<ol class="why">${why}</ol>` : `<p>${mk(q.e[L])}</p>`}</details></article>`;
}
const tries = (id, from = 0) => LESSON[id].filter(s => s.k === 'try').slice(from), demos = id => LESSON[id].filter(s => s.k === 'demo');

/* ---------- the pages: { path, title, desc, h1, lead, body, crumbs } ---------- */
const up = p => '../'.repeat(p.split('/').length);                          // from en/ or en/vocabulary/ back to the root
const linkCard = (href, h, p) => `<li><a class="tile" href="${href}"><b>${h}</b><span>${p}</span></a></li>`;
const guideCards = (L, root, skip) => `<ul class="tiles">${GUIDES.filter(g => g !== skip).map(g => linkCard(`${root}${CODES[L]}/${g.slug}/`, esc(g.name[L]), esc(g.card[L]))).join('')}</ul>`;
const listOf = i => WORDS.map((w, k) => ({ w, k })).filter(x => x.w[2] === i);
const listCards = (L, root, skip) => `<ul class="tiles small">${LISTS.map(([slug], i) => i === skip ? '' : linkCard(`${root}${CODES[L]}/vocabulary/${slug}/`, esc(TOPICS[i][L]), `${listOf(i).length} ${nWords(listOf(i).length, L)}`)).join('')}</ul>`;

const BODY = {
  home: (L, root) => `${sect(HOME.whatH[L], HOME.what.map(p => `<p>${esc(p[L])}</p>`).join(''))}
<section><h2>${esc(HOME.guidesH[L])}</h2>${guideCards(L, root)}</section>
${sect(HOME.tryH[L], `<p>${esc(HOME.tryP[L])}</p>${question(tries('sc')[0], L)}${question(tries('rs')[1], L)}`)}
${sect(HOME.startH[L], steps(HOME.start, L))}
${sect(HOME.appH[L], `<ul class="ticks">${HOME.app.map(p => `<li>${esc(p[L])}</li>`).join('')}</ul><p><a class="btn" href="${root}#home">${esc(UI.open[L])}</a></p>`)}
${sect(HOME.faqH[L], HOME.faq.map(([q, a]) => `<h3>${esc(q[L])}</h3><p>${esc(a[L])}</p>`).join(''))}`,

  prep: L => { const S = LESSON.exam, says = S.filter(s => s.k === 'say'); return `${sect(PREP.structH[L], `<p>${mk(says[1].s[L])}</p>${lessonTable(says[1], L)}<p>${mk(says[3].s[L])}</p>`)}
${sect(PREP.extraH[L], `<p>${mk(says[2].s[L])}</p>${lessonTable(says[2], L)}`)}
${sect(PREP.rulesH[L], `<p>${mk(says[5].s[L])}</p>${lessonList(says[5], L)}<p>${mk(says[4].s[L])}</p>`)}
${sect(PREP.scoreH[L], `<p>${esc(PREP.scoreP[L])}</p>${table([esc(PREP.level[L]), esc(PREP.range[L])], [[50, 69], [70, 84], [85, 99], [100, 119], [120, 133], [134, 150]].map(([a, b], i) => [esc(TEXT['band' + i][L]), `<span dir="ltr">${a}–${b}</span>`]))}`)}
${sect(PREP.planH[L], `<p>${esc(PREP.planP[L])}</p>${table([esc(PREP.week[L]), esc(PREP.doing[L])], PREP.plan.map((p, i) => [String(i + 1), esc(p[L])]))}`)}
${sect(PREP.dayH[L], `<ul class="ticks">${PREP.day.map(p => `<li>${esc(p[L])}</li>`).join('')}</ul>`)}`; },

  voc: (L, root) => { const parts = (h, k) => sect(h[L], table([UI.part, UI.meaning, UI.example].map(x => esc(x[L])), LIB[k].map(r => [eng(r.t), mean(r.m, L), eng(r.x)])), { pre: 'prefixes', suf: 'suffixes', root: 'roots' }[k]); return `<section><h2>${esc(VOC.listsH[L])}</h2><p class="out">${esc(VOC.note[L])}</p>${listCards(L, root)}</section>
${sect(VOC.howH[L], steps(VOC.how, L))}
${parts(VOC.preH, 'pre')}${parts(VOC.sufH, 'suf')}${parts(VOC.rootH, 'root')}
${sect(VOC.confH[L], `<ul class="pairs">${LIB.conf.map(c => `<li>${c.w.map((w, i) => `<div><b lang="en" dir="ltr">${esc(w)}</b> <span class="m">${mean(c.m[i], L)}</span>${eng(c.x[i].replace('____', `*${w}*`), 'p', 'ex')}</div>`).join('')}</li>`).join('')}</ul>`, 'easy-to-confuse')}`; },

  sc: L => { const s = LESSON.sc, D = demos('sc'); return `${sect(SC.howH[L], `<ol class="num">${s.slice(1, 5).map(x => say(x, L)).join('')}</ol>`)}
${sect(SC.signsH[L], lessonTable(s[2], L))}
${sect(SC.solvedH[L], D.map(q => question(q, L, true)).join(''))}
${sect(SC.trapH[L], lessonList(s[10], L))}
${sect(SC.tryH[L], tries('sc').map(q => question(q, L)).join(''))}
${sect(SC.tableH[L], LIB.con.map(g => `<h3>${esc(g.t[L])}</h3>${table([UI.phrase, UI.meaning, UI.example].map(x => esc(x[L])), g.r.map(r => [eng(r.t), mean(r.m, L), eng(r.x)]))}`).join(''), 'linking-words')}`; },

  rs: L => { const s = LESSON.rs; return `${sect(RS.howH[L], `<ol class="num">${s.slice(1, 4).map(x => say(x, L)).join('')}</ol><p>${mk(s[12].s[L])}</p>`)}
${sect(RS.switchH[L], lessonTable(s[2], L))}
${sect(RS.solvedH[L], demos('rs').map(q => question(q, L, true)).join(''))}
${sect(RS.tryH[L], tries('rs').map(q => question(q, L)).join(''))}
${sect(RS.patH[L], `<p>${esc(RS.patP[L])}</p>${LIB.pat.map(g => `<h3>${esc(g.t[L])}</h3>${table([UI.phrase, UI.meaning, UI.original, UI.same].map(x => esc(x[L])), g.r.map(r => [eng(r.t), mean(r.m, L), eng(r.x), eng(r.y)]), 'wide')}`).join('')}`, 'patterns')}`; },

  rc: L => { const s = LESSON.rc, t = s[4].b.find(b => b.k === 'text'); return `${sect(RC.planH[L], `${lessonList(s[0], L)}<p>${mk(s[1].s[L])} ${mk(s[2].s[L])}</p>`)}
${sect(RC.kindH[L], lessonTable(s[3], L))}
${sect(RC.textH[L], `<div class="passage" lang="en" dir="ltr"><h3>${esc(t.t)}</h3>${t.p.map(p => `<p>${mk(p)}</p>`).join('')}</div>${question(demos('rc')[0], L, true)}${tries('rc').map(q => question(q, L)).join('')}`)}
${sect(RC.wrongH[L], `<p>${mk(s[9].s[L])}</p>${lessonList(s[9], L)}`)}
${sect(RC.askH[L], `<ul class="ticks">${LIB.read.map(r => `<li><b>${esc(r.t[L])}</b><br>${eng(r.x)}<br>${esc(r.m[L])}</li>`).join('')}</ul>`)}
${sect(RC.unknownH[L], `<p>${mk(s[10].s[L])}</p>`)}`; },

  list: (L, root, i) => { const all = listOf(i).sort((a, b) => a.w[0].localeCompare(b.w[0], 'en')), gl = k => (L === 1 ? ['ar'] : L === 2 ? ['he'] : ['ar', 'he']).map(c => `<p class="gl" lang="${c}" dir="rtl">${esc(GL[c][k])}</p>`).join('');
    return `<p class="out">${esc(LIST.how[L])}</p>${[1, 2, 3].map(lv => { const x = all.filter(v => v.w[3] === lv); return x.length ? `<section><h2>${esc(TEXT['level_' + lv][L])} <span class="n">${x.length} ${nWords(x.length, L)}</span></h2><ul class="words">${x.map(({ w, k }) => `<li><p class="w"><b lang="en" dir="ltr">${esc(w[0])}</b> <span>${esc(TEXT['pos_' + w[1]][L])}</span></p>${L ? gl(k) + eng(w[6], 'p') : eng(w[6], 'p') + gl(k)}${eng(w[8], 'p', 'ex')}</li>`).join('')}</ul></section>` : ''; }).join('')}
<section><h2>${esc(LIST.other[L])}</h2>${listCards(L, root, i)}</section>`; },
};

const PAGES = [{ p: '', t: HOME, body: BODY.home, app: '#home', kind: 'home' }];
[['prep', PREP], ['voc', VOC], ['sc', SC], ['rs', RS], ['rc', RC]].forEach(([k, g]) => PAGES.push({ p: g.slug + '/', t: g, body: BODY[k], app: g.app, kind: 'guide' }));
LISTS.forEach(([slug, lead], i) => { const n = listOf(i).length, f = v => v.map((s, L) => fill(L === 1 ? s.replace('كلمة إنجليزية', nWords(n, 1) === 'كلمات' ? 'كلمات إنجليزية' : 'كلمة إنجليزية').replace('{n} كلمة لأ', `{n} ${nWords(n, 1)} لأ`) : s, { t: TOPICS[i][L], n }));
  PAGES.push({ p: `vocabulary/${slug}/`, t: { title: f(LIST.title), desc: f(LIST.desc), h1: f(LIST.title), lead, name: TOPICS[i] }, body: (L, root) => BODY.list(L, root, i), app: '#words', kind: 'list' }); });

/* ---------- head, frame ---------- */
const url = (L, p) => SITE + CODES[L] + '/' + p;
const alternates = p => CODES.map((c, L) => `<link rel="alternate" hreflang="${c}" href="${url(L, p)}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${p ? url(0, p) : SITE}">`;
const og = (L, title, desc, u, type) => `<meta property="og:site_name" content="Amirnet Lagoon">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${u}">
<meta property="og:locale" content="${LOCALE[L]}">
${LOCALE.filter((_, i) => i !== L).map(l => `<meta property="og:locale:alternate" content="${l}">`).join('\n')}
<meta property="og:image" content="${SITE}img/og-${CODES[L]}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(UI.image[L])}">
<meta name="twitter:card" content="summary_large_image">`;
const ld = o => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': o }).replace(/</g, '\\u003c')}</script>`;
const ORG = { '@type': 'Organization', '@id': SITE + '#org', name: 'Amirnet Lagoon', url: SITE, logo: SITE + 'img/icons/icon-512.png' };
const SITE_LD = { '@type': 'WebSite', '@id': SITE + '#site', name: 'Amirnet Lagoon', url: SITE, inLanguage: CODES, publisher: { '@id': SITE + '#org' } };
const APP_LD = { '@type': 'WebApplication', '@id': SITE + '#app', name: 'Amirnet Lagoon', url: SITE, applicationCategory: 'EducationalApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', inLanguage: CODES, isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'ILS' }, publisher: { '@id': SITE + '#org' } };
const verify = VERIFY ? `<meta name="google-site-verification" content="${esc(VERIFY)}">\n` : '';

function data(P, L) {
  const u = url(L, P.p), t = P.t, trail = [[UI.home[L], url(L, '')]];
  if (P.kind === 'list') trail.push([VOC.name[L], url(L, 'vocabulary/')]);
  if (P.kind !== 'home') trail.push([t.name[L], u]);
  const page = { '@type': P.kind === 'home' ? 'WebPage' : P.kind === 'guide' ? 'Article' : 'LearningResource', '@id': u + '#page', url: u, name: t.title[L], description: t.desc[L], inLanguage: CODES[L], dateModified: UPDATED, isPartOf: { '@id': SITE + '#site' }, publisher: { '@id': SITE + '#org' }, image: `${SITE}img/og-${CODES[L]}.jpg`, isAccessibleForFree: true };
  if (P.kind === 'guide') Object.assign(page, { headline: t.h1[L], datePublished: UPDATED, author: { '@id': SITE + '#org' }, mainEntityOfPage: u });
  if (P.kind === 'list') Object.assign(page, { learningResourceType: 'Vocabulary list', educationalUse: 'Exam preparation', teaches: 'English vocabulary' });
  return ld([ORG, SITE_LD, ...(P.kind === 'home' ? [APP_LD] : [{ '@type': 'BreadcrumbList', itemListElement: trail.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) }]), page]);
}
const CSS = fs.readFileSync(path.join(__dirname, 'pages.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/ ?([{};,>]) ?/g, '$1').replace(/: /g, ':').trim();
/* the app's light or dark setting also applies here */
const LOOK = `<script>try{var k=JSON.parse(localStorage.getItem('amirnet-look')||'{}').theme;if(k==='light'||k==='dark')document.documentElement.dataset.mode=k}catch(e){}</script>`;

function html(P, L) {
  const c = CODES[L], root = up(P.p ? `${c}/${P.p.slice(0, -1)}` : c), t = P.t, css = CSS.replace(/url\(img/g, `url(${root}img`);
  const crumbs = P.kind === 'home' ? '' : `<nav class="crumbs" aria-label="${esc(UI.crumbs[L])}"><ol><li><a href="${root}${c}/">${esc(UI.home[L])}</a></li>${P.kind === 'list' ? `<li><a href="${root}${c}/vocabulary/">${esc(VOC.name[L])}</a></li>` : ''}<li aria-current="page">${esc(t.name[L])}</li></ol></nav>`;
  const practise = P.kind === 'home' ? '' : `<section class="card cta">${pip('fly', 'pp')}<div><h2>${esc((P.kind === 'list' ? LIST.hear : LIST.practise)[L])}</h2>${P.kind === 'list' ? '' : `<p>${esc(LIST.practiseP[L])}</p>`}<a class="btn" href="${root}${P.app}">${esc(UI.open[L])}</a></div></section>`;
  const more = P.kind === 'guide' ? `<section><h2>${esc(UI.more[L])}</h2>${guideCards(L, root, P.t)}</section>` : '';
  return `<!DOCTYPE html>
<html lang="${c}" dir="${L ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(t.title[L])}</title>
<meta name="description" content="${esc(t.desc[L])}">
${verify}<link rel="canonical" href="${url(L, P.p)}">
${alternates(P.p)}
${og(L, t.title[L], t.desc[L], url(L, P.p), P.kind === 'guide' ? 'article' : 'website')}
<meta name="theme-color" content="#eaf4f7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#061226" media="(prefers-color-scheme: dark)">
<link rel="icon" type="image/png" sizes="192x192" href="${root}img/icons/icon-192.png">
<link rel="apple-touch-icon" href="${root}img/icons/icon-180.png">
${LOOK}
<style>${css}</style>
${data(P, L)}
</head>
<body>
<a class="skip" href="#text">${esc(UI.skip[L])}</a>
<header class="top"><a class="brand" href="${root}${c}/"><img src="${root}img/icons/icon-64.png" width="34" height="34" alt=""><span>Amirnet Lagoon</span></a><nav class="langs" aria-label="${esc(UI.langs[L])}">${CODES.map((x, i) => i === L ? `<span aria-current="true">${NAMES[i]}</span>` : `<a href="${root}${x}/${P.p}" lang="${x}" hreflang="${x}">${NAMES[i]}</a>`).join('')}</nav><a class="btn sm" href="${root}#home">${esc(UI.open[L])}</a></header>
<main id="text">
${crumbs}<div class="intro"><div><h1>${esc(t.h1[L])}</h1><p class="lead">${esc(t.lead[L])}</p>${P.kind === 'home' ? `<p class="acts"><a class="btn" href="${root}#home">${esc(UI.open[L])}</a><a class="btn s" href="${root}${c}/exam-preparation/">${esc(PREP.name[L])}</a></p>` : ''}</div>${P.kind === 'home' ? pip('read', 'hero') : ''}</div>
${P.body(L, root)}
${practise}${more}
</main>
<footer><nav aria-label="${esc(UI.guides[L])}"><a href="${root}${c}/">${esc(UI.home[L])}</a>${GUIDES.map(g => `<a href="${root}${c}/${g.slug}/">${esc(g.name[L])}</a>`).join('')}</nav>
<p>${esc(TEXT.footNote[L])}</p>
<p><a href="https://www.nite.org.il/other-tests/amirnet/?lang=en">${esc(['Official AMIRNET information (NITE)', 'المعلومات الرسمية عن أميرنت (بالإنجليزية)', 'המידע הרשמי על אמירנט (באנגלית)'][L])}</a></p>
<p>${esc(UI.updated[L])} ${L === 2 ? `<span dir="rtl">${date(L)}</span>` : `<time datetime="${UPDATED}">${date(L)}</time>`}</p></footer>
</body>
</html>
`;
}

/* ---------- writing ---------- */
/* a table is announced by the heading above it */
const named = h => { let last = ''; return h.replace(/<h[23]>([^<]*)|aria-label="@"/g, (m, x) => { if (x === undefined) return `aria-label="${last}"`; last = x.trim(); return m; }); };
const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(W, f)), { recursive: true }); fs.writeFileSync(path.join(W, f), s); };
CODES.forEach((c, L) => PAGES.forEach(P => put(`${c}/${P.p}index.html`, named(html(P, L)))));

const all = [['', SITE], ...PAGES.flatMap(P => CODES.map((_, L) => [P.p, url(L, P.p)]))];
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${all.map(([p, u]) => `<url><loc>${u}</loc><lastmod>${UPDATED}</lastmod>${CODES.map((c, L) => `<xhtml:link rel="alternate" hreflang="${c}" href="${url(L, p)}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${p ? url(0, p) : SITE}"/></url>`).join('\n')}
</urlset>
`);
put('robots.txt', `# Everything is public, including the scripts, styles and data that search engines need to show the app.
User-agent: *
Allow: /

Sitemap: ${SITE}sitemap.xml
`);
/* GitHub Pages and Cloudflare Pages both show this file for unknown addresses, at any depth: hence addresses from the root */
put('404.html', `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found | Amirnet Lagoon</title>
<meta name="robots" content="noindex">
<link rel="icon" type="image/png" href="/img/icons/icon-192.png">
${LOOK}
<style>${CSS.replace(/url\(img/g, 'url(/img')}</style>
</head>
<body>
<main class="lost">${pip('stand', 'hero')}
<div><h1>This page does not exist</h1><p class="out"><a href="/en/">Go to the home page</a></p></div>
<div lang="ar" dir="rtl"><h2>هذه الصفحة غير موجودة</h2><p class="out"><a href="/ar/">إلى الصفحة الرئيسية</a></p></div>
<div lang="he" dir="rtl"><h2>העמוד הזה לא קיים</h2><p class="out"><a href="/he/">לדף הבית</a></p></div>
</main>
</body>
</html>
`);

/* the app's own page */
const start = read('index.html'), head = `<!-- seo -->
<title>${esc(APP.title)}</title>
<meta name="description" content="${esc(APP.desc)}">
${verify}<link rel="canonical" href="${SITE}">
${alternates('')}
${og(0, APP.title, APP.desc, SITE, 'website')}
${ld([ORG, SITE_LD, APP_LD])}
<!-- /seo -->`;
const next = start.replace(/<!-- seo -->[\s\S]*<!-- \/seo -->/, () => head); if (!start.includes('<!-- seo -->')) throw new Error('index.html has no seo part');
fs.writeFileSync(path.join(W, 'index.html'), next);
console.log(PAGES.length * 3, 'pages,', all.length, 'addresses in the sitemap');
