// Banner at Ember Ford — roster, terrain and the one map that ends.
// Four heroes hold the ford against Captain Vex's raiders at dusk.

export const COLS = 10;
export const ROWS = 7;

// Terrain key: . meadow  f forest(cover, cost2)  h hill(cover)
// ~ river(cost2, no cover)  # rock(blocked)  B banner ford tile
export const MAP = [
  '..f....f..',
  '.h..~~..#.',
  '....~~.f..',
  '.f..BB....',
  '....~~..h.',
  '.#..~~.f..',
  '..f....f..',
];

export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, cover: 0 },
  f: { name: 'Forest', cost: 2, cover: 2 },
  h: { name: 'Hill', cost: 1, cover: 1 },
  '~': { name: 'Ford shallows', cost: 2, cover: 0 },
  '#': { name: 'Rock', cost: Infinity, cover: 0 },
  B: { name: 'Banner ford', cost: 1, cover: 1 },
};

export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[MAP[y][x]];
}
export function tileKey(x, y) { return `${x},${y}`; }

// speed = initiative (turn order). range = attack reach in tiles.
export const HEROES = [
  { id: 'bram', name: 'Bram', role: 'Knight', x: 1, y: 3, hp: 24, move: 4,
    range: 1, dmg: 8, speed: 6, color: '#3f7fd9', trim: '#ffd75e', weapon: 'sword' },
  { id: 'sella', name: 'Sella', role: 'Archer', x: 0, y: 2, hp: 15, move: 3,
    range: 3, dmg: 6, speed: 9, color: '#39b06b', trim: '#ffe9a8', weapon: 'bow' },
  { id: 'ivo', name: 'Ivo', role: 'Ember mage', x: 0, y: 4, hp: 13, move: 3,
    range: 2, dmg: 9, speed: 7, color: '#9b59d0', trim: '#ffb35e', weapon: 'staff' },
  { id: 'mina', name: 'Mina', role: 'Cleric', x: 1, y: 5, hp: 16, move: 3,
    range: 2, dmg: 4, heal: 8, speed: 8, color: '#f2f0e6', trim: '#e2543e', weapon: 'mace' },
];

export const ENEMIES = [
  { id: 'vex', name: 'Capt. Vex', role: 'Raider chief', x: 8, y: 3, hp: 26, move: 4,
    range: 1, dmg: 9, speed: 8, color: '#c93b3b', trim: '#2b2b33', weapon: 'axe', boss: true },
  { id: 'ghor', name: 'Ghor', role: 'Brute', x: 7, y: 2, hp: 22, move: 3,
    range: 1, dmg: 8, speed: 4, color: '#8a4b2a', trim: '#d9c27a', weapon: 'club' },
  { id: 'nyx', name: 'Nyx', role: 'Hexer', x: 9, y: 1, hp: 13, move: 3,
    range: 2, dmg: 7, speed: 7, color: '#4a3a6b', trim: '#7ee0c3', weapon: 'staff' },
  { id: 'pike1', name: 'Pike', role: 'Raider', x: 7, y: 4, hp: 16, move: 4,
    range: 1, dmg: 6, speed: 6, color: '#b35c33', trim: '#f2d38a', weapon: 'spear' },
  { id: 'bow1', name: 'Wren', role: 'Raider bow', x: 9, y: 5, hp: 13, move: 3,
    range: 3, dmg: 5, speed: 9, color: '#7a6a3a', trim: '#e2543e', weapon: 'bow' },
];

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
