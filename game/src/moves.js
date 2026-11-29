// Ember & Tide - Rooftop Rivals: the move table and hit resolution.
// One clear job: what each attack does - reach, damage, timing - and when it lands.
// Timing is in frames at 60fps. Reach is in px from the attacker's centre.

const MOVES = {
  jab: {
    key: 'jab', label: 'Jab',
    startup: 4, active: 3, recovery: 8,
    range: 78, damage: 5, hitstop: 3, push: 3.5, launch: 0,
    knockdown: false, lunge: 2.5,
    sound: 'jab',
  },
  sweep: {
    key: 'sweep', label: 'Sweep Kick',
    startup: 10, active: 4, recovery: 16,
    range: 118, damage: 9, hitstop: 5, push: 6, launch: 0,
    knockdown: true, lunge: 4,
    sound: 'sweep',
  },
  uppercut: {
    key: 'uppercut', label: 'Uppercut',
    startup: 8, active: 5, recovery: 20,
    range: 80, damage: 13, hitstop: 6, push: 5, launch: -11,
    knockdown: false, lunge: 1.5,
    sound: 'uppercut',
  },
};

function moveTotal(m) {
  return m.startup + m.active + m.recovery;
}

// Begin an attack: the fighter commits to its full timing.
function startAttack(f, moveKey) {
  const m = MOVES[moveKey];
  f.attack = m;
  f.attackHit = false;
  f.vx = f.facing * m.lunge;
  setState(f, 'attack');
  sfx('whoosh');
}

// Is the attack in its active (can-hit) window right now?
function attackIsActive(f) {
  if (!f.attack) return false;
  const t = f.t;
  return t >= f.attack.startup && t < f.attack.startup + f.attack.active;
}

// Try to land the current swing on the opponent. Returns 'hit', 'blocked' or null.
function tryHit(attacker, defender) {
  const m = attacker.attack;
  if (!m || attacker.attackHit) return null;
  if (!attackIsActive(attacker)) return null;
  const dx = (defender.x - attacker.x) * attacker.facing;
  if (dx < -10 || dx > m.range) return null; // out of reach, or behind
  const verticalGap = Math.abs(defender.y - attacker.y);
  if (verticalGap > 130) return null; // jumped over it
  attacker.attackHit = true;
  const blocked = defender.state === 'block' && defender.facing === -attacker.facing;
  if (blocked) {
    defender.hp = Math.max(0, defender.hp - 1); // chip damage
    setState(defender, 'block');
    defender.t = 0;
    defender.blockstun = 10;
    defender.vx = attacker.facing * 2;
    spawnBlockSpark(defender.x - attacker.facing * 26, defender.y - 70);
    sfx('block');
    return 'blocked';
  }
  defender.hp = Math.max(0, defender.hp - m.damage);
  defender.flash = 5;
  defender.vx = attacker.facing * m.push;
  if (m.knockdown) {
    setState(defender, 'down');
    defender.vy = -6;
    defender.onGround = false;
  } else if (m.launch !== 0) {
    setState(defender, 'hit');
    defender.vy = m.launch;
    defender.onGround = false;
  } else {
    setState(defender, 'hit');
  }
  spawnHitSpark(defender.x - attacker.facing * 20, defender.y - 75, m.damage);
  spawnDamageNumber(defender.x, defender.y - 150, m.damage);
  hitstop = Math.max(hitstop, m.hitstop);
  if (m.damage >= 9) shake = Math.max(shake, m.damage >= 13 ? 9 : 6);
  sfx(m.sound);
  return 'hit';
}
