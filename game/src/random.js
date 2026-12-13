// Seeded random numbers (mulberry32) so screenshot scenes and tests replay the
// same rolls every time. Live play uses a time-based seed instead.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer roll in [min, max] inclusive from `rng`. */
export function rollInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** True with probability `chance` (0-100) from `rng`. */
export function rollChance(rng, chance) {
  return rng() * 100 < chance;
}

/** Pick one element of `items` using `rng`. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
