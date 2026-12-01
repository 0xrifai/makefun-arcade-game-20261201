// Game: the state machine and rules of Lumen Drift.
// States: title → playing → gameover, with pause on top of playing.
// Scoring pays for risk: orbs chain into a combo multiplier, grazing a
// shard (a near miss) pays +5, and surge cells double everything while
// they magnet orbs toward the moth.
import { mulberry32 } from './rng.js';
import { SoundBank } from './audio.js';
import { InputTracker } from './input.js';
import { Renderer, VIEW_WIDTH, VIEW_HEIGHT } from './render.js';
import {
  createOrb,
  createShard,
  createParticleBurst,
  updateOrb,
  updateShard,
  updateSurge,
  updateParticle,
  circlesTouch,
  keepInside,
} from './entities.js';
import { SpawnDirector, orbsNeededForWave } from './waves.js';

const PLAYER_ACCEL = 1500;
const PLAYER_MAX_SPEED = 420;
const PLAYER_DRAG = 1.6;
const PLAYER_RADIUS = 16;
const DASH_SPEED = 620;
const DASH_COOLDOWN = 2.5;
const DASH_INVULN = 0.35;
const HIT_INVULN = 1.6;
const COMBO_WINDOW = 2.5;
const SURGE_DURATION = 6;
const SURGE_MAGNET_RADIUS = 230;

