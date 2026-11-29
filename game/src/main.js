// Ember & Tide - Rooftop Rivals: boot, the game loop and the screens.
// One clear job: run the loop, draw each screen, handle buttons, and expose
// a small debug hook (window.__fight) the maker uses to stage screenshots.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let paused = false;
let mouseX = -1, mouseY = -1;

// Button rectangles, in canvas coordinates.
const BTN = {
  start: { x: 490, y: 468, w: 300, h: 64 },
  help: { x: 490, y: 548, w: 300, h: 48 },
  rematch: { x: 490, y: 468, w: 300, h: 64 },
  menu: { x: 490, y: 548, w: 300, h: 48 },
};

function inside(b, x, y) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function onClick(x, y) {
  ensureAudio();
  if (G.phase === 'title') {
    if (G.helpOpen) { G.helpOpen = false; return; }
    if (inside(BTN.start, x, y)) { startMusic(); newMatch(); return; }
    if (inside(BTN.help, x, y)) { G.helpOpen = true; return; }
  } else if (G.phase === 'matchEnd') {
    if (inside(BTN.rematch, x, y)) { newMatch(); return; }
    if (inside(BTN.menu, x, y)) { toTitle(); return; }
  }
}

function toTitle() {
  newMatch();
  G.phase = 'title';
  G.p1.ai = true;
  G.p2.ai = true;
  setState(G.p1, 'idle');
  setState(G.p2, 'idle');
  G.banner = '';
}

// --- drawing the screens ---------------------------------------------------
function drawButton(b, label, hover) {
  ctx.fillStyle = hover ? '#ffb347' : '#e8641f';
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#14101f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#14101f';
  ctx.font = "bold 24px 'Trebuchet MS', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawTitle(time) {
  ctx.fillStyle = 'rgba(13, 8, 28, 0.55)';
  ctx.fillRect(0, 0, W, 210);
  ctx.fillStyle = '#ffb347';
  ctx.font = "bold 64px 'Trebuchet MS', sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText('EMBER & TIDE', W / 2, 84);
  ctx.fillStyle = '#fff';
  ctx.font = "bold 26px 'Trebuchet MS', sans-serif";
  ctx.fillText('— ROOFTOP RIVALS —', W / 2, 122);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = "18px 'Trebuchet MS', sans-serif";
  ctx.fillText('Two spirits. One rooftop. Best of three rounds.', W / 2, 154);
  // Fighter cards.
  drawCard(300, 186, FIGHTERS.ember, 'P1 — A/D · W · S · F/G/H');
  drawCard(980, 186, FIGHTERS.tide, 'P2 — ←/→ · ↑ · ↓ · , . /');
  drawButton(BTN.start, 'START FIGHT', inside(BTN.start, mouseX, mouseY));
  drawButton(BTN.help, 'HOW TO PLAY', inside(BTN.help, mouseX, mouseY));
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = "14px 'Trebuchet MS', sans-serif";
  ctx.fillText('Click START or press Enter · M mute · P pause', W / 2, 640);
  if (G.helpOpen) drawHelp();
}

function drawCard(cx, y, def, controls) {
  ctx.fillStyle = 'rgba(13, 8, 28, 0.72)';
  rr(ctx, cx - 190, y, 380, 120, 12);
  ctx.fill();
  ctx.strokeStyle = def.body;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = def.body;
  ctx.font = "bold 30px 'Trebuchet MS', sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText(def.name, cx, y + 38);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = "italic 16px 'Trebuchet MS', sans-serif";
  ctx.fillText(def.title, cx, y + 62);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = "14px 'Trebuchet MS', sans-serif";
  ctx.fillText(def.tagline, cx, y + 86);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = "13px 'Trebuchet MS', sans-serif";
  ctx.fillText(controls, cx, y + 106);
}

