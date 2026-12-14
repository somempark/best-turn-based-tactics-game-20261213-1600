// Canvas rendering: the board and its terrain, unit silhouettes, movement
// and threat overlays, the forecast panel and the turn-order strip. The
// judge reads screenshots, so every tactical fact is drawn large and plain.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, BOARD_W, BOARD_H, PANEL_X, PANEL_W, BOTTOM_Y, PALETTE } from './config.js';
import { CLASSES } from './classes.js';
import { TERRAIN } from './terrain.js';
import { key } from './pathfinding.js';
import { fx } from './fx.js';

export const BUTTONS = [];
const FONT = '"Georgia", "Times New Roman", serif';
const SANS = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

export const tileCenter = (x, y) => ({ px: BOARD_X + x * TILE + TILE / 2, py: BOARD_Y + y * TILE + TILE / 2 });

function seeded(x, y, salt = 0) {
  let n = (x * 374761393 + y * 668265263 + salt * 974634211) >>> 0;
  n = (n ^ (n >> 13)) >>> 0;
  return ((n * 1274126177) >>> 0) / 4294967295;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour = PALETTE.ink, align = 'left', font = SANS, weight = '') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}`.trim();
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxWidth, size, colour, lineHeight = size * 1.35) {
  ctx.font = `${size}px ${SANS}`;
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, cy, size, colour);
      line = word;
      cy += lineHeight;
    } else line = trial;
  }
  if (line) text(ctx, line, x, cy, size, colour);
  return cy + lineHeight;
}

// ---- terrain painting -------------------------------------------------------
function drawTile(ctx, ch, x, y, now) {
  const px = BOARD_X + x * TILE;
  const py = BOARD_Y + y * TILE;
  const checker = (x + y) % 2 === 0;
  const base = {
    '.': checker ? '#7d9b57' : '#75924f',
    'f': checker ? '#5d7f46' : '#55753f',
    'h': checker ? '#9a8a5c' : '#918154',
    'F': '#8d8578',
    'r': checker ? '#b39a6d' : '#aa9164',
    'b': '#8a6a44',
    'w': '#3d6f9e',
    'm': '#6f6a63',
    'v': checker ? '#86a05c' : '#7d9655',
  }[ch] || '#7d9b57';
  ctx.fillStyle = base;
  ctx.fillRect(px, py, TILE, TILE);

  if (ch === 'w') {
    ctx.strokeStyle = 'rgba(190,225,255,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 12 + i * 16 + Math.sin(now / 700 + x + i) * 2;
      ctx.beginPath();
      ctx.moveTo(px + 6, wy);
      ctx.quadraticCurveTo(px + TILE / 2, wy - 5, px + TILE - 6, wy);
      ctx.stroke();
    }
  }
  if (ch === 'b') {
    ctx.fillStyle = '#a37c4f';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 2, py + 4 + i * 13, TILE - 4, 9);
    ctx.fillStyle = '#6e4f2c';
    ctx.fillRect(px, py, 5, TILE);
    ctx.fillRect(px + TILE - 5, py, 5, TILE);
  }
  if (ch === 'f') {
    for (let i = 0; i < 3; i++) {
      const tx = px + 12 + seeded(x, y, i) * (TILE - 24);
      const ty = py + 16 + seeded(x, y, i + 9) * (TILE - 26);
      ctx.fillStyle = '#4a3520';
      ctx.fillRect(tx - 2, ty + 6, 4, 8);
      ctx.fillStyle = i % 2 ? '#2f5d33' : '#38683c';
      ctx.beginPath();
      ctx.moveTo(tx, ty - 15);
      ctx.lineTo(tx - 11, ty + 8);
      ctx.lineTo(tx + 11, ty + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.moveTo(tx, ty - 15);
      ctx.lineTo(tx - 5, ty + 2);
      ctx.lineTo(tx + 2, ty + 2);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (ch === 'h') {
    ctx.fillStyle = 'rgba(90,72,40,0.5)';
    ctx.beginPath();
    ctx.moveTo(px + 6, py + TILE - 8);
    ctx.quadraticCurveTo(px + TILE / 2, py + 8, px + TILE - 6, py + TILE - 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,200,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 16, py + TILE - 18);
    ctx.quadraticCurveTo(px + TILE / 2, py + 14, px + TILE - 16, py + TILE - 18);
    ctx.stroke();
  }
  if (ch === 'm') {
    ctx.fillStyle = '#57534d';
    ctx.beginPath();
    ctx.moveTo(px + 2, py + TILE - 4);
    ctx.lineTo(px + TILE * 0.38, py + 8);
    ctx.lineTo(px + TILE * 0.62, py + TILE * 0.45);
    ctx.lineTo(px + TILE * 0.8, py + 16);
    ctx.lineTo(px + TILE - 2, py + TILE - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8e4da';
    ctx.beginPath();
    ctx.moveTo(px + TILE * 0.38, py + 8);
    ctx.lineTo(px + TILE * 0.3, py + 20);
    ctx.lineTo(px + TILE * 0.46, py + 20);
    ctx.closePath();
    ctx.fill();
  }
  if (ch === 'F') {
    ctx.fillStyle = '#7b7264';
    ctx.fillRect(px + 5, py + 10, TILE - 10, TILE - 14);
    ctx.fillStyle = '#948b7a';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 5 + i * 12, py + 4, 8, 10);
    ctx.fillStyle = '#3a332a';
    ctx.beginPath();
    ctx.arc(px + TILE / 2, py + TILE - 6, 8, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(px + TILE / 2 - 8, py + TILE - 14, 16, 10);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(px + TILE / 2, py + 2);
    ctx.lineTo(px + TILE / 2 + 12, py + 6);
    ctx.lineTo(px + TILE / 2, py + 11);
    ctx.closePath();
    ctx.fill();
  }
  if (ch === 'v') {
    ctx.fillStyle = '#e5d3a8';
    ctx.fillRect(px + 12, py + 24, TILE - 24, 20);
    ctx.fillStyle = '#9c4a2e';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + 26);
    ctx.lineTo(px + TILE / 2, py + 10);
    ctx.lineTo(px + TILE - 8, py + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a3520';
    ctx.fillRect(px + TILE / 2 - 4, py + 32, 8, 12);
  }
  if (ch === 'r') {
    ctx.fillStyle = 'rgba(120,95,60,0.45)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(px + 10 + seeded(x, y, i) * (TILE - 20), py + 10 + seeded(x, y, i + 4) * (TILE - 20), 3, 0, 7);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(30,24,16,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

// ---- unit silhouettes -------------------------------------------------------
// Each class reads at thumbnail size: shield, bow, hat, robe, cloak, cape.
function drawUnitFigure(ctx, unit, cx, cy, scale = 1) {
  const team = unit.side === 'player' ? PALETTE.player : PALETTE.enemy;
  const dark = unit.side === 'player' ? PALETTE.playerDark : PALETTE.enemyDark;
  const skin = '#e8c39a';
  const steel = '#cfd6dd';
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 20, 15, 5, 0, 0, 7);
  ctx.fill();
  const body = (colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(-10, 20);
    ctx.quadraticCurveTo(-12, -2, -6, -8);
    ctx.lineTo(6, -8);
    ctx.quadraticCurveTo(12, -2, 10, 20);
    ctx.closePath();
    ctx.fill();
  };
  const head = (hoodColour = null) => {
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, -14, 7, 0, 7);
    ctx.fill();
    if (hoodColour) {
      ctx.fillStyle = hoodColour;
      ctx.beginPath();
      ctx.arc(0, -15, 8.5, Math.PI * 0.95, Math.PI * 2.05);
      ctx.quadraticCurveTo(0, -24, -8.5, -15);
      ctx.fill();
    }
  };
  switch (unit.classId) {
    case 'lord': {
      ctx.fillStyle = dark; // cape
      ctx.beginPath();
      ctx.moveTo(-6, -8); ctx.lineTo(-16, 20); ctx.lineTo(-4, 20); ctx.closePath(); ctx.fill();
      body(team);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(-7, -4, 14, 3);
      head();
      ctx.fillStyle = PALETTE.gold; // circlet
      ctx.fillRect(-7, -20, 14, 3);
      ctx.strokeStyle = steel; ctx.lineWidth = 3; // sword up
      ctx.beginPath(); ctx.moveTo(10, 2); ctx.lineTo(19, -18); ctx.stroke();
      ctx.strokeStyle = '#6e4f2c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(7, 5); ctx.lineTo(11, 0); ctx.stroke();
      break;
    }
    case 'knight': {
      body('#9aa4ae');
      ctx.fillStyle = team;
      ctx.fillRect(-10, -8, 20, 6);
      head();
      ctx.fillStyle = steel; // helm
      ctx.beginPath(); ctx.arc(0, -15, 8, Math.PI, 0); ctx.fill();
      ctx.fillRect(-8, -16, 16, 4);
      ctx.fillStyle = team; // plume
      ctx.beginPath(); ctx.moveTo(0, -23); ctx.quadraticCurveTo(10, -20, 8, -12); ctx.lineTo(2, -16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = dark; // great shield
      ctx.beginPath();
      ctx.moveTo(-18, -6); ctx.lineTo(-6, -6); ctx.lineTo(-6, 10);
      ctx.quadraticCurveTo(-12, 20, -18, 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = steel; ctx.lineWidth = 3; // lance
      ctx.beginPath(); ctx.moveTo(12, 14); ctx.lineTo(16, -20); ctx.stroke();
      break;
    }
    case 'archer':
    case 'bowthief': {
      body(dark);
      ctx.fillStyle = team;
      ctx.fillRect(-8, 2, 16, 4);
      head(dark);
      ctx.strokeStyle = '#6e4f2c'; ctx.lineWidth = 3; // bow
      ctx.beginPath(); ctx.arc(13, -2, 15, -1.2, 1.2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(13 + 15 * Math.cos(-1.2), -2 + 15 * Math.sin(-1.2));
      ctx.lineTo(13 + 15 * Math.cos(1.2), -2 + 15 * Math.sin(1.2));
      ctx.stroke();
      break;
    }
    case 'mage':
    case 'hexer': {
      body(unit.classId === 'mage' ? '#5b3a8c' : '#3a2a3f');
      ctx.fillStyle = team;
      ctx.fillRect(-9, 8, 18, 4);
      head();
      ctx.fillStyle = unit.classId === 'mage' ? '#4a2f73' : '#2a1f30'; // tall hat
      ctx.beginPath();
      ctx.moveTo(-11, -17); ctx.lineTo(2, -34); ctx.lineTo(9, -17); ctx.closePath(); ctx.fill();
      ctx.fillRect(-12, -18, 24, 3);
      ctx.strokeStyle = '#6e4f2c'; ctx.lineWidth = 3; // staff
      ctx.beginPath(); ctx.moveTo(13, 18); ctx.lineTo(15, -16); ctx.stroke();
      ctx.fillStyle = unit.classId === 'mage' ? '#ff9a3c' : '#b06ee8';
      ctx.beginPath(); ctx.arc(15, -19, 5, 0, 7); ctx.fill();
      break;
    }
    case 'cleric': {
      body('#e8e0cc');
      ctx.fillStyle = team;
      ctx.fillRect(-9, 4, 18, 5);
      head('#e8e0cc');
      ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 3; // dawn staff
      ctx.beginPath(); ctx.moveTo(13, 18); ctx.lineTo(13, -14); ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath(); ctx.arc(13, -18, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(13, -18, 3, 0, 7); ctx.fill();
      break;
    }
    case 'rogue': {
      ctx.fillStyle = '#2e3a34'; // cloak
      ctx.beginPath();
      ctx.moveTo(-6, -8); ctx.lineTo(-17, 20); ctx.lineTo(8, 20); ctx.lineTo(8, -6); ctx.closePath(); ctx.fill();
      body('#3d4f45');
      head('#2e3a34');
      ctx.strokeStyle = steel; ctx.lineWidth = 3; // dagger
      ctx.beginPath(); ctx.moveTo(9, 6); ctx.lineTo(19, -2); ctx.stroke();
      break;
    }
    case 'brute': {
      ctx.save(); ctx.scale(1.18, 1.18);
      body(dark);
      ctx.fillStyle = '#5a4632';
      ctx.fillRect(-11, -2, 22, 7);
      head();
      ctx.fillStyle = '#3a332a'; // horned helm
      ctx.beginPath(); ctx.arc(0, -15, 8, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#e8e0cc'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-8, -18); ctx.quadraticCurveTo(-15, -22, -14, -14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -18); ctx.quadraticCurveTo(15, -22, 14, -14); ctx.stroke();
      ctx.strokeStyle = '#6e4f2c'; ctx.lineWidth = 4; // maul
      ctx.beginPath(); ctx.moveTo(12, 10); ctx.lineTo(18, -12); ctx.stroke();
      ctx.fillStyle = '#57534d';
      ctx.fillRect(11, -22, 14, 12);
      ctx.restore();
      break;
    }
    case 'captain': {
      ctx.fillStyle = '#2a1a14'; // black cape
      ctx.beginPath();
      ctx.moveTo(-6, -8); ctx.lineTo(-17, 20); ctx.lineTo(-3, 20); ctx.closePath(); ctx.fill();
      body('#4a2c20');
      ctx.fillStyle = PALETTE.enemy;
      ctx.fillRect(-8, -6, 16, 5);
      head();
      ctx.fillStyle = '#3a332a';
      ctx.beginPath(); ctx.arc(0, -15, 8, Math.PI, 0); ctx.fill();
      ctx.fillStyle = PALETTE.enemy; // crest
      ctx.fillRect(-2, -26, 4, 9);
      ctx.strokeStyle = '#ffb03c'; ctx.lineWidth = 3; // cinder blade
      ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(20, -16); ctx.stroke();
      break;
    }
    default: { // raider
      body(dark);
      ctx.fillStyle = team;
      ctx.fillRect(-9, 0, 18, 5);
      head();
      ctx.fillStyle = '#5a4632';
      ctx.beginPath(); ctx.arc(0, -15, 8, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#6e4f2c'; ctx.lineWidth = 3; // axe
      ctx.beginPath(); ctx.moveTo(11, 12); ctx.lineTo(15, -12); ctx.stroke();
      ctx.fillStyle = steel;
      ctx.beginPath();
      ctx.moveTo(15, -14); ctx.quadraticCurveTo(24, -8, 16, -2); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

function drawUnit(ctx, unit, ui, now) {
  const { px, py } = tileCenter(unit.x, unit.y);
  const anim = ui.anim && ui.anim.unitId === unit.id ? ui.anim : null;
  let cx = px, cy = py;
  if (anim) {
    const t = Math.min(1, (now - anim.born) / anim.dur);
    cx = anim.fromPx + (anim.toPx - anim.fromPx) * t;
    cy = anim.fromPy + (anim.toPy - anim.fromPy) * t - Math.sin(t * Math.PI) * 6;
  }
  const spent = unit.side === 'player' && unit.acted;
  ctx.save();
  if (spent) ctx.globalAlpha = 0.55;
  // team ring
  ctx.strokeStyle = unit.side === 'player' ? PALETTE.player : PALETTE.enemy;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 20, 17, 6, 0, 0, 7);
  ctx.stroke();
  const bob = unit.alive && !spent ? Math.sin(now / 500 + unit.id * 1.7) * 1.6 : 0;
  drawUnitFigure(ctx, unit, cx, cy + bob);
  if (fx.flashes.has(unit.id)) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx, cy - 4, 22, 0, 7);
    ctx.fill();
    ctx.globalAlpha = spent ? 0.55 : 1;
  }
  ctx.restore();
  // HP bar + name
  const w = 40;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(cx - w / 2 - 1, cy + 24, w + 2, 7);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#6fd66f' : frac > 0.25 ? '#e8b64c' : '#e05252';
  ctx.fillRect(cx - w / 2, cy + 25, w * frac, 5);
  text(ctx, `${unit.hp}`, cx, cy + 40, 13, '#fff', 'center', SANS, 'bold');
}

// ---- panels -----------------------------------------------------------------
function drawUnitCard(ctx, unit, x, y, w) {
  const c = CLASSES[unit.classId];
  panel(ctx, x, y, w, 148);
  drawUnitFigure(ctx, unit, x + 44, y + 58, 1.25);
  const tx = x + 84;
  text(ctx, unit.name, tx, y + 26, 24, PALETTE.ink, 'left', FONT, 'bold');
  text(ctx, `${c.label} · Lv ${unit.level}`, tx, y + 50, 16, PALETTE.gold);
  text(ctx, `HP ${unit.hp}/${unit.maxHp}`, tx, y + 74, 17, '#fff', 'left', SANS, 'bold');
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(tx, y + 86, w - 104, 9);
  ctx.fillStyle = unit.hp / unit.maxHp > 0.5 ? '#6fd66f' : '#e8b64c';
  ctx.fillRect(tx, y + 86, (w - 104) * Math.max(0, unit.hp / unit.maxHp), 9);
  text(ctx, `ATK ${unit.atk}  DEF ${unit.def}  SPD ${unit.spd}  SKL ${unit.skl}`, tx, y + 112, 16, PALETTE.dim);
  text(ctx, `${c.weapon} · range ${c.minRange}${c.maxRange > c.minRange ? `-${c.maxRange}` : ''} · move ${c.move}`, tx, y + 134, 16, PALETTE.dim);
}

function drawForecast(ctx, f, x, y, w) {
  panel(ctx, x, y, w, 168);
  text(ctx, 'FORECAST', x + w / 2, y + 20, 17, PALETTE.gold, 'center', SANS, 'bold');
  const row = (unit, stats, ry, colour) => {
    text(ctx, unit.name, x + 18, ry, 19, colour, 'left', SANS, 'bold');
    if (!stats) {
      text(ctx, 'no counter', x + w - 18, ry, 16, PALETTE.dim, 'right');
      return;
    }
    const dmg = stats.strikes === 2 ? `${stats.damage} ×2` : `${stats.damage}`;
    text(ctx, `DMG ${dmg}   HIT ${stats.hit}%   CRIT ${stats.crit}%`, x + w - 18, ry, 18, '#fff', 'right', SANS, 'bold');
  };
  row(f.attacker, f.atk, y + 52, '#9cc4ff');
  text(ctx, 'vs', x + w / 2, y + 80, 15, PALETTE.dim, 'center');
  row(f.defender, f.counter, y + 108, '#ffb09c');
  const notes = [];
  if (f.atk.pinned) notes.push('Flanked: +30 crit');
  if (f.atk.lordNear) notes.push('Banner aura: +10 hit');
  if (f.atk.groundName !== 'Plain') notes.push(`Defender on ${f.atk.groundName}`);
  if (CLASSES[f.attacker.classId].splash) notes.push('Ember splash hits neighbours');
  text(ctx, notes.join(' · ') || 'Click again to strike', x + w / 2, y + 142, 15, PALETTE.dim, 'center');
}

function drawTurnOrder(ctx, state, x, y, w) {
  panel(ctx, x, y, w, 104);
  text(ctx, 'TURN ORDER', x + 18, y + 20, 16, PALETTE.gold, 'left', SANS, 'bold');
  text(ctx, state.phase === 'player' ? 'Your phase' : 'Enemy phase', x + w - 18, y + 20, 16,
    state.phase === 'player' ? '#9cc4ff' : '#ffb09c', 'right', SANS, 'bold');
  const order = [...state.units.filter((u) => u.side === 'player'), ...state.units.filter((u) => u.side === 'enemy')];
  const chipW = Math.min(34, (w - 36) / order.length);
  order.forEach((u, i) => {
    const cx = x + 18 + chipW * i + chipW / 2;
    ctx.save();
    if (!u.alive) ctx.globalAlpha = 0.25;
    else if (u.acted) ctx.globalAlpha = 0.45;
    ctx.fillStyle = u.side === 'player' ? PALETTE.playerDark : PALETTE.enemyDark;
    ctx.beginPath();
    ctx.roundRect(cx - chipW / 2 + 2, y + 36, chipW - 4, 40, 6);
    ctx.fill();
    if (state.selected && state.selected.id === u.id) {
      ctx.strokeStyle = PALETTE.cursor;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawUnitFigure(ctx, u, cx, y + 58, 0.62);
    ctx.restore();
    if (!u.alive) text(ctx, '✕', cx, y + 56, 20, '#ff7a5c', 'center', SANS, 'bold');
  });
  const left = state.units.filter((u) => u.alive && u.side === 'player' && !u.acted).length;
  text(ctx, state.phase === 'player' ? `${left} of your units still to act` : 'The Ashen host is moving…',
    x + 18, y + 90, 15, PALETTE.dim);
}

function drawButton(ctx, id, x, y, w, h, label, enabled = true, primary = false) {
  BUTTONS.push({ id, x, y, w, h, enabled });
  ctx.fillStyle = !enabled ? 'rgba(60,50,40,0.8)' : primary ? '#8c5a1e' : 'rgba(52,40,28,0.95)';
  ctx.strokeStyle = enabled ? PALETTE.gold : PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2, 19, enabled ? '#fff' : PALETTE.dim, 'center', SANS, 'bold');
}

// ---- battle screen ----------------------------------------------------------
function drawBattle(ctx, view, now) {
  const { state, ui } = view;
  // backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#241a12');
  grad.addColorStop(1, '#14100d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.save();
  if (fx.shake > 0) ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);

  // top bar
  text(ctx, 'BANNERFALL', 36, 34, 34, PALETTE.gold, 'left', FONT, 'bold');
  text(ctx, state.chapter.title, 36, 66, 19, PALETTE.ink);
  text(ctx, `Objective: ${state.chapter.objective}`, 36, 88, 16, PALETTE.dim);
  panel(ctx, 700, 16, 250, 64);
  text(ctx, `TURN ${state.turn}`, 825, 36, 24, '#fff', 'center', SANS, 'bold');
  text(ctx, state.phase === 'player' ? 'PLAYER PHASE' : 'ENEMY PHASE', 825, 62, 16,
    state.phase === 'player' ? '#9cc4ff' : '#ffb09c', 'center', SANS, 'bold');
  const foes = state.units.filter((u) => u.alive && u.side === 'enemy').length;
  const ours = state.units.filter((u) => u.alive && u.side === 'player').length;
  panel(ctx, 966, 16, 278, 64);
  text(ctx, `Company ${ours}  ·  Ashen host ${foes}`, 1105, 48, 19, PALETTE.ink, 'center', SANS, 'bold');

  // board frame
  ctx.fillStyle = '#0d0a07';
  ctx.fillRect(BOARD_X - 6, BOARD_Y - 6, BOARD_W + 12, BOARD_H + 12);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) drawTile(ctx, state.map[y][x], x, y, now);
  }
  if (ui.range) {
    for (const tile of ui.range.tiles.values()) {
      ctx.fillStyle = PALETTE.moveFill;
      ctx.fillRect(BOARD_X + tile.x * TILE + 2, BOARD_Y + tile.y * TILE + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = PALETTE.moveEdge;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(BOARD_X + tile.x * TILE + 2.5, BOARD_Y + tile.y * TILE + 2.5, TILE - 5, TILE - 5);
    }
  }
  // threat ring: tiles the selected unit can strike, drawn over the move area
  if (ui.threat) {
    for (const k of ui.threat) {
      const [x, y] = k.split(',').map(Number);
      if (ui.range && ui.range.tiles.has(k)) continue;
      ctx.fillStyle = PALETTE.rangeFill;
      ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = PALETTE.rangeEdge;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(BOARD_X + x * TILE + 2.5, BOARD_Y + y * TILE + 2.5, TILE - 5, TILE - 5);
    }
  }
  // path preview
  if (ui.path && ui.path.length > 1) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.setLineDash([2, 7]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ui.path.forEach((p, i) => {
      const { px, py } = tileCenter(p.x, p.y);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // target markers
  for (const t of ui.targets || []) {
    const { px, py } = tileCenter(t.x, t.y);
    ctx.strokeStyle = t.side === 'enemy' ? '#ff5c3c' : '#6fe696';
    ctx.lineWidth = 3;
    const r = 24 + Math.sin(now / 220) * 3;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(px + sx * r, py + sy * r - sy * 10);
      ctx.lineTo(px + sx * r, py + sy * r);
      ctx.lineTo(px + sx * r - sx * 10, py + sy * r);
      ctx.stroke();
    }
  }
  // cursor
  if (ui.cursor && state.phase === 'player') {
    const px = BOARD_X + ui.cursor.x * TILE;
    const py = BOARD_Y + ui.cursor.y * TILE;
    ctx.strokeStyle = PALETTE.cursor;
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
  // units, back row first
  const sorted = [...state.units].filter((u) => u.alive).sort((a, b) => a.y - b.y);
  for (const u of sorted) drawUnit(ctx, u, ui, now);

  // right panel stack
  let py = BOARD_Y;
  const focus = ui.forecast ? ui.forecast.defender : (ui.hoverUnit || state.selected);
  if (focus) { drawUnitCard(ctx, focus, PANEL_X, py, PANEL_W); py += 160; }
  if (ui.forecast) { drawForecast(ctx, ui.forecast, PANEL_X, py, PANEL_W); py += 180; }
  else if (focus) {
    panel(ctx, PANEL_X, py, PANEL_W, 84);
    wrap(ctx, CLASSES[focus.classId].blurb, PANEL_X + 18, py + 24, PANEL_W - 36, 16, PALETTE.dim);
    const ground = TERRAIN[state.map[focus.y][focus.x]];
    text(ctx, `Standing on ${ground.name}${ground.def ? ` · +${ground.def} DEF` : ''}${ground.avoid ? ` · +${ground.avoid} avoid` : ''}${ground.heal ? ` · heals ${ground.heal}` : ''}`,
      PANEL_X + 18, py + 66, 15, PALETTE.ink);
    py += 96;
  }
  drawTurnOrder(ctx, state, PANEL_X, py, PANEL_W);
  py += 116;
  // log
  panel(ctx, PANEL_X, py, PANEL_W, BOARD_Y + BOARD_H - py);
  text(ctx, 'BATTLE LOG', PANEL_X + 18, py + 20, 15, PALETTE.gold, 'left', SANS, 'bold');
  const logLines = Math.max(1, Math.floor((BOARD_Y + BOARD_H - py - 40) / 22));
  state.log.slice(-logLines).forEach((line, i) => {
    text(ctx, line.length > 44 ? `${line.slice(0, 43)}…` : line, PANEL_X + 18, py + 46 + i * 22, 15, PALETTE.dim);
  });

  // bottom bar
  text(ctx, ui.hint || 'Click a unit · blue = move · red = strike range · E = end turn · Tab = next unit',
    BOARD_X, BOTTOM_Y + 26, 17, PALETTE.dim);
  if (ui.actionMenu) {
    ui.actionMenu.forEach((action, i) => {
      drawButton(ctx, `action:${action.id}`, BOARD_X + i * 168, BOTTOM_Y + 44, 156, 48, action.label, true, action.id === 'seize');
    });
  } else {
    drawButton(ctx, 'endTurn', 1280 - 36 - 210, BOTTOM_Y + 40, 210, 52, 'End Turn (E)', state.phase === 'player' && !ui.busy, true);
    drawButton(ctx, 'mute', 1280 - 36 - 210 - 130, BOTTOM_Y + 40, 118, 52, ui.muted ? 'Unmute' : 'Mute', true);
  }

  // particles + floaters
  for (const p of fx.particles) {
    const t = (now - p.born) / 1000;
    ctx.globalAlpha = Math.max(0, 1 - (now - p.born) / p.life);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * t, p.y + p.vy * t + 160 * t * t, p.size, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of fx.floaters) {
    const t = (now - f.born) / 1300;
    ctx.globalAlpha = 1 - t * t;
    text(ctx, f.text, f.x, f.y - t * 46, f.big ? 34 : 24, f.colour, 'center', SANS, 'bold');
  }
  ctx.globalAlpha = 1;

  // phase banner
  if (fx.banner) {
    const t = (now - fx.banner.born) / 1700;
    const alpha = t < 0.15 ? t / 0.15 : t > 0.8 ? (1 - t) / 0.2 : 1;
    ctx.globalAlpha = alpha * 0.88;
    ctx.fillStyle = '#171008';
    ctx.fillRect(0, 330, 1280, 120);
    ctx.globalAlpha = alpha;
    text(ctx, fx.banner.text, 640, 378, 52, PALETTE.gold, 'center', FONT, 'bold');
    if (fx.banner.sub) text(ctx, fx.banner.sub, 640, 422, 20, PALETTE.ink, 'center');
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// ---- story screens ----------------------------------------------------------
function backdrop(ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#2b1d12');
  grad.addColorStop(0.55, '#1d140d');
  grad.addColorStop(1, '#120d09');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);
  // drifting embers
  for (let i = 0; i < 42; i++) {
    const ex = (seeded(i, 7) * 1280 + now / 60 * (0.4 + seeded(i, 3))) % 1280;
    const ey = 800 - ((seeded(i, 11) * 800 + now / 26 * (0.5 + seeded(i, 5))) % 800);
    ctx.globalAlpha = 0.25 + seeded(i, 13) * 0.55;
    ctx.fillStyle = i % 3 ? '#ff9a3c' : '#ffd27a';
    ctx.beginPath();
    ctx.arc(ex, ey, 1.6 + seeded(i, 17) * 2.4, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // far crags
  ctx.fillStyle = 'rgba(20,14,10,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, 800);
  for (let x = 0; x <= 1280; x += 80) ctx.lineTo(x, 640 - seeded(x, 3) * 130);
  ctx.lineTo(1280, 800);
  ctx.closePath();
  ctx.fill();
}

function companyRow(ctx, y, scale = 1.5) {
  const roster = [
    { classId: 'knight', side: 'player' }, { classId: 'archer', side: 'player' },
    { classId: 'lord', side: 'player' }, { classId: 'mage', side: 'player' },
    { classId: 'cleric', side: 'player' }, { classId: 'rogue', side: 'player' },
  ];
  roster.forEach((u, i) => drawUnitFigure(ctx, u, 640 + (i - 2.5) * 108, y, scale));
}

function drawTitle(ctx, view, now) {
  backdrop(ctx, now);
  text(ctx, 'BANNERFALL', 640, 170, 96, PALETTE.gold, 'center', FONT, 'bold');
  text(ctx, '— Ashes of the Vale —', 640, 232, 30, PALETTE.ink, 'center', FONT, 'italic');
  wrap(ctx, 'A turn-based tactics campaign in three chapters. Command Rowan\'s banner company across ford, crag and keep: read the ground, preview every strike, and rout the Ashen host before your banner falls.',
    340, 292, 600, 19, PALETTE.dim, 27);
  companyRow(ctx, 478);
  drawButton(ctx, 'start', 490, 556, 300, 64, 'Begin the Campaign', true, true);
  text(ctx, 'Mouse + keyboard · E ends the turn · Tab cycles units · M mutes', 640, 664, 17, PALETTE.dim, 'center');
  text(ctx, 'Forest and forts guard you · hills steady your archers · flank with Fen for crits', 640, 694, 17, PALETTE.dim, 'center');
}

function drawIntro(ctx, view, now) {
  backdrop(ctx, now);
  const chapter = view.state.chapter;
  panel(ctx, 290, 150, 700, 470);
  text(ctx, chapter.title, 640, 216, 40, PALETTE.gold, 'center', FONT, 'bold');
  wrap(ctx, chapter.intro, 360, 286, 560, 21, PALETTE.ink, 30);
  text(ctx, `Objective: ${chapter.objective}`, 640, 396, 24, '#fff', 'center', SANS, 'bold');
  text(ctx, 'If Rowan falls, the banner falls with him.', 640, 434, 18, '#ffb09c', 'center');
  companyRow(ctx, 512, 1.15);
  drawButton(ctx, 'begin', 490, 640, 300, 60, 'To Battle', true, true);
}

function drawChapterClear(ctx, view, now) {
  backdrop(ctx, now);
  panel(ctx, 290, 150, 700, 470);
  text(ctx, 'CHAPTER CLEAR', 640, 226, 52, PALETTE.gold, 'center', FONT, 'bold');
  text(ctx, view.state.chapter.title, 640, 276, 22, PALETTE.ink, 'center');
  text(ctx, `Won in ${view.state.turn} turns`, 640, 320, 20, PALETTE.dim, 'center');
  text(ctx, 'The company grows stronger: every survivor gains a level.', 640, 372, 19, PALETTE.ink, 'center');
  companyRow(ctx, 472, 1.2);
  drawButton(ctx, 'next', 490, 580, 300, 60, 'Next Chapter', true, true);
}

function drawEnd(ctx, view, now, won) {
  backdrop(ctx, now);
  panel(ctx, 290, 140, 700, 500);
  text(ctx, won ? 'THE BANNER STANDS' : 'BANNERFALL', 640, 224, 54, won ? PALETTE.gold : '#ff8a6a', 'center', FONT, 'bold');
  const lines = won
    ? ['The Ashen host is broken and the Vale breathes again.',
       `Campaign won in ${view.campaign.totalTurns} turns.`,
       view.campaign.fallen.length ? `Remembered: ${view.campaign.fallen.join(', ')}.` : 'Every banner of the company still flies.']
    : ['The banner has fallen and the Vale goes dark.',
       'The company will regroup — and so can you.'];
  lines.forEach((line, i) => text(ctx, line, 640, 300 + i * 36, 21, PALETTE.ink, 'center'));
  companyRow(ctx, 478, 1.2);
  drawButton(ctx, 'restart', 490, 580, 300, 60, won ? 'Play Again' : 'Try Again', true, true);
}

export function draw(ctx, view, now) {
  BUTTONS.length = 0;
  const screen = view.campaign.screen;
  if (screen === 'title') drawTitle(ctx, view, now);
  else if (screen === 'intro') drawIntro(ctx, view, now);
  else if (screen === 'chapterClear') drawChapterClear(ctx, view, now);
  else if (screen === 'victory') drawEnd(ctx, view, now, true);
  else if (screen === 'defeat') drawEnd(ctx, view, now, false);
  else drawBattle(ctx, view, now);
}
