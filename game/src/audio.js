// Saltwind Circuit — tiny synthesized soundscape: no audio files, just
// WebAudio oscillators for bells, chimes, footsteps of weather and the cart.
let ctx = null, master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);
}

function tone(freq, dur, type = "sine", gain = 0.5, when = 0, slide = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g); g.connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  pickup: () => { tone(880, 0.16, "sine", 0.5); tone(1318, 0.22, "sine", 0.4, 0.08); },
  shard: () => { tone(1568, 0.3, "triangle", 0.45); tone(2093, 0.4, "sine", 0.3, 0.07); },
  deliver: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, "triangle", 0.45, i * 0.11)),
  bell: () => { tone(1175, 1.1, "sine", 0.5); tone(1760, 0.8, "sine", 0.22, 0.02); },
  talk: () => tone(440, 0.09, "triangle", 0.3),
  cart: () => tone(130, 0.22, "sawtooth", 0.16, 0, 90),
  thunder: () => tone(64, 1.4, "sine", 0.7, 0, -30),
};
