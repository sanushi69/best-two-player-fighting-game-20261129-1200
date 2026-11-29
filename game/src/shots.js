// Tidepool Tussle — staged scenes for screenshots and a self-test.
// One job: pose the game for its screenshots (?scene=title|fight|special|ko)
// and prove the controls and combat work (?selftest=1). Scenes only set the
// opening state; the game underneath is the same playable build.
const Shots = {
  params: new URLSearchParams(window.location.search),
  scene: null,

  applyScene() {
    this.scene = this.params.get('scene');
    if (!this.scene) return;
    if (this.scene === 'title') { Game.state = 'title'; return; }
    Game.startMatch();
    // Skip the intro so the shot is the fight itself.
    Game.state = 'fight';
    Game.stateT = 100;
    Game.banner = '';
    if (this.scene === 'fight') {
      // Mid-fight: both hurt, Inky mid-whip with the claw about to land.
      Game.fighters[0].hp = 78;
      Game.fighters[1].hp = 62;
      Game.fighters[0].x = 410;
      Game.fighters[1].x = 550;
      Game.timerFrames = 47 * 60;
      Game.fighters[1].state = 'attack';
      Game.fighters[1].move = 'heavy';
      Game.fighters[1].moveT = 14; // inside the active window: tentacle extended
      Game.spawnSparks(500, 400, '#ffe066', 10);
    } else if (this.scene === 'special') {
      // Both specials at once: shell spin meets an ink cloud.
      Game.fighters[0].hp = 84;
      Game.fighters[1].hp = 71;
      Game.fighters[0].x = 350;
      Game.fighters[1].x = 620;
      Game.timerFrames = 33 * 60;
      Game.fighters[0].state = 'attack';
      Game.fighters[0].move = 'special';
      Game.fighters[0].moveT = 10;
      Game.projectiles.push({ x: 560, y: 400, vx: -6.5, owner: Game.fighters[1], damage: 6, r: 12 });
      Game.spawnSparks(430, 420, '#7ef0c1', 8);
    } else if (this.scene === 'ko') {
      // The round just ended: Pincer wins, Inky belly-up.
      Game.fighters[0].hp = 41;
      Game.fighters[1].hp = 0;
      Game.fighters[0].roundsWon = 1;
      Game.fighters[1].state = 'ko';
      Game.fighters[1].stateT = 0;
      Game.state = 'roundEnd';
      Game.stateT = 30;
      Game.banner = 'K.O.!';
      Game.bannerSub = 'PINCER takes round 1';
      Game.timerFrames = 12 * 60;
      Game.spawnSparks(620, 400, '#ffe066', 14);
    }
  },

  /** Scripted check of the real input path: moves, jabs, blocks, KO. */
  runSelfTest() {
    const results = [];
    const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
    const step = (n) => { for (let i = 0; i < n; i++) Game.update(); };
    Game.startMatch();
    Game.state = 'fight'; Game.stateT = 100;
    const [p1, p2] = Game.fighters;
    const x0 = p1.x;
    key('KeyD', true); step(10); key('KeyD', false);
    results.push(['p1 walks right', p1.x > x0]);
    const hpBefore = p2.hp;
    p2.x = p1.x + 60; p2.facing = -1;
    key('KeyF', true); key('KeyF', false); step(28); // jab is 17 frames + 5 hitstop frames
    results.push(['p1 jab damages p2', p2.hp < hpBefore]);
    const hpMid = p2.hp;
    p1.x = p2.x - 60; p1.facing = 1;
    key('ArrowDown', true); step(2); // p2 holds block through the real input path
    key('KeyF', true); key('KeyF', false); step(28); key('ArrowDown', false);
    results.push(['p2 block chips only 1hp hpMid=' + hpMid + ' hp=' + p2.hp, p2.hp === hpMid - 1]);
    p2.blocking = false; p2.state = 'idle'; p2.hp = 5;
    p1.x = p2.x - 60; p1.facing = 1;
    key('KeyG', true); key('KeyG', false); step(40);
    results.push(['heavy grab KOs at 5hp', p2.hp === 0 && Game.state === 'roundEnd']);
    results.push(['KO banner names winner', Game.banner === 'K.O.!' && Game.bannerSub.includes('PINCER')]);
    step(130);
    results.push(['next round starts', Game.state === 'intro' && Game.round === 2]);
    const failed = results.filter((r) => !r[1]);
    document.title = failed.length === 0 ? 'SELFTEST PASS' : 'SELFTEST FAIL: ' + failed.map((r) => r[0]).join('; ');
    const div = document.createElement('div');
    div.id = 'selftest';
    div.textContent = document.title;
    document.body.appendChild(div);
    return failed.length === 0;
  },
};