export class LumenDriftGame {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.input = new InputTracker(canvas);
    this.sounds = new SoundBank();
    this.rng = mulberry32(options.seed || 20261201);
    this.time = 0;
    this.state = 'title';
    this.paused = false;
    this.shotMode = null;
    this.score = 0;
    this.bestScore = 0;
    this.lives = 3;
    this.maxLives = 3;
    this.wave = 1;
    this.orbsCollected = 0;
    this.grazes = 0;
    this.comboStreak = 0;
    this.comboTimer = 0;
    this.comboWindow = COMBO_WINDOW;
    this.comboMultiplier = 1;
    this.bestComboMultiplier = 1;
    this.surgeTimer = 0;
    this.shakeTime = 0;
    this.shakeStrength = 0;
    this.player = this.freshPlayer();
    this.orbs = [];
    this.shards = [];
    this.surges = [];
    this.particles = [];
    this.popups = [];
    this.director = new SpawnDirector(this.rng, VIEW_WIDTH, VIEW_HEIGHT);
    this.seedAmbientScene();
  }

  freshPlayer() {
    return {
      x: VIEW_WIDTH / 2,
      y: VIEW_HEIGHT / 2 + 80,
      vx: 0,
      vy: 0,
      radius: PLAYER_RADIUS,
      facing: -Math.PI / 2,
      dashCooldown: 0,
      dashCooldownMax: DASH_COOLDOWN,
      invulnerableTimer: 0,
    };
  }

  directorQuota() {
    return orbsNeededForWave(this.wave);
  }

  // A few drifting orbs and shards so the title screen is alive.
  seedAmbientScene() {
    for (let i = 0; i < 6; i += 1) {
      this.orbs.push(createOrb(this.rng, VIEW_WIDTH, VIEW_HEIGHT));
    }
    for (let i = 0; i < 3; i += 1) {
      this.shards.push(
        createShard(this.rng, VIEW_WIDTH, VIEW_HEIGHT, 1, VIEW_WIDTH / 2, VIEW_HEIGHT / 2),
      );
    }
  }

  startGame() {
    this.state = 'playing';
    this.paused = false;
    this.score = 0;
    this.lives = this.maxLives;
    this.wave = 1;
    this.orbsCollected = 0;
    this.grazes = 0;
    this.comboStreak = 0;
    this.comboTimer = 0;
    this.comboMultiplier = 1;
    this.bestComboMultiplier = 1;
    this.surgeTimer = 0;
    this.player = this.freshPlayer();
    this.orbs = [];
    this.shards = [];
    this.surges = [];
    this.particles = [];
    this.popups = [];
    this.director = new SpawnDirector(this.rng, VIEW_WIDTH, VIEW_HEIGHT);
    for (let i = 0; i < 5; i += 1) {
      this.orbs.push(createOrb(this.rng, VIEW_WIDTH, VIEW_HEIGHT));
    }
    const burstCount = this.director.beginWave(1);
    for (let i = 0; i < burstCount; i += 1) {
      this.shards.push(
        createShard(this.rng, VIEW_WIDTH, VIEW_HEIGHT, 1, this.player.x, this.player.y),
      );
    }
    this.sounds.ensureAudio();
    this.sounds.playStart();
    this.sounds.startMusic();
  }

  addPopup(x, y, text, color, size = 20) {
    this.popups.push({ x, y, text, color, size, age: 0, life: 1.1 });
  }

  burst(x, y, color, count, speed) {
    this.particles.push(...createParticleBurst(x, y, color, count, speed, this.rng));
  }

  comboMultiplierFor(streak) {
    return Math.min(8, 1 + Math.floor(streak / 3));
  }

  collectOrb(orb) {
    this.orbsCollected += 1;
    this.comboStreak += 1;
    this.comboTimer = COMBO_WINDOW;
    this.comboMultiplier = this.comboMultiplierFor(this.comboStreak);
    this.bestComboMultiplier = Math.max(this.bestComboMultiplier, this.comboMultiplier);
    const points = orb.value * this.comboMultiplier * (this.surgeTimer > 0 ? 2 : 1);
    this.score += points;
    this.addPopup(orb.x, orb.y - 18, `+${points}`, '#ffd76a', this.comboMultiplier >= 4 ? 26 : 20);
    this.burst(orb.x, orb.y, '#ffd76a', 12, 160);
    this.sounds.playCollect(this.comboStreak);
    if (this.director.noteOrbCollected()) {
      this.clearWave();
    }
  }

  clearWave() {
    const bonus = 50 * this.wave;
    this.score += bonus;
    this.addPopup(this.player.x, this.player.y - 40, `WAVE ${this.wave} CLEAR  +${bonus}`, '#4de8ff', 26);
    this.sounds.playWaveClear(this.wave);
    this.wave += 1;
    const burstCount = this.director.beginWave(this.wave);
    for (let i = 0; i < burstCount; i += 1) {
      this.shards.push(
        createShard(this.rng, VIEW_WIDTH, VIEW_HEIGHT, this.wave, this.player.x, this.player.y),
      );
    }
  }

  collectSurge(surge) {
    this.surgeTimer = SURGE_DURATION;
    this.score += surge.value;
    this.addPopup(surge.x, surge.y - 18, `SURGE! +${surge.value}`, '#4de8ff', 24);
    this.burst(surge.x, surge.y, '#4de8ff', 18, 220);
    this.sounds.playSurge();
  }

  hitByShard(shard) {
    this.lives -= 1;
    this.comboStreak = 0;
    this.comboTimer = 0;
    this.comboMultiplier = 1;
    this.player.invulnerableTimer = HIT_INVULN;
    this.shakeTime = 0.45;
    this.shakeStrength = 14;
    this.burst(this.player.x, this.player.y, '#ff4d6d', 26, 300);
    this.burst(this.player.x, this.player.y, '#ffffff', 10, 200);
    this.sounds.playHit();
    this.shards.splice(this.shards.indexOf(shard), 1);
    if (this.lives <= 0) {
      this.endGame();
    }
  }

  endGame() {
    this.state = 'gameover';
    if (this.score > this.bestScore) this.bestScore = this.score;
    this.burst(this.player.x, this.player.y, '#ff9db0', 40, 380);
    this.sounds.playGameOver();
    this.sounds.stopMusic();
  }

  tryDash() {
    if (this.player.dashCooldown > 0) return;
    const keys = this.input.keySteerVector();
    let dx = Math.cos(this.player.facing);
    let dy = Math.sin(this.player.facing);
    if (keys) {
      dx = keys.x;
      dy = keys.y;
    }
    this.player.vx = dx * DASH_SPEED;
    this.player.vy = dy * DASH_SPEED;
    this.player.dashCooldown = DASH_COOLDOWN;
    this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer, DASH_INVULN);
    this.burst(this.player.x, this.player.y, '#e8ddff', 10, 140);
    this.sounds.playDash();
  }

  updatePlaying(dt) {
    const player = this.player;
    const keys = this.input.keySteerVector();
    const mouse = this.input.mouseSteerVector(player.x, player.y);
    if (keys) {
      player.vx += keys.x * PLAYER_ACCEL * dt;
      player.vy += keys.y * PLAYER_ACCEL * dt;
    } else if (mouse) {
      const strength = mouse.strength || 1;
      player.vx += mouse.x * PLAYER_ACCEL * 0.9 * strength * dt;
      player.vy += mouse.y * PLAYER_ACCEL * 0.9 * strength * dt;
    }
    const drag = Math.max(0, 1 - PLAYER_DRAG * dt);
    player.vx *= drag;
    player.vy *= drag;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER_MAX_SPEED && player.dashCooldown < DASH_COOLDOWN - 0.1) {
      player.vx = (player.vx / speed) * PLAYER_MAX_SPEED;
      player.vy = (player.vy / speed) * PLAYER_MAX_SPEED;
    }
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    keepInside(player, VIEW_WIDTH, VIEW_HEIGHT, 30);
    if (speed > 24) player.facing = Math.atan2(player.vy, player.vx);
    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    if (player.invulnerableTimer > 0) player.invulnerableTimer -= dt;
    if (this.input.dashRequested()) this.tryDash();

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboStreak = 0;
        this.comboMultiplier = 1;
      }
    }
    if (this.surgeTimer > 0) this.surgeTimer -= dt;

    this.director.update(dt, this);

    for (const orb of this.orbs) updateOrb(orb, dt, this.time);
    for (const shard of this.shards) updateShard(shard, dt);
    for (const surge of this.surges) updateSurge(surge, dt, this.time);
    this.orbs = this.orbs.filter((orb) => orb.age < 25);
    this.shards = this.shards.filter(
      (shard) => shard.x > -80 && shard.x < VIEW_WIDTH + 80 && shard.y > -80 && shard.y < VIEW_HEIGHT + 80,
    );
    this.surges = this.surges.filter((surge) => surge.age < 14);

    // Surge magnet: orbs drift toward the moth while it lasts.
    if (this.surgeTimer > 0) {
      for (const orb of this.orbs) {
        const dx = player.x - orb.x;
        const dy = player.y - orb.y;
        const distance = Math.hypot(dx, dy);
        if (distance < SURGE_MAGNET_RADIUS && distance > 1) {
          orb.x += (dx / distance) * 260 * dt;
          orb.y += (dy / distance) * 260 * dt;
        }
      }
    }

    // Collect orbs.
    for (let i = this.orbs.length - 1; i >= 0; i -= 1) {
      if (circlesTouch(player, this.orbs[i], 6)) {
        const orb = this.orbs[i];
        this.orbs.splice(i, 1);
        this.collectOrb(orb);
        if (this.state !== 'playing') return;
      }
    }
    // Collect surge cells.
    for (let i = this.surges.length - 1; i >= 0; i -= 1) {
      if (circlesTouch(player, this.surges[i], 6)) {
        const surge = this.surges[i];
        this.surges.splice(i, 1);
        this.collectSurge(surge);
      }
    }
    // Shards: graze pays, touch hurts.
    for (let i = this.shards.length - 1; i >= 0; i -= 1) {
      const shard = this.shards[i];
      if (circlesTouch(player, shard, -2)) {
        if (player.invulnerableTimer <= 0) {
          this.hitByShard(shard);
          if (this.state !== 'playing') return;
        }
      } else if (!shard.grazed && circlesTouch(player, shard, 34)) {
        shard.grazed = true;
        this.grazes += 1;
        this.score += 5;
        this.addPopup(player.x, player.y - 28, '+5 GRAZE', '#ff8fa3', 16);
        this.sounds.playGraze();
      }
    }
  }

  updateAmbient(dt) {
    for (const orb of this.orbs) updateOrb(orb, dt, this.time);
    for (const shard of this.shards) updateShard(shard, dt);
    this.orbs = this.orbs.filter((orb) => orb.age < 25);
    this.shards = this.shards.filter(
      (shard) => shard.x > -80 && shard.x < VIEW_WIDTH + 80 && shard.y > -80 && shard.y < VIEW_HEIGHT + 80,
    );
    if (this.orbs.length < 6 && this.rng() < dt * 0.5) {
      this.orbs.push(createOrb(this.rng, VIEW_WIDTH, VIEW_HEIGHT));
    }
    if (this.shards.length < 3 && this.rng() < dt * 0.2) {
      this.shards.push(
        createShard(this.rng, VIEW_WIDTH, VIEW_HEIGHT, 1, VIEW_WIDTH / 2, VIEW_HEIGHT / 2),
      );
    }
  }

  updateParticlesAndPopups(dt) {
    for (const particle of this.particles) updateParticle(particle, dt);
    this.particles = this.particles.filter((particle) => particle.age < particle.life);
    for (const popup of this.popups) {
      popup.age += dt;
      popup.y -= 34 * dt;
    }
    this.popups = this.popups.filter((popup) => popup.age < popup.life);
    if (this.shakeTime > 0) this.shakeTime -= dt;
  }

  update(dt) {
    this.time += dt;
    if (this.state === 'title') {
      this.updateAmbient(dt);
      if (this.input.wasPressed('Enter') || this.input.pointerClicked) {
        this.startGame();
      }
    } else if (this.state === 'playing') {
      if (this.input.wasPressed('KeyP')) this.paused = !this.paused;
      if (!this.paused) this.updatePlaying(dt);
    } else if (this.state === 'gameover') {
      this.updateAmbient(dt);
      if (this.input.wasPressed('KeyR') || this.input.pointerClicked) {
        this.startGame();
      }
    }
    if (this.input.wasPressed('KeyM')) {
      this.sounds.ensureAudio();
      this.sounds.toggleMute();
    }
    this.updateParticlesAndPopups(dt);
    this.input.endFrame();
  }

  render() {
    const { ctx } = this.renderer;
    ctx.save();
    if (this.shakeTime > 0) {
      const strength = this.shakeStrength * (this.shakeTime / 0.45);
      ctx.translate((this.rng() - 0.5) * strength * 2, (this.rng() - 0.5) * strength * 2);
    }
    this.renderer.drawBackground(this.time);
    for (const orb of this.orbs) this.renderer.drawOrb(orb, this.time);
    for (const surge of this.surges) this.renderer.drawSurge(surge, this.time);
    for (const shard of this.shards) this.renderer.drawShard(shard);
    if (this.state !== 'title') this.renderer.drawPlayer(this.player, this.time);
    this.renderer.drawParticles(this.particles);
    this.renderer.drawPopups(this.popups);
    if (this.state === 'playing') {
      this.renderer.drawHud(this);
      if (this.director.bannerTimer > 0) {
        const alpha = Math.min(1, this.director.bannerTimer);
        this.renderer.drawWaveBanner(this.director.bannerText, alpha);
      }
      if (this.paused) this.renderer.drawPaused();
    } else if (this.state === 'title') {
      this.renderer.drawTitle(this);
    } else if (this.state === 'gameover') {
      this.renderer.drawHud(this);
      this.renderer.drawGameOver(this);
    }
    ctx.restore();
  }
}
