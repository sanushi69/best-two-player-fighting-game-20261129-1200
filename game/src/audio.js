// Tidepool Tussle — synthesized sound effects, no audio files.
// One job: every thud, splash and fanfare the game plays, made with WebAudio.
const AudioFX = {
  ctx: null,
  muted: false,
  ensure() {
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { /* headless or no audio: the game plays silent */ }
    return this.ctx;
  },
  tone(freq, dur, type, vol, slideTo) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol || 0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (e) { /* ignore audio errors */ }
  },
  noise(dur, vol, lowpass) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    try {
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass || 1200;
      const gain = ctx.createGain();
      gain.gain.value = vol || 0.2;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
    } catch (e) { /* ignore audio errors */ }
  },
  hit() { this.noise(0.09, 0.3, 900); this.tone(140, 0.1, 'square', 0.12, 60); },
  heavyHit() { this.noise(0.16, 0.4, 600); this.tone(90, 0.18, 'square', 0.18, 40); },
  block() { this.tone(620, 0.07, 'triangle', 0.14, 420); },
  whiff() { this.noise(0.07, 0.08, 2400); },
  splash() { this.noise(0.25, 0.15, 1800); this.tone(300, 0.2, 'sine', 0.08, 600); },
  inkShot() { this.tone(220, 0.25, 'sawtooth', 0.08, 90); },
  ko() { this.tone(523, 0.15, 'square', 0.14); setTimeout(() => this.tone(659, 0.15, 'square', 0.14), 140); setTimeout(() => this.tone(784, 0.4, 'square', 0.16), 280); },
  roundStart() { this.tone(440, 0.12, 'square', 0.12); setTimeout(() => this.tone(660, 0.2, 'square', 0.12), 120); },
};
