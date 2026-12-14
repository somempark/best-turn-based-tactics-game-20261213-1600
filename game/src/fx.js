// Battle feedback: floating damage numbers, hit flashes, ember particles and
// the phase banner. Rendered over the board; never blocks input for long.
export const fx = {
  floaters: [], // {x, y, text, colour, born, big}
  particles: [], // {x, y, vx, vy, born, life, colour, size}
  flashes: new Map(), // unitId -> born
  banner: null, // {text, sub, born}
  shake: 0,
};

export function addFloater(x, y, text, colour = '#fff', big = false) {
  fx.floaters.push({ x, y, text, colour, big, born: performance.now() });
}

export function burst(x, y, colour, count = 16, speed = 90) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    fx.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      born: performance.now(), life: 450 + Math.random() * 400,
      colour, size: 2 + Math.random() * 3,
    });
  }
}

export function flashUnit(unit) { fx.flashes.set(unit.id, performance.now()); }
export function showBanner(text, sub = '') { fx.banner = { text, sub, born: performance.now() }; }
export function shakeScreen(amount = 6) { fx.shake = Math.max(fx.shake, amount); }

export function updateFx(now) {
  fx.floaters = fx.floaters.filter((f) => now - f.born < 1300);
  fx.particles = fx.particles.filter((p) => now - p.born < p.life);
  for (const [id, born] of fx.flashes) if (now - born > 260) fx.flashes.delete(id);
  if (fx.banner && now - fx.banner.born > 1700) fx.banner = null;
  fx.shake *= 0.86;
  if (fx.shake < 0.2) fx.shake = 0;
}
