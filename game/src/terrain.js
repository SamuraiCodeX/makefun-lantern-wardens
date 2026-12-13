// Terrain: parse a level's string map into tiles and answer what each tile
// does to movement, sight and combat.
import {
  TERRAIN_FOREST,
  TERRAIN_HIGH,
  TERRAIN_PLAIN,
  TERRAIN_RUINS,
  TERRAIN_WATER,
} from './config.js';
import { inBounds } from './grid.js';

export const TERRAIN_INFO = {
  [TERRAIN_PLAIN]: { name: 'Tanah lapang', blocksMove: false, blocksSight: false, defense: 0, damageBonus: 0, blurb: 'Tanah biasa.' },
  [TERRAIN_FOREST]: { name: 'Hutan', blocksMove: false, blocksSight: false, defense: 1, damageBonus: 0, blurb: '+1 pertahanan bagi yang berdiri di sini.' },
  [TERRAIN_WATER]: { name: 'Air', blocksMove: true, blocksSight: false, defense: 0, damageBonus: 0, blurb: 'Tidak bisa dilewati. Panah melayang di atasnya.' },
  [TERRAIN_HIGH]: { name: 'Dataran tinggi', blocksMove: false, blocksSight: false, defense: 0, damageBonus: 1, blurb: '+1 damage dan +10% akurasi saat menyerang dari sini.' },
  [TERRAIN_RUINS]: { name: 'Reruntuhan', blocksMove: true, blocksSight: true, defense: 0, damageBonus: 0, blurb: 'Menghalangi jalan dan pandangan.' },
};

/** Turn an array of equal-length strings into a 2D array of terrain chars. */
export function parseTerrain(rows) {
  return rows.map((row) => row.split(''));
}

/** Terrain char at (x, y); plain outside the board. */
export function terrainAt(terrain, x, y) {
  if (!inBounds(x, y)) return TERRAIN_PLAIN;
  return terrain[y][x];
}

/** Info object for the terrain at (x, y). */
export function terrainInfoAt(terrain, x, y) {
  return TERRAIN_INFO[terrainAt(terrain, x, y)];
}

/** True when a unit may step onto (x, y). */
export function terrainPassable(terrain, x, y) {
  return !terrainInfoAt(terrain, x, y).blocksMove;
}

/** True when a ranged shot may pass over (x, y). */
export function terrainLetsSightThrough(terrain, x, y) {
  return !terrainInfoAt(terrain, x, y).blocksSight;
}
