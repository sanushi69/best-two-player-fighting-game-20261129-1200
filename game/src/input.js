// Wayang Duel — keyboard input. P1 on WASD + F/G/H, P2 on arrows + K/L/;
//. Held keys are a live set; pressed() catches single taps (jump, attacks).
const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', sweep: 'KeyG', special: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'KeyK', sweep: 'KeyL', special: 'Semicolon',
};

export function makeInput() {
  const held = new Set();
  const tapped = new Set();
  const api = {
    held, tapped,
    anyKey: false,
    onKeyDown(e) {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!held.has(e.code)) tapped.add(e.code);
      held.add(e.code);
      api.anyKey = true;
    },
    onKeyUp(e) { held.delete(e.code); },
    // Per-player view: { left, right, jump, block, jab, sweep, special, jumpTap, ...Tap }
    player(n) {
      const map = n === 1 ? P1_KEYS : P2_KEYS;
      const view = {};
      for (const [action, code] of Object.entries(map)) {
        view[action] = held.has(code);
        view[action + 'Tap'] = tapped.has(code);
      }
      return view;
    },
    endFrame() { tapped.clear(); },
  };
  return api;
}
