// Synthesised sound: steel, bowstring, ember and a low war-drum for phases.
// No audio files — everything is WebAudio oscillators and noise.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.1, delay = 0, lowpass = 1200) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  move() { noise(0.12, 0.04, 0, 600); },
  sword() { noise(0.16, 0.14, 0, 3200); tone(190, 0.12, 'square', 0.05, 90); },
  bow() { tone(900, 0.14, 'sawtooth', 0.04, 300); noise(0.1, 0.06, 0.05, 2400); },
  ember() { noise(0.3, 0.12, 0, 900); tone(140, 0.3, 'sawtooth', 0.05, 60); },
  heal() { tone(523, 0.25, 'sine', 0.08); tone(784, 0.35, 'sine', 0.08, null, 0.12); },
  miss() { noise(0.12, 0.07, 0, 4000); },
  crit() { tone(1200, 0.2, 'square', 0.08, 2400); noise(0.2, 0.16, 0, 3600); },
  death() { tone(220, 0.5, 'triangle', 0.12, 55); },
  drum() { tone(72, 0.4, 'sine', 0.22, 48); noise(0.2, 0.05, 0, 300); },
  fanfare() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.14)); },
  defeat() { [330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, null, i * 0.2)); },
};
