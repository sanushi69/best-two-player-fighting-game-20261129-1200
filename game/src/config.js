// Tidepool Tussle — arena and balance constants.
// One job: every number the game tunes lives here, so the engine, the
// fighters and the renderer all read the same truth.
const CFG = {
  canvasWidth: 960,
  canvasHeight: 540,
  groundY: 470,
  gravity: 0.65,
  walkSpeed: 3.4,
  jumpVelocity: -11.5,
  roundTimeSeconds: 60,
  roundsToWin: 2,
  maxHealth: 100,
  hitstopFrames: 5,
  blockChipDamage: 1,
  // Knockback in pixels per hit, by move weight.
  lightKnockback: 4,
  heavyKnockback: 9,
  specialKnockback: 6,
  // Colours: teal water against warm sand, orange crab vs violet octopus.
  waterTop: '#0e6f8e',
  waterBottom: '#083a52',
  sand: '#e8c98a',
  sandDark: '#c9a45e',
  crabBody: '#e85d2f',
  crabDark: '#b23c17',
  crabClaw: '#f47b45',
  octoBody: '#7b4fd0',
  octoDark: '#4e2a96',
  octoBelly: '#b79bf0',
  inkColor: '#241a3d',
};
