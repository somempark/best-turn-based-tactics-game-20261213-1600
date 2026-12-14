// Mouse and keyboard: hover previews, click to select/move/strike, arrows or
// WASD move the cursor, Enter confirms, Esc cancels, E ends the turn, Tab
// cycles to the next ready unit, M mutes.
import { TILE, BOARD_X, BOARD_Y, COLS, ROWS } from './config.js';
import { BUTTONS } from './render.js';

export function attachInput(canvas, controller, view) {
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };
  const toTile = (p) => ({
    x: Math.floor((p.x - BOARD_X) / TILE),
    y: Math.floor((p.y - BOARD_Y) / TILE),
  });
  const inBoard = (t) => t.x >= 0 && t.y >= 0 && t.x < COLS && t.y < ROWS;

  canvas.addEventListener('mousemove', (event) => {
    const t = toTile(toCanvas(event));
    if (inBoard(t)) controller.hoverTile(t.x, t.y);
  });

  canvas.addEventListener('click', (event) => {
    const p = toCanvas(event);
    for (const b of BUTTONS) {
      if (b.enabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        controller.button(b.id);
        return;
      }
    }
    const t = toTile(p);
    if (inBoard(t)) controller.clickTile(t.x, t.y);
  });

  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    controller.cancel();
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const cursor = view.ui.cursor || { x: 0, y: 0 };
    const move = (dx, dy) => {
      const x = Math.max(0, Math.min(COLS - 1, cursor.x + dx));
      const y = Math.max(0, Math.min(ROWS - 1, cursor.y + dy));
      controller.hoverTile(x, y);
    };
    if (key === 'arrowleft' || key === 'a') move(-1, 0);
    else if (key === 'arrowright' || key === 'd') move(1, 0);
    else if (key === 'arrowup' || key === 'w') move(0, -1);
    else if (key === 'arrowdown' || key === 's') move(0, 1);
    else if (key === 'enter' || key === ' ') {
      event.preventDefault();
      if (view.campaign.screen === 'title') controller.button('start');
      else if (view.campaign.screen === 'intro') controller.button('begin');
      else if (view.campaign.screen === 'chapterClear') controller.button('next');
      else if (view.campaign.screen === 'victory' || view.campaign.screen === 'defeat') controller.button('restart');
      else if (view.ui.cursor) controller.clickTile(view.ui.cursor.x, view.ui.cursor.y);
    }
    else if (key === 'escape') controller.cancel();
    else if (key === 'e') controller.endTurn();
    else if (key === 'tab') { event.preventDefault(); controller.nextUnit(); }
    else if (key === 'm') controller.toggleMute();
  });
}
