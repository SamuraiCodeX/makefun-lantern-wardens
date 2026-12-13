// The three campaign maps. Each map is 10 x 8 tiles of terrain characters
// ('.' plain, 'F' forest, 'W' water, 'H' high ground, 'R' ruins), plus the
// spawn tiles for the three wardens and the shadow force. Difficulty rises:
// more enemies, tighter terrain, and a brute from map 2 on.
export const LEVELS = [
  {
    id: 'gate',
    name: 'Peta 1 — Gerbang Desa Senja',
    intro: 'Kabut menelan desa. Tiga warden menjaga lentera terakhir — kalahkan semua bayangan sebelum cahayanya padam.',
    terrain: [
      '..........',
      '..F....H..',
      '..F...HH..',
      '....WW....',
      '....WW..F.',
      '..R.......',
      '..R..F....',
      '..........',
    ],
    players: [
      { x: 1, y: 7 },
      { x: 4, y: 7 },
      { x: 7, y: 7 },
    ],
    enemies: [
      { kind: 'shade', x: 2, y: 1 },
      { kind: 'shade', x: 7, y: 1 },
      { kind: 'spitter', x: 5, y: 0 },
    ],
  },
  {
    id: 'forest',
    name: 'Peta 2 — Hutan Berkabut',
    intro: 'Hutan menelan cahaya. Bayangan bersembunyi di antara pepohonan — hutan melindungi siapa pun yang berdiri di dalamnya.',
    terrain: [
      '...F......',
      '..FFF..H..',
      '.F...F.HH.',
      '..F.WW....',
      '....WW.F..',
      '.R....FF..',
      '..F...F...',
      '......F...',
    ],
    players: [
      { x: 1, y: 7 },
      { x: 4, y: 7 },
      { x: 7, y: 7 },
    ],
    enemies: [
      { kind: 'shade', x: 1, y: 1 },
      { kind: 'shade', x: 8, y: 2 },
      { kind: 'spitter', x: 5, y: 0 },
      { kind: 'brute', x: 4, y: 2 },
    ],
  },
  {
    id: 'ruins',
    name: 'Peta 3 — Reruntuhan Lentera',
    intro: 'Lentera terakhir berdiri di tengah reruntuhan. Lima bayangan menjaga kegelapan — ini pertarungan terakhir.',
    terrain: [
      '....R.....',
      '..F.R..H..',
      '....R.HH..',
      '.F...WW...',
      '....WW.F..',
      '..R....F..',
      '..R.F.....',
      '.....F....',
    ],
    players: [
      { x: 1, y: 7 },
      { x: 4, y: 7 },
      { x: 7, y: 7 },
    ],
    enemies: [
      { kind: 'shade', x: 2, y: 1 },
      { kind: 'shade', x: 8, y: 1 },
      { kind: 'spitter', x: 5, y: 0 },
      { kind: 'spitter', x: 8, y: 3 },
      { kind: 'brute', x: 5, y: 2 },
    ],
  },
];
