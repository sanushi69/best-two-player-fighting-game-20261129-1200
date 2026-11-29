// Ember & Tide - Rooftop Rivals: everything the eye sees.
// One clear job: draw the stage, the fighters, the sparks and the HUD.
// Fighters are drawn procedurally (no image assets) in local space facing +x;
// the caller flips them with scale(facing, 1).

// --- helpers ---------------------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}
function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

// --- the stage -------------------------------------------------------------
function drawStage(ctx, time) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#241a4d');
  sky.addColorStop(0.55, '#7a3b6e');
  sky.addColorStop(0.85, '#e8703f');
  sky.addColorStop(1, '#f2a65a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y + 2);
  // Moon and its glow.
  ctx.fillStyle = 'rgba(255, 236, 190, 0.25)';
  ellipse(ctx, 1010, 130, 78, 78);
  ctx.fillStyle = '#ffedbe';
  ellipse(ctx, 1010, 130, 52, 52);
  ctx.fillStyle = '#f2d491';
  ellipse(ctx, 992, 118, 9, 9);
  ellipse(ctx, 1028, 142, 12, 12);
  ellipse(ctx, 1018, 108, 6, 6);
  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 40; i++) {
    const sx = (i * 317) % W, sy = (i * 173) % 220;
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.001 + i));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Far skyline.
  ctx.fillStyle = '#3a2a5e';
  let x = 0;
  for (let i = 0; i < 14; i++) {
    const bw = 60 + ((i * 53) % 70), bh = 120 + ((i * 97) % 180);
    ctx.fillRect(x, GROUND_Y - bh, bw, bh);
    x += bw + 14;
  }
  // Near skyline, darker, with lit windows. Kept low on purpose: the
  // fighters stand in front of the sunset band, never inside the buildings.
  ctx.fillStyle = '#241a3d';
  x = -20;
  for (let i = 0; i < 11; i++) {
    const bw = 70 + ((i * 41) % 60), bh = 40 + ((i * 71) % 80);
    ctx.fillRect(x, GROUND_Y - bh, bw, bh);
    ctx.fillStyle = 'rgba(255, 205, 110, 0.85)';
    for (let wy = GROUND_Y - bh + 12; wy < GROUND_Y - 14; wy += 24) {
      for (let wx = x + 10; wx < x + bw - 10; wx += 20) {
        if ((wx * 7 + wy * 13) % 5 < 2) ctx.fillRect(wx, wy, 7, 9);
      }
    }
    ctx.fillStyle = '#241a3d';
    x += bw + 22;
  }
  // Warm horizon glow behind the fighters so they read against the city.
  const glow = ctx.createLinearGradient(0, 420, 0, GROUND_Y);
  glow.addColorStop(0, 'rgba(242, 166, 90, 0)');
  glow.addColorStop(1, 'rgba(242, 166, 90, 0.28)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 420, W, GROUND_Y - 420);
  // Rooftop floor: dark tiles with a warm edge and a parapet line.
  ctx.fillStyle = '#2b2140';
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = '#3d2f5c';
  for (let tx = 0; tx < W; tx += 64) ctx.fillRect(tx, GROUND_Y, 2, H - GROUND_Y);
  ctx.fillStyle = '#f2a65a';
  ctx.fillRect(0, GROUND_Y, W, 4);
  ctx.fillStyle = 'rgba(242, 166, 90, 0.18)';
  ctx.fillRect(0, GROUND_Y + 4, W, 26);
  drawLanterns(ctx, time);
}

function drawLanterns(ctx, time) {
  // Two paper lanterns hanging from wires, swaying gently, glowing warm.
  const spots = [[180, 96], [1120, 120]];
  for (const [lx, baseY] of spots) {
    const sway = Math.sin(time * 0.0011 + lx) * 6;
    ctx.strokeStyle = '#14101f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx + sway, baseY - 26);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 170, 60, 0.22)';
    ellipse(ctx, lx + sway, baseY, 52, 52);
    ctx.fillStyle = '#ff5a3c';
    ellipse(ctx, lx + sway, baseY, 26, 30);
    ctx.fillStyle = '#ffd23d';
    ellipse(ctx, lx + sway, baseY, 18, 22);
    ctx.fillStyle = '#14101f';
    ctx.fillRect(lx + sway - 8, baseY - 34, 16, 6);
    ctx.fillRect(lx + sway - 8, baseY + 28, 16, 6);
  }
}

