// Bannerfall — game controller. Owns the campaign, the selection flow
// (select → move → act), combat playback and the enemy phase sequence.
import { CLASSES } from './classes.js';
import { movementRange, threatTiles, targetsFrom, pathTo, unitAt } from './pathfinding.js';
import { forecast, resolveCombat, healUnit, HEAL_AMOUNT } from './combat.js';
import { planEnemyAction } from './ai.js';
import { newCampaign, startChapter, checkEnd, seizeAvailable, applyTerrainHealing, settleChapter, living } from './state.js';
import { draw, tileCenter } from './render.js';
import { fx, addFloater, burst, flashUnit, showBanner, shakeScreen, updateFx } from './fx.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

export const view = {
  campaign: newCampaign(),
  state: null,
  ui: {
    cursor: null, hoverUnit: null, range: null, threat: null, path: null,
    targets: [], forecast: null, pendingTarget: null, actionMenu: null,
    anim: null, busy: false, hint: null, muted: false, mode: 'idle',
  },
};
view.state = startChapter(view.campaign, 0);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rng = Math.random;

function announce(msg) { statusEl.textContent = msg; }
function log(msg) { view.state.log.push(msg); announce(msg); }

function clearSelection() {
  const ui = view.ui;
  view.state.selected = null;
  ui.range = ui.threat = ui.path = ui.forecast = ui.pendingTarget = ui.actionMenu = null;
  ui.targets = [];
  ui.mode = 'idle';
  ui.hint = null;
}

export function selectUnit(unit) {
  const { state, ui } = view;
  clearSelection();
  state.selected = unit;
  ui.range = movementRange(state.map, state.units, unit);
  ui.threat = threatTiles(state.map, state.units, unit, ui.range);
  ui.mode = 'selected';
  ui.hint = `${unit.name} — blue tiles: move · red tiles: strike range · click a tile to move, Esc to cancel`;
  sfx.select();
}

async function animateMove(unit, path) {
  const ui = view.ui;
  for (let i = 1; i < path.length; i++) {
    const from = tileCenter(path[i - 1].x, path[i - 1].y);
    const to = tileCenter(path[i].x, path[i].y);
    ui.anim = { unitId: unit.id, fromPx: from.px, fromPy: from.py, toPx: to.px, toPy: to.py, born: performance.now(), dur: 130 };
    sfx.move();
    await sleep(135);
  }
  ui.anim = null;
  unit.x = path[path.length - 1].x;
  unit.y = path[path.length - 1].y;
}

function openActionMenu(unit) {
  const { state, ui } = view;
  const targets = targetsFrom(state.units, unit, unit.x, unit.y);
  const foes = targets.filter((t) => t.side === 'enemy');
  const hurtAllies = targets.filter((t) => t.side === 'player' && t.hp < t.maxHp);
  const actions = [];
  if (foes.length) actions.push({ id: 'attack', label: 'Attack' });
  if (CLASSES[unit.classId].healer && hurtAllies.length) actions.push({ id: 'heal', label: `Heal +${HEAL_AMOUNT}` });
  if (seizeAvailable(state, unit)) actions.push({ id: 'seize', label: 'Seize Fort!' });
  actions.push({ id: 'wait', label: 'Wait' });
  ui.actionMenu = actions;
  ui.mode = 'menu';
  ui.range = ui.threat = ui.path = null;
  ui.hint = `${unit.name} — choose an action`;
  if (actions.length === 1) finishUnit(unit);
}

function finishUnit(unit) {
  unit.acted = true;
  clearSelection();
  afterAction();
}

async function playCombat(attacker, defender) {
  const { state } = view;
  const blows = resolveCombat(state.map, state.units, attacker, defender, rng);
  for (const blow of blows) {
    const { px, py } = tileCenter(blow.target.x, blow.target.y);
    const from = tileCenter(blow.who.x, blow.who.y);
    view.ui.anim = {
      unitId: blow.who.id,
      fromPx: from.px, fromPy: from.py,
      toPx: from.px + (px - from.px) * 0.35, toPy: from.py + (py - from.py) * 0.35,
      born: performance.now(), dur: 160,
    };
    await sleep(170);
    view.ui.anim = null;
    if (blow.kind === 'miss') {
      addFloater(px, py - 26, 'MISS', '#cfd6dd');
      log(`${blow.who.name} swings at ${blow.target.name} — missed! (${blow.roll} vs ${blow.hit}% hit)`);
      sfx.miss();
    } else {
      flashUnit(blow.target);
      const colour = blow.kind === 'crit' ? '#ffd27a' : blow.kind === 'splash' ? '#ff9a3c' : '#fff';
      addFloater(px, py - 26, blow.kind === 'crit' ? `CRIT ${blow.dmg}` : `${blow.dmg}`, colour, blow.kind === 'crit');
      burst(px, py - 6, blow.kind === 'splash' ? '#ff9a3c' : '#e05252', blow.kind === 'crit' ? 26 : 14);
      if (blow.kind === 'crit') { sfx.crit(); shakeScreen(7); }
      else if (blow.who.classId === 'archer' || blow.who.classId === 'bowthief') sfx.bow();
      else if (blow.who.classId === 'mage' || blow.who.classId === 'hexer') sfx.ember();
      else sfx.sword();
      log(`${blow.who.name} hits ${blow.target.name} for ${blow.dmg}${blow.kind === 'crit' ? ' — critical!' : ''}${blow.kind === 'splash' ? ' (ember splash)' : ''}`);
      if (blow.killed) {
        addFloater(px, py - 52, 'FALLEN', '#ff8a6a', true);
        burst(px, py, '#8a8a8a', 22, 70);
        sfx.death();
        log(`${blow.target.name} has fallen.`);
      }
    }
    await sleep(430);
  }
}

