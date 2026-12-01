// Seeded random numbers for Lumen Drift.
// One tiny job: give the game a repeatable dice roller so screenshots and
// replays can be rebuilt exactly from a seed.
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInRange(rng, min, max) {
  return min + rng() * (max - min);
}

export function randomInteger(rng, min, max) {
  return Math.floor(randomInRange(rng, min, max + 1));
}

export function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function randomAngle(rng) {
  return rng() * Math.PI * 2;
}
