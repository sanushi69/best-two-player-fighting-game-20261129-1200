// Wayang Duel — the fight engine: rounds, timer, movement, hits, the Screen
// Light meter, the Sunburst orb, hitstop, knockback and the K.O. finish.
// Owns all mutable match state; render.js only draws it, shots.js stages it.
import { CONFIG } from './config.js';
import { makeFighter, startAttack, advanceAttack, attackIsActive, applyHit, moveOf } from './fighters.js';

export function makeGame(audio) {
  const game = {
    mode: 'title', // title | intro | fight | roundEnd | matchEnd
    round: 1,
    timer: CONFIG.roundTime,
    timerFrames: 0,
    light: CONFIG.lightStart,
    hitstop: 0,
    shake: 0,
    banner: '',
    bannerSub: '',
    bannerFrames: 0,
    orbs: [], // { x, y, vx, owner }
    sparks: [], // { x, y, vx, vy, life }
    p1: makeFighter(1, 'BAYANG', 420, 1),
    p2: makeFighter(2, 'CAHAYA', 860, -1),
    winner: null,
    audio,
    frozen: false, // staged screenshots: render one frozen frame, never advance

    startMatch() {
      this.p1.roundsWon = 0; this.p2.roundsWon = 0;
      this.round = 1;
      this.startRound();
    },
    startRound() {
      this.p1 = makeFighter(1, 'BAYANG', 420, 1);
      this.p2 = makeFighter(2, 'CAHAYA', 860, -1);
      this.timer = CONFIG.roundTime;
      this.timerFrames = 0;
      this.orbs = []; this.sparks = [];
      this.mode = 'intro';
      this.banner = `ROUND ${this.round}`;
      this.bannerSub = 'FIGHT!';
      this.bannerFrames = 90;
      this.audio.round();
    },
    endRound(winner) {
      this.winner = winner;
      winner.roundsWon++;
      this.mode = 'roundEnd';
      this.banner = 'K.O.!';
      this.bannerSub = `${winner.name} TAKES ROUND ${this.round}`;
      this.bannerFrames = 150;
      this.audio.gong();
      const loser = winner === this.p1 ? this.p2 : this.p1;
      loser.state = 'ko'; loser.stateFrame = 0;
    },
    endMatch() { this.mode = 'matchEnd'; },
  };

  // Wrap startRound so the rounds-won count survives the fighter rebuild.
  const rawStartRound = game.startRound.bind(game);
  game.startRound = () => {
    const w1 = game.p1.roundsWon, w2 = game.p2.roundsWon;
    rawStartRound();
    game.p1.roundsWon = w1; game.p2.roundsWon = w2;
  };

  function spawnSparks(x, y, n, gold) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 2 + Math.random() * 5;
      game.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, life: 14 + Math.random() * 8, gold });
    }
  }

  function stepFighter(f, foe, input) {
    if (f.state === 'ko') return;
    if (f.specialCooldown > 0) f.specialCooldown--;
    if (f.flash > 0) f.flash--;
    if (f.state === 'hit') {
      f.stateFrame++;
      if (f.stateFrame > 10) { f.state = 'idle'; f.stateFrame = 0; }
    }
    const speed = CONFIG.walkSpeed * (f.slowTimer > 0 ? CONFIG.darkSlow : 1);
    if (f.slowTimer > 0) f.slowTimer--;

    if (['jab', 'sweep', 'special'].includes(f.state)) {
      advanceAttack(f);
    } else if (f.state === 'hit') {
      // recovering from a hit: no input
    } else {
      f.blocking = !!input.block && f.y >= CONFIG.groundY;
      if (f.blocking) { f.state = 'block'; }
      else if (input.jumpTap && f.y >= CONFIG.groundY) {
        f.vy = CONFIG.jumpVelocity; f.state = 'jump';
      } else if (f.y < CONFIG.groundY) {
        // Airborne: keep the jump pose, allow air drift without re-grounding the state.
        f.state = 'jump';
        if (input.left) f.x -= speed * 0.7;
        if (input.right) f.x += speed * 0.7;
      } else if (input.left || input.right) {
        const dir = input.left ? -1 : 1;
        f.x += dir * speed;
        f.state = 'walk';
        f.lean = dir * 0.12;
        f.facing = foe.x > f.x ? 1 : -1;
      } else {
        f.state = 'idle';
        f.lean = 0;
      }
      if (input.jabTap) startAttack(f, 'jab');
      else if (input.sweepTap) { startAttack(f, 'sweep'); game.audio.sweep(); }
      else if (input.specialTap && startAttack(f, 'special')) {
        game.audio.special();
        if (f.id === 2) {
          game.orbs.push({ x: f.x + f.facing * 60, y: f.y - 130, vx: f.facing * CONFIG.orb.speed, owner: f });
          game.audio.orb();
        }
      }
    }

    // Physics: gravity, ground, knockback decay, stage bounds.
    f.vy += CONFIG.gravity;
    f.y += f.vy;
    if (f.y >= CONFIG.groundY) { f.y = CONFIG.groundY; f.vy = 0; if (f.state === 'jump') f.state = 'idle'; }
    f.x += f.vx;
    f.vx *= 0.8;
    if (Math.abs(f.vx) < 0.1) f.vx = 0;
    f.x = Math.max(90, Math.min(CONFIG.width - 90, f.x));
    // Face the foe whenever free.
    if (['idle', 'walk'].includes(f.state)) f.facing = foe.x > f.x ? 1 : -1;
  }

  function resolveHits(attacker, defender) {
    if (!attackIsActive(attacker) || attacker.attackHasHit) return;
    const move = moveOf(attacker);
    if (!move) return;
    const reach = move.range * (attacker.armReach || 1);
    const dist = Math.abs(defender.x - attacker.x);
    const verticalOk = Math.abs(defender.y - attacker.y) < 120;
    if (dist > reach + 46 || !verticalOk) return;
    attacker.attackHasHit = true;
    const wasBlocking = defender.blocking && defender.state === 'block';
    const lost = applyHit(defender, move, attacker.id === 1, game.light);
    // The Screen Light meter swings with every landed hit.
    game.light = Math.max(0, Math.min(100, game.light + (attacker.id === 1 ? -CONFIG.lightPerHit : CONFIG.lightPerHit)));
    if (attacker.id === 1 && game.light < CONFIG.lightDarkLine) defender.slowTimer = 120;
    const hx = defender.x - defender.facing * 30;
    spawnSparks(hx, defender.y - 130, wasBlocking ? 4 : 12, attacker.id === 2);
    game.hitstop = CONFIG.hitstopFrames;
    game.shake = 6;
    if (wasBlocking) game.audio.block(); else game.audio.hit();
    if (defender.health <= 0) game.endRound(attacker);
  }

  function stepOrbs() {
    for (const orb of game.orbs) {
      orb.x += orb.vx;
      if (Math.random() < 0.5) game.sparks.push({ x: orb.x, y: orb.y, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, life: 10, gold: true });
    }
    game.orbs = game.orbs.filter((orb) => {
      if (orb.x < 40 || orb.x > CONFIG.width - 40) return false;
      const foe = orb.owner === game.p1 ? game.p2 : game.p1;
      if (Math.abs(foe.x - orb.x) < 50 && Math.abs((foe.y - 110) - orb.y) < 90) {
        const wasBlocking = foe.blocking && foe.state === 'block';
        applyHit(foe, CONFIG.orb, orb.owner.id === 1, game.light);
        spawnSparks(orb.x, orb.y, 10, true);
        game.hitstop = CONFIG.hitstopFrames;
        if (wasBlocking) game.audio.block(); else game.audio.hit();
        if (foe.health <= 0) game.endRound(orb.owner);
        return false;
      }
      return true;
    });
  }

  game.step = (input) => {
    if (game.frozen) return;
    if (game.mode === 'title') {
      if (input.anyKey) { game.audio.unlock(); game.startMatch(); }
      return;
    }
    if (game.mode === 'intro') {
      game.bannerFrames--;
      if (game.bannerFrames <= 0) game.mode = 'fight';
      return;
    }
    if (game.mode === 'roundEnd') {
      game.bannerFrames--;
      game.p1.stateFrame++; game.p2.stateFrame++;
      if (game.bannerFrames <= 0) {
        if (game.winner.roundsWon >= CONFIG.roundsToWin) {
          game.mode = 'matchEnd';
          game.banner = `${game.winner.name} WINS THE DUEL`;
          game.bannerSub = 'Press any key to play again';
          game.bannerFrames = 9999;
        } else {
          game.round++;
          game.startRound();
        }
      }
      return;
    }
    if (game.mode === 'matchEnd') {
      if (input.anyKey) game.startMatch();
      return;
    }
    // mode === 'fight'
    if (game.hitstop > 0) { game.hitstop--; input.endFrame(); return; }
    if (game.shake > 0) game.shake--;
    game.timerFrames++;
    if (game.timerFrames >= 60) { game.timerFrames = 0; game.timer--; }
    if (game.timer <= 0) {
      game.timer = 0;
      const winner = game.p1.health >= game.p2.health ? game.p1 : game.p2;
      game.endRound(winner);
      input.endFrame();
      return;
    }
    stepFighter(game.p1, game.p2, input.p1);
    stepFighter(game.p2, game.p1, input.p2);
    resolveHits(game.p1, game.p2);
    if (game.mode === 'fight') resolveHits(game.p2, game.p1);
    stepOrbs();
    for (const s of game.sparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.3; s.life--; }
    game.sparks = game.sparks.filter((s) => s.life > 0);
    input.endFrame();
  };

  return game;
}
