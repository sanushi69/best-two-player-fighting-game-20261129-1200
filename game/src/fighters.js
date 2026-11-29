// Ember & Tide - Rooftop Rivals: the two fighters.
// One clear job: who they are - looks, size and move stats - and how to make one.

const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'the Flame Fox',
    body: COL.ember,
    dark: COL.emberDark,
    light: COL.emberLight,
    cream: COL.emberCream,
    accent: COL.gold,
    height: 136,   // standing height in px
    width: 62,
    weight: 1.0,
    tagline: 'A stocky fox spirit. Quick jabs, a tail full of fire.',
  },
  tide: {
    id: 'tide',
    name: 'TIDE',
    title: 'the Heron',
    body: COL.tide,
    dark: COL.tideDark,
    light: COL.tideLight,
    cream: COL.tidePale,
    accent: '#8fd8ff',
    height: 158,   // taller and slimmer than Ember
    width: 52,
    weight: 0.92,
    tagline: 'A tall heron spirit. Long reach, patient and sharp.',
  },
};

// A live fighter in a match: position, health, state and timers.
function makeFighter(def, x, facing) {
  return {
    def,
    name: def.name,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,            // 1 faces right, -1 faces left
    hp: 100,
    rounds: 0,
    state: 'idle',     // idle | walk | jump | attack | block | hit | down | ko | win | intro
    t: 0,              // frames spent in this state
    attack: null,      // current move object from moves.js
    attackHit: false,  // whether this swing has already landed
    blocking: false,
    onGround: true,
    dashing: 0,        // frames of dash left
    dashDir: 0,
    lastTapDir: 0,     // for double-tap dash
    lastTapAt: 0,
    flash: 0,          // white hit-flash frames
    ai: false,         // driven by the demo AI on the title screen
    aiT: 0,
    walkPhase: 0,      // leg-swing animation phase
    bob: Math.random() * 6.28,
  };
}

function setState(f, state) {
  f.state = state;
  f.t = 0;
}

// A fighter can act only from these states.
function canAct(f) {
  return f.state === 'idle' || f.state === 'walk' || f.state === 'block';
}

// Turn both fighters to face each other.
function faceEachOther(a, b) {
  a.facing = a.x < b.x ? 1 : -1;
  b.facing = b.x < a.x ? 1 : -1;
}
