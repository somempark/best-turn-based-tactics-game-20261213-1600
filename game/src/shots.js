// Screenshot staging: ?shot=cover|forecast|enemy|title arranges a real,
// deterministic battle moment so the maker can photograph the game itself.
// Without the parameter this file does nothing.
import { startChapter } from './state.js';

export function applyShot(view, helpers) {
  const shot = new URLSearchParams(location.search).get('shot');
  if (!shot || shot === 'title') return;
  const { campaign, ui } = view;

  const place = (state, name, x, y, hp = null, acted = false) => {
    const u = state.units.find((unit) => unit.name === name);
    if (!u) return null;
    u.x = x; u.y = y; u.acted = acted;
    if (hp !== null) u.hp = hp;
    return u;
  };

  if (shot === 'cover') {
    campaign.screen = 'battle';
    view.state = startChapter(campaign, 0);
    const s = view.state;
    s.turn = 3;
    place(s, 'Rowan', 6, 4);
    place(s, 'Bram', 7, 5, 27);
    place(s, 'Sable', 5, 3);
    place(s, 'Ilya', 5, 5);
    place(s, 'Mira', 4, 4);
    place(s, 'Fen', 7, 3, 19);
    const raiders = s.units.filter((u) => u.classId === 'raider');
    const spots = [[7, 4, 15], [9, 5, 24], [10, 7, 24], [9, 2, 18]];
    raiders.forEach((u, i) => { if (spots[i]) { u.x = spots[i][0]; u.y = spots[i][1]; u.hp = spots[i][2]; } });
    const bow = s.units.filter((u) => u.classId === 'bowthief');
    if (bow[0]) { bow[0].x = 11; bow[0].y = 3; }
    if (bow[1]) { bow[1].x = 12; bow[1].y = 7; }
    const hex = s.units.find((u) => u.classId === 'hexer');
    if (hex) { hex.x = 11; hex.y = 6; }
    s.log = [
      'Chapter I — rout the Ashen raiders.',
      'Fen hits Raider for 9 — flanked!',
      'Bram holds the bridge. Raider misses!',
      '— Turn 3: player phase —',
    ];
    const rowan = s.units.find((u) => u.name === 'Rowan');
    helpers.selectUnit(rowan);
    const target = raiders[0];
    ui.forecast = helpers.forecast(s.map, s.units, rowan, target);
    ui.targets = [target];
    ui.cursor = { x: target.x, y: target.y };
    ui.hint = 'Rowan selected — blue: move · red: strike range · forecast at right';
  }

  if (shot === 'forecast') {
    campaign.screen = 'battle';
    campaign.levels = { Rowan: 2, Bram: 2, Sable: 2, Ilya: 2, Mira: 2, Fen: 2 };
    view.state = startChapter(campaign, 1);
    const s = view.state;
    s.turn = 4;
    place(s, 'Rowan', 6, 4, 24);
    place(s, 'Bram', 7, 4, 30);
        place(s, 'Ilya', 5, 5);
    place(s, 'Mira', 5, 4);
    place(s, 'Fen', 8, 3, 20);
    const sable = s.units.find((u) => u.name === 'Sable');
    sable.x = 7; sable.y = 5; // hill tile in chapter II
    const brute = s.units.find((u) => u.classId === 'brute');
    brute.x = 9; brute.y = 5; brute.hp = 29;
    const captain = s.units.find((u) => u.classId === 'captain');
    captain.x = 12; captain.y = 5;
    s.log = [
      'Chapter II — defeat Captain Varg.',
      'Ilya\'s ember splashes the Hexer!',
      '— Turn 4: player phase —',
    ];
    helpers.selectUnit(sable);
    ui.mode = 'target';
    ui.targets = [brute];
    ui.pendingTarget = brute;
    ui.forecast = helpers.forecast(s.map, s.units, sable, brute);
    ui.cursor = { x: brute.x, y: brute.y };
    ui.hint = 'Sable on the hill — +12 hit at range · click the Brute again to loose';
  }

  if (shot === 'enemy') {
    campaign.screen = 'battle';
    campaign.levels = { Rowan: 3, Bram: 3, Sable: 3, Ilya: 3, Mira: 3, Fen: 3 };
    view.state = startChapter(campaign, 2);
    const s = view.state;
    s.turn = 5;
    s.phase = 'enemy';
    place(s, 'Rowan', 7, 4, 28, true);
    place(s, 'Bram', 8, 5, 33, true);
    place(s, 'Sable', 6, 3, 22, true);
    place(s, 'Ilya', 6, 5, 21, true);
    place(s, 'Mira', 5, 4, 25, true);
    place(s, 'Fen', 9, 3, 18, true);
    s.log = [
      'Chapter III — Rowan seizes the Ashen fort.',
      'Fen crits the Hexer for 27!',
      '— Enemy phase —',
    ];
    ui.hint = 'The Ashen host answers…';
    helpers.showBanner('ENEMY PHASE', 'The Ashen host advances');
  }
}
