// Screenshot scenes (?shot=cover|battle|ability|victory). Each one plays the
// real rules forward from a fresh campaign with a fixed seed, steered by a
// simple autopilot (walk to the nearest enemy, hit it when in range), so the
// frame is what a short game really looks like and the same seed always
// gives the same frame.
import { Game } from './state.js';

function freshGame() {
  const game = new Game(20261213);
  game.startCampaign();
  return game;
}

function unitByName(game, name) {
  return game.units.find((u) => u.name === name);
}

function nearestEnemy(game, unit) {
  let prey = null;
  let best = Infinity;
  for (const e of game.units) {
    if (!e.alive || e.side !== 'enemy') continue;
    const d = Math.abs(e.x - unit.x) + Math.abs(e.y - unit.y);
    if (d < best) {
      best = d;
      prey = e;
    }
  }
  return prey;
}

/** One scripted player turn: walk toward the nearest enemy, hit it if able. */
function playPlayerTurn(game, active) {
  const prey = nearestEnemy(game, active);
  if (!prey) return;
  if (!active.acted && game.attackableFor(active).includes(prey)) {
    game.clickTile(prey.x, prey.y);
    return;
  }
  if (!active.moved) {
    const reach = game.reachableFor(active);
    let dest = null;
    let destDist = Infinity;
    for (const tile of reach.values()) {
      const d = Math.abs(tile.x - prey.x) + Math.abs(tile.y - prey.y);
      if (d < destDist) {
        destDist = d;
        dest = tile;
      }
    }
    if (dest) {
      game.clickTile(dest.x, dest.y);
      if (!active.acted && game.attackableFor(active).includes(prey)) {
        game.clickTile(prey.x, prey.y);
        return;
      }
    }
  }
  game.endActiveTurn();
}

/** Step the game forward until `stop(game)` is true or the guard runs out. */
function stepUntil(game, stop, guardLimit = 400) {
  let guard = 0;
  while (game.phase === 'play' && !stop(game) && guard < guardLimit) {
    const active = game.activeUnit();
    if (!active) break;
    if (active.side === 'enemy') game.runEnemyTurn();
    else playPlayerTurn(game, active);
    guard += 1;
  }
  return game;
}

/** Advance until `name` is the active unit (or the phase ends). */
function waitForTurn(game, name) {
  stepUntil(game, (g) => g.activeUnit() && g.activeUnit().name === name);
}

/**
 * Stage the named scene on a fresh game and return the game to draw.
 * Unknown names stage the cover. Floating texts are cleared: in live play
 * they fade within a second, but a staged scene never ticks, so every float
 * the autopilot ever made would pile up on one frame.
 */
export function stageShot(name) {
  const game = name === 'battle' ? stageBattle()
    : name === 'ability' ? stageAbility()
    : name === 'victory' ? stageVictory()
    : stageCover();
  game.floats = [];
  return game;
}

/** Cover: map 1 at the very start — full turn order, Kirana selected with
 *  her move range showing. */
function stageCover() {
  return freshGame();
}

/**
 * Battle: two rounds in, with a wounded enemy. Kirana is aiming at the
 * Penyembur with the damage preview open.
 */
function stageBattle() {
  const game = freshGame();
  stepUntil(game, (g) => {
    const hurt = g.units.some((u) => u.alive && u.side === 'enemy' && u.hp < u.maxHp);
    const kirana = unitByName(g, 'Kirana');
    return g.round >= 2 && hurt && g.activeUnit() === kirana && g.attackableFor(kirana).length > 0;
  });
  const kirana = unitByName(game, 'Kirana');
  if (game.activeUnit() !== kirana) waitForTurn(game, 'Kirana');
  const targets = game.attackableFor(kirana);
  if (targets.length > 0) {
    game.select(kirana);
    game.setHover(targets[0].x, targets[0].y);
  }
  return game;
}

/**
 * Ability: Senja is about to fire Ledakan Lentera — the purple AoE overlay
 * covers the tiles around a Bayang that wandered too close.
 */
function stageAbility() {
  const game = freshGame();
  stepUntil(game, (g) => {
    const senja = unitByName(g, 'Senja');
    if (!senja || !senja.alive || g.activeUnit() !== senja) return false;
    if (senja.abilityCooldown > 0 || senja.acted) return false;
    return g.units.some(
      (u) => u.alive && u.side === 'enemy' && Math.abs(u.x - senja.x) + Math.abs(u.y - senja.y) <= 4,
    );
  });
  const senja = unitByName(game, 'Senja');
  if (game.activeUnit() !== senja) waitForTurn(game, 'Senja');
  game.select(senja);
  game.useAbility();
  const close = game.units.find(
    (u) => u.alive && u.side === 'enemy' && Math.abs(u.x - senja.x) + Math.abs(u.y - senja.y) <= 2,
  );
  if (close) game.setHover(close.x, close.y);
  else if (game.hover === null) game.setHover(senja.x, senja.y - 1);
  return game;
}

/** Victory: map 1 actually won through the rules, summary on screen. */
function stageVictory() {
  const game = freshGame();
  stepUntil(game, (g) => g.phase !== 'play');
  return game;
}
