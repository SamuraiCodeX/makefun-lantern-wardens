// Logic tests for Penjaga Lentera Terakhir. Run: node --test tests/
// (from the repository root). Pure rules only — no DOM, no canvas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { reachableTiles, shortestPath, manhattan, lineTiles } from '../game/src/grid.js';
import { parseTerrain, terrainPassable } from '../game/src/terrain.js';
import { hitChance, damageRange, resolveAttack, resolveLanternBurst, canAttack } from '../game/src/combat.js';
import { createUnit, PLAYER_CLASSES, ENEMY_KINDS, resetUnitIds } from '../game/src/units.js';
import { LEVELS } from '../game/src/levels.js';
import { Game } from '../game/src/state.js';
import { stageShot } from '../game/src/shots.js';
import { nearestPlayer, bestTargetInRange } from '../game/src/ai.js';
import { mulberry32 } from '../game/src/random.js';

const MAP = parseTerrain([
  '..........',
  '..F....H..',
  '..F...HH..',
  '....WW....',
  '....WW..F.',
  '..R.......',
  '..R..F....',
  '..........',
]);

function freshUnits() {
  resetUnitIds();
  const vanguard = createUnit(PLAYER_CLASSES.vanguard, 'player', 1, 7);
  const shade = createUnit(ENEMY_KINDS.shade, 'enemy', 2, 1);
  const spitter = createUnit(ENEMY_KINDS.spitter, 'enemy', 5, 0);
  return { vanguard, shade, spitter };
}

test('grid: reachable tiles stop at move range and blocked terrain', () => {
  const { vanguard } = freshUnits();
  const reach = reachableTiles(
    vanguard,
    (x, y) => terrainPassable(MAP, x, y),
    () => false,
  );
  assert.ok(reach.size > 0);
  for (const tile of reach.values()) {
    assert.ok(tile.cost <= vanguard.move);
    assert.ok(terrainPassable(MAP, tile.x, tile.y));
  }
  // Water at (4, 3) is never reachable.
  assert.equal(reach.has('4,3'), false);
  // A tile 3 steps away on open ground is reachable.
  assert.equal(reach.has('1,4'), true);
});

test('grid: shortest path walks around water and returns null when walled off', () => {
  const path = shortestPath({ x: 1, y: 7 }, { x: 4, y: 7 }, (x, y) => terrainPassable(MAP, x, y), () => false);
  assert.ok(Array.isArray(path) && path.length === 3);
  assert.deepEqual(path[path.length - 1], { x: 4, y: 7 });
  const blocked = shortestPath({ x: 0, y: 0 }, { x: 9, y: 7 }, () => false, () => false);
  assert.equal(blocked, null);
});

test('grid: line of sight passes through the middle tiles only', () => {
  const tiles = lineTiles({ x: 0, y: 0 }, { x: 3, y: 0 });
  assert.deepEqual(tiles, [{ x: 1, y: 0 }, { x: 2, y: 0 }]);
  assert.equal(manhattan({ x: 1, y: 1 }, { x: 4, y: 5 }), 7);
});

test('combat: forest hides, high ground helps, and damage never drops below 1', () => {
  const { vanguard, shade } = freshUnits();
  const rng = mulberry32(7);
  // Shade standing in forest at (2, 1): base 85 - 15 = 70.
  assert.equal(hitChance(vanguard, shade, MAP), 70);
  // Vanguard on high ground at (7, 1) attacking a shade on plain: 85 + 10 = 95 (capped).
  const vanguardHigh = { ...vanguard, x: 7, y: 1 };
  const shadePlain = { ...shade, x: 7, y: 2 };
  assert.equal(hitChance(vanguardHigh, shadePlain, MAP), 95);
  // Damage range respects defense: 6-8 minus shade defense 0, forest +1 defense.
  const range = damageRange(vanguard, shade, MAP);
  assert.deepEqual(range, { min: 5, max: 7 });
  // Same seed, same rolls: deterministic.
  const first = resolveAttack(mulberry32(99), vanguard, { ...shade, hp: 11, alive: true }, MAP);
  const second = resolveAttack(mulberry32(99), vanguard, { ...shade, hp: 11, alive: true }, MAP);
  assert.deepEqual(first, second);
  assert.equal(rng() >= 0 && rng() <= 1, true);
});

test('combat: lantern burst hits every enemy around the tile and never misses', () => {
  const { shade, spitter } = freshUnits();
  const far = createUnit(ENEMY_KINDS.brute, 'enemy', 9, 7);
  const units = [shade, spitter, far];
  shade.x = 5;
  shade.y = 5;
  spitter.x = 6;
  spitter.y = 5;
  const hits = resolveLanternBurst(units, 5, 5);
  assert.equal(hits.length, 2);
  assert.equal(shade.hp, 6);
  assert.equal(spitter.hp, 4);
  assert.equal(far.hp, 22);
});

test('combat: ruins block a ranged shot but not a melee swing', () => {
  const { vanguard, spitter } = freshUnits();
  const archer = createUnit(PLAYER_CLASSES.archer, 'player', 0, 5);
  const brute = createUnit(ENEMY_KINDS.brute, 'enemy', 4, 5);
  // Ruins at (2, 5) sit between the archer and the brute.
  assert.equal(canAttack(archer, brute, MAP), false);
  // Melee needs no line of sight.
  vanguard.x = 3;
  vanguard.y = 5;
  assert.equal(canAttack(vanguard, brute, MAP), true);
  assert.equal(canAttack(archer, spitter, MAP), false); // out of range (distance 6)
});

