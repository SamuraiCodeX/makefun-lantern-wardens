// Shared constants for Penjaga Lentera Terakhir: board size, view size, colours
// and the numbers every other module reads. Nothing here touches the DOM.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const BOARD_COLS = 10;
export const BOARD_ROWS = 8;
export const TILE = 70;
export const BOARD_X = 24;
export const BOARD_Y = 84;
export const PANEL_X = 748;
export const PANEL_WIDTH = 508;

export const COLORS = {
  bg: '#0b1020',
  panel: '#141b30',
  panelEdge: '#2a3550',
  header: '#0e1526',
  text: '#e8ecf4',
  muted: '#93a1bd',
  gold: '#ffbe50',
  goldDim: '#c98f2e',
  tileA: '#1a2338',
  tileB: '#1d2740',
  gridLine: '#2c3a5e',
  forest: '#1e4632',
  forestTree: '#3f7d4e',
  water: '#14375c',
  waterWave: '#2f6ea8',
  high: '#4a3d28',
  highMark: '#8a744a',
  ruins: '#333947',
  ruinsStone: '#6b7280',
  move: 'rgba(90, 160, 255, 0.38)',
  moveEdge: '#5aa0ff',
  attack: 'rgba(255, 80, 80, 0.38)',
  attackEdge: '#ff5050',
  aoe: 'rgba(200, 120, 255, 0.38)',
  aoeEdge: '#c878ff',
  hover: 'rgba(255, 255, 255, 0.14)',
  activeRing: '#ffbe50',
  playerGlow: 'rgba(255, 190, 80, 0.16)',
  hpBack: '#3a2430',
  hpFill: '#7dd87d',
  hpLow: '#ff6b5e',
  logLine: '#b9c4da',
  danger: '#ff6b5e',
  good: '#7dd87d',
};

// Terrain legend characters used in the level maps (levels.js).
export const TERRAIN_PLAIN = '.';
export const TERRAIN_FOREST = 'F';
export const TERRAIN_WATER = 'W';
export const TERRAIN_HIGH = 'H';
export const TERRAIN_RUINS = 'R';

// Hit chance rules: base per attack kind, then the modifiers combat.js applies.
export const HIT_BASE_MELEE = 85;
export const HIT_BASE_RANGED = 78;
export const HIT_HIGH_GROUND_BONUS = 10;
export const HIT_FOREST_PENALTY = 15;
export const HIT_RANGED_FALLOFF = 5;
export const HIT_MIN = 30;
export const HIT_MAX = 95;
export const CRIT_CHANCE = 10;
export const CRIT_MULTIPLIER = 1.5;
