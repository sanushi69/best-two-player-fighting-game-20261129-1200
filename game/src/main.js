// Tidepool Tussle — bootstrap: the loop and the state machine around it.
// One job: own the animation frame, the title/fight/rematch transitions,
// and hand the canvas to the renderer. The fighting itself lives in engine.js.
const Main = {
  canvas: null,

  start() {
    this.canvas = document.getElementById('game');
    Render.init(this.canvas);
    Game.reset();
    Game.state = 'title';
    Shots.applyScene();
    installKeyboard(
      () => { if (Game.state === 'title') Game.startMatch(); },
      () => { if (Game.state === 'matchEnd' || Game.state === 'roundEnd') Game.startMatch(); },
    );
    if (Shots.params.get('selftest') === '1') {
      // Let the first frame paint, then run the scripted check.
      setTimeout(() => Shots.runSelfTest(), 300);
    }
    let last = 0;
    const loop = (now) => {
      if (now - last >= 1000 / 60) {
        last = now;
        Game.update();
        Render.draw();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },
};

window.addEventListener('DOMContentLoaded', () => Main.start());