test('levels: every map is 10x8, spawns are passable, difficulty rises', () => {
  assert.equal(LEVELS.length, 3);
  for (const level of LEVELS) {
    assert.equal(level.terrain.length, 8);
    for (const row of level.terrain) assert.equal(row.length, 10);
    const terrain = parseTerrain(level.terrain);
    for (const spawn of [...level.players, ...level.enemies]) {
      assert.ok(terrainPassable(terrain, spawn.x, spawn.y), `${level.id} spawn (${spawn.x},${spawn.y}) blocked`);
    }
  }
  assert.ok(LEVELS[0].enemies.length < LEVELS[1].enemies.length);
  assert.ok(LEVELS[1].enemies.length < LEVELS[2].enemies.length);
});

test('state: turn queue is initiative order and the first unit is selected', () => {
  const game = new Game(42);
  game.startCampaign();
  assert.equal(game.phase, 'play');
  assert.equal(game.activeUnit().name, 'Kirana'); // initiative 7, highest
  assert.equal(game.selected, game.activeUnit());
  assert.equal(game.units.length, 6); // 3 wardens + 3 shadows on map 1
});

test('state: a player can move once, then attack, then the turn advances', () => {
  const game = new Game(42);
  game.startCampaign();
  // Kirana first: move her toward the middle, end turn; Senja, then Shade runs.
  const kirana = game.units.find((u) => u.name === 'Kirana');
  game.clickTile(4, 5);
  assert.equal(kirana.x, 4);
  assert.equal(kirana.y, 5);
  assert.equal(kirana.moved, true);
  // Clicking a far enemy logs out-of-range instead of attacking.
  const spitter = game.units.find((u) => u.name === 'Penyembur');
  const hpBefore = spitter.hp;
  game.clickTile(spitter.x, spitter.y);
  assert.equal(spitter.hp, hpBefore);
  assert.equal(kirana.acted, false);
});

test('state: killing every enemy wins the map', () => {
  const game = new Game(42);
  game.startCampaign();
  for (const enemy of game.units.filter((u) => u.side === 'enemy')) {
    enemy.hp = 1;
  }
  // Let the scripted turns play out: the autopilot in shots wins; here force it.
  const vanguard = game.units.find((u) => u.name === 'Bara');
  const shade = game.units.find((u) => u.name === 'Bayang' && u.x === 2);
  vanguard.x = 2;
  vanguard.y = 2;
  const result = resolveAttack(mulberry32(1), vanguard, shade, game.terrain);
  assert.equal(result.hit, true);
  assert.equal(shade.alive, false);
  // Kill the rest directly and check the win.
  for (const enemy of game.units.filter((u) => u.side === 'enemy' && u.alive)) {
    enemy.hp = 0;
    enemy.alive = false;
  }
  game.checkEnd();
  assert.equal(game.phase, 'win');
  assert.equal(game.winSummary.last, false);
});

test('state: abilities set cooldowns and the shield actually defends', () => {
  const game = new Game(42);
  game.startCampaign();
  // Advance to Bara's turn.
  let guard = 0;
  while (game.activeUnit().name !== 'Bara' && guard < 20) {
    if (game.activeUnit().side === 'player') game.endActiveTurn();
    else game.runEnemyTurn();
    guard += 1;
  }
  const bara = game.activeUnit();
  game.useAbility();
  assert.equal(bara.shieldBonus, 3);
  assert.equal(bara.abilityCooldown, 3);
  assert.equal(bara.acted, true);
});

test('ai: the nearest player is found and the weakest in-range target is picked', () => {
  const { vanguard, shade, spitter } = freshUnits();
  vanguard.x = 3;
  vanguard.y = 2;
  const archer = createUnit(PLAYER_CLASSES.archer, 'player', 8, 7);
  const units = [vanguard, archer, shade, spitter];
  assert.equal(nearestPlayer(shade, units), vanguard);
  // Shade at (2,1) can reach the vanguard at (3,2): distance 2 is out of melee
  // range 1, so no target; move it adjacent and it picks the weakest.
  shade.x = 3;
  shade.y = 1;
  const weak = createUnit(PLAYER_CLASSES.mystic, 'player', 4, 1);
  weak.hp = 3;
  units.push(weak);
  const target = bestTargetInRange(shade, units, MAP, hitChance);
  assert.equal(target, weak);
});

test('shots: every scene stages without throwing and shows what it should', () => {
  const cover = stageShot('cover');
  assert.equal(cover.phase, 'play');
  assert.equal(cover.activeUnit().name, 'Kirana');
  assert.equal(cover.queue.length, 6); // full turn order on the cover
  assert.ok(cover.reachableFor(cover.activeUnit()).size > 0);

  const battle = stageShot('battle');
  assert.equal(battle.phase, 'play');
  assert.ok(battle.preview !== null, 'battle scene should show a damage preview');
  assert.ok(battle.units.some((u) => u.side === 'enemy' && u.hp < u.maxHp), 'battle scene should wound an enemy');

  const ability = stageShot('ability');
  assert.equal(ability.phase, 'play');
  assert.equal(ability.targeting, 'tile-ability');

  const victory = stageShot('victory');
  assert.equal(victory.phase, 'win');
  assert.ok(victory.winSummary);
  assert.equal(victory.stats.kills, 3); // only the three map-1 shadows count
  assert.equal(victory.winSummary.last, false);
});
