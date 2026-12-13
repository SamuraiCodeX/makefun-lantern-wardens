// Game state: the turn queue, selection, movement, attacks, abilities and
// win/lose. This is the whole rules engine; render.js only draws it and
// main.js only feeds it input.
import { mulberry32 } from './random.js';
import { LEVELS } from './levels.js';
import { createUnit, resetUnitIds, ENEMY_KINDS, PLAYER_CLASSES, SIDE_ENEMY, SIDE_PLAYER } from './units.js';
import { parseTerrain, terrainInfoAt, terrainPassable } from './terrain.js';
import { attackPreview, canAttack, canAttackAtRange, hitChance, resolveAttack, resolveLanternBurst } from './combat.js';
import { bestTargetInRange, chooseMove, nearestPlayer, pathTo } from './ai.js';
import { inBounds, key, manhattan, reachableTiles } from './grid.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_WIN = 'win';
export const PHASE_LOSE = 'lose';
export const PHASE_CAMPAIGN = 'campaign';

const PLAYER_ORDER = ['vanguard', 'archer', 'mystic'];

export class Game {
  constructor(seed = 20261213) {
    this.rng = mulberry32(seed);
    this.phase = PHASE_TITLE;
    this.levelIndex = 0;
    this.terrain = [];
    this.units = [];
    this.queue = [];
    this.round = 1;
    this.selected = null;
    this.hover = null;
    this.preview = null;
    this.targeting = null;
    this.logLines = [];
    this.floats = [];
    this.stats = { damageDealt: 0, kills: 0, turns: 0, mapsCleared: 0, unitsLost: 0 };
    this.winSummary = null;
    this.message = '';
  }

  // ---- setup ---------------------------------------------------------------

  loadLevel(index) {
    const level = LEVELS[index];
    this.levelIndex = index;
    this.level = level;
    this.terrain = parseTerrain(level.terrain);
    resetUnitIds();
    this.units = [];
    PLAYER_ORDER.forEach((classId, i) => {
      const spawn = level.players[i];
      this.units.push(createUnit(PLAYER_CLASSES[classId], SIDE_PLAYER, spawn.x, spawn.y));
    });
    for (const spawn of level.enemies) {
      this.units.push(createUnit(ENEMY_KINDS[spawn.kind], SIDE_ENEMY, spawn.x, spawn.y));
    }
    this.round = 1;
    this.selected = null;
    this.hover = null;
    this.preview = null;
    this.targeting = null;
    this.floats = [];
    this.logLines = [];
    this.winSummary = null;
    this.message = '';
    this.buildQueue();
    this.phase = PHASE_PLAY;
    this.log(level.intro);
    this.log(`${level.name} — kalahkan ${this.enemiesAlive()} bayangan.`);
    this.select(this.activeUnit());
  }

  buildQueue() {
    for (const unit of this.units) {
      if (unit.alive) {
        unit.moved = false;
        unit.acted = false;
        unit.shieldBonus = 0;
      }
    }
    this.queue = this.units
      .filter((u) => u.alive)
      .sort((a, b) => {
        if (b.initiative !== a.initiative) return b.initiative - a.initiative;
        if (a.side !== b.side) return a.side === SIDE_PLAYER ? -1 : 1;
        return a.id - b.id;
      });
  }

  activeUnit() {
    return this.queue.length > 0 ? this.queue[0] : null;
  }

  enemiesAlive() {
    return this.units.filter((u) => u.alive && u.side === SIDE_ENEMY).length;
  }

  playersAlive() {
    return this.units.filter((u) => u.alive && u.side === SIDE_PLAYER).length;
  }

  unitAt(x, y) {
    return this.units.find((u) => u.alive && u.x === x && u.y === y) ?? null;
  }

  occupied(x, y) {
    return this.unitAt(x, y) !== null;
  }

  passable(x, y) {
    return inBounds(x, y) && terrainPassable(this.terrain, x, y);
  }

  // ---- log and floating text ------------------------------------------------

  log(text) {
    this.logLines.push(text);
    if (this.logLines.length > 40) this.logLines.shift();
  }

  addFloat(x, y, text, color) {
    this.floats.push({ x, y, text, color, ttl: 90 });
  }

  tickFloats() {
    for (const f of this.floats) f.ttl -= 1;
    this.floats = this.floats.filter((f) => f.ttl > 0);
  }

  // ---- selection, hover and preview ------------------------------------------

  select(unit) {
    this.selected = unit;
    this.targeting = null;
    this.preview = null;
  }

