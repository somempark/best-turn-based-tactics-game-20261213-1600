// Combat maths: the forecast the player reads before committing, and the
// resolution that follows it. Pure functions — the AI prices moves with the
// same forecast the player sees.
import { CLASSES } from './classes.js';
import { terrainAt, terrainChar } from './terrain.js';
import { manhattan } from './pathfinding.js';

export function strikeStats(map, units, attacker, defender, fromX = attacker.x, fromY = attacker.y) {
  const ac = CLASSES[attacker.classId];
  const ground = terrainAt(map, defender.x, defender.y);
  const fromGround = terrainAt(map, fromX, fromY);
  let armour = defender.def + ground.def;
  if (attacker.classId === 'hexer' || attacker.classId === 'mage') armour = Math.ceil(armour / 2);
  const damage = Math.max(0, attacker.atk + ac.might - armour);
  let hit = 88 + attacker.skl * 2 - defender.spd * 2 - ground.avoid;
  if (fromGround && fromGround.highGround && ac.maxRange > 1) hit += 12;
  const lordNear = units.some((u) => u.alive && u.side === attacker.side && u.classId === 'lord'
    && u.id !== attacker.id && manhattan(u.x, u.y, fromX, fromY) === 1);
  if (lordNear) hit += 10;
  hit = Math.max(5, Math.min(100, hit));
  let crit = ac.crit + Math.floor(attacker.skl / 2);
  const pinned = ac.flanker && units.some((u) => u.alive && u.side === attacker.side
    && u.id !== attacker.id && manhattan(u.x, u.y, defender.x, defender.y) === 1);
  if (pinned) crit += 30;
  crit = Math.max(0, Math.min(100, crit));
  const strikes = attacker.spd - defender.spd >= 4 ? 2 : 1;
  return { damage, hit, crit, strikes, pinned, lordNear, groundName: ground.name };
}

export function canCounter(defender, attacker, fromX, fromY) {
  const dc = CLASSES[defender.classId];
  if (dc.healer) return false;
  const d = manhattan(defender.x, defender.y, fromX, fromY);
  return d >= dc.minRange && d <= dc.maxRange;
}

export function forecast(map, units, attacker, defender, fromX = attacker.x, fromY = attacker.y) {
  const atk = strikeStats(map, units, attacker, defender, fromX, fromY);
  const counter = canCounter(defender, attacker, fromX, fromY)
    ? strikeStats(map, units, defender, attacker, defender.x, defender.y)
    : null;
  return { attacker, defender, atk, counter };
}

// Expected damage of one forecast, used by the enemy AI to price targets.
export function expectedDamage(f) {
  const per = f.atk.damage * (f.atk.hit / 100) * (1 + 2 * (f.atk.crit / 100));
  return per * f.atk.strikes;
}

// Resolve a forecast into a list of blows. rng() returns [0,1).
export function resolveCombat(map, units, attacker, defender, rng) {
  const blows = [];
  const f = forecast(map, units, attacker, defender);
  const swing = (who, target, stats, label) => {
    if (!who.alive || !target.alive) return;
    const roll = Math.floor(rng() * 100);
    if (roll >= stats.hit) {
      blows.push({ who, target, kind: 'miss', label, roll, hit: stats.hit });
      return;
    }
    const crit = Math.floor(rng() * 100) < stats.crit;
    const dmg = crit ? stats.damage * 3 : stats.damage;
    target.hp = Math.max(0, target.hp - dmg);
    if (target.hp === 0) target.alive = false;
    blows.push({ who, target, kind: crit ? 'crit' : 'hit', label, dmg, killed: !target.alive });
    // Ember splash: enemies beside the target catch the edge of the blast.
    if (CLASSES[who.classId].splash && target.alive !== undefined) {
      for (const u of units) {
        if (!u.alive || u.side === who.side || u.id === target.id) continue;
        if (manhattan(u.x, u.y, target.x, target.y) === 1) {
          const splash = Math.max(1, Math.floor(dmg / 2));
          u.hp = Math.max(0, u.hp - splash);
          if (u.hp === 0) u.alive = false;
          blows.push({ who, target: u, kind: 'splash', label: 'splash', dmg: splash, killed: !u.alive });
        }
      }
    }
  };
  swing(attacker, defender, f.atk, 'strike');
  if (defender.alive && f.counter) swing(defender, attacker, f.counter, 'counter');
  if (attacker.alive && defender.alive && f.atk.strikes === 2) swing(attacker, defender, f.atk, 'follow-up');
  return blows;
}

export const HEAL_AMOUNT = 12;
export function healUnit(healer, target) {
  const amount = Math.min(HEAL_AMOUNT, target.maxHp - target.hp);
  target.hp += amount;
  return amount;
}

export { terrainChar };