// --- the fighters ----------------------------------------------------------
// Pose inputs: lean (px forward), crouch (0..1), armReach (0..1 jab),
// legReach (0..1 sweep), armUp (0..1 uppercut), guard (0..1 block),
// air (0..1 jump tuck), lying (0..1 KO), cheer (0..1 win pose).
function drawFighter(ctx, f, time) {
  const d = f.def;
  const isEmber = d.id === 'ember';
  const h = d.height;
  const bob = Math.sin(time * 0.004 + f.bob) * (f.state === 'idle' ? 2 : 0);
  let lean = 0, crouch = 0, armReach = 0, legReach = 0, armUp = 0, guard = 0, air = 0, lying = 0, cheer = 0;
  if (f.state === 'walk') lean = 6;
  if (f.state === 'jump' || !f.onGround) air = 1;
  if (f.state === 'attack' && f.attack) {
    const p = f.t / moveTotal(f.attack);
    if (f.attack.key === 'jab') armReach = Math.sin(Math.min(1, p * 1.4) * Math.PI);
    if (f.attack.key === 'sweep') { legReach = Math.sin(Math.min(1, p * 1.3) * Math.PI); crouch = 0.7; lean = 14; }
    if (f.attack.key === 'uppercut') { armUp = Math.sin(Math.min(1, p * 1.3) * Math.PI); lean = -6; }
  }
  if (f.state === 'block') guard = 1;
  if (f.state === 'hit') lean = -14;
  if (f.state === 'down' || f.state === 'ko') lying = 1;
  if (f.state === 'win') cheer = 1;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake * 0.5);

  // Warm pool of light under the fighter, so a downed fighter still reads
  // against the dark rooftop floor.
  const pool = ctx.createRadialGradient(0, 2, 4, 0, 2, 70);
  pool.addColorStop(0, 'rgba(255, 190, 110, 0.30)');
  pool.addColorStop(1, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = pool;
  ellipse(ctx, 0, 2, 70, 14);
  // Ground shadow.
  ctx.fillStyle = 'rgba(10, 6, 20, 0.45)';
  const shScale = f.onGround ? 1 : 0.55;
  ellipse(ctx, 0, 4, 46 * shScale, 8 * shScale);

  if (lying > 0.5) {
    drawLying(ctx, f, d, isEmber);
    ctx.restore();
    return;
  }

  const hipY = -h * 0.52 + crouch * 14 + (air ? 0 : 0);
  const chestY = -h * 0.78 + crouch * 10;
  const headY = -h * 0.94 + crouch * 8 + bob;
  const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 12 : 0;

  ctx.translate(lean, 0);

  if (isEmber) {
    // Bushy tail with a flame tip, wagging.
    const wag = Math.sin(time * 0.006 + f.bob) * 6;
    ctx.fillStyle = d.body;
    ctx.beginPath();
    ctx.ellipse(-38 - wag * 0.4, -52 + wag * 0.2, 26, 13, -0.5 + wag * 0.01, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COL.gold;
    ctx.beginPath();
    ctx.ellipse(-56 - wag * 0.5, -60 + wag * 0.3, 12, 8, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Heron wing cape, folded behind.
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.ellipse(-24, -62, 26, 34, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.body;
    ctx.beginPath();
    ctx.ellipse(-22, -60, 20, 28, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs.
  ctx.fillStyle = d.dark;
  const legH = 34 - crouch * 12;
  rr(ctx, -16 + legSwing * 0.4, hipY, 13, legH, 6);
  rr(ctx, 4 - legSwing * 0.4, hipY, 13, legH, 6);
  if (legReach > 0) {
    // Sweep leg stretched forward, low.
    ctx.fillStyle = d.body;
    ctx.save();
    ctx.translate(8, hipY + 6);
    ctx.rotate(-0.25 - legReach * 0.35);
    rr(ctx, 0, -7, 58 * legReach + 10, 13, 6);
    ctx.restore();
    ctx.fillStyle = d.cream;
    ellipse(ctx, 62 * legReach + 8, hipY - 2, 8, 7);
  }
  // Torso.
  ctx.fillStyle = d.body;
  rr(ctx, -24, chestY, 48, h * 0.3 + 6, 16);
  ctx.fillStyle = d.cream;
  rr(ctx, -6, chestY + 4, 26, h * 0.24, 12);
  // Head.
  ctx.fillStyle = d.body;
  if (isEmber) {
    ellipse(ctx, 10, headY, 21, 18);
    // Fox ears.
    poly(ctx, [[-4, headY - 12], [2, headY - 34], [12, headY - 14]]);
    poly(ctx, [[14, headY - 14], [24, headY - 32], [28, headY - 10]]);
    ctx.fillStyle = d.cream;
    ellipse(ctx, 22, headY + 4, 10, 8); // muzzle
    ctx.fillStyle = COL.ink;
    ellipse(ctx, 30, headY + 2, 3, 3); // nose
    ctx.fillStyle = '#fff';
    ellipse(ctx, 12, headY - 4, 3.5, 4.5); // eye
    ctx.fillStyle = COL.ink;
    ellipse(ctx, 13, headY - 4, 1.8, 2.4);
  } else {
    // Long heron neck and head.
    ctx.fillStyle = d.body;
    rr(ctx, 8, headY - 16, 12, 30, 6);
    ellipse(ctx, 16, headY - 18, 15, 12);
    // Beak.
    ctx.fillStyle = COL.gold;
    poly(ctx, [[28, headY - 22], [52, headY - 16], [28, headY - 12]]);
    // Crest feather.
    ctx.fillStyle = d.light;
    poly(ctx, [[6, headY - 28], [-8, headY - 44], [12, headY - 30]]);
    ctx.fillStyle = '#fff';
    ellipse(ctx, 18, headY - 20, 3.5, 4.5);
    ctx.fillStyle = COL.ink;
    ellipse(ctx, 19, headY - 20, 1.8, 2.4);
  }
  // Arms.
  if (cheer > 0.5) {
    ctx.strokeStyle = d.body;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, chestY + 8); ctx.lineTo(26, chestY - 34);
    ctx.moveTo(-2, chestY + 8); ctx.lineTo(-22, chestY - 30);
    ctx.stroke();
  } else if (armUp > 0) {
    ctx.strokeStyle = d.body;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, chestY + 8);
    ctx.lineTo(16 + armUp * 6, chestY - 34 - armUp * 22);
    ctx.stroke();
    ctx.fillStyle = d.light;
    ellipse(ctx, 16 + armUp * 6, chestY - 36 - armUp * 22, 9, 9);
  } else if (guard > 0.5) {
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, chestY + 6); ctx.lineTo(30, chestY - 6);
    ctx.moveTo(0, chestY + 16); ctx.lineTo(28, chestY + 8);
    ctx.stroke();
    // Guard shimmer.
    ctx.strokeStyle = 'rgba(180, 230, 255, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(34, chestY, 26, -1.2, 1.2);
    ctx.stroke();
  } else {
    // Idle / walk arms, one reaching on a jab.
    const reach = armReach * 44;
    ctx.strokeStyle = d.body;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 6 : Math.sin(time * 0.004 + f.bob) * 2;
    ctx.beginPath();
    ctx.moveTo(6, chestY + 8);
    ctx.lineTo(20 + reach, chestY + 4 + swing);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, chestY + 10);
    ctx.lineTo(-14, chestY + 26 - swing);
    ctx.stroke();
    if (armReach > 0.2) {
      ctx.fillStyle = d.light;
      ellipse(ctx, 20 + reach, chestY + 4 + swing, 8, 8);
    }
  }
  // Hit flash: white overlay while flashing.
  if (f.flash > 0) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#fff';
    ellipse(ctx, 0, -h / 2, 34, h / 2);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawLying(ctx, f, d, isEmber) {
  // Knocked down: body flat on the rooftop, stars circling.
  ctx.fillStyle = 'rgba(10, 6, 20, 0.45)';
  ellipse(ctx, 0, 4, 52, 8);
  ctx.fillStyle = d.body;
  rr(ctx, -52, -26, 104, 26, 12);
  ctx.fillStyle = d.cream;
  rr(ctx, 30, -24, 22, 20, 9);
  ctx.fillStyle = d.body;
  ellipse(ctx, 58, -14, 15, 13);
  if (isEmber) {
    poly(ctx, [[48, -24], [52, -40], [60, -24]]);
    ctx.fillStyle = COL.gold;
    ellipse(ctx, -56, -14, 10, 7);
  } else {
    ctx.fillStyle = COL.gold;
    poly(ctx, [[70, -18], [90, -14], [70, -10]]);
  }
  // Dizzy stars.
  ctx.fillStyle = COL.gold;
  for (let i = 0; i < 3; i++) {
    const a = performance.now() * 0.004 + (i * Math.PI * 2) / 3;
    ellipse(ctx, 58 + Math.cos(a) * 22, -44 + Math.sin(a) * 8, 3, 3);
  }
}

// --- particles, sparks, damage numbers -------------------------------------
let particles = [];   // {x,y,vx,vy,life,maxLife,size,color,kind}
let damageNumbers = []; // {x,y,life,text}

function spawnHitSpark(x, y, dmg) {
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 2 + Math.random() * (dmg >= 13 ? 7 : 5);
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 18 + Math.random() * 10, maxLife: 28, size: 2 + Math.random() * 3.5, color: Math.random() < 0.5 ? '#ffd23d' : '#ff8a3d', kind: 'spark' });
  }
  particles.push({ x, y, vx: 0, vy: 0, life: 8, maxLife: 8, size: 26, color: '#fff3c4', kind: 'flash' });
}