  setHover(x, y) {
    this.hover = inBounds(x, y) ? { x, y } : null;
    this.preview = null;
    if (!this.hover || this.phase !== PHASE_PLAY) return;
    const active = this.activeUnit();
    if (!active || active.side !== SIDE_PLAYER) return;
    if (this.targeting === 'tile-ability') return; // AoE overlay shows instead
    const target = this.unitAt(x, y);
    if (!target || target.side === SIDE_PLAYER) return;
    const inRange = this.targeting === 'attack-ability'
      ? canAttackAtRange(active, target, 4, this.terrain)
      : canAttack(active, target, this.terrain);
    if (inRange && !active.acted) {
      this.preview = { target, ...attackPreview(active, target, this.terrain), ability: this.targeting === 'attack-ability' };
    } else if (!active.acted) {
      const dist = manhattan(active, target);
      const maxRange = this.targeting === 'attack-ability' ? 4 : active.range;
      this.preview = {
        target,
        outOfRange: true,
        reason: dist > maxRange ? `Di luar jangkauan (${dist} > ${maxRange})` : 'Terhalang reruntuhan',
      };
    }
  }

  reachableFor(unit) {
    return reachableTiles(unit, (x, y) => this.passable(x, y), (x, y) => this.occupied(x, y));
  }

  attackableFor(unit, rangeOverride = null) {
    const range = rangeOverride ?? unit.range;
    return this.units.filter((t) => t.alive && t.side !== unit.side && canAttackAtRange(unit, t, range, this.terrain));
  }

  // ---- player input ----------------------------------------------------------

  clickTile(x, y) {
    if (this.phase !== PHASE_PLAY) return;
    const active = this.activeUnit();
    if (!active || active.side !== SIDE_PLAYER) return;
    if (this.targeting === 'tile-ability') {
      this.useTileAbility(x, y);
      return;
    }
    const target = this.unitAt(x, y);
    if (this.targeting === 'attack-ability') {
      if (target && target.side === SIDE_ENEMY && canAttackAtRange(active, target, 4, this.terrain) && !active.acted) {
        this.attack(active, target, true);
      } else {
        this.log('Panah Tembus dibatalkan.');
      }
      this.targeting = null;
      return;
    }
    if (target && target.side === SIDE_ENEMY) {
      if (!active.acted && canAttack(active, target, this.terrain)) {
        this.attack(active, target, false);
      } else if (active.acted) {
        this.log(`${active.name} sudah menyerang giliran ini.`);
      } else {
        this.log(`${target.name} di luar jangkauan ${active.name} (jarak ${manhattan(active, target)}, jangkauan ${active.range}).`);
      }
      return;
    }
    if (target && target.side === SIDE_PLAYER) {
      this.select(target);
      if (target !== active) this.log(`${target.name} bukan gilirannya — giliran ${active.name}.`);
      return;
    }
    if (!active.moved) {
      const reach = this.reachableFor(active);
      const tile = reach.get(key(x, y));
      if (tile) {
        active.x = x;
        active.y = y;
        active.moved = true;
        this.addFloat(x, y, 'gerak', '#9db8ff');
        this.log(`${active.name} bergerak ke (${x + 1}, ${y + 1}).`);
        this.setHover(x, y);
        return;
      }
    }
    this.select(active);
  }

  attack(attacker, target, piercing) {
    const result = resolveAttack(this.rng, attacker, target, this.terrain, piercing);
    attacker.acted = true;
    if (result.hit) {
      if (attacker.side === SIDE_PLAYER) this.stats.damageDealt += result.damage;
      const critText = result.crit ? ' KRITIS!' : '';
      this.addFloat(target.x, target.y, `-${result.damage}${result.crit ? '!' : ''}`, result.crit ? '#ffd24d' : '#ff8a7a');
      this.log(`${attacker.name} menyerang ${target.name}: ${result.damage} damage${critText} (akurasi ${result.chance}%).`);
      if (result.killed) {
        if (target.side === SIDE_ENEMY) this.stats.kills += 1;
        this.log(`${target.name} kalah!`);
        if (target.side === SIDE_PLAYER) this.stats.unitsLost += 1;
      }
    } else {
      this.addFloat(target.x, target.y, 'MISS', '#c9d4e8');
      this.log(`${attacker.name} menyerang ${target.name} — MISS! ${result.reason} (akurasi ${result.chance}%).`);
    }
    this.select(attacker);
    this.checkEnd();
    if (this.phase === PHASE_PLAY) this.advanceTurn();
  }

  /** Start the active unit's ability: instant for Vanguard, targeting for the rest. */
  useAbility() {
    const active = this.activeUnit();
    if (!active || active.side !== SIDE_PLAYER || this.phase !== PHASE_PLAY) return;
    if (!active.ability) return;
    if (active.acted) {
      this.log(`${active.name} sudah beraksi giliran ini.`);
      return;
    }
    if (active.abilityCooldown > 0) {
      this.log(`${active.ability.name} masih cooldown (${active.abilityCooldown} ronde).`);
      return;
    }
    if (active.defId === 'vanguard') {
      active.shieldBonus = 3;
      active.abilityCooldown = active.ability.cooldown;
      active.acted = true;
      this.addFloat(active.x, active.y, '+3 DEF', '#7fb2ff');
      this.log(`${active.name} memakai ${active.ability.name}: +3 pertahanan sampai ronde berakhir.`);
      this.checkEnd();
      if (this.phase === PHASE_PLAY) this.advanceTurn();
      return;
    }
    if (active.defId === 'archer') {
      this.targeting = 'attack-ability';
      this.log(`${active.ability.name}: klik satu musuh dalam jarak 4. Esc untuk batal.`);
      return;
    }
    if (active.defId === 'mystic') {
      this.targeting = 'tile-ability';
      this.log(`${active.ability.name}: klik satu petak dalam jarak 2. Esc untuk batal.`);
    }
  }

