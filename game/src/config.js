// Ember & Tide - Rooftop Rivals: shared constants for the whole game.
// One clear job: numbers every other file agrees on.

const W = 1280;          // logical canvas width
const H = 720;           // logical canvas height
const GROUND_Y = 600;    // rooftop floor line (fighters' feet rest here)
const FPS = 60;          // fixed update rate
const ROUND_TIME = 60;   // seconds per round
const ROUNDS_TO_WIN = 2; // first to 2 round wins takes the match
const GRAVITY = 0.9;     // px per frame squared
const WALK_SPEED = 3.4;  // px per frame
const DASH_SPEED = 9.5;  // px per frame while dashing
const JUMP_VEL = -15.5;  // initial vertical velocity
const ARENA_LEFT = 70;   // how far left a fighter may stand
const ARENA_RIGHT = 1210;// how far right a fighter may stand
const FIGHTER_HALF = 34; // half body width, used for separation
const DOUBLE_TAP_MS = 300; // window for a double-tap dash

// Colours the whole game shares.
const COL = {
  ember: '#e8641f',
  emberDark: '#a83c0e',
  emberLight: '#ffb347',
  emberCream: '#ffe3b3',
  tide: '#1f9aa8',
  tideDark: '#0f5f6e',
  tideLight: '#7fe3e0',
  tidePale: '#c8f2ee',
  gold: '#f2b544',
  ink: '#14101f',
};
