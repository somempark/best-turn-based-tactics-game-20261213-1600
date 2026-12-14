// Campaign state: chapters, phases, victory and defeat, and the level-ups
// the company earns between battles. No DOM here — the headless simulation
// drives this same state to prove every chapter can be won and lost.
import { CHAPTERS } from './maps.js';
import { makeUnit, resetUnitIds } from './classes.js';
import { terrainAt } from './terrain.js';

export function newCampaign() {
  return {
    screen: 'title', // title | intro | battle | chapterClear | victory | defeat
    chapterIndex: 0,
    levels: {}, // player name -> level carried between chapters
    totalTurns: 0,
    fallen: [],
  };
}

export function startChapter(campaign, index) {
  resetUnitIds();
  const chapter = CHAPTERS[index];
  const units = [];
  for (const [classId, name, x, y] of chapter.player) {
    units.push(makeUnit(classId, name, 'player', x, y, campaign.levels[name] || 1));
  }
  for (const [classId, name, x, y, level] of chapter.enemy) {
    units.push(makeUnit(classId, name, 'enemy', x, y, level || 1));
  }
  return {
    chapter,
    map: chapter.rows,
    units,
    turn: 1,
    phase: 'player', // player | enemy
    selected: null,
    cursor: { x: chapter.player[0][2], y: chapter.player[0][3] },
    log: [`${chapter.title} — ${chapter.objective}.`],
    over: null, // 'victory' | 'defeat'
  };
}

export function living(state, side) {
  return state.units.filter((u) => u.alive && u.side === side);
}

export function checkEnd(state) {
  const lord = state.units.find((u) => u.classId === 'lord');
  if (!lord.alive) return 'defeat';
  if (living(state, 'player').length === 0) return 'defeat';
  const kind = state.chapter.objectiveKind;
  if (kind === 'rout' && living(state, 'enemy').length === 0) return 'victory';
  if (kind === 'boss' && !state.units.some((u) => u.alive && u.side === 'enemy' && u.classId === 'captain')) return 'victory';
  if (kind === 'seize' && living(state, 'enemy').length === 0) return 'victory';
  return null;
}

export function seizeAvailable(state, unit) {
  return state.chapter.objectiveKind === 'seize'
    && unit.classId === 'lord'
    && state.map[unit.y][unit.x] === 'F';
}

// Forts and villages mend the unit standing on them at the start of its phase.
export function applyTerrainHealing(state, side) {
  const healed = [];
  for (const u of living(state, side)) {
    const t = terrainAt(state.map, u.x, u.y);
    if (t.heal > 0 && u.hp < u.maxHp) {
      const amount = Math.min(t.heal, u.maxHp - u.hp);
      u.hp += amount;
      healed.push({ unit: u, amount });
    }
  }
  return healed;
}

// Survivors gain a level after each chapter; the fallen are remembered.
export function settleChapter(campaign, state) {
  const gains = [];
  for (const u of state.units.filter((x) => x.side === 'player')) {
    if (u.alive) {
      campaign.levels[u.name] = (campaign.levels[u.name] || 1) + 1;
      gains.push(u.name);
    } else if (!campaign.fallen.includes(u.name)) {
      campaign.fallen.push(u.name);
    }
  }
  campaign.totalTurns += state.turn;
  return gains;
}