async function playerAttack(attacker, defender) {
  view.ui.busy = true;
  clearSelection();
  await playCombat(attacker, defender);
  attacker.acted = true;
  view.ui.busy = false;
  afterAction();
}

function afterAction() {
  const end = checkEnd(view.state);
  if (end) return endChapter(end);
  const left = living(view.state, 'player').filter((u) => !u.acted);
  if (view.state.phase === 'player' && left.length === 0) endPlayerPhase();
}

function endChapter(result) {
  const { campaign, state } = view;
  clearSelection();
  if (result === 'defeat') {
    campaign.screen = 'defeat';
    sfx.defeat();
    announce('Defeat. The banner has fallen.');
    return;
  }
  settleChapter(campaign, state);
  sfx.fanfare();
  if (campaign.chapterIndex >= 2) {
    campaign.screen = 'victory';
    announce('Victory. The banner stands.');
  } else {
    campaign.screen = 'chapterClear';
    announce('Chapter clear.');
  }
}

async function endPlayerPhase() {
  const { state, ui } = view;
  if (state.phase !== 'player' || ui.busy) return;
  clearSelection();
  state.phase = 'enemy';
  ui.busy = true;
  showBanner('ENEMY PHASE', 'The Ashen host advances');
  sfx.drum();
  log('— Enemy phase —');
  await sleep(1150);
  for (const heal of applyTerrainHealing(state, 'enemy')) {
    const { px, py } = tileCenter(heal.unit.x, heal.unit.y);
    addFloater(px, py - 26, `+${heal.amount}`, '#6fe696');
  }
  for (const unit of living(state, 'enemy')) {
    if (checkEnd(state)) break;
    const plan = planEnemyAction(state, unit);
    state.selected = unit;
    if (plan.moveTo && (plan.moveTo.x !== unit.x || plan.moveTo.y !== unit.y)) {
      const range = plan.range || movementRange(state.map, state.units, unit);
      await animateMove(unit, pathTo(range, unit, plan.moveTo.x, plan.moveTo.y));
    }
    if (plan.type === 'attack' && plan.target.alive) {
      await playCombat(unit, plan.target);
    }
    unit.acted = true;
    await sleep(190);
  }
  state.selected = null;
  const end = checkEnd(state);
  if (end) { ui.busy = false; return endChapter(end); }
  state.turn += 1;
  state.phase = 'player';
  for (const u of state.units) u.acted = false;
  showBanner(`TURN ${state.turn}`, 'Player phase');
  sfx.drum();
  log(`— Turn ${state.turn}: player phase —`);
  for (const heal of applyTerrainHealing(state, 'player')) {
    const { px, py } = tileCenter(heal.unit.x, heal.unit.y);
    addFloater(px, py - 26, `+${heal.amount}`, '#6fe696');
    log(`${heal.unit.name} rests and recovers ${heal.amount} HP.`);
  }
  ui.busy = false;
  const first = living(state, 'player')[0];
  if (first) ui.cursor = { x: first.x, y: first.y };
}

