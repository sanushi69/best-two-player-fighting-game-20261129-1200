// Ember & Tide - Rooftop Rivals: all sound, synthesised live with WebAudio.
// One clear job: punch thuds, whooshes, bells and a quiet music loop.
// No audio files: every sound is built from oscillators and filtered noise.

let audioCtx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

// Must be called from a user gesture at least once.
function ensureAudio() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

function tone(freq, dur, type, vol, slideTo) {
  if (!audioCtx || muted) return;
  const t0 = audioCtx.currentTime;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol || 0.2, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, filterFreq, slideTo) {
  if (!audioCtx || muted) return;
  const t0 = audioCtx.currentTime;
  const len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const flt = audioCtx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.setValueAtTime(filterFreq || 1200, t0);
  if (slideTo) flt.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  flt.Q.value = 1.2;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(vol || 0.3, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(flt);
  flt.connect(g);
  g.connect(audioCtx.destination);
  src.start(t0);
}

function sfx(name) {
  if (!audioCtx || muted) return;
  if (name === 'jab') { noiseBurst(0.07, 0.35, 900); tone(160, 0.08, 'triangle', 0.3, 70); }
  else if (name === 'sweep') { noiseBurst(0.14, 0.3, 500, 2400); tone(120, 0.12, 'triangle', 0.32, 55); }
  else if (name === 'uppercut') { noiseBurst(0.16, 0.35, 700, 2600); tone(90, 0.22, 'sawtooth', 0.2, 220); }
  else if (name === 'block') { tone(1250, 0.07, 'square', 0.12); tone(830, 0.09, 'square', 0.1); }
  else if (name === 'whoosh') { noiseBurst(0.09, 0.12, 1800, 500); }
  else if (name === 'jump') { noiseBurst(0.1, 0.08, 900, 2200); }
  else if (name === 'bell') { tone(880, 0.5, 'sine', 0.25); tone(1320, 0.4, 'sine', 0.12); }
  else if (name === 'ko') { tone(70, 0.6, 'sawtooth', 0.3, 35); noiseBurst(0.4, 0.4, 300, 90); tone(880, 0.7, 'sine', 0.22); }
  else if (name === 'roundwin') { tone(523, 0.15, 'triangle', 0.22); setTimeout(() => tone(659, 0.15, 'triangle', 0.22), 130); setTimeout(() => tone(784, 0.3, 'triangle', 0.24), 260); }
}

// A quiet pentatonic loop: low bass plucks and sparse high notes.
const MUSIC_BASS = [110, 0, 110, 0, 130.8, 0, 98, 0, 110, 0, 110, 0, 146.8, 0, 130.8, 0];
const MUSIC_LEAD = [440, 0, 523.25, 0, 0, 587.33, 0, 523.25, 440, 0, 0, 392, 0, 440, 523.25, 0];

function startMusic() {
  if (!audioCtx || musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted || !audioCtx) return;
    const i = musicStep % 16;
    const b = MUSIC_BASS[i];
    const l = MUSIC_LEAD[i];
    if (b) tone(b, 0.22, 'triangle', 0.1);
    if (l) tone(l, 0.3, 'sine', 0.07);
    musicStep++;
  }, 210);
}

function toggleMute() {
  muted = !muted;
  return muted;
}
