// Grid math: coordinates, Manhattan distance, line of sight and breadth-first
// movement. Pure functions over plain {x, y} tiles; no game state lives here.
import { BOARD_COLS, BOARD_ROWS } from './config.js';

/** True when (x, y) is a tile on the board. */
export function inBounds(x, y) {
  return x >= 0 && x < BOARD_COLS && y >= 0 && y < BOARD_ROWS;
}

/** Manhattan distance between two tiles. */
export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function key(x, y) {
  return `${x},${y}`;
}

/**
 * Tiles a straight line passes through between `a` and `b` (Bresenham),
 * excluding the endpoints. Used for ranged line of sight.
 */
export function lineTiles(a, b) {
  const tiles = [];
  let x0 = a.x;
  let y0 = a.y;
  const dx = Math.abs(b.x - a.x);
  const dy = -Math.abs(b.y - a.y);
  const sx = a.x < b.x ? 1 : -1;
  const sy = a.y < b.y ? 1 : -1;
  let err = dx + dy;
  while (true) {
    if (x0 === b.x && y0 === b.y) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
    if (x0 === b.x && y0 === b.y) break;
    tiles.push({ x: x0, y: y0 });
  }
  return tiles;
}

/**
 * Every tile `unit` can reach this turn: breadth-first walk from its position
 * up to `unit.move` steps, through tiles `passable(x, y)` allows and that no
 * unit occupies. Returns a Map keyed "x,y" -> {x, y, cost}.
 */
export function reachableTiles(unit, passable, occupied) {
  const seen = new Map();
  const startKey = key(unit.x, unit.y);
  seen.set(startKey, { x: unit.x, y: unit.y, cost: 0 });
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  const dirs = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.cost >= unit.move) continue;
    for (const d of dirs) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      if (!inBounds(nx, ny)) continue;
      const k = key(nx, ny);
      if (seen.has(k)) continue;
      if (!passable(nx, ny)) continue;
      if (occupied(nx, ny)) continue;
      seen.set(k, { x: nx, y: ny, cost: cur.cost + 1 });
      queue.push({ x: nx, y: ny, cost: cur.cost + 1 });
    }
  }
  seen.delete(startKey);
  return seen;
}

/**
 * The shortest path (list of tiles, start excluded) from `from` to `to`
 * through `passable` tiles, or null when no path exists. `occupied` tiles are
 * blocked except for the destination itself.
 */
export function shortestPath(from, to, passable, occupied) {
  const startKey = key(from.x, from.y);
  const targetKey = key(to.x, to.y);
  if (startKey === targetKey) return [];
  const cameFrom = new Map([[startKey, null]]);
  const queue = [from];
  const dirs = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const d of dirs) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      if (!inBounds(nx, ny)) continue;
      const k = key(nx, ny);
      if (cameFrom.has(k)) continue;
      if (!passable(nx, ny)) continue;
      if (k !== targetKey && occupied(nx, ny)) continue;
      cameFrom.set(k, cur);
      if (k === targetKey) {
        const path = [];
        let step = { x: nx, y: ny };
        while (step !== null && key(step.x, step.y) !== startKey) {
          path.unshift(step);
          step = cameFrom.get(key(step.x, step.y));
        }
        return path;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}