function spawnBlockSpark(x, y) {
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
    const sp = 2 + Math.random() * 3;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 12, maxLife: 12, size: 2 + Math.random() * 2, color: '#bfe9ff', kind: 'spark' });
  }
}

function spawnDamageNumber(x, y, dmg) {
  damageNumbers.push({ x, y, life: 34, text: '-' + dmg });
}

function updateParticles() {
  for (const p of particles) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life--;
  }
  particles = particles.filter((p) => p.life > 0);
  for (const n of damageNumbers) { n.y -= 1.4; n.life--; }
  damageNumbers = damageNumbers.filter((n) => n.life > 0);
}

function drawParticles(ctx) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    if (p.kind === 'flash') {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - p.size);
      ctx.lineTo(p.x + p.size * 0.28, p.y - p.size * 0.28);
      ctx.lineTo(p.x + p.size, p.y);
      ctx.lineTo(p.x + p.size * 0.28, p.y + p.size * 0.28);
      ctx.lineTo(p.x, p.y + p.size);
      ctx.lineTo(p.x - p.size * 0.28, p.y + p.size * 0.28);
      ctx.lineTo(p.x - p.size, p.y);
      ctx.lineTo(p.x - p.size * 0.28, p.y - p.size * 0.28);
      ctx.closePath();
      ctx.fill();
    } else {
      ellipse(ctx, p.x, p.y, p.size, p.size);
    }
  }
  ctx.globalAlpha = 1;
  ctx.font = "bold 22px 'Trebuchet MS', sans-serif";
  ctx.textAlign = 'center';
  for (const n of damageNumbers) {
    ctx.globalAlpha = Math.min(1, n.life / 18);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#7a1e00';
    ctx.lineWidth = 4;
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.globalAlpha = 1;
}

