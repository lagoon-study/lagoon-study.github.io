/* Recordings. Many short MP3 clips are packed into larger files; audio.json says which bytes hold which clip:
   { files: [[name, bytes]], w: [file, ...lengths of 50 words][], e: [file, ...lengths of 12 x 2 examples][], f: { id: [file, start, length] } }
   File names contain a fingerprint of their content, so an old copy in a cache can never be mixed with a new index. */
'use strict';
const player = new Audio(); player.preservesPitch = true; player.preload = 'auto';
const TEXTS = {};                                  // clip id -> what is said, read by the device's own voice if a file can't load
const packFiles = new Map(); let playTurn = 0, playBtn = null, clipURL = '', TTS = null, unlocked = false;
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

/* Browsers allow sound only after the first tap or key. iPhones also need to know that this is speech, not a ringtone: it then plays with the mute switch on. */
const unlock = () => { if (unlocked) return; unlocked = true; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } if (!playBtn) { player.src = SILENCE; player.play().catch(() => { }); } };
for (const e of ['pointerup', 'keydown', 'click']) addEventListener(e, unlock, true);

function audioFile(i) {                                                          // the bytes of one pack; a copy with the wrong size is fetched again
  const [name, size] = DATA.audio.files[i];
  if (!packFiles.has(i)) packFiles.set(i, (async () => {
    for (const cache of ['default', 'reload']) { const r = await fetch('audio/' + name, { cache }); if (!r.ok) throw new Error('audio ' + r.status); const b = await r.arrayBuffer(); if (b.byteLength === size) return b; }
    throw new Error('audio size');
  })().catch(e => { packFiles.delete(i); throw e; }));
  if (packFiles.size > 60) packFiles.delete(packFiles.keys().next().value);
  return packFiles.get(i);
}
/* clip names: w12 the word in row 12, a12 b12 c12 its examples, anything else as named in the index */
function clipAt(id) {
  const A = DATA.audio, m = /^([wab])(\d+)$/.exec(id); if (!m) return A.f[id];
  const i = +m[2], [per, rows, j] = m[1] === 'w' ? [A.wn, A.w, i % A.wn] : [A.en, A.e, (i % A.en) * 2 + (m[1] === 'b' ? 1 : 0)], r = rows[i / per | 0];
  return r && r[j + 1] ? [r[0], sum(r.slice(1, j + 1)), r[j + 1]] : null;
}
const clipText = id => { const m = /^([wabc])(\d+)$/.exec(id); return !m ? TEXTS[id] || '' : m[1] === 'w' ? WORDS[m[2]][0] : exampleOf(+m[2], 'abc'.indexOf(m[1])); };
const warm = id => { try { const c = clipAt(id); if (c) audioFile(c[0]).catch(() => { }); } catch (e) { } };

function mark(btn, state) { if (!btn) return; btn.classList.toggle('wait', state === 'wait'); btn.classList.toggle('on', state === 'on'); btn.setAttribute('aria-pressed', state === 'on'); }
function stopAudio() { playTurn++; player.pause(); try { speechSynthesis.cancel(); } catch (e) { } TTS?.stop?.(); mark(playBtn, ''); playBtn = null; }
/* Play one clip. Resolves true when it has ended, false when something else took over. */
async function play(id, { btn = null, rate = S.set.slow ? .82 : 1 } = {}) {
  stopAudio(); const turn = playTurn; playBtn = btn; mark(btn, 'wait');
  try {
    const c = clipAt(id); if (!c) throw new Error('no clip ' + id);
    const buf = await audioFile(c[0]); if (turn !== playTurn) return false;
    if (clipURL) URL.revokeObjectURL(clipURL);
    player.src = clipURL = URL.createObjectURL(new Blob([buf.slice(c[1], c[1] + c[2])], { type: 'audio/mpeg' }));
    player.defaultPlaybackRate = player.playbackRate = rate; await player.play(); if (turn !== playTurn) return false;
    mark(btn, 'on');
    await new Promise(r => { player.onended = player.onerror = r; player.onpause = () => (turn !== playTurn || player.ended) && r(); });
  } catch (e) {
    if (turn !== playTurn) return false;
    if (e?.name === 'NotAllowedError') { mark(btn, ''); playBtn = null; return false; }     // no tap yet: the person can press the button
    mark(btn, 'on'); await speak(clipText(id), rate, turn).catch(() => { });
  }
  if (turn === playTurn) { mark(btn, ''); playBtn = null; } return turn === playTurn;
}

/* Any other text: Claude's voice where it is offered, the device's own voice elsewhere */
const canSpeak = () => !!TTS || 'speechSynthesis' in window;
async function speak(text, rate = 1, turn = playTurn) {
  if (!text) return;
  if (TTS) { try { await TTS.speak(text.slice(0, 1990), { voice: 'airy', rate: clamp(rate, .7, 1.5), language: 'en' }); return; } catch (e) { if (turn !== playTurn) return; if (e?.code === 'not_granted') TTS = null; } }
  if (!('speechSynthesis' in window)) return;
  await new Promise(r => {
    const u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang));
    u.voice = v.find(v => /natural|premium|enhanced|samantha|google us/i.test(v.name)) || v.find(v => /en[-_]us/i.test(v.lang)) || v[0] || null; u.lang = 'en-US'; u.rate = rate * .95; u.onend = u.onerror = r; speechSynthesis.speak(u);
  });
}
async function say(text, btn, rate = S.set.slow ? .82 : 1) { stopAudio(); const turn = playTurn; playBtn = btn; mark(btn, 'on'); await speak(text, rate, turn).catch(() => { }); if (turn === playTurn) { mark(btn, ''); playBtn = null; } return turn === playTurn; }

/* buttons */
const playButton = (id, label, cls = '') => `<button class="spk ${cls}" data-do="play ${id}" aria-label="${esc(label)}">${ic('sound')}${ic('stop')}</button>`;
const wordSound = (i, cls = '') => playButton('w' + i, t('hearWord', { w: iso(WORDS[i][0]) }), cls);
const exampleSound = (i, j) => playButton('abc'[j] + i, t('hearSentence'), 'sm');
DO.play = (b, id, rate) => { if (b === playBtn) { stopAudio(); return; } play(id, { btn: b, ...(+rate ? { rate: +rate } : {}) }); };
DO.say = b => { if (b === playBtn) { stopAudio(); return; } say(b.dataset.t, b); };

/* A quiet tick for right and wrong answers, off unless the person switches it on */
let actx = null;
function tick(kind) {
  if (!S.set.fx) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
    const at = actx.currentTime, note = (f0, f1, d0, d, g) => { const o = actx.createOscillator(), a = actx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, at + d0); o.frequency.exponentialRampToValueAtTime(f1, at + d0 + d); a.gain.setValueAtTime(.0001, at + d0); a.gain.exponentialRampToValueAtTime(g, at + d0 + .012); a.gain.exponentialRampToValueAtTime(.0001, at + d0 + d); o.connect(a).connect(actx.destination); o.start(at + d0); o.stop(at + d0 + d + .02); };
    if (kind === 'ok') { note(620, 640, 0, .09, .045); note(930, 940, .07, .14, .04); } else note(240, 200, 0, .16, .05);
  } catch (e) { }
}
