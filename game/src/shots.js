// Shots: the deterministic scenes the screenshots come from.
// Each mode builds one fixed moment of the game from a seed — the title,
// a mid-play scramble, a later wave, and the game-over screen — then runs
// a fixed number of update steps so every render is identical.
import { mulberry32 } from './rng.js';
import { createOrb, createShard, createSurge } from './entities.js';
import { VIEW_WIDTH, VIEW_HEIGHT } from './render.js';

const STEP = 1 / 60;

function placeField(game, rng, orbs, shards, surges) {
  game.orbs = [];
  game.shards = [];
  game.surges = [];
  for (let i = 0; i < orbs; i += 1) {
    game.orbs.push(createOrb(rng, VIEW_WIDTH, VIEW_HEIGHT));
  }
  for (let i = 0; i < shards; i += 1) {
    game.shards.push(createShard(rng, VIEW_WIDTH, VIEW_HEIGHT, game.wave, game.player.x, game.player.y));
  }
  for (let i = 0; i < surges; i += 1) {
    game.surges.push(createSurge(rng, VIEW_WIDTH, VIEW_HEIGHT));
  }
}

function scriptedFlight(game, steps, thrustAngle) {
  // Push the moth along a fixed heading for a fixed number of frames and
  // let the normal update run, so the shot shows the same chase every time.
  // The moth is invulnerable here: the shot is a picture, not a playtest.
  game.player.invulnerableTimer = 999;
  for (let i = 0; i < steps; i += 1) {
    game.player.vx += Math.cos(thrustAngle) * 1500 * STEP;
    game.player.vy += Math.sin(thrustAngle) * 1500 * STEP;
    game.time += STEP;
    game.updatePlaying(STEP);
  }
  game.player.invulnerableTimer = 0;
}

// Keep drifting things out of the top HUD band so the score, lives and
// wave stay readable, and park the moth where the eye lands: centre-right,
// clear of every HUD corner.
function tidyShotScene(game, mothX, mothY, mothFacing) {
  for (const list of [game.orbs, game.shards, game.surges]) {
    for (const entity of list) {
      if (entity.y < 104) entity.y = 104 + ((entity.x * 7) % 60);
    }
  }
  game.player.x = mothX;
  game.player.y = mothY;
  game.player.vx = 130;
  game.player.vy = -50;
  game.player.facing = mothFacing;
}

export function setupShot(game, mode, seed) {
  const rng = mulberry32(seed);
  game.rng = rng;
  game.time = 0;
  game.shotMode = mode;
  if (mode === 'title') {
    game.state = 'title';
    game.bestScore = 1240;
    placeField(game, rng, 8, 3, 0);
    game.time = 6.2;
    for (const orb of game.orbs) orb.age = 3;
    game.render();
    return;
  }
  if (mode === 'play') {
    game.state = 'playing';
    game.score = 640;
    game.lives = 3;
    game.wave = 1;
    game.orbsCollected = 14;
    game.director.wave = 1;
    game.director.collectedThisWave = 4;
    game.director.bannerTimer = 0;
    game.player.x = 560;
    game.player.y = 380;
    game.player.vx = 120;
    game.player.vy = -60;
    game.player.facing = -0.4;
    placeField(game, rng, 7, 4, 1);
    game.orbs[0].x = 640;
    game.orbs[0].y = 330;
    game.orbs[1].x = 720;
    game.orbs[1].y = 300;
    game.shards[0].x = 880;
    game.shards[0].y = 250;
    scriptedFlight(game, 90, -0.35);
    game.comboStreak = 6;
    game.comboTimer = 2.1;
    game.comboMultiplier = 3;
    tidyShotScene(game, 680, 420, -0.4);
    game.render();
    return;
  }
  if (mode === 'wave') {
    game.state = 'playing';
    game.score = 2480;
    game.lives = 2;
    game.wave = 4;
    game.orbsCollected = 57;
    game.surgeTimer = 3.4;
    game.director.wave = 4;
    game.director.collectedThisWave = 9;
    game.player.x = 620;
    game.player.y = 400;
    game.player.vx = 90;
    game.player.vy = 40;
    game.player.facing = 0.3;
    placeField(game, rng, 8, 7, 1);
    game.orbs[0].x = 700;
    game.orbs[0].y = 340;
    game.shards[0].x = 900;
    game.shards[0].y = 300;
    game.shards[1].x = 300;
    game.shards[1].y = 200;
    scriptedFlight(game, 60, 0.25);
    game.player.dashCooldown = 1.1;
    game.comboStreak = 9;
    game.comboTimer = 1.8;
    game.comboMultiplier = 4;
    game.bestComboMultiplier = 6;
    game.director.bannerText = 'WAVE 4';
    game.director.bannerTimer = 1.4;
    tidyShotScene(game, 700, 440, 0.2);
    game.render();
    return;
  }
  // gameover
  game.state = 'gameover';
  game.score = 3120;
  game.bestScore = 3120;
  game.lives = 0;
  game.wave = 5;
  game.orbsCollected = 71;
  game.grazes = 12;
  game.bestComboMultiplier = 6;
  game.comboMultiplier = 1;
  game.director.wave = 5;
  game.director.collectedThisWave = 3;
  game.player.x = 200;
  game.player.y = 600;
  placeField(game, rng, 5, 4, 0);
  game.burst(200, 600, '#ff9db0', 30, 300);
  for (const particle of game.particles) particle.age = 0.25;
  game.time = 3.7;
  game.render();
}
