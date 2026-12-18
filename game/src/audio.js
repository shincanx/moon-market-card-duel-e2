// Tiny WebAudio synth: card flips, coin chimes, a plucked pentatonic market
// loop. No audio files, everything is oscillators.
let ctx = null, muted = false, musicTimer = null;
export function ensureAudio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
export function toggleMute() { muted = !muted; return muted; }
function tone(freq, t0, dur, type = "sine", gain = 0.12) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
export const sfx = {
  flip() { if (!ctx) return; const t = ctx.currentTime;
    tone(520, t, 0.09, "triangle", 0.06); tone(880, t + 0.05, 0.1, "triangle", 0.05); },
  play() { if (!ctx) return; const t = ctx.currentTime;
    tone(220, t, 0.14, "sine", 0.16); tone(660, t + 0.04, 0.12, "triangle", 0.07); },
  coin(n = 1) { if (!ctx) return; const t = ctx.currentTime;
    for (let i = 0; i < n; i++) tone(1320 + i * 220, t + i * 0.07, 0.16, "square", 0.035); },
  bluff() { if (!ctx) return; const t = ctx.currentTime;
    tone(740, t, 0.1, "sawtooth", 0.04); tone(494, t + 0.1, 0.16, "sawtooth", 0.04); },
  win() { if (!ctx) return; const t = ctx.currentTime;
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.13, 0.5, "triangle", 0.11)); },
  lose() { if (!ctx) return; const t = ctx.currentTime;
    [392, 330, 262, 196].forEach((f, i) => tone(f, t + i * 0.18, 0.5, "sine", 0.1)); },
};
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
export function startMusic() {
  ensureAudio();
  if (musicTimer) return;
  let step = 0;
  const pluck = () => {
    if (ctx && !muted) {
      const t = ctx.currentTime;
      const idx = [0, 2, 4, 3, 5, 4, 2, 1][step % 8];
      tone(SCALE[idx], t, 0.55, "triangle", 0.045);
      if (step % 4 === 0) tone(131, t, 0.9, "sine", 0.05);
    }
    step++;
    musicTimer = setTimeout(pluck, 460);
  };
  pluck();
}
