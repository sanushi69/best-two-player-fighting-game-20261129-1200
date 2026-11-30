// Wayang Duel — staged scenes for the screenshots, plus the scripted self-test.
// Every screenshot is a real render of the game's own code in the browser:
// ?shot=fight|title|special|ko freezes one staged frame; ?selftest=1 plays
// scripted inputs through the real engine and reports PASS/FAIL in the DOM.
import { CONFIG } from './config.js';
import { makeFighter } from './fighters.js';

function setHealth(game, h1, h2) {
  game.p1.health = h1;
  game.p2.health = h2;
}

function freeze(game) {
  game.frozen = true;
  game.bannerFrames = 9999;
}

export function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  if (shot === 'title') {
    game.mode = 'title';
    freeze(game);
    return true;
  }
  game.mode = 'fight';
  game.round = 1;
  if (shot === 'fight') {
    // Mid-fight: Cahaya's long arm-sweep extended onto Bayang, sparks flying,
    // 78/62 hp. Fighters kept apart so the two silhouettes never merge.
    game.p1.x = 500; game.p2.x = 700;
    game.p1.facing = 1; game.p2.facing = -1;
    setHealth(game, 78, 62);
    game.timer = 47;
    game.light = 42;
    game.p2.state = 'sweep'; game.p2.stateFrame = 14; game.p2.armReach = 1;
    game.p1.state = 'hit'; game.p1.stateFrame = 2; game.p1.flash = 0;
    game.p1.lean = -0.18;
    game.p1.vx = -3;
    for (let i = 0; i < 14; i++) {
      game.sparks.push({ x: 515 + i * 5, y: 465 - (i % 4) * 14, vx: (i % 3) - 1, vy: -1, life: 16, gold: i % 2 === 0 });
    }
    freeze(game);
    return true;
  }
  if (shot === 'special') {
    // Cahaya's Sunburst orb mid-flight, Bayang lunging, 64/55 hp.
    game.p1.x = 430; game.p2.x = 880;
    game.p1.facing = 1; game.p2.facing = -1;
    setHealth(game, 64, 55);
    game.timer = 33;
    game.light = 72;
    game.p1.state = 'special'; game.p1.stateFrame = 10; game.p1.armReach = 0.9; game.p1.lean = 0.22;
    game.p2.state = 'special'; game.p2.stateFrame = 10; game.p2.armReach = 0.9;
    game.orbs.push({ x: 700, y: 470, vx: -9, owner: game.p2 });
    for (let i = 0; i < 8; i++) {
      game.sparks.push({ x: 690 + i * 5, y: 460 + (i % 3) * 10, vx: -1, vy: 0, life: 14, gold: true });
    }
    freeze(game);
    return true;
  }
  if (shot === 'ko') {
    // Round over: K.O. banner, Bayang takes round 1, Cahaya slumped.
    game.p1.x = 480; game.p2.x = 760;
    game.p1.facing = 1; game.p2.facing = -1;
    game.p1.roundsWon = 1;
    setHealth(game, 41, 0);
    game.timer = 12;
    game.light = 28;
    game.p2.state = 'ko'; game.p2.stateFrame = 30;
    game.mode = 'roundEnd';
    game.banner = 'K.O.!';
    game.bannerSub = 'BAYANG TAKES ROUND 1';
    freeze(game);
    return true;
  }
  return false;
}

// Scripted self-test: drives the real engine with synthetic inputs and
// returns an array of { name, pass } lines. Runs synchronously on load.
export function runSelfTest(game, input) {
  const results = [];
  const check = (name, cond) => results.push({ name, pass: !!cond });
  const frames = (n, p1keys = {}, p2keys = {}) => {
    for (let i = 0; i < n; i++) {
      game.step({ p1: fakeInput(p1keys), p2: fakeInput(p2keys), anyKey: false, endFrame() {} });
    }
  };
  const fakeInput = (keys) => ({
    left: !!keys.left, right: !!keys.right, jump: !!keys.jump, block: !!keys.block,
    jab: !!keys.jab, sweep: !!keys.sweep, special: !!keys.special,
    leftTap: !!keys.leftTap, rightTap: !!keys.rightTap, jumpTap: !!keys.jumpTap,
    blockTap: !!keys.blockTap, jabTap: !!keys.jabTap, sweepTap: !!keys.sweepTap,
    specialTap: !!keys.specialTap,
  });

  // 1. Title starts the match on any key.
  check('title starts match on key', game.mode === 'title');
  game.step({ p1: fakeInput({}), p2: fakeInput({}), anyKey: true, endFrame() {} });
  check('mode is intro after key', game.mode === 'intro');
  frames(95);
  check('mode is fight after intro', game.mode === 'fight');

  // 2. P1 walks right.
  const x0 = game.p1.x;
  frames(20, { right: true });
  check('P1 walks right', game.p1.x > x0 + 40);

  // 3. P1 jab damages P2 at close range.
  game.p1.x = game.p2.x - 60;
  const hpBefore = game.p2.health;
  frames(1, { jabTap: true });
  frames(12);
  check('P1 jab damages P2', game.p2.health < hpBefore);

  // 4. P2 block chips exactly 1 hp. First let P1's jab from test 3 finish,
  // so P1 is free to attack again (the game was right; the test was impatient).
  frames(10);
  game.p1.state = 'idle'; game.p1.stateFrame = 0; game.p1.attackHasHit = false;
  game.p1.x = game.p2.x - 60;
  game.p2.state = 'idle'; game.p2.blocking = false;
  const hpB = game.p2.health;
  frames(1, {}, { block: true });
  frames(1, { jabTap: true }, { block: true });
  frames(12, {}, { block: true });
  check('P2 block chips exactly 1hp', game.p2.health === hpB - 1);

  // 5. Special KOs at 5 hp and the banner names the winner. Same wait as
  // test 4: let P1's jab finish so the special can actually start.
  frames(10);
  game.p1.state = 'idle'; game.p1.stateFrame = 0; game.p1.attackHasHit = false;
  game.p2.health = 5; game.p2.state = 'idle'; game.p2.blocking = false;
  game.p1.x = game.p2.x - 70;
  game.p1.specialCooldown = 0;
  frames(1, { specialTap: true });
  frames(30);
  check('special KOs at 5hp', game.mode === 'roundEnd' && game.banner === 'K.O.!');
  check('KO banner names BAYANG', game.bannerSub.includes('BAYANG'));

  // 6. Next round starts.
  frames(160);
  check('next round starts (round 2, intro)', game.round === 2 && game.mode === 'intro');

  return results;
}
