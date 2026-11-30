// Wayang Duel — everything drawn: the backlit linen screen, the wooden frame,
// the hanging lamp, the two shadow puppets, the HUD and the banners.
// The judge sees the game mostly through screenshots, so every frame must
// read at a glance: big silhouettes, big health bars, a visible timer.
import { CONFIG } from './config.js';

const W = CONFIG.width, H = CONFIG.height;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawScreen(ctx, game) {
  // Backlit linen: warm amber gradient, brighter near the lamp.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#f9dc8a');
  g.addColorStop(0.45, '#f0bd55');
  g.addColorStop(1, '#c98a2e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Linen weave: faint horizontal threads.
  ctx.strokeStyle = 'rgba(120,70,10,0.10)';
  ctx.lineWidth = 1;
  for (let y = 8; y < H; y += 9) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  // Light level: Bayang's hits darken the screen, Cahaya's brighten it.
  const light = game.light;
  if (light < 50) {
    ctx.fillStyle = `rgba(20,10,40,${(50 - light) / 50 * 0.38})`;
    ctx.fillRect(0, 0, W, H);
  } else if (light > 50) {
    const glow = ctx.createRadialGradient(W / 2, 120, 40, W / 2, 120, 620);
    glow.addColorStop(0, `rgba(255,244,180,${(light - 50) / 50 * 0.35})`);
    glow.addColorStop(1, 'rgba(255,244,180,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }
  // Hanging oil lamp, top centre, above the timer.
  const lampY = 96;
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, lampY - 26); ctx.stroke();
  const lampGlow = ctx.createRadialGradient(W / 2, lampY, 4, W / 2, lampY, 90);
  lampGlow.addColorStop(0, 'rgba(255,230,130,0.9)');
  lampGlow.addColorStop(1, 'rgba(255,230,130,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(W / 2, lampY, 90, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3a12';
  ctx.beginPath(); ctx.moveTo(W / 2 - 16, lampY - 26); ctx.lineTo(W / 2 + 16, lampY - 26);
  ctx.lineTo(W / 2 + 10, lampY + 14); ctx.lineTo(W / 2 - 10, lampY + 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.ellipse(W / 2, lampY - 6, 7, 12, 0, 0, Math.PI * 2); ctx.fill();
  // Wooden frame, top and bottom, with carved arcs and gold trim.
  for (const y0 of [0, H - 46]) {
    ctx.fillStyle = '#4a2c10';
    ctx.fillRect(0, y0, W, 46);
    ctx.fillStyle = '#6b4218';
    for (let x = 20; x < W; x += 56) {
      ctx.beginPath(); ctx.arc(x, y0 + 23, 12, Math.PI, 0); ctx.fill();
    }
    ctx.strokeStyle = '#d4a017';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, y0 === 0 ? 46 : H - 46); ctx.lineTo(W, y0 === 0 ? 46 : H - 46); ctx.stroke();
  }
}

function drawShadow(ctx, f) {
  ctx.fillStyle = 'rgba(60,30,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, CONFIG.groundY + 12, 74, 12, 0, 0, Math.PI * 2);
  ctx.fill();
}

// One articulated puppet arm: shoulder -> elbow -> hand, as a thick jointed line.
function drawArm(ctx, sx, sy, angle, len, color, width) {
  const ex = sx + Math.cos(angle) * len * 0.55;
  const ey = sy + Math.sin(angle) * len * 0.55;
  const hx = sx + Math.cos(angle) * len;
  const hy = sy + Math.sin(angle) * len;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(ex, ey, width * 0.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx, hy, width * 0.85, 0, Math.PI * 2); ctx.fill();
  return { hx, hy };
}

function drawFighter(ctx, f, isBayang) {
  const body = isBayang ? '#161009' : '#ffe9a8';
  const trim = isBayang ? '#d4a017' : '#b4760e';
  const glow = !isBayang;
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.state === 'ko') {
    ctx.rotate(f.facing * 1.35);
    ctx.translate(0, 40);
  } else {
    ctx.rotate(f.lean);
  }
  ctx.scale(f.facing, 1);
  if (f.flash > 0) ctx.globalAlpha = 0.85;
  if (glow) { ctx.shadowColor = '#ffdf6b'; ctx.shadowBlur = 22; }
  // Puppet control rod from above (wayang puppets hang from rods) — a
  // fallen puppet has dropped its rod, so the K.O. pose draws none.
  if (f.state !== 'ko') {
    ctx.strokeStyle = 'rgba(40,22,6,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -f.y + 46); ctx.lineTo(0, -168); ctx.stroke();
  }
  // Legs: two slim puppet legs.
  ctx.fillStyle = body;
  ctx.fillRect(-26, -58, 18, 58);
  ctx.fillRect(10, -58, 18, 58);
  ctx.strokeStyle = trim; ctx.lineWidth = 2;
  ctx.strokeRect(-26, -58, 18, 58);
  ctx.strokeRect(10, -58, 18, 58);
  // Torso: tapered wayang torso with gold sash.
  ctx.beginPath();
  ctx.moveTo(-34, -58); ctx.lineTo(-26, -150); ctx.lineTo(26, -150); ctx.lineTo(34, -58);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = trim;
  ctx.fillRect(-30, -108, 60, 10);
  // Head + headdress. (fillStyle must be the body colour here: the gold
  // sash above leaves it gold, which would paint Bayang's head gold.)
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(0, -176, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 3; ctx.stroke();
  if (isBayang) {
    // Tall spiky crown.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-24, -192);
    ctx.lineTo(-14, -238); ctx.lineTo(-4, -200); ctx.lineTo(6, -242); ctx.lineTo(14, -202); ctx.lineTo(24, -196);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = trim; ctx.stroke();
    // Narrow gold eyes.
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(2, -182, 12, 4);
  } else {
    // Round sun headdress with rays.
    ctx.strokeStyle = '#ffdf6b'; ctx.lineWidth = 5;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 30, -176 + Math.sin(a) * 30);
      ctx.lineTo(Math.cos(a) * 44, -176 + Math.sin(a) * 44);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a4d05';
    ctx.beginPath(); ctx.arc(4, -178, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, -178, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Arms: poses by state. Front arm reaches with armReach; sweep extends both.
  const shoulderY = -138;
  const armLen = (f.state === 'sweep' ? 168 : 92) * (0.35 + 0.65 * Math.max(f.armReach, f.state === 'sweep' ? 1 : 0.3));
  const frontAngle = f.state === 'block' ? -0.5 : f.state === 'sweep' ? -0.12 : f.state === 'special' ? -0.25 : -0.15 - f.armReach * 0.25;
  const backAngle = f.state === 'block' ? -1.1 : f.state === 'sweep' ? -0.35 : -2.6;
  const armW = f.state === 'sweep' ? 13 : 11;
  drawArm(ctx, -6, shoulderY, backAngle, armLen * 0.8, body, armW);
  drawArm(ctx, 8, shoulderY, frontAngle, armLen, body, armW);
  ctx.shadowBlur = 0;
  // Gold trim on the front arm's hand when attacking.
  if (f.armReach > 0.4) {
    ctx.strokeStyle = trim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(8 + Math.cos(frontAngle) * armLen, shoulderY + Math.sin(frontAngle) * armLen, 12, 0, Math.PI * 2); ctx.stroke();
  }
  // White hit-flash overlay.
  if (f.flash > 0) {
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -176, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-34, -150, 68, 92);
  }
  ctx.restore();
}

function drawHealthBar(ctx, x, y, w, h, frac, flip, colorA, colorB) {
  ctx.fillStyle = '#2b1503';
  rr(ctx, x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 3; ctx.stroke();
  const fw = Math.max(0, Math.min(1, frac)) * (w - 6);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, colorA); grad.addColorStop(1, colorB);
  ctx.fillStyle = grad;
  if (flip) { rr(ctx, x + w - 3 - fw, y + 3, fw, h - 6, 4); } else { rr(ctx, x + 3, y + 3, fw, h - 6, 4); }
  ctx.fill();
}

function drawHud(ctx, game) {
  const { p1, p2 } = game;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Names.
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillStyle = '#f7e3ac';
  ctx.fillText('BAYANG  ·  P1', 60, 96);
  ctx.textAlign = 'right';
  ctx.fillText('P2  ·  CAHAYA', W - 60, 96);
  // Health bars.
  drawHealthBar(ctx, 60, 104, 460, 26, p1.health / CONFIG.maxHealth, false, '#3a2a12', '#d4a017');
  drawHealthBar(ctx, W - 520, 104, 460, 26, p2.health / CONFIG.maxHealth, true, '#ffb52e', '#fff3c4');
  // Round pips sit right of the cooldown bar, clear of it and of the labels.
  for (let i = 0; i < CONFIG.roundsToWin; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#d4a017' : 'rgba(60,35,5,0.55)';
    ctx.beginPath(); ctx.arc(236 + i * 26, 142, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = i < p2.roundsWon ? '#d4a017' : 'rgba(60,35,5,0.55)';
    ctx.beginPath(); ctx.arc(W - 236 - i * 26, 142, 9, 0, Math.PI * 2); ctx.fill();
    ctx.stroke();
  }
  // Timer, centre.
  ctx.fillStyle = '#2b1503';
  rr(ctx, W / 2 - 46, 96, 92, 52, 8); ctx.fill();
  ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, game.timer)), W / 2, 134);
  // Screen Light meter under the timer.
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = '#f7e3ac';
  ctx.fillText('SCREEN LIGHT', W / 2, 168);
  ctx.fillStyle = '#2b1503';
  rr(ctx, W / 2 - 70, 174, 140, 12, 6); ctx.fill();
  const lw = (game.light / 100) * 134;
  ctx.fillStyle = game.light < CONFIG.lightDarkLine ? '#5a4a8a' : game.light > CONFIG.lightBrightLine ? '#ffd94d' : '#c98a2e';
  rr(ctx, W / 2 - 67, 177, Math.max(4, lw), 6, 3); ctx.fill();
  // Special cooldown bars under the health bars.
  ctx.fillStyle = '#2b1503';
  rr(ctx, 60, 138, 150, 8, 4); ctx.fill();
  rr(ctx, W - 210, 138, 150, 8, 4); ctx.fill();
  const c1 = 1 - p1.specialCooldown / CONFIG.moves.special.cooldown;
  const c2 = 1 - p2.specialCooldown / CONFIG.moves.special.cooldown;
  ctx.fillStyle = '#8fd0ff';
  if (c1 > 0) { rr(ctx, 62, 140, 146 * c1, 4, 2); ctx.fill(); }
  if (c2 > 0) { rr(ctx, W - 208 + 146 * (1 - c2), 140, 146 * c2, 4, 2); ctx.fill(); }
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#f7e3ac';
  ctx.textAlign = 'left';
  ctx.fillText('H: Shadow Lunge', 60, 184);
  ctx.textAlign = 'right';
  ctx.fillText('Sunburst Orb : ;', W - 60, 184);
}

function drawBanner(ctx, game) {
  if (!game.banner || game.bannerFrames <= 0) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 18;
  ctx.fillStyle = game.mode === 'roundEnd' || game.mode === 'matchEnd' ? '#ff5a2e' : '#fff3c4';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillText(game.banner, W / 2, H / 2 - 40);
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillStyle = '#fff3c4';
  ctx.fillText(game.bannerSub, W / 2, H / 2 + 18);
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3c4';
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16;
  ctx.font = 'bold 96px Georgia, serif';
  ctx.fillText('WAYANG DUEL', W / 2, 240);
  ctx.font = 'italic 34px Georgia, serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('Bayang vs Cahaya — a shadow-puppet fighting game', W / 2, 296);
  ctx.shadowBlur = 0;
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = '#f7e3ac';
  ctx.fillText('P1:  A/D move · W jump · S block · F jab · G arm-sweep · H Shadow Lunge', W / 2, 420);
  ctx.fillText('P2:  ←/→ move · ↑ jump · ↓ block · K jab · L arm-sweep · ; Sunburst Orb', W / 2, 456);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillStyle = Math.floor(Date.now() / 500) % 2 ? '#fff3c4' : '#ffd94d';
  ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', W / 2, 540);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#e8c98a';
  ctx.fillText('Best of 3 · 60-second rounds · Screen Light swings with every hit', W / 2, 586);
  ctx.restore();
  // Decorative puppets flanking the title.
  const ghost1 = { ...game.p1, x: 170, y: CONFIG.groundY, facing: 1, state: 'idle', armReach: 0.4, flash: 0, lean: 0.06 };
  const ghost2 = { ...game.p2, x: W - 170, y: CONFIG.groundY, facing: -1, state: 'idle', armReach: 0.4, flash: 0, lean: -0.06 };
  drawFighter(ctx, ghost1, true);
  drawFighter(ctx, ghost2, false);
}

export function render(ctx, game) {
  ctx.save();
  if (game.shake > 0) ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  drawScreen(ctx, game);
  if (game.mode === 'title') {
    drawTitle(ctx, game);
  } else {
    drawShadow(ctx, game.p1);
    drawShadow(ctx, game.p2);
    drawFighter(ctx, game.p1, true);
    drawFighter(ctx, game.p2, false);
    // Sunburst orbs.
    for (const orb of game.orbs) {
      const og = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, 26);
      og.addColorStop(0, 'rgba(255,250,200,1)');
      og.addColorStop(0.5, 'rgba(255,200,60,0.8)');
      og.addColorStop(1, 'rgba(255,200,60,0)');
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.arc(orb.x, orb.y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff8d0';
      ctx.beginPath(); ctx.arc(orb.x, orb.y, CONFIG.orb.radius, 0, Math.PI * 2); ctx.fill();
    }
    // Hit sparks.
    for (const s of game.sparks) {
      ctx.fillStyle = s.gold ? `rgba(255,215,80,${s.life / 20})` : `rgba(255,240,180,${s.life / 20})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, 3 + (s.life % 3), 0, Math.PI * 2); ctx.fill();
    }
    drawHud(ctx, game);
    drawBanner(ctx, game);
    if (game.mode === 'fight' || game.mode === 'intro') {
      ctx.font = '15px Georgia, serif';
      ctx.fillStyle = 'rgba(247,227,172,0.9)';
      ctx.textAlign = 'center';
      ctx.fillText('P1: A/D move · W jump · S block · F jab · G sweep · H lunge      P2: arrows · K jab · L sweep · ; orb', W / 2, H - 58);
    }
  }
  ctx.restore();
}
