// Ember & Tide - Rooftop Rivals: keyboard and mouse input.
// One clear job: turn key presses and clicks into per-player intents.
// P1: A/D move, W jump, S block, F jab, G sweep, H uppercut.
// P2: arrows move/jump/block, comma jab, period sweep, slash uppercut.
// Double-tap a direction to dash. Mouse clicks the on-screen buttons.

const keys = {};       // currently held keys, by KeyboardEvent.code
const pressed = {};    // keys pressed since the last update (edge-triggered)

// Per-player key maps.
const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', sweep: 'KeyG', uppercut: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', sweep: 'Period', uppercut: 'Slash',
};

function held(code) { return !!keys[code]; }
function wasPressed(code) { return !!pressed[code]; }
function clearPressed() { for (const k in pressed) delete pressed[k]; }

function installInput(canvas, onClick) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Slash'].includes(e.code)) e.preventDefault();
    if (!keys[e.code]) pressed[e.code] = true;
    keys[e.code] = true;
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    onClick(x, y);
  });
}

// Read one fighter's intent this frame. Returns
// {move:-1|0|1, jump, block, attack:'jab'|'sweep'|'uppercut'|null, dashDir}.
function readIntent(f, map, now) {
  const intent = { move: 0, jump: false, block: false, attack: null, dashDir: 0 };
  if (held(map.left)) intent.move -= 1;
  if (held(map.right)) intent.move += 1;
  if (wasPressed(map.jump)) intent.jump = true;
  intent.block = held(map.block);
  if (wasPressed(map.jab)) intent.attack = 'jab';
  else if (wasPressed(map.sweep)) intent.attack = 'sweep';
  else if (wasPressed(map.uppercut)) intent.attack = 'uppercut';
  // Double-tap dash: a fresh press of a direction shortly after the last.
  for (const [code, dir] of [[map.left, -1], [map.right, 1]]) {
    if (wasPressed(code)) {
      if (f.lastTapDir === dir && now - f.lastTapAt < DOUBLE_TAP_MS) intent.dashDir = dir;
      f.lastTapDir = dir;
      f.lastTapAt = now;
    }
  }
  return intent;
}

// A tiny demo AI for the title screen: walk in, swing when close, block sometimes.
function aiIntent(f, opp, now) {
  const intent = { move: 0, jump: false, block: false, attack: null, dashDir: 0 };
  const dist = Math.abs(opp.x - f.x);
  f.aiT -= 1;
  if (f.aiT <= 0) {
    f.aiT = 18 + Math.floor(Math.random() * 30);
    f.aiChoice = Math.random();
  }
  const c = f.aiChoice || 0.5;
  if (dist > 120) {
    intent.move = opp.x > f.x ? 1 : -1;
    if (c < 0.12) intent.jump = true;
  } else if (dist < 55 && c < 0.18) {
    intent.move = opp.x > f.x ? -1 : 1; // back off sometimes
  } else if (c < 0.55) {
    intent.attack = c < 0.3 ? 'jab' : c < 0.45 ? 'sweep' : 'uppercut';
  } else if (c < 0.62 && opp.state === 'attack') {
    intent.block = true;
  }
  return intent;
}
