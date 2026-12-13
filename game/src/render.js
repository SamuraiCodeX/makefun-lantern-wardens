// Rendering: everything the player sees, drawn on one canvas — the night
// board, terrain, move/attack overlays, unit silhouettes, the side panel
// (turn order, unit card, damage preview, log, buttons) and the screens.
import {
  BOARD_COLS,
  BOARD_ROWS,
  BOARD_X,
  BOARD_Y,
  COLORS,
  PANEL_WIDTH,
  PANEL_X,
  TILE,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from './config.js';
import { PHASE_CAMPAIGN, PHASE_LOSE, PHASE_PLAY, PHASE_TITLE, PHASE_WIN } from './state.js';
import { key, manhattan } from './grid.js';
import { terrainAt } from './terrain.js';

const FONT_TITLE = '700 34px Georgia, serif';
const FONT_BIG = '700 26px Georgia, serif';
const FONT_H = '700 15px system-ui, sans-serif';
const FONT_BODY = '14px system-ui, sans-serif';
const FONT_SMALL = '12px system-ui, sans-serif';
const FONT_LOG = '12.5px system-ui, sans-serif';

/** Button rectangles, shared with main.js so clicks land on what is drawn. */
export function buttonAreas(game) {
  const areas = {};
  if (game.phase === PHASE_PLAY) {
    areas.ability = { x: PANEL_X, y: 726, w: 246, h: 44 };
    areas.endTurn = { x: PANEL_X + 262, y: 726, w: 246, h: 44 };
  }
  if (game.phase === PHASE_TITLE) areas.primary = { x: 440, y: 560, w: 400, h: 56 };
  if (game.phase === PHASE_WIN) areas.primary = { x: 440, y: 520, w: 400, h: 56 };
  if (game.phase === PHASE_LOSE) areas.primary = { x: 440, y: 520, w: 400, h: 56 };
  if (game.phase === PHASE_CAMPAIGN) areas.primary = { x: 440, y: 520, w: 400, h: 56 };
  return areas;
}

function tileCenter(x, y) {
  return { cx: BOARD_X + x * TILE + TILE / 2, cy: BOARD_Y + y * TILE + TILE / 2 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, label) {
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  if (label) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = FONT_H;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 12, y + 16);
  }
}

function truncate(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text.length;
  while (cut > 0 && ctx.measureText(`${text.slice(0, cut)}…`).width > maxWidth) cut -= 1;
  return `${text.slice(0, cut)}…`;
}

/** One terrain tile: colour, checker tint and its landmark drawing. */
function drawTile(ctx, game, x, y) {
  const px = BOARD_X + x * TILE;
  const py = BOARD_Y + y * TILE;
  const t = terrainAt(game.terrain, x, y);
  const base = (x + y) % 2 === 0 ? COLORS.tileA : COLORS.tileB;
  ctx.fillStyle = base;
  ctx.fillRect(px, py, TILE, TILE);
  if (t === 'F') {
    ctx.fillStyle = COLORS.forest;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = COLORS.forestTree;
    for (const [ox, oy, s] of [[14, 14, 16], [38, 10, 19], [26, 34, 17]]) {
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy);
      ctx.lineTo(px + ox + s / 2, py + oy + s);
      ctx.lineTo(px + ox - s / 2, py + oy + s);
      ctx.closePath();
      ctx.fill();
    }
  } else if (t === 'W') {
    ctx.fillStyle = COLORS.water;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = COLORS.waterWave;
    ctx.lineWidth = 2;
    for (const oy of [20, 38, 54]) {
      ctx.beginPath();
      ctx.moveTo(px + 12, py + oy);
      ctx.quadraticCurveTo(px + 24, py + oy - 6, px + 36, py + oy);
      ctx.quadraticCurveTo(px + 48, py + oy + 6, px + 58, py + oy);
      ctx.stroke();
    }
  } else if (t === 'H') {
    ctx.fillStyle = COLORS.high;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = COLORS.highMark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 14, py + 52);
    ctx.lineTo(px + 35, py + 18);
    ctx.lineTo(px + 56, py + 52);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px + 26, py + 52);
    ctx.lineTo(px + 35, py + 34);
    ctx.lineTo(px + 44, py + 52);
    ctx.stroke();
  } else if (t === 'R') {
    ctx.fillStyle = COLORS.ruins;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = COLORS.ruinsStone;
    ctx.fillRect(px + 14, py + 16, 12, 38);
    ctx.fillRect(px + 44, py + 24, 12, 30);
    ctx.fillRect(px + 12, py + 52, 46, 5);
  }
  ctx.strokeStyle = COLORS.gridLine;
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE, TILE);
}

