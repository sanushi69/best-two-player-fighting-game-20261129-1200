// Ember & Tide - Rooftop Rivals: the match engine.
// One clear job: run the fight - states, physics, rounds, timer, hit-stop.
// Rendering lives in sprites.js and main.js; input lives in input.js.

let hitstop = 0;  // frames the whole fight freezes after a landed hit
let shake = 0;    // screen-shake strength, decays every frame

// The match. phase: title | intro | fight | roundEnd | matchEnd.
const G = {
  phase: 'title',
  p1: null,
  p2: null,
  round: 1,
  timeLeftFrames: ROUND_TIME * FPS,
  timeLeft: ROUND_TIME,
  phaseT: 0,      // frames in this phase
  banner: '',
  bannerSub: '',
  bannerColor: '#fff',
  roundWinner: null,
  matchWinner: null,
  slowmo: 0,      // frames of slow motion left (after a KO)
  helpOpen: false,
  frame: 0,
};

function newMatch() {
  G.p1 = makeFighter(FIGHTERS.ember, 420, 1);
  G.p2 = makeFighter(FIGHTERS.tide, 860, -1);
  G.p1.ghostHp = 100;
  G.p2.ghostHp = 100;
  G.p1.blockstun = 0;
  G.p2.blockstun = 0;
  G.round = 1;
  G.matchWinner = null;
  G.roundWinner = null;
  G.slowmo = 0;
  startRound();
}

function startRound() {
  const p1 = G.p1, p2 = G.p2;
  p1.x = 420; p1.y = GROUND_Y; p1.vx = 0; p1.vy = 0;
  p2.x = 860; p2.y = GROUND_Y; p2.vx = 0; p2.vy = 0;
  p1.hp = 100; p2.hp = 100;
  p1.ghostHp = 100; p2.ghostHp = 100;
  p1.ai = false; p2.ai = false;
  setState(p1, 'intro');
  setState(p2, 'intro');
  faceEachOther(p1, p2);
  G.timeLeftFrames = ROUND_TIME * FPS;
  G.timeLeft = ROUND_TIME;
  G.phase = 'intro';
  G.phaseT = 0;
  G.banner = 'ROUND ' + G.round;
  G.bannerSub = '';
  G.bannerColor = '#fff';
  sfx('bell');
}

function endRound(winner, how) {
  G.roundWinner = winner;
  if (winner) winner.rounds++;
  const loser = winner === G.p1 ? G.p2 : winner === G.p2 ? G.p1 : null;
  if (loser) setState(loser, 'ko');
  if (!winner) { // double KO: both fighters go down
    setState(G.p1, 'ko');
    setState(G.p2, 'ko');
  }
  if (winner) setState(winner, 'win');
  G.phase = 'roundEnd';
  G.phaseT = 0;
  G.slowmo = 80;
  if (how === 'ko') {
    G.banner = 'K.O.!';
    G.bannerSub = winner ? winner.name + ' takes the round' : '';
    G.bannerColor = COL.gold;
    sfx('ko');
  } else if (how === 'time') {
    G.banner = 'TIME UP';
    G.bannerSub = winner ? winner.name + ' takes the round' : 'Even - the round is replayed';
    G.bannerColor = '#fff';
    sfx('bell');
  } else {
    G.banner = 'DRAW';
    G.bannerSub = 'The round is replayed';
    G.bannerColor = '#fff';
    sfx('bell');
  }
}

function endMatch(winner) {
  G.matchWinner = winner;
  G.phase = 'matchEnd';
  G.phaseT = 0;
  G.banner = winner.name + ' WINS!';
  G.bannerSub = winner.def.title + ' rules the rooftop';
  G.bannerColor = winner === G.p1 ? COL.emberLight : COL.tideLight;
  sfx('roundwin');
}

// --- per-fighter update ----------------------------------------------------
function updateFighter(f, opp, intent, now) {
  f.t++;
  if (f.flash > 0) f.flash--;
  // Health-bar ghost drains toward the real value.
  f.ghostHp += (f.hp - f.ghostHp) * 0.06;
  if (Math.abs(f.ghostHp - f.hp) < 0.4) f.ghostHp = f.hp;

  if (f.state === 'ko' || f.state === 'win' || f.state === 'intro') {
    applyPhysics(f);
    return;
  }

  if (f.state === 'attack') {
    if (f.attack) tryHit(f, opp);
    if (f.t >= moveTotal(f.attack)) {
      f.attack = null;
      setState(f, 'idle');
    }
    applyPhysics(f);
    return;
  }

  if (f.state === 'hit') {
    if (f.onGround && f.t >= 12) setState(f, 'idle');
    applyPhysics(f);
    return;
  }

  if (f.state === 'down') {
    if (f.onGround && f.t >= 48) setState(f, 'idle');
    applyPhysics(f);
    return;
  }

  if (f.state === 'block') {
    if (f.blockstun > 0) f.blockstun--;
    if (!intent.block && f.blockstun <= 0) {
      f.blocking = false;
      setState(f, 'idle');
    }
    applyPhysics(f);
    return;
  }

  // idle / walk / jump: the fighter can act.
  if (!f.onGround) {
    // Air control.
    f.vx = intent.move * WALK_SPEED * 0.7;
    setState(f, 'jump');
    applyPhysics(f);
    return;
  }

  f.blocking = false;
  if (intent.block) {
    setState(f, 'block');
    f.blocking = true;
    applyPhysics(f);
    return;
  }
  if (intent.attack) {
    startAttack(f, intent.attack);
    applyPhysics(f);
    return;
  }
  if (intent.jump) {
    f.vy = JUMP_VEL;
    f.onGround = false;
    setState(f, 'jump');
    sfx('jump');
    applyPhysics(f);
    return;
  }
  if (intent.dashDir !== 0 && f.dashing <= 0) {
    f.dashing = 12;
    f.dashDir = intent.dashDir;
  }
  if (f.dashing > 0) {
    f.dashing--;
    f.vx = f.dashDir * DASH_SPEED;
    setState(f, 'walk');
  } else if (intent.move !== 0) {
    f.vx = intent.move * WALK_SPEED;
    setState(f, 'walk');
    f.walkPhase += 0.35;
  } else {
    f.vx = 0;
    setState(f, 'idle');
  }
  applyPhysics(f);
}

