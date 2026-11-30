// Wayang Duel — the two puppet fighters: their bodies, moves and state.
// Bayang (P1, black silhouette with gold trim) and Cahaya (P2, glowing amber
// silhouette) share this one fighter model; only their look and special differ.
import { CONFIG } from './config.js';

export function makeFighter(id, name, x, facing) {
  return {
    id, name, x, y: CONFIG.groundY, vx: 0, vy: 0,
    facing, // 1 = faces right, -1 = faces left
    health: CONFIG.maxHealth,
    roundsWon: 0,
    state: 'idle', // idle | walk | jump | block | jab | sweep | special | hit | ko
    stateFrame: 0,
    attackHasHit: false,
    blocking: false,
    specialCooldown: 0,
    flash: 0, // white hit-flash frames left
    armReach: 0, // 0..1, how far the puppet arms are extended this frame
    lean: 0, // body lean for walk / lunge poses
    slowTimer: 0, // frames of dark-screen slowness (Cahaya only, set by engine)
    speedMul: 1,
  };
}

export function moveOf(fighter) {
  if (fighter.state === 'jab') return CONFIG.moves.jab;
  if (fighter.state === 'sweep') return CONFIG.moves.sweep;
  if (fighter.state === 'special') return CONFIG.moves.special;
  return null;
}

// Start an attack if the fighter is free to act. Returns true when started.
export function startAttack(fighter, kind) {
  if (!['idle', 'walk'].includes(fighter.state)) return false;
  if (kind === 'special' && fighter.specialCooldown > 0) return false;
  fighter.state = kind;
  fighter.stateFrame = 0;
  fighter.attackHasHit = false;
  if (kind === 'special') fighter.specialCooldown = CONFIG.moves.special.cooldown;
  return true;
}

// Advance one attack's animation clock; returns 'done' when it ends.
export function advanceAttack(fighter) {
  const move = moveOf(fighter);
  if (!move) return 'done';
  fighter.stateFrame++;
  const total = move.startup + move.active + move.recovery;
  // Puppet arms extend during startup+active, fold back during recovery.
  if (fighter.stateFrame <= move.startup + move.active) {
    fighter.armReach = Math.min(1, fighter.stateFrame / Math.max(1, move.startup));
  } else {
    fighter.armReach = Math.max(0, 1 - (fighter.stateFrame - move.startup - move.active) / move.recovery);
  }
  if (fighter.stateFrame >= total) {
    fighter.state = 'idle';
    fighter.stateFrame = 0;
    fighter.armReach = 0;
    return 'done';
  }
  return 'active';
}

// Is the fighter's attack in its active (hitting) window this frame?
export function attackIsActive(fighter) {
  const move = moveOf(fighter);
  if (!move) return false;
  return fighter.stateFrame > move.startup && fighter.stateFrame <= move.startup + move.active;
}

// Apply a landed hit to the defender. Returns the hp actually lost.
export function applyHit(defender, move, attackerIsBayang, light) {
  let damage = move.damage;
  if (!attackerIsBayang && light >= CONFIG.lightBrightLine) damage += CONFIG.brightDamageBonus;
  if (defender.blocking && defender.state === 'block') {
    defender.health = Math.max(0, defender.health - CONFIG.blockChip);
    defender.x -= defender.facing * CONFIG.knockback * 0.3;
    return CONFIG.blockChip;
  }
  defender.health = Math.max(0, defender.health - damage);
  defender.state = 'hit';
  defender.stateFrame = 0;
  defender.flash = 6;
  defender.vx = -defender.facing * move.knock;
  return damage;
}
