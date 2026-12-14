// Unit classes and the named roster of both armies. Every class has a
// distinct silhouette, weapon reach and job on the field.
export const CLASSES = {
  lord:   { label: 'Banner Lord', weapon: 'Vale Sword', minRange: 1, maxRange: 1, might: 7, move: 6,
            hp: 30, atk: 9, def: 8, spd: 8, skl: 9, crit: 8, blurb: 'The banner must not fall. Balanced blade, inspires adjacent allies (+10 hit).' },
  knight: { label: 'Knight', weapon: 'Oath Lance', minRange: 1, maxRange: 1, might: 8, move: 4,
            hp: 36, atk: 10, def: 12, spd: 4, skl: 7, crit: 3, blurb: 'A wall of plate. Slow, but almost nothing gets through.' },
  archer: { label: 'Archer', weapon: 'Longbow', minRange: 2, maxRange: 3, might: 7, move: 5,
            hp: 24, atk: 9, def: 5, spd: 9, skl: 11, crit: 10, blurb: 'Strikes from 2-3 tiles. Deadly from a hill, helpless up close.' },
  mage:   { label: 'Ember Mage', weapon: 'Ember Tome', minRange: 1, maxRange: 2, might: 9, move: 5,
            hp: 23, atk: 11, def: 4, spd: 7, skl: 8, crit: 6, splash: true,
            blurb: 'Fire that splashes onto enemies beside the target. Melts armour.' },
  cleric: { label: 'Cleric', weapon: 'Dawn Staff', minRange: 1, maxRange: 2, might: 4, move: 5,
            hp: 25, atk: 7, def: 6, spd: 8, skl: 9, crit: 2, healer: true,
            blurb: 'Mends allies for 12 HP, or smites gently at range.' },
  rogue:  { label: 'Rogue', weapon: 'Grave Dagger', minRange: 1, maxRange: 1, might: 6, move: 7,
            hp: 26, atk: 9, def: 6, spd: 12, skl: 12, crit: 18, flanker: true,
            blurb: 'Fastest feet in the Vale. +30 crit when an ally pins the target.' },
  raider: { label: 'Raider', weapon: 'Ash Axe', minRange: 1, maxRange: 1, might: 6, move: 5,
            hp: 24, atk: 7, def: 6, spd: 6, skl: 6, crit: 4, blurb: 'Ashen host footman.' },
  bowthief:{ label: 'Bowthief', weapon: 'Shortbow', minRange: 2, maxRange: 2, might: 6, move: 5,
            hp: 20, atk: 7, def: 5, spd: 8, skl: 8, crit: 6, blurb: 'Picks at your back line.' },
  hexer:  { label: 'Hexer', weapon: 'Gloom Hex', minRange: 1, maxRange: 2, might: 7, move: 5,
            hp: 20, atk: 8, def: 4, spd: 6, skl: 7, crit: 5, blurb: 'Dark magic that ignores half of armour.' },
  brute:  { label: 'Brute', weapon: 'Crag Maul', minRange: 1, maxRange: 1, might: 8, move: 4,
            hp: 36, atk: 10, def: 9, spd: 3, skl: 5, crit: 2, blurb: 'A walking siege engine.' },
  captain:{ label: 'Ash Captain', weapon: 'Cinder Blade', minRange: 1, maxRange: 1, might: 8, move: 6,
            hp: 34, atk: 10, def: 9, spd: 9, skl: 10, crit: 10, boss: true,
            blurb: 'Commands the Ashen host. Bring him down.' },
};

let nextId = 1;
export function makeUnit(classId, name, side, x, y, level = 1) {
  const c = CLASSES[classId];
  const growth = level - 1;
  return {
    id: nextId++,
    classId, name, side, x, y, level,
    maxHp: c.hp + growth * 3,
    hp: c.hp + growth * 3,
    atk: c.atk + growth,
    def: c.def + Math.floor(growth / 2),
    spd: c.spd + Math.floor(growth / 2),
    skl: c.skl + growth,
    acted: false,
    alive: true,
  };
}

export function resetUnitIds() { nextId = 1; }
