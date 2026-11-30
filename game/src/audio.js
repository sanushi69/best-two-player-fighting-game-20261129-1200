// Wayang Duel — gamelan-style synthesised sound effects. No audio files:
// every sound is a WebAudio oscillator, so the game loads nothing over the network.
export function makeAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // A struck bronze key: sine + a high partial, fast decay (gamelan bonang).
  function pluck(freq, when, dur, vol) {
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + when;
    const o = ac.createOscillator();
    const o2 = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    o2.type = 'sine'; o2.frequency.value = freq * 2.76;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    const g2 = ac.createGain();
    g2.gain.setValueAtTime(vol * 0.3, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.5);
    o.connect(g).connect(ac.destination);
    o2.connect(g2).connect(ac.destination);
    o.start(t); o.stop(t + dur);
    o2.start(t); o2.stop(t + dur * 0.5);
  }
  const PENTA = [523.25, 587.33, 698.46, 783.99, 880.0]; // C D F G A, slendro-ish
  return {
    unlock() { ensure(); },
    hit() { pluck(196, 0, 0.12, 0.5); pluck(98, 0, 0.18, 0.4); },
    block() { pluck(392, 0, 0.08, 0.25); },
    sweep() { pluck(659.25, 0, 0.15, 0.3); pluck(523.25, 0.05, 0.15, 0.25); },
    special() { PENTA.forEach((f, i) => pluck(f, i * 0.05, 0.4, 0.25)); },
    orb() { pluck(1046.5, 0, 0.3, 0.3); },
    round() { pluck(523.25, 0, 0.3, 0.35); pluck(783.99, 0.1, 0.3, 0.35); },
    // The big gong that ends a round: low sine with a long bloom.
    gong() {
      const ac = ensure();
      if (!ac) return;
      const t = ac.currentTime;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine'; o.frequency.value = 82.4;
      g.gain.setValueAtTime(0.6, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
      o.connect(g).connect(ac.destination);
      o.start(t); o.stop(t + 1.6);
      pluck(329.63, 0, 1.2, 0.2);
    },
  };
}
