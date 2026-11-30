// Wayang Duel — shared tuning numbers. One place for every magic number
// the engine, fighters and renderer agree on, so a balance change is one edit.
export const CONFIG = {
  width: 1280,
  height: 720,
  groundY: 600,
  gravity: 0.9,
  walkSpeed: 4.2,
  jumpVelocity: -15,
  roundTime: 60,
  roundsToWin: 2,
  maxHealth: 100,
  // Screen Light meter: 0 (dark) .. 100 (bright). Bayang's hits darken it,
  // Cahaya's hits brighten it. Dark slows Cahaya, bright sharpens her damage.
  lightStart: 50,
  lightDarkLine: 35,
  lightBrightLine: 65,
  lightPerHit: 8,
  darkSlow: 0.85,
  brightDamageBonus: 2,
  hitstopFrames: 5,
  blockChip: 1,
  knockback: 6,
  moves: {
    jab:   { range: 78,  damage: 5,  startup: 4, active: 3, recovery: 10, knock: 3 },
    sweep: { range: 178, damage: 10, startup: 12, active: 4, recovery: 30, knock: 9 },
    special: { range: 90, damage: 12, startup: 8, active: 6, recovery: 26, knock: 12, cooldown: 240 },
  },
  orb: { speed: 9, damage: 8, radius: 14 },
};
