/* Progress: scores over time, words, accuracy by question type, and study days. */
'use strict';
const typeStats = () => { const T = {}; for (const [k, v] of Object.entries(S.dr)) { const x = kindOf(k); if (TYPES.includes(x)) { (T[x] ||= [0, 0])[1]++; if (v) T[x][0]++; } } return T; };
PAGE.progress = {
  live: true, needs: () => ['lessons', 'exams'],
  html() {
    const K = { new: 0, learning: 0, known: 0 }; WORDS.forEach(w => K[status(w)]++);
    const RN = S.runs, best = RN.length ? Math.max(...RN.map(r => r.s)) : 0, T = typeStats(), qs = sum(Object.values(S.days).map(d => d[2])), les = DATA.lessons.filter(l => S.les[l.id]?.[1]).length, sets = Object.keys(S.bk).length, D30 = [...Array(30)].filter((_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return S.days[day(d)]; }).length;
    const by = DATA.topics.map((x, i) => { const A = WORDS.filter(w => w[WC.topic] === i); return { x, i, n: A.length, k: A.filter(w => status(w) === 'known').length, l: A.filter(w => status(w) === 'learning').length }; });
    return `${pageHead(t('nav_progress'), RN.length || Object.keys(S.days).length ? '' : t('progEmpty'))}
      <dl class="facts card pad">${[[t('factKnown'), num(K.known)], [t('factLearning'), num(K.learning)], [t('factQs'), num(qs)], [t('factLessons'), frac(les, DATA.lessons.length)], [t('factSets'), frac(sets, 80)], [t('factDays'), num(D30)]].map(x => `<div><dd>${x[1]}</dd><dt>${x[0]}</dt></div>`).join('')}</dl>
      <section class="sect"><div class="card pad"><div class="secth"><h2>${t('scores')}</h2><p class="sub">${best ? `${t('bestScore', { s: best })} · ${band(best)}` : t('scoresP')}</p></div>${RN.length ? `<div class="chart" id="chart" dir="ltr"></div><details class="tblb"><summary>${t('asTable')}</summary><div class="tblw"><table class="tbl flat"><thead><tr><th>${t('date')}</th><th>${t('exam')}</th><th>${t('score')}</th><th>${t('levelT')}</th></tr></thead><tbody>${[...RN].reverse().map(r => `<tr><td>${fmtDate(r.d)}</td><td>${r.old ? t('examN', { n: r.n }) : `<a href="#result-${r.id}">${examName(r)}</a>`}</td><td>${r.s}</td><td>${band(r.s)}</td></tr>`).join('')}</tbody></table></div></details>` : `<p>${t('scoresEmpty')}</p>${btn(t('nav_exams'), '#exams', { cls: 's' })}`}</div></section>
      <section class="sect grid c2"><div class="card pad"><div class="secth"><h2>${t('byTopic')}</h2><p class="lgd"><span><i class="k1"></i>${t('st_known')}</span><span><i class="k2"></i>${t('st_learning')}</span></p></div><div class="topics">${by.map(b => `<a href="#words-t${b.i}"><span>${esc(inLang(b.x))}</span><span class="tb" role="img" aria-label="${esc(`${t('st_known')}: ${b.k}, ${t('st_learning')}: ${b.l}`)}"><i class="k1" style="width:${b.k / b.n * 100}%"></i><i class="k2" style="width:${b.l / b.n * 100}%"></i></span><b dir="ltr">${b.k + b.l}<small> / ${b.n}</small></b></a>`).join('')}</div></div>
      <div class="stack"><div class="card pad"><div class="secth"><h2>${t('byType')}</h2><p class="sub">${t('byTypeP')}</p></div>${Object.keys(T).length ? `<div class="bars">${TYPES.filter(k => T[k]).map(k => `<div><span>${typeName(k)}</span>${bar(T[k][0] / T[k][1])}<b>${Math.round(T[k][0] / T[k][1] * 100)}%</b></div>`).join('')}</div>` : `<p>${t('byTypeEmpty')}</p>${btn(t('mode_mix'), '#quiz-mix', { cls: 's' })}`}</div><div class="card pad"><div class="secth"><h2>${t('days')}</h2><p class="sub" id="hread">${t('last12')}</p></div>${heat()}</div></div></section>
      <p class="gn">${t(sync.on ? 'syncOn' : 'syncOff')} · <a href="#options-data">${t('dataLink')}</a></p>`;
  },
  after() { bindHeat(); scoreChart(); }
};
function heat() {
  const now = new Date(), w = now.getDay(), n = 77 + w + 1, C = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(now); d.setDate(d.getDate() - i); const v = S.days[day(d)] || [0, 0, 0], s = v[0] + v[1] * 5 + v[2], txt = `${fmtDate(d)}: ${s ? [v[0] && cnt('word', v[0]), v[1] && cnt('step', v[1]), v[2] && cnt('question', v[2])].filter(Boolean).join(t('comma')) : t('noStudy')}`; C.push(`<button type="button" class="h${s === 0 ? 0 : s < 10 ? 1 : s < 30 ? 2 : s < 60 ? 3 : 4}" data-do="heat" data-t="${esc(txt)}" aria-label="${esc(txt)}" tabindex="${i ? -1 : 0}"></button>`); }
  return `<div class="heat">${C.join('')}</div>`;
}
DO.heat = b => { $('#hread').textContent = b.dataset.t; };
function bindHeat() {
  const h = $('.heat'); if (!h) return; const show_ = e => { if (e.target.dataset.t) $('#hread').textContent = e.target.dataset.t; }; h.onpointerover = h.onfocusin = show_; h.onpointerleave = () => { $('#hread').textContent = t('last12'); };
  h.onkeydown = e => { const A = [...h.children], i = A.indexOf(e.target), x = dirX(), d = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7 * x, ArrowRight: 7 * x }[e.key]; if (d && A[i + d]) { e.preventDefault(); A[i + d].focus(); } };
}
/* one line, a dashed line at the exemption level, and a marker that reads the nearest exam */
let chartRO = null;
function scoreChart() {
  const el = $('#chart'); chartRO?.disconnect(); if (!el) return; const A = S.runs.slice(-30), name = r => r.old ? t('examN', { n: r.n }) : examName(r);
  const draw = () => {
    const W = el.clientWidth, H = 260, l = 38, r = 26, top = 24, b = 34; if (!W) return; const x = i => A.length === 1 ? (l + W - r) / 2 : l + 14 + (W - l - r - 28) * i / (A.length - 1), y = v => top + (H - top - b) * (150 - v) / 100, z = A.length - 1, every = Math.ceil(A.length / Math.max(2, Math.floor((W - 60) / 76)));
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(t('chartLabel', { s: A[z].s }))}"><g class="gr">${[50, 75, 100, 125, 150].map(v => `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text x="${l - 8}" y="${y(v) + 4.5}" text-anchor="end">${v}</text>`).join('')}</g><line class="ex" x1="${l}" x2="${W - r}" y1="${y(134)}" y2="${y(134)}"/><text class="exl" x="${l + 6}" y="${y(134) - 7}">${esc(t('band5'))} 134</text><line class="ch" y1="${top}" y2="${H - b}" hidden/><polyline class="ln" points="${A.map((q, i) => `${x(i)},${y(q.s)}`).join(' ')}"/>${A.map((q, i) => `<circle class="pt" cx="${x(i)}" cy="${y(q.s)}" r="5"/>`).join('')}${A.map((q, i) => i % every === 0 && (z - i >= every || i === z) || i === z ? `<text class="xl" x="${x(i)}" y="${H - 10}" text-anchor="middle">${esc(fmtDate(q.d))}</text>` : '').join('')}<text class="last" x="${x(z)}" y="${y(A[z].s) + (y(A[z].s) - y(134) < 34 && y(A[z].s) - y(134) > -8 ? 25 : -13)}" text-anchor="${A.length > 1 ? 'end' : 'middle'}">${A[z].s}</text></svg><div class="tip" hidden></div>`;
    const tip = $('.tip', el), ch = $('.ch', el), show_ = e => { const px = e.clientX - el.getBoundingClientRect().left; let i = 0; A.forEach((_, j) => { if (Math.abs(x(j) - px) < Math.abs(x(i) - px)) i = j; }); const q = A[i]; ch.removeAttribute('hidden'); ch.setAttribute('x1', x(i)); ch.setAttribute('x2', x(i)); $$('.pt', el).forEach((c, j) => c.setAttribute('r', j === i ? 7 : 5)); tip.hidden = false; tip.dir = LANGS[LANG].dir; tip.innerHTML = `<b>${q.s}</b> ${band(q.s)}<br>${name(q)}<br>${fmtDate(q.d)}`; tip.style.left = clamp(x(i) - tip.offsetWidth / 2, 0, W - tip.offsetWidth) + 'px'; tip.style.top = (y(q.s) > 110 ? y(q.s) - tip.offsetHeight - 16 : y(q.s) + 18) + 'px'; };
    el.onpointermove = el.onpointerdown = show_; el.onpointerleave = () => { tip.hidden = true; ch.setAttribute('hidden', ''); $$('.pt', el).forEach(c => c.setAttribute('r', 5)); };
  };
  chartRO = new ResizeObserver(draw); chartRO.observe(el);
}
