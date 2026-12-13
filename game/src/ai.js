// Enemy AI: one simple brain per shadow. It attacks when a warden is in
// range (weakest first), otherwise walks toward the nearest warden and
// attacks if the walk brings it into range.
import { canAttack } from './combat.js';
import { manhattan, reachableTiles, shortestPath } from './grid.js';

/** The nearest living player unit to `enemy`, by Manhattan distance. */
export function nearestPlayer(enemy, units) {
  let best = null;
  let bestDist = Infinity;
  for (const unit of units) {
    if (!unit.alive || unit.side !== 'player') continue;
    const dist = manhattan(enemy, unit);
    if (dist < bestDist) {
      bestDist = dist;
      best = unit;
    }
  }
  return best;
}

/** The attackable player unit with the lowest hp (ties: highest hit chance). */
export function bestTargetInRange(enemy, units, terrain, hitChanceFn) {
  let best = null;
  let bestHp = Infinity;
  let bestChance = -1;
  for (const unit of units) {
    if (!unit.alive || unit.side !== 'player') continue;
    if (!canAttack(enemy, unit, terrain)) continue;
    const chance = hitChanceFn(enemy, unit, terrain);
    if (unit.hp < bestHp || (unit.hp === bestHp && chance > bestChance)) {
      best = unit;
      bestHp = unit.hp;
      bestChance = chance;
    }
  }
  return best;
}

/**
 * Pick the enemy's move: among the tiles it can reach, the one closest to
 * its prey (ties: the one that leaves it in attack range, then the cheapest
 * walk). Returns {x, y} or null when it should stay put.
 */
export function chooseMove(enemy, prey, terrain, passable, occupied, canAttackFn) {
  const reach = reachableTiles(enemy, passable, occupied);
  let best = null;
  let bestScore = Infinity;
  for (const tile of reach.values()) {
    const dist = manhattan(tile, prey);
    const inRange = canAttackFn({ ...enemy, x: tile.x, y: tile.y }, prey, terrain) ? 0 : 1;
    const score = dist * 10 + inRange * 5 + tile.cost;
    if (score < bestScore) {
      bestScore = score;
      best = tile;
    }
  }
  if (best === null) return null;
  // Do not wander when already adjacent and able to attack.
  if (manhattan(enemy, prey) <= enemy.range && canAttackFn(enemy, prey, terrain)) return null;
  return { x: best.x, y: best.y };
}

/** The walk from the enemy to a chosen tile, as a list of steps. */
export function pathTo(enemy, dest, passable, occupied) {
  return shortestPath(enemy, dest, passable, occupied);
}
