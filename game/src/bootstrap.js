// Bootstrap: build the game, start the frame loop, and honour ?shot=.
// A shot query (?shot=title|play|wave|gameover&seed=1) renders one fixed
// scene and stops, for screenshots; without it the game just plays.
import { LumenDriftGame } from './game.js';
import { setupShot } from './shots.js';
import { VIEW_WIDTH, VIEW_HEIGHT } from './render.js';

const canvas = document.getElementById('game-canvas');
const game = new LumenDriftGame(canvas);
window.lumenDrift = game;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
  setupShot(game, shot, seed);
  document.title = `Lumen Drift — shot ${shot}`;
  window.__shotReady = true;
} else {
  let lastAt = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - lastAt) / 1000);
    lastAt = now;
    game.update(dt);
    game.render();
    window.requestAnimationFrame(frame);
  };
  window.requestAnimationFrame(frame);
}
