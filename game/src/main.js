// Wayang Duel — entry point: wires canvas, input, audio, engine and renderer
// together, runs the 60fps loop, and stages screenshots / the self-test.
import { CONFIG } from './config.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeGame } from './engine.js';
import { render } from './render.js';
import { applyShot, runSelfTest } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const input = makeInput();
const audio = makeAudio();
const game = makeGame(audio);

window.addEventListener('keydown', (e) => input.onKeyDown(e));
window.addEventListener('keyup', (e) => input.onKeyUp(e));
canvas.addEventListener('pointerdown', () => {
  audio.unlock();
  if (game.mode === 'title') game.startMatch();
});

if (params.get('selftest') === '1') {
  const results = runSelfTest(game, input);
  const passed = results.filter((r) => r.pass).length;
  const lines = results.map((r) => `${r.pass ? 'PASS' : 'FAIL'} ${r.name}`);
  lines.push(`${passed}/${results.length} passed`);
  const el = document.getElementById('test-result');
  el.style.display = 'block';
  el.textContent = lines.join('\n');
  document.title = passed === results.length ? 'SELFTEST PASS' : 'SELFTEST FAIL';
} else {
  applyShot(game, params);
  if (params.get('shot')) render(ctx, game);
}

function frame() {
  if (params.get('selftest') !== '1' && !params.get('shot')) {
    game.step({ p1: input.player(1), p2: input.player(2), anyKey: input.anyKey, endFrame: () => input.endFrame() });
    input.anyKey = false;
    render(ctx, game);
  } else if (!params.get('shot')) {
    render(ctx, game);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
