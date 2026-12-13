// Bootstrap: canvas setup, mouse + keyboard input, the animation loop and
// the ?shot= hook the screenshot tool uses. All rules live in state.js;
// this file only translates input into game calls and draws frames.
import { BOARD_X, BOARD_Y, TILE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { Game, PHASE_CAMPAIGN, PHASE_LOSE, PHASE_PLAY, PHASE_TITLE, PHASE_WIN } from './state.js';
import { drawGame, buttonAreas } from './render.js';
import { stageShot } from './shots.js';
import { playAbility, playHit, playLose, playMiss, playMove, playWin, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const game = shotName ? stageShot(shotName) : new Game(Date.now() % 2147483647);

let enemyTimer = 0;
let lastLogCount = 0;
let lastPhase = game.phase;

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  canvas.style.width = `${Math.floor(VIEW_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_HEIGHT * scale)}px`;
}

function tileFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * VIEW_WIDTH);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT);
  const tx = Math.floor((x - BOARD_X) / TILE);
  const ty = Math.floor((y - BOARD_Y) / TILE);
  return { px: x, py: y, tx, ty };
}

function pointInRect(px, py, rect) {
  return rect && px >= rect.x && px < rect.x + rect.w && py >= rect.y && py < rect.y + rect.h;
}

function announce() {
  const active = game.activeUnit();
  const line = game.phase === PHASE_PLAY && active
    ? `Giliran ${active.name} (${active.title}), HP ${active.hp}. Musuh tersisa ${game.enemiesAlive()}.`
    : game.phase === PHASE_WIN
      ? 'Peta selesai.'
      : game.phase === PHASE_LOSE
        ? 'Kalah. Lentera padam.'
        : game.phase === PHASE_CAMPAIGN
          ? 'Kampanye selesai.'
          : 'Penjaga Lentera Terakhir. Klik untuk mulai.';
  if (statusEl) statusEl.textContent = line;
}

function playSoundForLastLog() {
  const lines = game.logLines;
  if (lines.length === lastLogCount) return;
  const fresh = lines.slice(lastLogCount);
  lastLogCount = lines.length;
  for (const line of fresh) {
    if (line.includes('MISS')) playMiss();
    else if (line.includes('Ledakan Lentera') || line.includes('Dinding Perisai') || line.includes('Panah Tembus')) playAbility();
    else if (line.includes('menyerang')) playHit();
    else if (line.includes('bergerak')) playMove();
  }
}

function handlePhaseSound() {
  if (game.phase === lastPhase) return;
  if (game.phase === PHASE_WIN || game.phase === PHASE_CAMPAIGN) playWin();
  else if (game.phase === PHASE_LOSE) playLose();
  lastPhase = game.phase;
}

canvas.addEventListener('click', (event) => {
  unlockAudio();
  const { px, py, tx, ty } = tileFromEvent(event);
  const areas = buttonAreas(game);
  if (game.phase === PHASE_TITLE && pointInRect(px, py, areas.primary)) {
    game.startCampaign();
    announce();
    return;
  }
  if (game.phase === PHASE_WIN && pointInRect(px, py, areas.primary)) {
    game.nextLevel();
    announce();
    return;
  }
  if (game.phase === PHASE_LOSE && pointInRect(px, py, areas.primary)) {
    game.retryLevel();
    announce();
    return;
  }
  if (game.phase === PHASE_CAMPAIGN && pointInRect(px, py, areas.primary)) {
    game.startCampaign();
    announce();
    return;
  }
  if (game.phase !== PHASE_PLAY) return;
  if (pointInRect(px, py, areas.ability)) {
    game.useAbility();
    announce();
    return;
  }
  if (pointInRect(px, py, areas.endTurn)) {
    game.endActiveTurn();
    announce();
    return;
  }
  if (tx < 0 || tx >= 10 || ty < 0 || ty >= 8) return;
  game.clickTile(tx, ty);
  announce();
});

canvas.addEventListener('mousemove', (event) => {
  const { tx, ty } = tileFromEvent(event);
  game.setHover(tx, ty);
});

document.addEventListener('keydown', (event) => {
  if (game.phase !== PHASE_PLAY) {
    if (event.key === 'Enter' && game.phase === PHASE_TITLE) game.startCampaign();
    return;
  }
  const active = game.activeUnit();
  if (!active || active.side !== 'player') return;
  if (event.key === '1') {
    game.useAbility();
  } else if (event.key === 'Enter') {
    game.endActiveTurn();
  } else if (event.key === 'Escape') {
    game.targeting = null;
    game.select(active);
  } else if (event.key === 'Tab') {
    event.preventDefault();
    const players = game.units.filter((u) => u.alive && u.side === 'player');
    const idx = players.indexOf(game.selected);
    game.select(players[(idx + 1) % players.length] ?? active);
  }
  announce();
});

function frame(now) {
  if (!shotName) {
    game.tickFloats();
    const active = game.activeUnit();
    if (game.phase === PHASE_PLAY && active && active.side === 'enemy') {
      if (enemyTimer === 0) enemyTimer = now;
      if (now - enemyTimer > 550) {
        game.runEnemyTurn();
        enemyTimer = 0;
        announce();
      }
    } else {
      enemyTimer = 0;
    }
    playSoundForLastLog();
    handlePhaseSound();
  }
  drawGame(ctx, game);
  if (!shotName) requestAnimationFrame(frame);
}

resize();
window.addEventListener('resize', resize);
announce();
if (shotName) {
  drawGame(ctx, game);
} else {
  requestAnimationFrame(frame);
}

// Exposed for play-testing and debugging from the console.
window.__lanternGame = game;