/** A unit's silhouette: each class reads differently at a glance. */
export function drawToken(ctx, unit, cx, cy, r) {
  if (unit.side === 'player') {
    const glow = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.9);
    glow.addColorStop(0, COLORS.playerGlow);
    glow.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = unit.dark;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = unit.color;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = unit.color;
  ctx.strokeStyle = unit.color;
  if (unit.shape === 'shield') {
    roundRect(ctx, cx - r * 0.45, cy - r * 0.55, r * 0.9, r * 1.1, 4);
    ctx.fill();
    ctx.strokeStyle = unit.dark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.55);
    ctx.lineTo(cx, cy + r * 0.55);
    ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.1, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit.shape === 'bow') {
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx - r * 0.2, cy, r * 0.62, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.2 + r * 0.35, cy - r * 0.52);
    ctx.lineTo(cx - r * 0.2 + r * 0.35, cy + r * 0.52);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.55, cy);
    ctx.lineTo(cx + r * 0.55, cy);
    ctx.stroke();
  } else if (unit.shape === 'orb') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.6);
    ctx.lineTo(cx + r * 0.5, cy + r * 0.55);
    ctx.lineTo(cx - r * 0.5, cy + r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.62, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit.shape === 'shade') {
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.1, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.5, cy - r * 0.2);
    ctx.lineTo(cx - r * 0.28, cy - r * 0.75);
    ctx.lineTo(cx - r * 0.05, cy - r * 0.25);
    ctx.lineTo(cx + r * 0.18, cy - r * 0.75);
    ctx.lineTo(cx + r * 0.42, cy - r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(cx - r * 0.22, cy, r * 0.1, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.22, cy, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit.shape === 'spitter') {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.6, cy - r * 0.3);
    ctx.lineTo(cx - r * 0.95, cy - r * 0.7);
    ctx.lineTo(cx - r * 0.3, cy - r * 0.55);
    ctx.moveTo(cx, cy - r * 0.55);
    ctx.lineTo(cx, cy - r * 0.95);
    ctx.lineTo(cx + r * 0.3, cy - r * 0.55);
    ctx.moveTo(cx + r * 0.6, cy - r * 0.3);
    ctx.lineTo(cx + r * 0.95, cy - r * 0.7);
    ctx.lineTo(cx + r * 0.3, cy - r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8fff6';
    ctx.beginPath();
    ctx.arc(cx - r * 0.2, cy - r * 0.05, r * 0.09, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.2, cy - r * 0.05, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit.shape === 'brute') {
    roundRect(ctx, cx - r * 0.55, cy - r * 0.45, r * 1.1, r * 0.95, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.5, cy - r * 0.4);
    ctx.lineTo(cx - r * 0.75, cy - r * 0.85);
    ctx.lineTo(cx - r * 0.2, cy - r * 0.5);
    ctx.moveTo(cx + r * 0.5, cy - r * 0.4);
    ctx.lineTo(cx + r * 0.75, cy - r * 0.85);
    ctx.lineTo(cx + r * 0.2, cy - r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(cx - r * 0.22, cy - r * 0.05, r * 0.09, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.22, cy - r * 0.05, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHpBar(ctx, unit, cx, topY, width) {
  ctx.fillStyle = COLORS.hpBack;
  ctx.fillRect(cx - width / 2, topY, width, 6);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac < 0.35 ? COLORS.hpLow : COLORS.hpFill;
  ctx.fillRect(cx - width / 2, topY, width * frac, 6);
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${unit.hp}/${unit.maxHp}`, cx, topY - 8);
}

function drawBoard(ctx, game) {
  for (let y = 0; y < BOARD_ROWS; y += 1) {
    for (let x = 0; x < BOARD_COLS; x += 1) drawTile(ctx, game, x, y);
  }
  const active = game.activeUnit();
  if (game.phase === PHASE_PLAY && active && active.side === 'player') {
    if (!active.moved) {
      const reach = game.reachableFor(active);
      for (const tile of reach.values()) {
        ctx.fillStyle = COLORS.move;
        ctx.fillRect(BOARD_X + tile.x * TILE + 2, BOARD_Y + tile.y * TILE + 2, TILE - 4, TILE - 4);
      }
    }
    if (!active.acted) {
      for (const enemy of game.attackableFor(active, game.targeting === 'attack-ability' ? 4 : null)) {
        const { cx, cy } = tileCenter(enemy.x, enemy.y);
        ctx.strokeStyle = COLORS.attackEdge;
        ctx.lineWidth = 3;
        ctx.strokeRect(BOARD_X + enemy.x * TILE + 3, BOARD_Y + enemy.y * TILE + 3, TILE - 6, TILE - 6);
        ctx.fillStyle = COLORS.attack;
        ctx.beginPath();
        ctx.arc(cx, cy, TILE / 2 - 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (game.targeting === 'tile-ability' && active) {
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          if (Math.abs(dx) + Math.abs(dy) > 2) continue;
          const tx = active.x + dx;
          const ty = active.y + dy;
          if (tx < 0 || tx >= BOARD_COLS || ty < 0 || ty >= BOARD_ROWS) continue;
          ctx.fillStyle = COLORS.aoe;
          ctx.fillRect(BOARD_X + tx * TILE + 2, BOARD_Y + ty * TILE + 2, TILE - 4, TILE - 4);
        }
      }
      if (game.hover) {
        ctx.strokeStyle = COLORS.aoeEdge;
        ctx.lineWidth = 3;
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const tx = game.hover.x + dx;
          const ty = game.hover.y + dy;
          if (tx < 0 || tx >= BOARD_COLS || ty < 0 || ty >= BOARD_ROWS) continue;
          ctx.strokeRect(BOARD_X + tx * TILE + 3, BOARD_Y + ty * TILE + 3, TILE - 6, TILE - 6);
        }
      }
    }
  }
  if (game.hover && game.phase === PHASE_PLAY) {
    ctx.fillStyle = COLORS.hover;
    ctx.fillRect(BOARD_X + game.hover.x * TILE + 1, BOARD_Y + game.hover.y * TILE + 1, TILE - 2, TILE - 2);
  }
  for (const unit of game.units) {
    if (!unit.alive) continue;
    const { cx, cy } = tileCenter(unit.x, unit.y);
    drawToken(ctx, unit, cx, cy, 24);
    drawHpBar(ctx, unit, cx, BOARD_Y + unit.y * TILE + 4, 44);
    if (unit === active) {
      ctx.strokeStyle = COLORS.activeRing;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (unit === game.selected && unit !== active) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  for (const f of game.floats) {
    const { cx, cy } = tileCenter(f.x, f.y);
    const rise = (90 - f.ttl) * 0.45;
    ctx.globalAlpha = Math.min(1, f.ttl / 30);
    ctx.fillStyle = f.color;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(f.text, cx, cy + 32 - rise);
    ctx.globalAlpha = 1;
  }
}

function drawHeader(ctx, game) {
  ctx.fillStyle = COLORS.header;
  ctx.fillRect(0, 0, VIEW_WIDTH, 64);
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT_TITLE;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('PENJAGA LENTERA TERAKHIR', 24, 32);
  ctx.fillStyle = COLORS.muted;
  ctx.font = FONT_BODY;
  ctx.textAlign = 'right';
  const levelName = game.level ? game.level.name : '—';
  const right = game.phase === PHASE_PLAY
    ? `${levelName}  •  Ronde ${game.round}  •  Musuh tersisa: ${game.enemiesAlive()}`
    : levelName;
  ctx.fillText(right, VIEW_WIDTH - 24, 32);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.beginPath();
  ctx.moveTo(0, 64.5);
  ctx.lineTo(VIEW_WIDTH, 64.5);
  ctx.stroke();
}

function drawTurnOrder(ctx, game) {
  panel(ctx, PANEL_X, 84, PANEL_WIDTH, 240, 'GILIRAN');
  ctx.font = FONT_BODY;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const rows = game.queue.slice(0, 8);
  rows.forEach((unit, i) => {
    const y = 116 + i * 26;
    if (i === 0) {
      ctx.fillStyle = 'rgba(255, 190, 80, 0.14)';
      roundRect(ctx, PANEL_X + 8, y - 12, PANEL_WIDTH - 16, 24, 5);
      ctx.fill();
    }
    drawToken(ctx, unit, PANEL_X + 26, y, 10);
    ctx.fillStyle = unit.side === 'player' ? COLORS.text : '#c9a8e8';
    ctx.fillText(`${unit.name} — ${unit.title}`, PANEL_X + 44, y);
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = 'right';
    ctx.fillText(`HP ${unit.hp}/${unit.maxHp}`, PANEL_X + PANEL_WIDTH - 14, y);
    ctx.textAlign = 'left';
  });
  if (rows.length === 0) {
    ctx.fillStyle = COLORS.muted;
    ctx.fillText('Tidak ada giliran.', PANEL_X + 14, 130);
  }
}

function drawUnitCard(ctx, game) {
  panel(ctx, PANEL_X, 336, PANEL_WIDTH, 150, 'UNIT TERPILIH');
  const unit = game.selected;
  if (!unit) {
    ctx.fillStyle = COLORS.muted;
    ctx.font = FONT_BODY;
    ctx.fillText('Giliran musuh — bayangan sedang bergerak.', PANEL_X + 14, 400);
    return;
  }
  drawToken(ctx, unit, PANEL_X + 40, 392, 26);
  ctx.fillStyle = COLORS.text;
  ctx.font = FONT_H;
  ctx.fillText(`${unit.name} — ${unit.title}`, PANEL_X + 76, 372);
  ctx.fillStyle = COLORS.muted;
  ctx.font = FONT_BODY;
  ctx.fillText(`HP ${unit.hp}/${unit.maxHp}   •   Gerak ${unit.move}   •   Jangkauan ${unit.range}   •   Damage ${unit.dmgMin}–${unit.dmgMax}   •   DEF ${unit.defense + unit.shieldBonus}`, PANEL_X + 76, 396);
  const terrain = game.terrainAt(unit.x, unit.y);
  ctx.fillText(`Berdiri di: ${terrain.name} — ${terrain.blurb}`, PANEL_X + 76, 420);
  if (unit.ability) {
    const cd = unit.abilityCooldown > 0 ? ` (cooldown ${unit.abilityCooldown} ronde)` : ' — tekan 1';
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(`Kemampuan: ${unit.ability.name}${cd}`, PANEL_X + 76, 444);
    ctx.fillStyle = COLORS.muted;
    ctx.font = FONT_SMALL;
    ctx.fillText(truncate(ctx, unit.ability.blurb, PANEL_WIDTH - 100), PANEL_X + 76, 464);
  }
  ctx.fillStyle = unit.moved ? COLORS.muted : COLORS.good;
  ctx.font = FONT_SMALL;
  ctx.fillText(unit.moved ? 'Sudah bergerak' : 'Belum bergerak', PANEL_X + 14, 478);
  ctx.fillStyle = unit.acted ? COLORS.muted : COLORS.good;
  ctx.fillText(unit.acted ? 'Sudah beraksi' : 'Belum beraksi', PANEL_X + 120, 478);
}

function drawPreview(ctx, game) {
  panel(ctx, PANEL_X, 498, PANEL_WIDTH, 84, 'PRATINJAU SERANGAN');
  ctx.font = FONT_BODY;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const p = game.preview;
  if (!p) {
    ctx.fillStyle = COLORS.muted;
    ctx.fillText('Arahkan kursor ke musuh dalam jangkauan untuk melihat damage & akurasi.', PANEL_X + 14, 540);
    return;
  }
  if (p.outOfRange) {
    ctx.fillStyle = COLORS.danger;
    ctx.fillText(`Tidak bisa menyerang ${p.target.name}: ${p.reason}.`, PANEL_X + 14, 540);
    return;
  }
  const label = p.ability ? 'Panah Tembus (abaikan DEF)' : 'Serangan';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`${label} → ${p.target.name} (${p.target.title})`, PANEL_X + 14, 528);
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT_H;
  ctx.fillText(`Damage ${p.damageMin}–${p.damageMax}   •   Akurasi ${p.chance}%   •   Kritis ${p.crit}%`, PANEL_X + 14, 556);
}

function drawLog(ctx, game) {
  panel(ctx, PANEL_X, 594, PANEL_WIDTH, 120, 'CATATAN PERTARUNGAN');
  ctx.font = FONT_LOG;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const lines = game.logLines.slice(-5);
  lines.forEach((line, i) => {
    ctx.fillStyle = COLORS.logLine;
    ctx.fillText(truncate(ctx, line, PANEL_WIDTH - 28), PANEL_X + 14, 624 + i * 19);
  });
}

function drawButtons(ctx, game) {
  const areas = buttonAreas(game);
  const active = game.activeUnit();
  if (areas.ability && active && active.side === 'player') {
    const ready = active.ability && !active.acted && active.abilityCooldown === 0;
    ctx.fillStyle = ready ? '#5a3d12' : COLORS.panel;
    roundRect(ctx, areas.ability.x, areas.ability.y, areas.ability.w, areas.ability.h, 8);
    ctx.fill();
    ctx.strokeStyle = ready ? COLORS.gold : COLORS.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = ready ? COLORS.gold : COLORS.muted;
    ctx.font = FONT_H;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = active.ability ? `${active.ability.name} (1)` : '—';
    ctx.fillText(label, areas.ability.x + areas.ability.w / 2, areas.ability.y + 22);
  }
  if (areas.endTurn) {
    ctx.fillStyle = '#1d3a24';
    roundRect(ctx, areas.endTurn.x, areas.endTurn.y, areas.endTurn.w, areas.endTurn.h, 8);
    ctx.fill();
    ctx.strokeStyle = COLORS.good;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = COLORS.good;
    ctx.font = FONT_H;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Akhiri Giliran (Enter)', areas.endTurn.x + areas.endTurn.w / 2, areas.endTurn.y + 22);
  }
}

function drawHintBar(ctx) {
  ctx.fillStyle = COLORS.muted;
  ctx.font = FONT_SMALL;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Klik unit → klik petak biru untuk bergerak → klik musuh merah untuk menyerang.', 24, 664);
  ctx.fillText('Tab: ganti unit  •  1: kemampuan  •  Enter: akhiri giliran  •  Esc: batal', 24, 684);
  ctx.fillText('Hutan +1 DEF  •  Dataran tinggi +1 damage & +10% akurasi  •  Air & reruntuhan menghalangi', 24, 704);
}

function drawOverlayPanel(ctx, game, title, lines, buttonLabel) {
  ctx.fillStyle = 'rgba(6, 9, 18, 0.82)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  panel(ctx, 340, 150, 600, 440, null);
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT_BIG;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, VIEW_WIDTH / 2, 200);
  ctx.fillStyle = COLORS.text;
  ctx.font = FONT_BODY;
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW_WIDTH / 2, 250 + i * 28);
  });
  const area = buttonAreas(game).primary;
  ctx.fillStyle = '#5a3d12';
  roundRect(ctx, area.x, area.y, area.w, area.h, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT_H;
  ctx.fillText(buttonLabel, VIEW_WIDTH / 2, area.y + area.h / 2);
}

function drawTitle(ctx, game) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = COLORS.gold;
  ctx.font = '700 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PENJAGA LENTERA TERAKHIR', VIEW_WIDTH / 2, 150);
  ctx.fillStyle = COLORS.text;
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Taktik bergiliran di malam berkabut — tiga warden, satu lentera, dan bayangan yang datang.', VIEW_WIDTH / 2, 200);
  ctx.font = FONT_BODY;
  ctx.fillStyle = COLORS.muted;
  const lines = [
    'Bara (Vanguard) menahan garis depan dengan perisai. Kirana (Archer) menembak dari jauh.',
    'Senja (Mystic) meledakkan cahaya lentera ke sekelompok musuh.',
    'Hutan melindungi yang berdiri di dalamnya. Dataran tinggi memperkuat seranganmu.',
    'Air dan reruntuhan menghalangi jalan — reruntuhan juga menghalangi pandangan.',
    'Kalahkan semua bayangan di 3 peta untuk menjaga lentera tetap menyala.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_WIDTH / 2, 260 + i * 28));
  const area = buttonAreas(game).primary;
  ctx.fillStyle = '#5a3d12';
  roundRect(ctx, area.x, area.y, area.w, area.h, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COLORS.gold;
  ctx.font = FONT_H;
  ctx.fillText('MULAI PETUALANGAN', VIEW_WIDTH / 2, area.y + area.h / 2);
  ctx.fillStyle = COLORS.muted;
  ctx.font = FONT_SMALL;
  ctx.fillText('Mouse + keyboard  •  Tab ganti unit  •  1 kemampuan  •  Enter akhiri giliran', VIEW_WIDTH / 2, area.y + area.h + 34);
}

/** Draw one full frame. */
export function drawGame(ctx, game) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (game.phase === PHASE_TITLE) {
    drawTitle(ctx, game);
    return;
  }
  drawHeader(ctx, game);
  drawBoard(ctx, game);
  drawTurnOrder(ctx, game);
  drawUnitCard(ctx, game);
  drawPreview(ctx, game);
  drawLog(ctx, game);
  drawButtons(ctx, game);
  drawHintBar(ctx);
  if (game.phase === PHASE_WIN && game.winSummary) {
    const s = game.winSummary;
    drawOverlayPanel(ctx, game, 'PETA SELESAI!', [
      `${s.mapName} — diselesaikan dalam ${s.rounds} ronde.`,
      `Total damage: ${s.damageDealt}  •  Musuh dikalahkan: ${s.kills}  •  Warden gugur: ${s.unitsLost}`,
      'Lentera masih menyala. Bayangan berikutnya menunggu di peta selanjutnya.',
    ], 'PETA BERIKUTNYA');
  } else if (game.phase === PHASE_LOSE) {
    drawOverlayPanel(ctx, game, 'LENTERA PADAM', [
      'Semua warden telah gugur dan kabut menelan desa.',
      'Tapi lentera bisa dinyalakan lagi — coba strategi lain.',
      'Gunakan hutan untuk bertahan dan dataran tinggi untuk menyerang.',
    ], 'COBA LAGI');
  } else if (game.phase === PHASE_CAMPAIGN && game.winSummary) {
    const s = game.winSummary;
    drawOverlayPanel(ctx, game, 'KAMPANYE SELESAI!', [
      'Ketiga peta dibersihkan. Lentera terakhir tetap menyala hingga fajar.',
      `Total damage: ${s.damageDealt}  •  Musuh dikalahkan: ${s.kills}  •  Warden gugur: ${s.unitsLost}`,
      'Terima kasih sudah menjaga cahaya.',
    ], 'MAIN LAGI');
  }
}
