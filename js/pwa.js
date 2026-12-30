/* The installed app: home-screen install, a launch screen, and study material without a connection.
   All of this works only where the site runs on its own address. Inside another page (as on claude.ai) this file does nothing;
   inside the native wrapper everything is on the device already. */
'use strict';
const NATIVE = !!window.Capacitor?.isNativePlatform?.();
const HOSTED = !NATIVE && (() => { try { return top === self && isSecureContext && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol); } catch (e) { return false; } })();
/* the guide pages (en/, ar/, he/) exist only next to the app on its own address */
const GUIDES = !NATIVE && (() => { try { return top === self && /^https?:$/.test(location.protocol); } catch (e) { return false; } })();
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installEvent = null, swReady = null;
/* parts of the phone that only the native wrapper can reach; nothing happens in a browser */
const native = (plugin, method, options) => { try { window.Capacitor?.Plugins?.[plugin]?.[method]?.(options)?.catch?.(() => { }); } catch (e) { } };

function startApp() {
  native('SplashScreen', 'hide', { fadeOutDuration: 260 });
  if (!HOSTED) return;
  const add = (rel, href, media) => { const l = document.createElement('link'); l.rel = rel; l.href = href; if (media) l.media = media; document.head.append(l); return l; };
  add('manifest', 'manifest.json'); if (isIOS()) launchScreens(add);
  swReady = navigator.serviceWorker.register('sw.js').then(r => {
    const tell = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) updateReady(w); });
    if (r.waiting && navigator.serviceWorker.controller) updateReady(r.waiting); r.addEventListener('updatefound', () => tell(r.installing)); return navigator.serviceWorker.ready;
  }).catch(() => null);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; $$('.inst').forEach(x => { x.hidden = false; }); refresh(); });
  addEventListener('appinstalled', () => { installEvent = null; toast(t('installed')); refresh(); });
}
/* A new version waits until the person agrees, so nothing changes in the middle of an exam. */
let waiting = null;
function updateReady(w) { waiting = w; if (!document.body.classList.contains('focus')) sheet(`<h2>${t('updateT')}</h2><p>${t('updateP')}</p><div class="acts">${btn(t('later'), 'close', { cls: 's' })}${btn(t('updateNow'), 'update')}</div>`, 'small ask'); }
DO.update = () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); waiting?.postMessage('go'); };

/* iPhone and iPad show this picture while the installed app starts. It is drawn for the exact screen, upright and sideways. */
async function launchScreens(add) {
  try {
    const icon = await picture('img/icons/icon-512.png'), dark = modeOf() === 'dark', k = devicePixelRatio || 2, a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height);
    for (const [w, h, o] of [[a, b, 'portrait'], [b, a, 'landscape']]) {
      const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.scale(k, k);
      const g = x.createLinearGradient(0, 0, 0, h); (dark ? ['#0a1c38', '#061226'] : ['#f4fbfc', '#d3eef3']).forEach((s, i) => g.addColorStop(i, s)); x.fillStyle = g; x.fillRect(0, 0, w, h);
      const s = Math.min(148, a * .34), px = (w - s) / 2, py = h / 2 - s * .72; x.save(); x.beginPath(); x.roundRect(px, py, s, s, s * .225); x.clip(); x.drawImage(icon, px, py, s, s); x.restore();
      x.fillStyle = dark ? '#eaf1fb' : '#0b1b3f'; x.textAlign = 'center'; x.font = '600 21px -apple-system, system-ui, sans-serif'; x.fillText('Amirnet Lagoon', w / 2, py + s + 42); add('apple-touch-startup-image', c.toDataURL('image/png'), `(orientation: ${o})`);
    }
  } catch (e) { /* the system then shows a plain background */ }
}

/* ---------- install ---------- */
const canInstall = () => HOSTED && !standalone() && (!!installEvent || isIOS());
const installCard = () => canInstall() && !store.get('amirnet-noinstall') ? `<section class="sect"><div class="card pad instc"><img src="img/icons/icon-192.png" alt="" width="56" height="56"><div><h3>${t('installT')}</h3><p class="sub">${t('installP')}</p></div><div class="acts">${btn(t(installEvent ? 'install' : 'showHow'), 'install')}${iconBtn('x', t('close'), 'noinstall')}</div></div></section>` : '';
DO.noinstall = b => { store.set('amirnet-noinstall', 1); b.closest('section').remove(); };
DO.install = async () => {
  if (installEvent) { installEvent.prompt(); await installEvent.userChoice.catch(() => { }); installEvent = null; refresh(); return; }
  sheet(`<h2>${t('installT')}</h2><ol class="steps"><li>${ic('share')}<span>${t('ios1')}</span></li><li>${ic('plus')}<span>${t('ios2')}</span></li><li>${ic('check')}<span>${t('ios3')}</span></li></ol><p class="gn">${t('iosNote')}</p>`, 'small');
};

/* ---------- recordings without a connection ---------- */
const mega = n => t('mb', { n: n < 1e6 ? '<1' : Math.round(n / 1e6) });
function audioGroups() {
  const A = DATA.audio, w = new Set(A.w.map(r => r[0])), e = new Set([...A.e.map(r => r[0]), ...Object.entries(A.f).filter(x => /^c\d+$/.test(x[0])).map(x => x[1][0])]), all = A.files.map((_, i) => i);
  return { lessons: all.filter(i => !w.has(i) && !e.has(i)), words: [...w], examples: [...e] };
}
async function offlineHTML() {
  const box = $('#offl'); if (!box) return; const c = await caches.open('amirnet-audio'), have = new Set((await c.keys()).map(r => r.url.split('/').pop())), A = DATA.audio.files;
  if (!$('#offl')) return;
  box.innerHTML = Object.entries(audioGroups()).map(([k, I]) => { const n = I.filter(i => have.has(A[i][0])).length, size = sum(I.map(i => A[i][1])), full = n === I.length, on = dl === k; return `<div class="row-i"><span class="rtext"><b>${t('off_' + k)}</b><small>${full ? t('offReady') : on ? `${Math.round(n / I.length * 100)}%` : mega(size)}</small>${on ? bar(n / I.length) : ''}</span>${full ? btn(t('remove'), 'offdel ' + k, { cls: 's' }) : on ? btn(t('stop'), 'offstop', { cls: 's' }) : btn(t('download'), 'offget ' + k, { cls: 's', icon: 'down' })}</div>`; }).join('');
}
let dl = '';
DO.offget = async (b, k) => {
  dl = k; offlineHTML(); const c = await caches.open('amirnet-audio'), A = DATA.audio.files, I = audioGroups()[k]; navigator.storage?.persist?.().catch(() => { });
  try { for (let j = 0; j < I.length && dl === k; j += 4) { await Promise.all(I.slice(j, j + 4).map(async i => { const u = 'audio/' + A[i][0]; if (await c.match(u)) return; const r = await fetch(u); if (!r.ok) throw new Error(u); await c.put(u, r); })); offlineHTML(); } } catch (e) { toast(t('offFail')); }
  if (dl === k) dl = ''; offlineHTML();
};
DO.offstop = () => { dl = ''; };
DO.offdel = async (b, k) => { const c = await caches.open('amirnet-audio'), A = DATA.audio.files; await Promise.all(audioGroups()[k].map(i => c.delete('audio/' + A[i][0]))); offlineHTML(); };
