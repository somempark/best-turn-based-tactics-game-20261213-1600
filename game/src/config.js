// Bannerfall — board geometry, layout and palette constants.
export const COLS = 14;
export const ROWS = 10;
export const TILE = 54;
export const BOARD_X = 36;
export const BOARD_Y = 118;
export const BOARD_W = COLS * TILE;
export const BOARD_H = ROWS * TILE;
export const PANEL_X = BOARD_X + BOARD_W + 24;
export const PANEL_W = 1280 - PANEL_X - 24;
export const TOP_H = 96;
export const BOTTOM_Y = BOARD_Y + BOARD_H + 18;

export const PALETTE = {
  ink: '#f3e9d2',
  dim: '#b8a888',
  panel: 'rgba(32, 24, 18, 0.92)',
  panelEdge: '#6b543a',
  gold: '#e8b64c',
  player: '#3f7fd4',
  playerDark: '#25548f',
  enemy: '#c8452c',
  enemyDark: '#7e2a1a',
  moveFill: 'rgba(84, 160, 255, 0.42)',
  moveEdge: 'rgba(160, 205, 255, 0.9)',
  rangeFill: 'rgba(255, 70, 45, 0.45)',
  rangeEdge: 'rgba(255, 150, 120, 0.85)',
  healFill: 'rgba(110, 230, 150, 0.38)',
  cursor: '#ffe9a8',
};
