/* Study material without a connection, for the installed app.
   The app itself (pages, styles, all words, lessons and exams) is stored when it is first opened. Wallpapers and recordings
   are stored when they are first used; the recordings can also be downloaded in one go under Preferences.
   sw-files.js is written by tools/stamp.py: the version, and a fingerprint of every file. */
importScripts('sw-files.js');
const APP = 'amirnet-app-' + FILES.version, SOUND = 'amirnet-audio', FONTS = 'amirnet-fonts', LIST = 'files.json';

/* Files that did not change are taken over from the stored version instead of being loaded again. */
self.addEventListener('install', e => e.waitUntil((async () => {
  const name = (await caches.keys()).find(k => k.startsWith('amirnet-app-') && k !== APP), old = name && await caches.open(name), had = old ? await old.match(LIST).then(r => r ? r.json() : {}) : {};
  const c = await caches.open(APP);
  await Promise.all(Object.entries(FILES.files).map(async ([f, print]) => {
    const r = (had[f] === print && await old.match(f)) || await fetch(f, { cache: 'reload' });
    if (!r.ok) throw new Error(f + ' ' + r.status); await c.put(f, r);
  }));
  await c.put(LIST, new Response(JSON.stringify(FILES.files)));
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('amirnet-app-') && k !== APP) await caches.delete(k);
  const index = await (await caches.open(APP)).match('data/audio.json').then(r => r.json()), now = new Set(index.files.map(x => x[0])), c = await caches.open(SOUND);
  for (const q of await c.keys()) if (!now.has(q.url.split('/').pop())) await c.delete(q);                 // recordings that a newer version replaced
  await self.clients.claim();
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
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') { e.respondWith(font(q)); return; }
  if (u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (q.mode === 'navigate') { e.respondWith(kept(APP, new Request('index.html'))); return; }                 // the whole app is one page
  e.respondWith(kept(u.pathname.includes('/audio/') ? SOUND : APP, q, q.cache === 'reload'));
});
