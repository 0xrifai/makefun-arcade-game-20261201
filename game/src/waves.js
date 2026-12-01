// Waves: the spawn director. Each wave asks the player to collect a quota
// of lumen orbs while void shards arrive in escalating patterns — a ring
// burst when the wave opens, then a steady stream that gets faster and
// denser as the waves climb. Clearing the quota ends the wave with a bonus.
import { createOrb, createShard, createSurge } from './entities.js';

export function orbsNeededForWave(wave) {
  return 10 + wave * 3;
}

export function shardIntervalForWave(wave) {
  return Math.max(0.55, 1.9 - wave * 0.16);
}

export class SpawnDirector {
  constructor(rng, width, height) {
    this.rng = rng;
    this.width = width;
    this.height = height;
    this.wave = 1;
    this.collectedThisWave = 0;
    this.shardTimer = 1.4;
    this.surgeTimer = 9;
    this.orbTimer = 0;
    this.bannerTimer = 0;
    this.bannerText = '';
  }

  beginWave(wave) {
    this.wave = wave;
    this.collectedThisWave = 0;
    this.shardTimer = 1.2;
    this.surgeTimer = 8 + this.rng() * 6;
    this.bannerText = `WAVE ${wave}`;
    this.bannerTimer = 2.0;
    return this.ringBurstCount();
  }

  // Shards fired in a ring around the playfield when a wave opens.
  ringBurstCount() {
    return Math.min(3 + this.wave, 8);
  }

  update(dt, world) {
    if (this.bannerTimer > 0) this.bannerTimer -= dt;

    // Keep a friendly number of orbs drifting around at all times.
    this.orbTimer -= dt;
    if (this.orbTimer <= 0 && world.orbs.length < 9) {
      world.orbs.push(createOrb(this.rng, this.width, this.height));
      this.orbTimer = 0.7;
    }

    // The shard stream: one new shard every interval, aimed near the moth.
    this.shardTimer -= dt;
    if (this.shardTimer <= 0) {
      world.shards.push(
        createShard(this.rng, this.width, this.height, this.wave, world.player.x, world.player.y),
      );
      this.shardTimer = shardIntervalForWave(this.wave);
    }

    // A surge cell drifts in every so often: grab it for magnet + double.
    this.surgeTimer -= dt;
    if (this.surgeTimer <= 0 && world.surges.length === 0) {
      world.surges.push(createSurge(this.rng, this.width, this.height));
      this.surgeTimer = 11 + this.rng() * 7;
    }
  }

  noteOrbCollected() {
    this.collectedThisWave += 1;
    return this.collectedThisWave >= orbsNeededForWave(this.wave);
  }
}
