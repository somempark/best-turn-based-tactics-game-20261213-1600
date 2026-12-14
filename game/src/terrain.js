// Terrain: movement cost, defensive bonuses and how each tile is painted.
// Map rows use one character per tile (see maps.js).
export const TERRAIN = {
  '.': { name: 'Plain', cost: 1, def: 0, avoid: 0, heal: 0, passable: true },
  'f': { name: 'Forest', cost: 2, def: 2, avoid: 20, heal: 0, passable: true },
  'h': { name: 'Hill', cost: 2, def: 1, avoid: 10, heal: 0, passable: true, highGround: true },
  'F': { name: 'Fort', cost: 1, def: 3, avoid: 15, heal: 5, passable: true },
  'r': { name: 'Road', cost: 1, def: 0, avoid: 0, heal: 0, passable: true },
  'b': { name: 'Bridge', cost: 1, def: 0, avoid: 0, heal: 0, passable: true },
  'w': { name: 'River', cost: 99, def: 0, avoid: 0, heal: 0, passable: false },
  'm': { name: 'Crags', cost: 99, def: 0, avoid: 0, heal: 0, passable: false },
  'v': { name: 'Village', cost: 1, def: 1, avoid: 10, heal: 3, passable: true },
};

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= map[0].length || y >= map.length) return null;
  return TERRAIN[map[y][x]] || TERRAIN['.'];
}

export function terrainChar(map, x, y) {
  if (x < 0 || y < 0 || x >= map[0].length || y >= map.length) return 'm';
  return map[y][x];
}
