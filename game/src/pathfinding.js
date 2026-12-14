// Movement ranges (Dijkstra over terrain costs) and attack-range rings.
import { CLASSES } from './classes.js';
import { terrainAt } from './terrain.js';

export const key = (x, y) => `${x},${y}`;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

// Every tile the unit can end its move on, with the cheapest path to each.
// Allies may be passed through; enemies block; nobody ends on an occupied tile.
export function movementRange(map, units, unit) {
  const move = CLASSES[unit.classId].move;
  const best = new Map();
  const prev = new Map();
  const queue = [[0, unit.x, unit.y]];
  best.set(key(unit.x, unit.y), 0);
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [cost, x, y] = queue.shift();
    if (cost > best.get(key(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      const t = terrainAt(map, nx, ny);
      if (!t || !t.passable) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const next = cost + t.cost;
      if (next > move) continue;
      if (next < (best.get(key(nx, ny)) ?? Infinity)) {
        best.set(key(nx, ny), next);
        prev.set(key(nx, ny), key(x, y));
        queue.push([next, nx, ny]);
      }
    }
  }
  const tiles = new Map();
  for (const [k, cost] of best) {
    const [x, y] = k.split(',').map(Number);
    const occupant = unitAt(units, x, y);
    if (occupant && occupant.id !== unit.id) continue;
    tiles.set(k, { x, y, cost });
  }
  return { tiles, prev };
}

export function pathTo(range, unit, x, y) {
  const path = [];
  let k = key(x, y);
  const start = key(unit.x, unit.y);
  while (k && k !== start) {
    const [px, py] = k.split(',').map(Number);
    path.unshift({ x: px, y: py });
    k = range.prev.get(k);
  }
  path.unshift({ x: unit.x, y: unit.y });
  return path;
}

// Tiles the unit could strike from anywhere it can move to (the red overlay),
// plus the tiles it can strike from one given position.
export function threatTiles(map, units, unit, range) {
  const c = CLASSES[unit.classId];
  const out = new Set();
  for (const tile of range.tiles.values()) {
    for (let dx = -c.maxRange; dx <= c.maxRange; dx++) {
      for (let dy = -c.maxRange; dy <= c.maxRange; dy++) {
        const d = Math.abs(dx) + Math.abs(dy);
        if (d < c.minRange || d > c.maxRange) continue;
        const x = tile.x + dx, y = tile.y + dy;
        if (terrainAt(map, x, y)) out.add(key(x, y));
      }
    }
  }
  return out;
}

export function targetsFrom(units, unit, x, y) {
  const c = CLASSES[unit.classId];
  return units.filter((u) => {
    if (!u.alive || u.id === unit.id) return false;
    const d = manhattan(x, y, u.x, u.y);
    if (d < c.minRange || d > c.maxRange) return false;
    return c.healer ? true : u.side !== unit.side;
  });
}