  useTileAbility(x, y) {
    const active = this.activeUnit();
    if (!active || active.defId !== 'mystic') return;
    if (manhattan(active, { x, y }) > 2) {
      this.log('Ledakan Lentera: petak itu di luar jangkauan 2.');
      this.targeting = null;
      return;
    }
    active.abilityCooldown = active.ability.cooldown;
    active.acted = true;
    const hits = resolveLanternBurst(this.units, x, y);
    if (hits.length === 0) {
      this.log(`${active.name} memakai Ledakan Lentera — tidak ada musuh yang kena.`);
    } else {
      for (const hit of hits) {
        this.stats.damageDealt += hit.damage;
        this.addFloat(hit.unit.x, hit.unit.y, `-${hit.damage}`, '#e0aaff');
        this.log(`Ledakan Lentera mengenai ${hit.unit.name}: 5 damage.`);
        if (hit.killed) {
          this.stats.kills += 1;
          this.log(`${hit.unit.name} kalah!`);
        }
      }
    }
    this.targeting = null;
    this.checkEnd();
    if (this.phase === PHASE_PLAY) this.advanceTurn();
  }

  endActiveTurn() {
    const active = this.activeUnit();
    if (!active || this.phase !== PHASE_PLAY) return;
    if (active.side === SIDE_PLAYER) this.stats.turns += 1;
    this.advanceTurn();
  }

  advanceTurn() {
    this.queue.shift();
    if (this.queue.length === 0) {
      this.round += 1;
      for (const unit of this.units) {
        if (unit.alive && unit.abilityCooldown > 0) unit.abilityCooldown -= 1;
      }
      this.buildQueue();
      this.log(`— Ronde ${this.round} —`);
    }
    const next = this.activeUnit();
    if (next) {
      if (next.side === SIDE_PLAYER) this.select(next);
      else this.select(null);
    }
    this.preview = null;
  }

  // ---- enemy turn -------------------------------------------------------------

  runEnemyTurn() {
    const enemy = this.activeUnit();
    if (!enemy || enemy.side !== SIDE_ENEMY || this.phase !== PHASE_PLAY) return;
    const prey = nearestPlayer(enemy, this.units);
    if (!prey) return;
    let target = bestTargetInRange(enemy, this.units, this.terrain, hitChance);
    if (!target) {
      const dest = chooseMove(
        enemy,
        prey,
        this.terrain,
        (x, y) => this.passable(x, y),
        (x, y) => this.occupied(x, y),
        (mover, victim, terr) => canAttack(mover, victim, terr),
      );
      if (dest) {
        const path = pathTo(enemy, dest, (x, y) => this.passable(x, y), (x, y) => this.occupied(x, y));
        if (path) {
          const steps = path.slice(0, enemy.move);
          const last = steps[steps.length - 1];
          if (last) {
            enemy.x = last.x;
            enemy.y = last.y;
            this.log(`${enemy.name} mendekati ${prey.name}.`);
          }
        }
      }
      target = bestTargetInRange(enemy, this.units, this.terrain, hitChance);
    }
    if (target) {
      this.attack(enemy, target, false);
      return;
    }
    this.log(`${enemy.name} menunggu dalam gelap.`);
    this.advanceTurn();
  }

  // ---- end of map ---------------------------------------------------------------

  checkEnd() {
    if (this.phase !== PHASE_PLAY) return;
    if (this.enemiesAlive() === 0) {
      this.stats.mapsCleared += 1;
      const last = this.levelIndex >= LEVELS.length - 1;
      this.winSummary = {
        mapName: this.level.name,
        rounds: this.round,
        damageDealt: this.stats.damageDealt,
        kills: this.stats.kills,
        unitsLost: this.stats.unitsLost,
        last,
      };
      this.phase = last ? PHASE_CAMPAIGN : PHASE_WIN;
      this.log(last ? 'Kampanye selesai — lentera terakhir tetap menyala!' : `${this.level.name} selesai!`);
      return;
    }
    if (this.playersAlive() === 0) {
      this.phase = PHASE_LOSE;
      this.log('Semua warden kalah… lentera padam.');
    }
  }

  nextLevel() {
    if (this.levelIndex < LEVELS.length - 1) this.loadLevel(this.levelIndex + 1);
  }

  retryLevel() {
    this.stats.unitsLost = 0;
    this.loadLevel(this.levelIndex);
  }

  startCampaign() {
    this.stats = { damageDealt: 0, kills: 0, turns: 0, mapsCleared: 0, unitsLost: 0 };
    this.loadLevel(0);
  }

  terrainAt(x, y) {
    return terrainInfoAt(this.terrain, x, y);
  }
}
