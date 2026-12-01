// Entities: the things that live in the nebula — lumen orbs to collect,
// void shards to dodge, surge cells to grab, and the sparks they burst
// into. Factories make them, updaters move them, and the collision helpers
// here answer "did these two touch?".
import { randomInRange, randomAngle, pickFrom } from './rng.js';

export const ORB_RADIUS = 13;
export const SHARD_RADIUS = 17;
export const SURGE_RADIUS = 15;

const ORB_COLORS = ['#ffd76a', '#ffb347', '#fff3b0', '#ffcf3f'];
const SHARD_COLORS = ['#ff4d6d', '#e5383b', '#ff6b81'];

export function createOrb(rng, width, height, margin = 60) {
  const edge = Math.floor(rng() * 4);
  let x;
  let y;
  if (edge === 0) { x = randomInRange(rng, margin, width - margin); y = margin; }
  else if (edge === 1) { x = randomInRange(rng, margin, width - margin); y = height - margin; }
  else if (edge === 2) { x = margin; y = randomInRange(rng, margin, height - margin); }
  else { x = width - margin; y = randomInRange(rng, margin, height - margin); }
  return {
    kind: 'orb',
    x,
    y,
    vx: randomInRange(rng, -28, 28),
    vy: randomInRange(rng, -28, 28),
    radius: ORB_RADIUS,
    color: pickFrom(rng, ORB_COLORS),
    phase: rng() * Math.PI * 2,
    wobble: randomInRange(rng, 0.6, 1.6),
    age: 0,
    value: 10,
  };
}

export function createShard(rng, width, height, wave, targetX, targetY) {
  const edge = Math.floor(rng() * 4);
  let x;
  let y;
  if (edge === 0) { x = randomInRange(rng, 0, width); y = -30; }
  else if (edge === 1) { x = randomInRange(rng, 0, width); y = height + 30; }
  else if (edge === 2) { x = -30; y = randomInRange(rng, 0, height); }
  else { x = width + 30; y = randomInRange(rng, 0, height); }
  const aim = Math.atan2(targetY - y, targetX - x) + randomInRange(rng, -0.45, 0.45);
  const speed = randomInRange(rng, 80, 135) + wave * 14;
  return {
    kind: 'shard',
    x,
    y,
    vx: Math.cos(aim) * speed,
    vy: Math.sin(aim) * speed,
    radius: SHARD_RADIUS + randomInRange(rng, -3, 6),
    color: pickFrom(rng, SHARD_COLORS),
    rotation: randomAngle(rng),
    spin: randomInRange(rng, -2.4, 2.4),
    spikes: 5 + Math.floor(rng() * 3),
    age: 0,
    grazed: false,
  };
}

export function createSurge(rng, width, height) {
  return {
    kind: 'surge',
    x: randomInRange(rng, 90, width - 90),
    y: randomInRange(rng, 110, height - 90),
    vx: randomInRange(rng, -14, 14),
    vy: randomInRange(rng, -14, 14),
    radius: SURGE_RADIUS,
    color: '#4de8ff',
    phase: rng() * Math.PI * 2,
    age: 0,
    value: 25,
  };
}

export function createParticleBurst(x, y, color, count, speed, rng) {
  const particles = [];
  for (let i = 0; i < count; i += 1) {
    const angle = randomAngle(rng);
    const velocity = randomInRange(rng, speed * 0.3, speed);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      radius: randomInRange(rng, 1.5, 4),
      color,
      life: randomInRange(rng, 0.35, 0.8),
      age: 0,
    });
  }
  return particles;
}

export function updateOrb(orb, dt, time) {
  orb.age += dt;
  orb.x += orb.vx * dt + Math.cos(time * orb.wobble + orb.phase) * 14 * dt;
  orb.y += orb.vy * dt + Math.sin(time * orb.wobble + orb.phase) * 14 * dt;
}

export function updateShard(shard, dt) {
  shard.age += dt;
  shard.x += shard.vx * dt;
  shard.y += shard.vy * dt;
  shard.rotation += shard.spin * dt;
}

export function updateSurge(surge, dt, time) {
  surge.age += dt;
  surge.x += surge.vx * dt + Math.cos(time * 0.9 + surge.phase) * 10 * dt;
  surge.y += surge.vy * dt + Math.sin(time * 0.9 + surge.phase) * 10 * dt;
}

export function updateParticle(particle, dt) {
  particle.age += dt;
  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;
  particle.vx *= 1 - 2.2 * dt;
  particle.vy *= 1 - 2.2 * dt;
}

export function circlesTouch(a, b, extraGap = 0) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const reach = a.radius + b.radius + extraGap;
  return dx * dx + dy * dy < reach * reach;
}

export function keepInside(entity, width, height, margin) {
  if (entity.x < margin) entity.x = margin;
  if (entity.x > width - margin) entity.x = width - margin;
  if (entity.y < margin) entity.y = margin;
  if (entity.y > height - margin) entity.y = height - margin;
}