function applyPhysics(f) {
  if (!f.onGround) f.vy += GRAVITY;
  f.x += f.vx;
  f.y += f.vy;
  if (f.onGround) f.vx *= 0.7;
  if (f.y >= GROUND_Y) {
    f.y = GROUND_Y;
    f.vy = 0;
    if (!f.onGround) {
      f.onGround = true;
      if (f.state === 'jump') setState(f, 'idle');
    }
  }
  if (f.x < ARENA_LEFT) f.x = ARENA_LEFT;
  if (f.x > ARENA_RIGHT) f.x = ARENA_RIGHT;
}

// Keep the fighters from standing inside each other.
function separate(a, b) {
  const dx = b.x - a.x;
  const min = FIGHTER_HALF * 2;
  if (Math.abs(dx) < min && Math.abs(a.y - b.y) < 120) {
    const push = (min - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    a.x = Math.max(ARENA_LEFT, a.x - push * dir);
    b.x = Math.min(ARENA_RIGHT, b.x + push * dir);
  }
}

// --- whole-match update ----------------------------------------------------
function updateGame(now) {
  G.frame++;
  if (shake > 0) shake *= 0.88;
  if (shake < 0.3) shake = 0;
  updateParticles();

  if (G.phase === 'title') {
    // Demo spar behind the menu: the AI fights, health resets, nobody scores.
    if (hitstop > 0) { hitstop--; return; }
    updateFighter(G.p1, G.p2, aiIntent(G.p1, G.p2, now), now);
    updateFighter(G.p2, G.p1, aiIntent(G.p2, G.p1, now), now);
    separate(G.p1, G.p2);
    faceEachOther(G.p1, G.p2);
    if (G.p1.hp <= 0 || G.p2.hp <= 0) {
      G.p1.hp = 100; G.p2.hp = 100;
      G.p1.ghostHp = 100; G.p2.ghostHp = 100;
      G.p1.x = 420; G.p2.x = 860;
      setState(G.p1, 'idle');
      setState(G.p2, 'idle');
    }
    return;
  }

  if (G.phase === 'intro') {
    G.phaseT++;
    if (G.phaseT === 55) {
      G.banner = 'FIGHT!';
      G.bannerSub = '';
      sfx('bell');
    }
    if (G.phaseT >= 80) {
      G.phase = 'fight';
      G.phaseT = 0;
      G.banner = '';
      setState(G.p1, 'idle');
      setState(G.p2, 'idle');
    }
    return;
  }

  if (G.phase === 'fight') {
    if (hitstop > 0) { hitstop--; return; }
    const slow = G.slowmo > 0;
    if (slow) { G.slowmo--; if (G.frame % 2 !== 0) return; }
    G.timeLeftFrames--;
    G.timeLeft = Math.ceil(G.timeLeftFrames / FPS);
    const i1 = readIntent(G.p1, P1_KEYS, now);
    const i2 = readIntent(G.p2, P2_KEYS, now);
    updateFighter(G.p1, G.p2, i1, now);
    updateFighter(G.p2, G.p1, i2, now);
    separate(G.p1, G.p2);
    if (G.p1.state !== 'hit' && G.p1.state !== 'down' && G.p1.state !== 'ko'
      && G.p2.state !== 'hit' && G.p2.state !== 'down' && G.p2.state !== 'ko') {
      faceEachOther(G.p1, G.p2);
    }
    if (G.p1.hp <= 0 || G.p2.hp <= 0) {
      const winner = G.p1.hp <= 0 && G.p2.hp <= 0 ? null : G.p1.hp > 0 ? G.p1 : G.p2;
      endRound(winner, 'ko');
      return;
    }
    if (G.timeLeftFrames <= 0) {
      const winner = G.p1.hp === G.p2.hp ? null : G.p1.hp > G.p2.hp ? G.p1 : G.p2;
      endRound(winner, 'time');
    }
    return;
  }

  if (G.phase === 'roundEnd') {
    G.phaseT++;
    if (G.slowmo > 0) G.slowmo--;
    // The fighters hold their KO / win poses.
    if (G.phaseT >= 150) {
      if (G.roundWinner && G.roundWinner.rounds >= ROUNDS_TO_WIN) {
        endMatch(G.roundWinner);
      } else {
        if (G.roundWinner) G.round++;
        startRound();
      }
    }
    return;
  }

  if (G.phase === 'matchEnd') {
    G.phaseT++;
    if (G.slowmo > 0) G.slowmo--;
  }
}