function drawHelp() {
  ctx.fillStyle = 'rgba(8, 5, 18, 0.88)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffb347';
  ctx.font = "bold 40px 'Trebuchet MS', sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText('HOW TO PLAY', W / 2, 96);
  const rows = [
    ['Move', 'Walk left / right — double-tap to dash'],
    ['Jump', 'Hop over sweeps, chase a launched foe'],
    ['Block', 'Hold to guard. Blocks chip 1 HP and stop combos'],
    ['Jab  (F / ,)', 'Fast, short reach, 5 damage — poke and interrupt'],
    ['Sweep (G / .)', 'Long reach, 9 damage — knocks down, slow to recover'],
    ['Uppercut (H / /)', 'Short reach, 13 damage — launches, punishes jumps'],
    ['Rounds', 'Best of 3, 60 seconds a round. Most health wins on time'],
    ['Winning', 'Read your rival: sweep beats walk-ins, uppercut beats jumps'],
  ];
  ctx.font = "20px 'Trebuchet MS', sans-serif";
  let y = 170;
  for (const [k, v] of rows) {
    ctx.fillStyle = '#ffb347';
    ctx.textAlign = 'right';
    ctx.fillText(k, 520, y);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.fillText(v, 540, y);
    y += 44;
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = "16px 'Trebuchet MS', sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText('Click anywhere to close', W / 2, 560);
}

function drawMatchEnd() {
  ctx.fillStyle = 'rgba(13, 8, 28, 0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = "22px 'Trebuchet MS', sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText(G.p1.name + ' ' + G.p1.rounds + ' — ' + G.p2.rounds + ' ' + G.p2.name, W / 2, 420);
  drawButton(BTN.rematch, 'REMATCH', inside(BTN.rematch, mouseX, mouseY));
  drawButton(BTN.menu, 'BACK TO MENU', inside(BTN.menu, mouseX, mouseY));
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = "14px 'Trebuchet MS', sans-serif";
  ctx.fillText('or press R for a rematch', W / 2, 640);
}

function draw(now) {
  ctx.clearRect(0, 0, W, H);
  drawStage(ctx, now);
  drawFighter(ctx, G.p1, now);
  drawFighter(ctx, G.p2, now);
  drawParticles(ctx);
  drawHUD(ctx, G);
  if (G.banner && G.phase !== 'title') {
    drawBanner(ctx, G.banner, G.bannerSub, G.bannerColor);
  }
  if (G.phase === 'title') drawTitle(now);
  if (G.phase === 'matchEnd') drawMatchEnd();
  if (paused) {
    ctx.fillStyle = 'rgba(8, 5, 18, 0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.font = "bold 56px 'Trebuchet MS', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', W / 2, H / 2);
    ctx.font = "20px 'Trebuchet MS', sans-serif";
    ctx.fillText('Press P to resume', W / 2, H / 2 + 44);
  }
}

// --- the loop ---------------------------------------------------------------
let last = 0;
let acc = 0;

function frame(now) {
  requestAnimationFrame(frame);
  if (!last) last = now;
  let dt = now - last;
  last = now;
  if (dt > 100) dt = 100;
  // Pause toggles before pressed-keys are cleared, so P works from either state.
  if (wasPressed('KeyP')) paused = !paused;
  if (!paused) {
    acc += dt;
    while (acc >= 1000 / FPS) {
      acc -= 1000 / FPS;
      if (wasPressed('Enter') && G.phase === 'title' && !G.helpOpen) { ensureAudio(); startMusic(); newMatch(); }
      if (wasPressed('KeyR') && G.phase === 'matchEnd') newMatch();
      if (wasPressed('KeyM')) toggleMute();
      updateGame(now);
      clearPressed();
    }
  } else {
    clearPressed();
  }
  draw(now);
}

// --- debug hook: stage exact moments for screenshots and tests -------------
window.__fight = {
  G,
  state() {
    return {
      phase: G.phase,
      round: G.round,
      timeLeft: G.timeLeft,
      p1: { x: Math.round(G.p1.x), hp: G.p1.hp, rounds: G.p1.rounds, state: G.p1.state },
      p2: { x: Math.round(G.p2.x), hp: G.p2.hp, rounds: G.p2.rounds, state: G.p2.state },
    };
  },
  stage(name) {
    if (name === 'title') { toTitle(); return; }
    if (name === 'fight') {
      newMatch();
      G.phase = 'fight';
      G.phaseT = 0;
      G.banner = 'FIGHT!';
      G.p1.x = 540; G.p2.x = 740;
      setState(G.p1, 'idle');
      setState(G.p2, 'idle');
      return;
    }
    if (name === 'clash') {
      newMatch();
      G.phase = 'fight';
      G.phaseT = 0;
      G.banner = '';
      G.p1.x = 560; G.p2.x = 660;
      G.p2.hp = 58; G.p2.ghostHp = 58;
      setState(G.p1, 'idle');
      setState(G.p2, 'idle');
      startAttack(G.p1, 'sweep');
      return;
    }
    if (name === 'uppercut') {
      newMatch();
      G.phase = 'fight';
      G.phaseT = 0;
      G.banner = '';
      G.p1.x = 560; G.p2.x = 640;
      G.p2.hp = 34; G.p2.ghostHp = 34;
      setState(G.p1, 'idle');
      setState(G.p2, 'idle');
      startAttack(G.p1, 'uppercut');
      G.p2.vy = -11; G.p2.onGround = false;
      setState(G.p2, 'hit');
      spawnHitSpark(620, 480, 13);
      return;
    }
    if (name === 'ko') {
      newMatch();
      G.phase = 'roundEnd';
      G.phaseT = 40;
      G.p1.rounds = 1;
      G.p2.hp = 0; G.p2.ghostHp = 0;
      G.p1.x = 560; G.p2.x = 700;
      setState(G.p1, 'win');
      setState(G.p2, 'ko');
      G.banner = 'K.O.!';
      G.bannerSub = 'EMBER takes the round';
      G.bannerColor = COL.gold;
      G.roundWinner = G.p1;
      return;
    }
  },
};

// --- boot -------------------------------------------------------------------
installInput(canvas, onClick);
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = ((e.clientX - rect.left) / rect.width) * W;
  mouseY = ((e.clientY - rect.top) / rect.height) * H;
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' || e.code === 'Space') ensureAudio();
});
newMatch();
toTitle();
requestAnimationFrame(frame);
