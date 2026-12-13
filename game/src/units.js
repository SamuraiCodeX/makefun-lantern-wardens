// Units: the three player classes and the three shadow enemies. Each entry
// carries its stats, its ability and the silhouette render.js draws for it.
export const SIDE_PLAYER = 'player';
export const SIDE_ENEMY = 'enemy';

export const PLAYER_CLASSES = {
  vanguard: {
    id: 'vanguard',
    name: 'Bara',
    title: 'Vanguard',
    hp: 26,
    move: 3,
    range: 1,
    ranged: false,
    dmgMin: 6,
    dmgMax: 8,
    defense: 2,
    initiative: 5,
    color: '#7fb2ff',
    dark: '#2c4d80',
    shape: 'shield',
    ability: {
      id: 'shield-wall',
      name: 'Dinding Perisai',
      cooldown: 3,
      blurb: 'Bara mengangkat perisai: +3 pertahanan sampai giliran berikutnya.',
    },
  },
  archer: {
    id: 'archer',
    name: 'Kirana',
    title: 'Archer',
    hp: 15,
    move: 4,
    range: 3,
    ranged: true,
    dmgMin: 5,
    dmgMax: 7,
    defense: 0,
    initiative: 7,
    color: '#8fd17a',
    dark: '#3c6b34',
    shape: 'bow',
    ability: {
      id: 'piercing-shot',
      name: 'Panah Tembus',
      cooldown: 2,
      blurb: 'Satu tembakan jarak 4 yang mengabaikan pertahanan musuh.',
    },
  },
  mystic: {
    id: 'mystic',
    name: 'Senja',
    title: 'Mystic',
    hp: 13,
    move: 3,
    range: 2,
    ranged: true,
    dmgMin: 4,
    dmgMax: 6,
    defense: 0,
    initiative: 6,
    color: '#c79bff',
    dark: '#5e3d99',
    shape: 'orb',
    ability: {
      id: 'lantern-burst',
      name: 'Ledakan Lentera',
      cooldown: 3,
      blurb: 'Cahaya lentera meledak di satu petak: 5 damage ke semua musuh di sekitarnya.',
    },
  },
};

export const ENEMY_KINDS = {
  shade: {
    id: 'shade',
    name: 'Bayang',
    title: 'Chaser',
    hp: 11,
    move: 3,
    range: 1,
    ranged: false,
    dmgMin: 4,
    dmgMax: 5,
    defense: 0,
    initiative: 6,
    color: '#8b7bb8',
    dark: '#3d3358',
    shape: 'shade',
    blurb: 'Makhluk bayangan yang mengejar lentera terdekat.',
  },
  spitter: {
    id: 'spitter',
    name: 'Penyembur',
    title: 'Ranged',
    hp: 9,
    move: 2,
    range: 3,
    ranged: true,
    dmgMin: 3,
    dmgMax: 5,
    defense: 0,
    initiative: 5,
    color: '#5fb8a6',
    dark: '#2a5a50',
    shape: 'spitter',
    blurb: 'Meludahkan kabut pekat dari kejauhan.',
  },
  brute: {
    id: 'brute',
    name: 'Golem Bayang',
    title: 'Tank',
    hp: 22,
    move: 2,
    range: 1,
    ranged: false,
    dmgMin: 6,
    dmgMax: 8,
    defense: 1,
    initiative: 4,
    color: '#d4695e',
    dark: '#6e2f2a',
    shape: 'brute',
    blurb: 'Raksasa bayangan yang berjalan lambat dan memukul keras.',
  },
};

let nextId = 1;

/** Build a live unit from a class/kind definition at a tile. */
export function createUnit(def, side, x, y) {
  const id = nextId;
  nextId += 1;
  return {
    id,
    defId: def.id,
    name: def.name,
    title: def.title,
    side,
    x,
    y,
    hp: def.hp,
    maxHp: def.hp,
    move: def.move,
    range: def.range,
    ranged: def.ranged,
    dmgMin: def.dmgMin,
    dmgMax: def.dmgMax,
    defense: def.defense,
    initiative: def.initiative,
    color: def.color,
    dark: def.dark,
    shape: def.shape,
    ability: def.ability ?? null,
    abilityCooldown: 0,
    shieldBonus: 0,
    moved: false,
    acted: false,
    alive: true,
  };
}

/** Reset the id counter (tests and fresh games start from 1). */
export function resetUnitIds() {
  nextId = 1;
}

/** Effective defense right now: base + terrain + a raised shield. */
export function effectiveDefense(unit, terrainDefense) {
  return unit.defense + terrainDefense + unit.shieldBonus;
}
