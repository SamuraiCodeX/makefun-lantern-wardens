// Combat: hit chance, damage rolls and attack resolution. Every rule the
// preview panel shows lives here, so the preview and the real roll agree.
import {
  CRIT_CHANCE,
  CRIT_MULTIPLIER,
  HIT_BASE_MELEE,
  HIT_BASE_RANGED,
  HIT_FOREST_PENALTY,
  HIT_HIGH_GROUND_BONUS,
  HIT_MAX,
  HIT_MIN,
  HIT_RANGED_FALLOFF,
} from './config.js';
import { lineTiles, manhattan } from './grid.js';
import { rollChance, rollInt } from './random.js';
import { effectiveDefense } from './units.js';
import { terrainAt, terrainInfoAt, terrainLetsSightThrough } from './terrain.js';

/**
 * Hit chance (percent) for `attacker` shooting `target` on this terrain.
 * Melee starts at 85, ranged at 78; high ground helps the attacker, forest
 * hides the target, and long ranged shots lose accuracy with distance.
 */
export function hitChance(attacker, target, terrain) {
  let chance = attacker.ranged ? HIT_BASE_RANGED : HIT_BASE_MELEE;
  const from = terrainInfoAt(terrain, attacker.x, attacker.y);
  const at = terrainInfoAt(terrain, target.x, target.y);
  if (from.damageBonus > 0) chance += HIT_HIGH_GROUND_BONUS;
  if (at.defense > 0) chance -= HIT_FOREST_PENALTY;
  if (attacker.ranged) {
    const beyond = manhattan(attacker, target) - 2;
    if (beyond > 0) chance -= beyond * HIT_RANGED_FALLOFF;
  }
  return Math.max(HIT_MIN, Math.min(HIT_MAX, chance));
}

/** Damage range shown in the preview, after defense and terrain. */
export function damageRange(attacker, target, terrain) {
  const from = terrainInfoAt(terrain, attacker.x, attacker.y);
  const defense = effectiveDefense(target, terrainInfoAt(terrain, target.x, target.y).defense);
  const min = Math.max(1, attacker.dmgMin + from.damageBonus - defense);
  const max = Math.max(1, attacker.dmgMax + from.damageBonus - defense);
  return { min, max };
}

/** Why a shot can miss, in words the log and the floating text use. */
export function missReason(attacker, target, terrain) {
  const at = terrainInfoAt(terrain, target.x, target.y);
  if (at.defense > 0) return `${target.name} menghindar di ${at.name.toLowerCase()}`;
  if (attacker.ranged && manhattan(attacker, target) > 2) return 'tembakan jarak jauh melenceng';
  return `${target.name} mengelak di saat terakhir`;
}

/** True when `attacker` may legally attack `target` right now. */
export function canAttack(attacker, target, terrain) {
  if (!target.alive || attacker.side === target.side) return false;
  const dist = manhattan(attacker, target);
  if (dist < 1 || dist > attacker.range) return false;
  if (attacker.ranged) {
    for (const tile of lineTiles(attacker, target)) {
      if (!terrainLetsSightThrough(terrain, tile.x, tile.y)) return false;
    }
  }
  return true;
}

/** Same as canAttack but with an extended range (Archer's Piercing Shot). */
export function canAttackAtRange(attacker, target, range, terrain) {
  if (!target.alive || attacker.side === target.side) return false;
  const dist = manhattan(attacker, target);
  if (dist < 1 || dist > range) return false;
  if (attacker.ranged) {
    for (const tile of lineTiles(attacker, target)) {
      if (!terrainLetsSightThrough(terrain, tile.x, tile.y)) return false;
    }
  }
  return true;
}

/**
 * Resolve one attack. Returns { hit, damage, crit, killed, reason } and
 * mutates the target's hp. `ignoreDefense` is the Archer's Piercing Shot.
 */
export function resolveAttack(rng, attacker, target, terrain, ignoreDefense = false) {
  const chance = hitChance(attacker, target, terrain);
  if (!rollChance(rng, chance)) {
    return { hit: false, damage: 0, crit: false, killed: false, reason: missReason(attacker, target, terrain), chance };
  }
  const from = terrainInfoAt(terrain, attacker.x, attacker.y);
  const defense = ignoreDefense
    ? 0
    : effectiveDefense(target, terrainInfoAt(terrain, target.x, target.y).defense);
  let damage = Math.max(1, rollInt(rng, attacker.dmgMin, attacker.dmgMax) + from.damageBonus - defense);
  const crit = rollChance(rng, CRIT_CHANCE);
  if (crit) damage = Math.max(1, Math.round(damage * CRIT_MULTIPLIER));
  target.hp = Math.max(0, target.hp - damage);
  const killed = target.hp === 0;
  if (killed) target.alive = false;
  return { hit: true, damage, crit, killed, reason: null, chance };
}

/**
 * The Mystic's Lantern Burst: every enemy within 1 tile of (x, y) takes 5
 * damage, no roll to hit — light does not miss. Returns the list of hits.
 */
export function resolveLanternBurst(units, x, y) {
  const hits = [];
  for (const unit of units) {
    if (!unit.alive || unit.side !== 'enemy') continue;
    if (Math.abs(unit.x - x) + Math.abs(unit.y - y) <= 1) {
      unit.hp = Math.max(0, unit.hp - 5);
      const killed = unit.hp === 0;
      if (killed) unit.alive = false;
      hits.push({ unit, damage: 5, killed });
    }
  }
  return hits;
}

/** One-line preview for the HUD: damage range, hit chance and crit chance. */
export function attackPreview(attacker, target, terrain) {
  const range = damageRange(attacker, target, terrain);
  return {
    damageMin: range.min,
    damageMax: range.max,
    chance: hitChance(attacker, target, terrain),
    crit: CRIT_CHANCE,
    terrain: terrainAt(terrain, target.x, target.y),
  };
}