// --- HUD -------------------------------------------------------------------
function drawHUD(ctx, g) {
  const barY = 26, barH = 26, barW = 500;
  // P1 (Ember) bar, drains toward the centre.
  drawHealthBar(ctx, 40, barY, barW, barH, g.p1.hp, COL.ember, true, g.p1);
  // P2 (Tide) bar, drains toward the centre.
  drawHealthBar(ctx, W - 40 - barW, barY, barW, barH, g.p2.hp, COL.tide, false, g.p2);
  // Round pips.
  drawPips(ctx, 40, barY + barH + 8, g.p1.rounds, COL.ember);
  drawPips(ctx, W - 40, barY + barH + 8, g.p2.rounds, COL.tide, true);
  // Timer in the middle.
  ctx.fillStyle = '#14101f';
  ctx.beginPath();
  ctx.arc(W / 2, 44, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COL.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = "bold 30px 'Trebuchet MS', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.max(0, Math.ceil(g.timeLeft))), W / 2, 45);
  ctx.textBaseline = 'alphabetic';
  // Round label under the timer.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = "bold 13px 'Trebuchet MS', sans-serif";
  ctx.fillText('ROUND ' + g.round, W / 2, 92);
  // Control hints along the bottom.
  ctx.font = "13px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText('P1 EMBER — A/D move · W jump · S block · F jab · G sweep · H uppercut', 40, H - 14);
  ctx.textAlign = 'right';
  ctx.fillText('P2 TIDE — ←/→ move · ↑ jump · ↓ block · , jab · . sweep · / uppercut', W - 40, H - 14);
  ctx.textAlign = 'center';
}

function drawHealthBar(ctx, x, y, w, h, hp, color, fromLeft, fighter) {
  ctx.fillStyle = 'rgba(10, 6, 20, 0.8)';
  rr(ctx, x - 4, y - 4, w + 8, h + 8, 6);
  ctx.fill();
  ctx.fillStyle = '#3a2a4a';
  ctx.fillRect(x, y, w, h);
  // Damage ghost: the bar drains in two steps (red ghost lags behind).
  const ghostW = (w * (fighter.ghostHp ?? hp)) / 100;
  ctx.fillStyle = '#c22e2e';
  if (fromLeft) ctx.fillRect(x, y, ghostW, h);
  else ctx.fillRect(x + w - ghostW, y, ghostW, h);
  const hpW = (w * hp) / 100;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffffff55');
  ctx.fillStyle = hp <= 25 ? '#ff3b30' : color;
  if (fromLeft) ctx.fillRect(x, y, hpW, h);
  else ctx.fillRect(x + w - hpW, y, hpW, h);
  // Name tag, inside the bar so it never collides with the round pips.
  ctx.fillStyle = '#fff';
  ctx.font = "bold 15px 'Trebuchet MS', sans-serif";
  ctx.textAlign = fromLeft ? 'left' : 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(fighter.name, fromLeft ? x + 10 : x + w - 10, y + h / 2);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
}

function drawPips(ctx, x, y, won, color, rightAlign) {
  for (let i = 0; i < ROUNDS_TO_WIN; i++) {
    const px = rightAlign ? x - 14 - i * 26 : x + 14 + i * 26;
    ctx.beginPath();
    ctx.arc(px, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

// Big centre banner text with a dark backing plate.
function drawBanner(ctx, title, sub, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 20, 0.62)';
  ctx.fillRect(0, 250, W, 150);
  ctx.fillStyle = color || '#fff';
  ctx.font = "bold 84px 'Trebuchet MS', sans-serif";
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 10;
  ctx.strokeText(title, W / 2, 330);
  ctx.fillText(title, W / 2, 330);
  if (sub) {
    ctx.fillStyle = '#ffe9b8';
    ctx.font = "bold 26px 'Trebuchet MS', sans-serif";
    ctx.fillText(sub, W / 2, 372);
  }
  ctx.restore();
}
