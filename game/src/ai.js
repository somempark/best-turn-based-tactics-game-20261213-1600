// Enemy phase brain. Each Ashen unit prices every tile it can reach with the
// same forecast the player reads: it prefers a killing blow, then the weakest
// target it can hurt, then ground that keeps it alive. Bosses hold their post
// until the company closes in.
import { CLASSES } from './classes.js';
import { terrainAt } from './terrain.js';
import { movementRange, manhattan } from './pathfinding.js';
import { forecast, expectedDamage } from './combat.js';

export function planEnemyAction(state, unit) {
  const { map, units } = state;
  const range = movementRange(map, units, unit);
  const players = units.filter((u) => u.alive && u.side === 'player');
  if (!players.length) return { type: 'wait' };
  const isBoss = CLASSES[unit.classId].boss;
  const nearest = Math.min(...players.map((p) => manhattan(unit.x, unit.y, p.x, p.y)));
  if (isBoss && nearest > 6 && state.turn < 6) return { type: 'wait' };

  let best = null;
  for (const tile of range.tiles.values()) {
    const ground = terrainAt(map, tile.x, tile.y);
    for (const target of players) {
      const d = manhattan(tile.x, tile.y, target.x, target.y);
      const c = CLASSES[unit.classId];
      if (d < c.minRange || d > c.maxRange) continue;
      const f = forecast(map, units, unit, target, tile.x, tile.y);
      let score = expectedDamage(f) * 10;
      if (f.atk.damage * f.atk.strikes >= target.hp) score += 400; // a kill
      if (target.classId === 'lord') score += 25;
      score += (target.maxHp - target.hp) * 1.5; // finish the wounded
      if (f.counter) score -= expectedDamage({ atk: f.counter }) * 6;
      score += ground.def * 4 + ground.avoid * 0.15;
      if (!best || score > best.score) best = { score, tile, target };
    }
  }
  if (best) return { type: 'attack', moveTo: best.tile, target: best.target, range };

  // No target in reach: advance on the nearest banner unit, preferring cover.
  let bestTile = { x: unit.x, y: unit.y };
  let bestScore = -Infinity;
  for (const tile of range.tiles.values()) {
    const ground = terrainAt(map, tile.x, tile.y);
    const dist = Math.min(...players.map((p) => manhattan(tile.x, tile.y, p.x, p.y)));
    const score = -dist * 10 + ground.def * 3 + ground.avoid * 0.1;
    if (score > bestScore) { bestScore = score; bestTile = tile; }
  }
  return { type: 'move', moveTo: bestTile, range };
}
