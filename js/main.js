/* Start: language, appearance and saved progress first, so the first picture is already right; then the page, then the extras. */
'use strict';
{
  loadState(); setLang(firstLang(), true); applyLook(); drawFrame();
  const s = $('#sheet'); s.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); }); s.addEventListener('click', e => { if (e.target === s) closeSheet(); });
  const start = async d => {
    if (d?.v === 3) { if (d.LS) LS = d.LS; if (d.FC) FC = d.FC; if (d.WF) WF = d.WF; if (d.round && !store.get('amirnet-round')) store.set('amirnet-round', d.round); }
    await loadLocalPacks(); startSync(); await route(); document.fonts?.ready.then(placePills); document.fonts?.addEventListener?.('loadingdone', placePills); startApp();
  };
  const hot = window.claude?.hot; try { hot?.snapshot(() => ({ v: 3, LS, FC, WF, round: store.get('amirnet-round') })); } catch (e) { }   // what is open survives an update of the page
  if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
  if (window.claude?.use) { claude.use('tts').then(x => { TTS = x; }).catch(() => { }); claude.use('sample').then(setAI).catch(() => { }); }
}
