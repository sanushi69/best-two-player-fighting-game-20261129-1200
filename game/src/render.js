// Tidepool Tussle — everything drawn on the canvas.
// One job: make the fight readable at a glance, even shrunk to a contact
// sheet: big health bars, a timer, round pips, two fighters whose silhouettes
// and colours could never be confused, and hit sparks that land.
const Render = {
  ctx: null,
  init(canvas) { this.ctx = canvas.getContext('2d'); },

  draw() {
    const ctx = this.ctx;
    const g = Game;
    this.drawReef(ctx, g.frame);
    if (g.state === 'title') { this.drawTitleFighters(ctx, g.frame); this.drawTitle(ctx); return; }
    for (const f of g.fighters) this.drawFighter(ctx, f, g.frame);
    this.drawProjectiles(ctx);
    this.drawParticles(ctx);
    this.drawHud(ctx);
    if (g.state === 'intro' || g.state === 'fight' && g.stateT < 40) this.drawBanner(ctx, g.banner, g.bannerSub);
    if (g.state === 'roundEnd') this.drawBanner(ctx, g.banner, g.bannerSub);
    if (g.state === 'matchEnd') this.drawMatchEnd(ctx);
  },

  drawReef(ctx, frame) {
    const W = CFG.canvasWidth, H = CFG.canvasHeight;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, CFG.waterTop);
    grad.addColorStop(1, CFG.waterBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Sunlight shafts through the water.
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#bfefff';
    for (let i = 0; i < 4; i++) {
      const x = 120 + i * 220 + Math.sin(frame / 90 + i) * 12;
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x + 20, CFG.groundY); ctx.lineTo(x - 50, CFG.groundY);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Distant rocks and coral silhouettes.
    ctx.fillStyle = '#0a2f42';
    this.coral(ctx, 70, CFG.groundY, 0.9, '#0a2f42');
    this.coral(ctx, 900, CFG.groundY, 1.1, '#0a2f42');
    this.coral(ctx, 480, CFG.groundY, 0.6, '#0d3d55');
    // Swaying seaweed at the edges.
    ctx.strokeStyle = '#1d7a5a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const x = 18 + i * 14;
      const sway = Math.sin(frame / 45 + i * 1.3) * 12;
      ctx.beginPath();
      ctx.moveTo(x, CFG.groundY);
      ctx.quadraticCurveTo(x + sway, CFG.groundY - 55, x + sway * 1.6, CFG.groundY - 105);
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const x = CFG.canvasWidth - 18 - i * 14;
      const sway = Math.sin(frame / 50 + i) * 12;
      ctx.beginPath();
      ctx.moveTo(x, CFG.groundY);
      ctx.quadraticCurveTo(x + sway, CFG.groundY - 50, x + sway * 1.6, CFG.groundY - 95);
      ctx.stroke();
    }
    // Sand floor.
    ctx.fillStyle = CFG.sand;
    ctx.fillRect(0, CFG.groundY, W, H - CFG.groundY);
    ctx.fillStyle = CFG.sandDark;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.ellipse(60 + i * 78, CFG.groundY + 22 + (i % 3) * 14, 34, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Starfish and shells on the sand.
    this.starfish(ctx, 150, CFG.groundY + 48, '#e07a5f');
    this.starfish(ctx, 810, CFG.groundY + 40, '#f2b705');
    // Rising bubbles.
    ctx.strokeStyle = 'rgba(220,245,255,0.55)';
    ctx.lineWidth = 1.5;
    for (const b of Game.bubbles) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }
  },

  coral(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(x + i * 16 * s, y - 34 * s, 9 * s, 34 * s, i * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  starfish(ctx, x, y, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const a2 = a + Math.PI / 5;
      ctx.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10);
      ctx.lineTo(x + Math.cos(a2) * 4, y + Math.sin(a2) * 4);
    }
    ctx.closePath(); ctx.fill();
  },

  drawFighter(ctx, f, frame) {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing, 1);
    if (f.state === 'hitstun' && Math.floor(frame / 3) % 2 === 0) ctx.globalAlpha = 0.55;
    if (f.def.id === 'crab') this.drawCrab(ctx, f, frame);
    else this.drawOctopus(ctx, f, frame);
    ctx.restore();
    // Player tag above the fighter.
    if (!f.hideTag) {
      ctx.save();
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      const isP1 = f.def.id === 'crab';
      ctx.fillStyle = isP1 ? '#ffd9a0' : '#e3d4ff';
      ctx.fillText(isP1 ? 'P1' : 'P2', f.x, f.y - f.def.height - 34);
      ctx.restore();
    }
  },

  drawCrab(ctx, f, frame) {
    const bob = f.state === 'walk' ? Math.sin(frame / 6) * 2 : 0;
    const attacking = f.state === 'attack';
    const move = attacking ? f.def.moves[f.move] : null;
    const active = attacking && f.moveT >= move.startup && f.moveT < move.startup + move.active;
    ctx.translate(0, bob);
    if (f.state === 'ko') { ctx.rotate(Math.PI); ctx.translate(0, 10); }
    // Legs.
    ctx.strokeStyle = CFG.crabDark;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const lx = -26 + i * 6;
      const step = f.state === 'walk' ? Math.sin(frame / 5 + i * 2) * 4 : 0;
      ctx.beginPath(); ctx.moveTo(lx, -14); ctx.lineTo(lx - 12, 0 + step); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-lx, -14); ctx.lineTo(-lx + 12, 0 - step); ctx.stroke();
    }
    // Body: a wide orange dome.
    ctx.fillStyle = CFG.crabBody;
    ctx.beginPath();
    ctx.ellipse(0, -30, 46, 30, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = CFG.crabDark;
    ctx.beginPath(); ctx.ellipse(0, -30, 46, 30, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = CFG.crabBody;
    ctx.beginPath(); ctx.ellipse(0, -32, 46, 28, 0, Math.PI, 0); ctx.fill();
    // Shell block: pull the claws in and hunker.
    if (f.state === 'block') {
      ctx.fillStyle = '#f8e3b0';
      ctx.beginPath(); ctx.ellipse(0, -34, 40, 24, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, -34, 44, 27, 0, Math.PI, 0); ctx.stroke();
    }
    // Stalk eyes.
    ctx.strokeStyle = CFG.crabDark;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-14, -56); ctx.lineTo(-16, -68); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -56); ctx.lineTo(16, -68); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-16, -70, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -70, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c2733';
    const look = f.state === 'ko' ? 0 : 2.5;
    ctx.beginPath(); ctx.arc(-16 + look, -70, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16 + look, -70, 3, 0, Math.PI * 2); ctx.fill();
    // Claws: jab flicks the front claw, heavy grabs with both, special spins.
    const clawReach = active && f.move === 'jab' ? 26 : active && f.move === 'heavy' ? 18 : 0;
    const spin = attacking && f.move === 'special' ? Math.sin(f.moveT / 2) * 10 : 0;
    this.drawClaw(ctx, 40 + clawReach, -34 + spin, 15, f.move === 'heavy' && active);
    this.drawClaw(ctx, 30 - clawReach * 0.4, -20 - spin, 12, false);
    // Grin.
    ctx.strokeStyle = CFG.crabDark;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(8, -38, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  },

  drawClaw(ctx, x, y, r, open) {
    ctx.fillStyle = CFG.crabClaw;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = CFG.crabDark;
    ctx.beginPath();
    ctx.moveTo(x + r * 0.4, y - r * 0.4);
    ctx.lineTo(x + r * (open ? 1.5 : 1.1), y - r * 0.2);
    ctx.lineTo(x + r * 0.4, y + r * 0.5);
    ctx.closePath(); ctx.fill();
  },

  drawOctopus(ctx, f, frame) {
    const attacking = f.state === 'attack';
    const move = attacking ? f.def.moves[f.move] : null;
    const active = attacking && f.moveT >= move.startup && f.moveT < move.startup + move.active;
    const bob = f.state === 'walk' ? Math.sin(frame / 6 + 2) * 2 : Math.sin(frame / 40) * 2;
    ctx.translate(0, bob);
    if (f.state === 'ko') { ctx.rotate(Math.PI * 0.92); ctx.translate(6, 26); }
    // Tentacles: six waving arms; the heavy whip extends the front one.
    ctx.strokeStyle = CFG.octoDark;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const spread = -52 + i * 21;
      const wave = Math.sin(frame / 12 + i * 1.1) * 8;
      const extend = active && f.move === 'heavy' && i === 5 ? 95 : active && f.move === 'jab' && i === 5 ? 40 : 0;
      ctx.beginPath();
      ctx.moveTo(spread * 0.7, -18);
      ctx.quadraticCurveTo(spread * 0.7 + wave, -6, spread + wave * 1.4 + extend, 2);
      ctx.stroke();
      ctx.fillStyle = CFG.octoBelly;
      ctx.beginPath(); ctx.arc(spread + wave * 1.4 + extend, 2, 3, 0, Math.PI * 2); ctx.fill();
    }
    // Dome head.
    ctx.fillStyle = CFG.octoBody;
    ctx.beginPath();
    ctx.arc(0, -58, 44, Math.PI, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = CFG.octoDark;
    ctx.beginPath(); ctx.ellipse(0, -58, 44, 10, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = CFG.octoBody;
    ctx.beginPath(); ctx.arc(0, -60, 44, Math.PI, 0); ctx.closePath(); ctx.fill();
    // Ink-cloud block: curl into a dark ball.
    if (f.state === 'block') {
      ctx.fillStyle = CFG.inkColor;
      ctx.beginPath(); ctx.arc(0, -52, 40, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8f7bd8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -52, 40, 0, Math.PI * 2); ctx.stroke();
    } else {
      // Big eyes and a smug smile.
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(-16, -66, 11, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(16, -66, 11, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c2733';
      ctx.beginPath(); ctx.arc(-13, -66, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(19, -66, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = CFG.octoDark;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(2, -46, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
    // Ink-shot wind-up: a dark blob gathers at the mouth.
    if (attacking && f.move === 'special' && f.moveT < move.startup) {
      ctx.fillStyle = CFG.inkColor;
      ctx.beginPath(); ctx.arc(34, -52, 6 + f.moveT, 0, Math.PI * 2); ctx.fill();
    }
  },

  drawProjectiles(ctx) {
    for (const p of Game.projectiles) {
      ctx.fillStyle = CFG.inkColor;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a4a8a';
      ctx.beginPath(); ctx.arc(p.x - 3, p.y - 3, p.r * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  },

  drawParticles(ctx) {
    for (const p of Game.particles) {
      ctx.globalAlpha = Math.max(0, p.life / 30);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  drawHud(ctx) {
    const W = CFG.canvasWidth;
    const [a, b] = Game.fighters;
    this.healthBar(ctx, 24, 18, 400, 26, a, false);
    this.healthBar(ctx, W - 24 - 400, 18, 400, 26, b, true);
    // Timer.
    const secs = Math.max(0, Math.ceil(Game.timerFrames / 60));
    ctx.fillStyle = '#06222f';
    ctx.beginPath(); ctx.arc(W / 2, 34, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(W / 2, 34, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(secs), W / 2, 42);
    // Round pips under each health bar.
    this.roundPips(ctx, 24, 50, a);
    this.roundPips(ctx, W - 24, 50, b, true);
    // Cooldown meter under each bar.
    this.cooldownBar(ctx, 24, 70, a);
    this.cooldownBar(ctx, W - 24 - 140, 70, b);
    // Controls reminder at the bottom.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P1  A/D move · W jump · S block · F jab · G grab · H spin      P2  ←/→ move · ↑ jump · ↓ block · , jab · . whip · / ink', W / 2, CFG.canvasHeight - 8);
  },

  healthBar(ctx, x, y, w, h, f, rightAligned) {
    ctx.fillStyle = 'rgba(4,26,36,0.85)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#3d0c0c';
    ctx.fillRect(x, y, w, h);
    const frac = Math.max(0, f.hp / CFG.maxHealth);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    if (f.def.id === 'crab') { grad.addColorStop(0, '#ff8c42'); grad.addColorStop(1, '#e85d2f'); }
    else { grad.addColorStop(0, '#b79bf0'); grad.addColorStop(1, '#7b4fd0'); }
    ctx.fillStyle = grad;
    const bw = w * frac;
    if (rightAligned) ctx.fillRect(x + w - bw, y, bw, h);
    else ctx.fillRect(x, y, bw, h);
    // Low-health pulse.
    if (frac < 0.25 && Math.floor(Game.frame / 15) % 2 === 0) {
      ctx.strokeStyle = '#ff5d5d'; ctx.lineWidth = 2;
      ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = rightAligned ? 'right' : 'left';
    ctx.fillText(f.def.name + '  ·  ' + f.def.title, rightAligned ? x + w : x, y + h + 18);
  },

  roundPips(ctx, x, y, f, rightAligned) {
    for (let i = 0; i < CFG.roundsToWin; i++) {
      const px = rightAligned ? x - i * 22 : x + i * 22;
      ctx.fillStyle = i < f.roundsWon ? '#ffe066' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(px - (rightAligned ? 8 : -8), y, 7, 0, Math.PI * 2); ctx.fill();
    }
  },

  cooldownBar(ctx, x, y, f) {
    const move = f.def.moves.special;
    const frac = f.cooldown > 0 ? 1 - f.cooldown / move.cooldown : 1;
    ctx.fillStyle = 'rgba(4,26,36,0.6)';
    ctx.fillRect(x, y, 140, 6);
    ctx.fillStyle = frac >= 1 ? '#7ef0c1' : '#4d8ea8';
    ctx.fillRect(x, y, 140 * frac, 6);
  },

  drawBanner(ctx, big, small) {
    const W = CFG.canvasWidth;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(big, W / 2, 210);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#ffe066';
    ctx.fillText(small, W / 2, 248);
    ctx.restore();
  },

  drawMatchEnd(ctx) {
    const W = CFG.canvasWidth;
    ctx.fillStyle = 'rgba(4,26,36,0.55)';
    ctx.fillRect(0, 0, W, CFG.canvasHeight);
    this.drawBanner(ctx, Game.banner, Game.winner ? Game.winner.def.name + ' · ' + Game.winner.def.title : '');
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press R to rematch', W / 2, 300);
  },

  drawTitle(ctx) {
    const W = CFG.canvasWidth;
    ctx.fillStyle = 'rgba(4,26,36,0.30)';
    ctx.fillRect(0, 0, W, CFG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 16;
    ctx.font = 'bold 58px sans-serif';
    ctx.fillText('TIDEPOOL TUSSLE', W / 2, 150);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#ffe066';
    ctx.fillText('PINCER the crab  vs  INKY the octopus', W / 2, 188);
    ctx.fillStyle = '#fff';
    ctx.font = '17px sans-serif';
    ctx.fillText('A two-player fighting game on one keyboard · best of 3 rounds · 60 seconds', W / 2, 224);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press ENTER to fight', W / 2, 268);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('P1 — A/D move · W jump · S block · F jab · G pincer grab · H shell spin', W / 2, 320);
    ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , jab · . tentacle whip · / ink shot', W / 2, 344);
    ctx.fillText('Block to chip the hit. Read the long whip, then punish it.', W / 2, 380);
  },

  drawTitleFighters(ctx, frame) {
    const p1 = makeFighter(FIGHTERS.crab, 300, 1);
    const p2 = makeFighter(FIGHTERS.octopus, CFG.canvasWidth - 300, -1);
    p1.state = 'idle'; p2.state = 'idle';
    p1.hideTag = true; p2.hideTag = true;
    this.drawFighter(ctx, p1, frame);
    this.drawFighter(ctx, p2, frame);
  },
};
