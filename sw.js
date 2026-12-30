/* Study material without a connection, for the installed app.
   The app itself (pages, styles, all words, lessons and exams) is stored when it is first opened. Wallpapers and recordings
   are stored when they are first used; the recordings can also be downloaded in one go under Preferences.
   The guide pages (en/, ar/, he/) always come from the network when there is one; those that were read stay readable offline.
   sw-files.js is written by tools/stamp.py: the version, and a fingerprint of every file. */
importScripts('sw-files.js');
const APP = 'amirnet-app-' + FILES.version, SOUND = 'amirnet-audio', FONTS = 'amirnet-fonts', GUIDES = 'amirnet-guides', LIST = 'files.json';
const inside = u => new URL(u).pathname.slice(new URL(self.registration.scope).pathname.length), isGuide = u => /^(en|ar|he)\//.test(inside(u));
/* Some hosts (Cloudflare Pages) answer index.html with a redirect; a page may not be opened from a stored redirect, so only its content is kept. */
const plain = async r => r.redirected ? new Response(await r.blob(), { headers: { 'content-type': r.headers.get('content-type') || 'text/html' } }) : r;

/* Files that did not change are taken over from the stored version instead of being loaded again. */
self.addEventListener('install', e => e.waitUntil((async () => {
  const name = (await caches.keys()).find(k => k.startsWith('amirnet-app-') && k !== APP), old = name && await caches.open(name), had = old ? await old.match(LIST).then(r => r ? r.json() : {}) : {};
  const c = await caches.open(APP);
  await Promise.all(Object.entries(FILES.files).map(async ([f, print]) => {
    const r = (had[f] === print && await old.match(f)) || await fetch(f, { cache: 'reload' });
    if (!r.ok) throw new Error(f + ' ' + r.status); await c.put(f, await plain(r));
  }));
  await c.put(LIST, new Response(JSON.stringify(FILES.files)));
  /* Before the guide pages existed, this worker answered every address with the app. Somebody who opens a guide with that old version
     gets the new one at once; everybody else is asked as usual. */
  if (old && !await caches.has(GUIDES)) { const w = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); if (w.length && w.every(x => isGuide(x.url))) await self.skipWaiting(); }
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  let had = false; for (const k of await caches.keys()) if (k.startsWith('amirnet-app-') && k !== APP) { had = true; await caches.delete(k); }
  const index = await (await caches.open(APP)).match('data/audio.json').then(r => r.json()), now = new Set(index.files.map(x => x[0])), c = await caches.open(SOUND);
  for (const q of await c.keys()) if (!now.has(q.url.split('/').pop())) await c.delete(q);                 // recordings that a newer version replaced
  const first = !await caches.has(GUIDES); await caches.open(GUIDES); await self.clients.claim();
  if (first && had) for (const w of await self.clients.matchAll({ type: 'window' })) if (isGuide(w.url)) w.navigate(w.url).catch(() => { });
})()));

/* A new version waits until the person agrees to it (see updateReady in pwa.js). */
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });

async function kept(name, q, fresh = false) {
  const c = await caches.open(name), had = fresh ? null : await c.match(q, { ignoreSearch: true }); if (had) return had;
  const r = await fetch(q); if (r.ok && r.status === 200) await c.put(q, r.clone()).catch(() => { }); return r;
}
async function font(q) {
  const c = await caches.open(FONTS), had = await c.match(q), load = fetch(q).then(async r => { if (r.ok) await c.put(q, r.clone()); return r; });
  if (!had) return load; load.catch(() => { }); return had;
}
async function guide(q) {
  const c = await caches.open(GUIDES);
  try { const r = await fetch(q); if (r.ok && !r.redirected && isGuide(r.url)) await c.put(r.url, r.clone()).catch(() => { }); return r; }
  catch (e) { return await c.match(q, { ignoreSearch: true }) || Response.redirect(self.registration.scope); }
}
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') { e.respondWith(font(q)); return; }
  if (u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (q.mode === 'navigate') { e.respondWith(['', 'index.html'].includes(inside(q.url)) ? kept(APP, new Request('index.html')).then(plain) : guide(q)); return; }                 // the whole app is one page
  e.respondWith(kept(u.pathname.includes('/audio/') ? SOUND : APP, q, q.cache === 'reload'));
});
