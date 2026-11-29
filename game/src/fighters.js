// Tidepool Tussle — the two fighters and their move data.
// One job: who the fighters are and what each of their moves does.
// Pincer the crab is a rushdown brawler: fast, short reach, must close in.
// Inky the octopus is a zoner: long reach, slow recovery, keeps you away.
// That range asymmetry is the match-up you learn: read the whip, punish it.
const FIGHTERS = {
  crab: {
    id: 'crab',
    name: 'PINCER',
    title: 'the Boxing Crab',
    color: CFG.crabBody,
    dark: CFG.crabDark,
    width: 92,
    height: 62,
    walkSpeed: CFG.walkSpeed + 0.4,
    moves: {
      jab:   { startup: 4,  active: 4,  recovery: 9,  range: 78,  damage: 5,  knockback: CFG.lightKnockback, height: 46 },
      heavy: { startup: 10, active: 5,  recovery: 19, range: 64,  damage: 13, knockback: CFG.heavyKnockback, height: 52 },
      special:{ startup: 8,  active: 14, recovery: 16, range: 96,  damage: 8,  knockback: CFG.specialKnockback, height: 50, dash: 7.5, cooldown: 150 },
    },
  },
  octopus: {
    id: 'octopus',
    name: 'INKY',
    title: 'the Tentacle Zoner',
    color: CFG.octoBody,
    dark: CFG.octoDark,
    width: 96,
    height: 96,
    walkSpeed: CFG.walkSpeed - 0.5,
    moves: {
      jab:   { startup: 6,  active: 4,  recovery: 11, range: 96,  damage: 4,  knockback: CFG.lightKnockback, height: 60 },
      heavy: { startup: 13, active: 6,  recovery: 22, range: 158, damage: 7,  knockback: CFG.heavyKnockback, height: 66 },
      special:{ startup: 14, active: 1,  recovery: 24, range: 0,   damage: 6,  knockback: CFG.specialKnockback, height: 40, projectile: true, cooldown: 170 },
    },
  },
};

/** A fresh fighter state for one side of the match. */
function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: CFG.groundY,
    vx: 0,
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    hp: CFG.maxHealth,
    roundsWon: 0,
    state: 'idle', // idle | walk | jump | block | attack | hitstun | ko
    stateT: 0,
    move: null,
    moveT: 0,
    hitDone: false,
    cooldown: 0,
    blocking: false,
    onGround: true,
    slowT: 0, // frames left slowed by ink
  };
}
