// Tidepool Tussle — keyboard input for two players on one keyboard.
// One job: turn raw key events into per-player intents the engine reads.
// P1 (crab): A/D move, W jump, S block, F jab, G heavy pincer grab, H shell-spin special.
// P2 (octopus): Arrow keys move/jump/block, , jab, . heavy tentacle whip, / ink-shot special.
const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', heavy: 'Period', special: 'Slash' },
};

const heldKeys = new Set();

function readHeldKeys() {
  const intent = { p1: { left: false, right: false, jump: false, block: false }, p2: { left: false, right: false, jump: false, block: false } };
  for (const [player, map] of Object.entries(KEYS)) {
    for (const [action, code] of Object.entries(map)) {
      if (action === 'jab' || action === 'heavy' || action === 'special') continue;
      intent[player][action] = heldKeys.has(code);
    }
  }
  return intent;
}

/** Edge-triggered presses since the last call (jab / heavy / special / jump). */
const pressedQueue = [];
function consumePresses() {
  const out = pressedQueue.splice(0, pressedQueue.length);
  return out;
}

function installKeyboard(onConfirm, onRematch) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    heldKeys.add(event.code);
    pressedQueue.push(event.code);
    if (event.code === 'Enter' && onConfirm) onConfirm();
    if (event.code === 'KeyR' && onRematch) onRematch();
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => heldKeys.delete(event.code));
  window.addEventListener('blur', () => heldKeys.clear());
}
