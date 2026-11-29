// Tidepool Tussle — the fight itself: loop, physics, combat, rounds.
// One job: turn two players' intents into a match with a winner.
// Hitstop freezes the action for a few frames on every clean hit, a block
// reads as a shell/curl with chip damage, and whiffed heavies are punishable.
const Game = {
  state: 'title', // title | intro | fight | roundEnd | matchEnd
  stateT: 0,
  round: 1,
  timerFrames: CFG.roundTimeSeconds * 60,
  fighters: [],
  projectiles: [],
  particles: [],
  bubbles: [],
  hitstop: 0,
  banner: '',
  bannerSub: '',
  winner: null,
  frame: 0,

  reset() {
    this.fighters = [
      makeFighter(FIGHTERS.crab, 280, 1),
      makeFighter(FIGHTERS.octopus, CFG.canvasWidth - 280, -1),
    ];
    this.projectiles = [];
    this.particles = [];
    this.bubbles = [];
    for (let i = 0; i < 26; i++) this.bubbles.push({ x: Math.random() * CFG.canvasWidth, y: Math.random() * CFG.canvasHeight, r: 2 + Math.random() * 5, speed: 0.3 + Math.random() * 0.7 });
    this.hitstop = 0;
    this.winner = null;
    this.frame = 0;
  },

  startMatch() {
    this.reset();
    this.round = 1;
    this.startRound();
  },

  startRound() {
    this.fighters[0].x = 280; this.fighters[1].x = CFG.canvasWidth - 280;
    for (const f of this.fighters) {
      f.y = CFG.groundY; f.vx = 0; f.vy = 0; f.hp = CFG.maxHealth;
      f.state = 'idle'; f.stateT = 0; f.move = null; f.cooldown = 0; f.slowT = 0;
    }
    this.fighters[0].facing = 1; this.fighters[1].facing = -1;
    this.projectiles = [];
    this.timerFrames = CFG.roundTimeSeconds * 60;
    this.state = 'intro';
    this.stateT = 0;
    this.banner = 'ROUND ' + this.round;
    this.bannerSub = 'PINCER  vs  INKY';
    AudioFX.roundStart();
  },

  /** One 60fps step. Called from the main loop; title screen idles the reef. */
  update() {
    this.frame++;
    this.updateAmbient();
    if (this.state === 'title') { this.updateParticles(); return; }
    if (this.hitstop > 0) { this.hitstop--; return; }
    this.stateT++;
    if (this.state === 'intro') {
      if (this.stateT > 75) { this.state = 'fight'; this.banner = 'FIGHT!'; this.stateT = 0; }
      return;
    }
    if (this.state === 'roundEnd' || this.state === 'matchEnd') {
      this.updateParticles();
      this.updateProjectiles();
      if (this.stateT > 110) {
        if (this.state === 'matchEnd') return;
        const champ = this.fighters.find((f) => f.roundsWon >= CFG.roundsToWin);
        if (champ) { this.state = 'matchEnd'; this.stateT = 0; this.winner = champ; this.banner = champ.def.name + ' WINS!'; this.bannerSub = 'Press R to rematch'; }
        else { this.round++; this.startRound(); }
      }
      return;
    }
    // state === 'fight'
    this.timerFrames--;
    if (this.timerFrames <= 0) { this.endRoundByTime(); return; }
    const intents = readHeldKeys();
    const presses = consumePresses();
    this.updateFighter(this.fighters[0], intents.p1, presses, 'p1');
    this.updateFighter(this.fighters[1], intents.p2, presses, 'p2');
    this.updateProjectiles();
    this.updateParticles();
    this.faceEachOther();
  },

  faceEachOther() {
    const [a, b] = this.fighters;
    if (a.state === 'idle' || a.state === 'walk') a.facing = a.x < b.x ? 1 : -1;
    if (b.state === 'idle' || b.state === 'walk') b.facing = b.x < a.x ? 1 : -1;
  },

  updateFighter(f, intent, presses, player) {
    const other = this.fighters.find((x) => x !== f);
    const keys = KEYS[player];
    f.stateT++;
    if (f.cooldown > 0) f.cooldown--;
    if (f.slowT > 0) f.slowT--;
    const speed = f.def.walkSpeed * (f.slowT > 0 ? 0.55 : 1);

    if (f.state === 'hitstun' || f.state === 'ko') {
      this.applyPhysics(f);
      if (f.state === 'hitstun' && f.stateT > f.hitstunFrames) { f.state = 'idle'; f.stateT = 0; }
      return;
    }
    if (f.state === 'attack') {
      f.moveT++;
      const move = f.def.moves[f.move];
      if (move.dash && f.moveT <= move.active) f.x += f.facing * move.dash;
      if (!f.hitDone && f.moveT >= move.startup && f.moveT < move.startup + move.active) {
        this.tryHit(f, other, move);
      }
      if (f.moveT >= move.startup + move.active + move.recovery) {
        f.state = 'idle'; f.stateT = 0; f.move = null;
      }
      this.applyPhysics(f);
      return;
    }

    // Idle / walk / jump / block: read fresh intent.
    f.blocking = intent.block && f.onGround;
    f.state = f.blocking ? 'block' : (f.onGround ? (intent.left || intent.right ? 'walk' : 'idle') : 'jump');
    if (intent.left) f.x -= speed;
    if (intent.right) f.x += speed;
    if (intent.jump && f.onGround) { f.vy = CFG.jumpVelocity; f.onGround = false; f.state = 'jump'; AudioFX.splash(); }
    for (const code of presses) {
      if (code === keys.jab) this.startMove(f, 'jab');
      else if (code === keys.heavy) this.startMove(f, 'heavy');
      else if (code === keys.special) this.startMove(f, 'special');
    }
    this.applyPhysics(f);
    // Keep fighters inside the arena and apart.
    f.x = Math.max(50, Math.min(CFG.canvasWidth - 50, f.x));
    const minGap = (f.def.width + other.def.width) / 2 - 18;
    if (Math.abs(f.x - other.x) < minGap && f.onGround && other.onGround) {
      f.x = other.x + (f.x < other.x ? -minGap : minGap);
    }
  },

  startMove(f, moveName) {
    if (f.state === 'attack' || f.state === 'hitstun' || f.state === 'ko') return;
    const move = f.def.moves[moveName];
    if (moveName === 'special' && f.cooldown > 0) return;
    if (moveName === 'special') f.cooldown = move.cooldown;
    f.state = 'attack';
    f.stateT = 0;
    f.move = moveName;
    f.moveT = 0;
    f.hitDone = false;
    AudioFX.whiff();
    if (move.projectile) {
      // Ink shot fires when the wind-up finishes.
      f.pendingShot = true;
    }
  },

  tryHit(att, def, move) {
    const reach = move.range + att.def.width / 2 + def.def.width / 2 - 30;
    const verticalOverlap = Math.abs(att.y - def.y) < move.height + 40;
    const inFront = (def.x - att.x) * att.facing > 0;
    const dist = Math.abs(def.x - att.x);
    if (!inFront || !verticalOverlap || dist > reach) return;
    att.hitDone = true;
    this.landHit(att, def, move);
  },

  landHit(att, def, move) {
    const blocked = def.blocking && def.onGround;
    const dmg = blocked ? CFG.blockChipDamage : move.damage;
    def.hp = Math.max(0, def.hp - dmg);
    const dir = att.facing;
    if (blocked) {
      def.x += dir * 2;
      AudioFX.block();
      this.spawnSparks(def.x - dir * (def.def.width / 2), def.y - 40, '#cfe8ff', 6);
    } else {
      def.state = 'hitstun';
      def.stateT = 0;
      def.hitstunFrames = move.damage >= 10 ? 17 : 11;
      def.x += dir * move.knockback;
      def.vx = dir * 1.5;
      this.hitstop = CFG.hitstopFrames;
      if (move.damage >= 10) AudioFX.heavyHit(); else AudioFX.hit();
      this.spawnSparks(def.x - dir * (def.def.width / 2), def.y - 50, '#ffe066', 12);
      if (def.hp <= 0) this.endRound(att);
    }
  },

  fireInkShot(att) {
    this.projectiles.push({
      x: att.x + att.facing * 60, y: att.y - 70, vx: att.facing * 6.5,
      owner: att, damage: att.def.moves.special.damage, r: 12,
    });
    AudioFX.inkShot();
  },

  updateProjectiles() {
    for (const p of this.projectiles) {
      p.x += p.vx;
      const target = this.fighters.find((f) => f !== p.owner);
      if (Math.abs(p.x - target.x) < 55 && Math.abs(p.y - (target.y - 50)) < 60) {
        if (target.blocking && target.onGround) {
          target.hp = Math.max(0, target.hp - CFG.blockChipDamage);
          AudioFX.block();
        } else {
          target.hp = Math.max(0, target.hp - p.damage);
          target.slowT = 150;
          target.state = 'hitstun'; target.stateT = 0; target.hitstunFrames = 12;
          this.hitstop = CFG.hitstopFrames;
          AudioFX.hit();
          this.spawnSparks(p.x, p.y, CFG.inkColor, 10);
          if (target.hp <= 0) this.endRound(p.owner);
        }
        p.dead = true;
      }
      if (p.x < -20 || p.x > CFG.canvasWidth + 20) p.dead = true;
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  },

  spawnSparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.5 + Math.random() * 3.5;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 22 + Math.random() * 10, color, r: 2 + Math.random() * 3.5 });
    }
  },

  updateParticles() {
    for (const p of this.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life--; }
    this.particles = this.particles.filter((p) => p.life > 0);
  },

  updateAmbient() {
    for (const b of this.bubbles) {
      b.y -= b.speed;
      b.x += Math.sin((this.frame + b.y) / 40) * 0.3;
      if (b.y < -10) { b.y = CFG.canvasHeight + 10; b.x = Math.random() * CFG.canvasWidth; }
    }
  },

  applyPhysics(f) {
    f.vy += CFG.gravity;
    f.y += f.vy;
    f.x += f.vx;
    f.vx *= 0.85;
    if (f.y >= CFG.groundY) { f.y = CFG.groundY; f.vy = 0; f.onGround = true; }
    else f.onGround = false;
    if (f.state === 'attack' && f.move && f.def.moves[f.move].projectile && f.pendingShot && f.moveT >= f.def.moves[f.move].startup) {
      f.pendingShot = false;
      this.fireInkShot(f);
    }
  },

  endRoundByTime() {
    const [a, b] = this.fighters;
    if (a.hp === b.hp) { // a draw: replay the round, no pip
      this.banner = 'DRAW';
      this.bannerSub = 'Round replayed';
      this.state = 'roundEnd'; this.stateT = 0;
      return;
    }
    this.endRound(a.hp > b.hp ? a : b);
  },

  endRound(winner) {
    const loser = this.fighters.find((f) => f !== winner);
    loser.state = 'ko'; loser.stateT = 0; loser.hp = 0;
    winner.roundsWon++;
    winner.state = 'idle'; winner.stateT = 0;
    this.banner = 'K.O.!';
    this.bannerSub = winner.def.name + ' takes round ' + this.round;
    this.state = 'roundEnd';
    this.stateT = 0;
    AudioFX.ko();
    this.spawnSparks(loser.x, loser.y - 60, '#ffe066', 26);
  },
};