// ---- input handlers (called from input.js) ----------------------------------
export const controller = {
  hoverTile(x, y) {
    const { state, ui } = view;
    ui.cursor = { x, y };
    ui.hoverUnit = unitAt(state.units, x, y);
    if (ui.mode === 'selected' && ui.range && ui.range.tiles.has(`${x},${y}`)) {
      ui.path = pathTo(ui.range, state.selected, x, y);
    } else if (ui.mode === 'selected') ui.path = null;
    if (ui.mode === 'target' && ui.hoverUnit && ui.targets.includes(ui.hoverUnit)
        && ui.hoverUnit.side === 'enemy') {
      ui.forecast = forecast(state.map, state.units, state.selected, ui.hoverUnit);
    } else if (ui.mode === 'target' && !ui.pendingTarget) ui.forecast = null;
  },

  async clickTile(x, y) {
    const { campaign, state, ui } = view;
    if (campaign.screen !== 'battle' || state.phase !== 'player' || ui.busy) return;
    const clicked = unitAt(state.units, x, y);
    if (ui.mode === 'target') {
      if (clicked && ui.targets.includes(clicked)) {
        if (clicked.side === 'player') { // heal target
          const amount = healUnit(state.selected, clicked);
          const { px, py } = tileCenter(clicked.x, clicked.y);
          addFloater(px, py - 26, `+${amount}`, '#6fe696', true);
          burst(px, py, '#6fe696', 14, 60);
          sfx.heal();
          log(`${state.selected.name} mends ${clicked.name} for ${amount} HP.`);
          finishUnit(state.selected);
          return;
        }
        if (ui.pendingTarget === clicked) { await playerAttack(state.selected, clicked); return; }
        ui.pendingTarget = clicked;
        ui.forecast = forecast(state.map, state.units, state.selected, clicked);
        ui.hint = 'Click the target again to strike · Esc to choose another';
        sfx.select();
        return;
      }
      ui.pendingTarget = null;
      ui.forecast = null;
      return;
    }
    if (ui.mode === 'selected') {
      if (clicked && clicked.id === state.selected.id) { openActionMenu(clicked); return; }
      if (ui.range.tiles.has(`${x},${y}`)) {
        const unit = state.selected;
        const path = pathTo(ui.range, unit, x, y);
        ui.busy = true;
        ui.range = ui.threat = ui.path = null;
        await animateMove(unit, path);
        ui.busy = false;
        openActionMenu(unit);
        return;
      }
      if (clicked && clicked.side === 'player' && !clicked.acted) { selectUnit(clicked); return; }
      clearSelection();
      return;
    }
    if (ui.mode === 'menu') return;
    if (clicked && clicked.side === 'player' && !clicked.acted) selectUnit(clicked);
  },

  action(id) {
    const { state, ui } = view;
    const unit = state.selected;
    if (!unit) return;
    if (id === 'wait') { log(`${unit.name} waits.`); finishUnit(unit); return; }
    if (id === 'seize') {
      log(`${unit.name} plants the banner on the fort!`);
      unit.acted = true;
      clearSelection();
      endChapter('victory');
      return;
    }
    ui.actionMenu = null;
    ui.mode = 'target';
    const targets = targetsFrom(state.units, unit, unit.x, unit.y);
    ui.targets = id === 'heal'
      ? targets.filter((t) => t.side === 'player' && t.hp < t.maxHp)
      : targets.filter((t) => t.side === 'enemy');
    ui.hint = id === 'heal' ? 'Choose an ally to mend' : 'Hover a foe to read the forecast · click twice to strike';
    sfx.select();
  },

  cancel() {
    const { ui, state } = view;
    if (ui.busy) return;
    if (ui.mode === 'target') { ui.pendingTarget = null; ui.forecast = null; openActionMenu(state.selected); }
    else if (ui.mode === 'menu') finishUnit(state.selected);
    else clearSelection();
  },

  endTurn() { endPlayerPhase(); },

  nextUnit() {
    const { state } = view;
    if (state.phase !== 'player' || view.ui.busy) return;
    const ready = living(state, 'player').filter((u) => !u.acted);
    if (!ready.length) return;
    const idx = state.selected ? ready.findIndex((u) => u.id === state.selected.id) : -1;
    const unit = ready[(idx + 1) % ready.length];
    view.ui.cursor = { x: unit.x, y: unit.y };
    selectUnit(unit);
  },

  toggleMute() {
    setMuted(!isMuted());
    view.ui.muted = isMuted();
  },

  button(id) {
    const { campaign } = view;
    if (id === 'start') {
      campaign.chapterIndex = 0;
      campaign.levels = {};
      campaign.fallen = [];
      campaign.totalTurns = 0;
      view.state = startChapter(campaign, 0);
      campaign.screen = 'intro';
      sfx.drum();
    } else if (id === 'begin') {
      campaign.screen = 'battle';
      showBanner(view.state.chapter.title.split('—')[0].trim().toUpperCase(), view.state.chapter.objective);
      sfx.drum();
      announce(`${view.state.chapter.title}. ${view.state.chapter.objective}.`);
    } else if (id === 'next') {
      campaign.chapterIndex += 1;
      view.state = startChapter(campaign, campaign.chapterIndex);
      campaign.screen = 'intro';
    } else if (id === 'restart') {
      view.campaign = newCampaign();
      view.state = startChapter(view.campaign, 0);
      clearSelection();
    } else if (id === 'endTurn') endPlayerPhase();
    else if (id === 'mute') controller.toggleMute();
    else if (id.startsWith('action:')) controller.action(id.slice(7));
  },
};

attachInput(canvas, controller, view);
applyShot(view, { selectUnit, forecast, movementRange, threatTiles, targetsFrom, showBanner });

function frame(now) {
  updateFx(now);
  draw(ctx, view, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
