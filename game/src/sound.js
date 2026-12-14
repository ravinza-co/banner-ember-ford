// WebAudio-only sounds, no files. Created lazily on first user gesture.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
export const sound = {
  select: () => tone(660, 0.07, 'triangle', 0.08),
  move: () => tone(330, 0.12, 'triangle', 0.07, 120),
  hit: () => { tone(180, 0.16, 'sawtooth', 0.14, -90); tone(90, 0.2, 'square', 0.08); },
  bow: () => tone(900, 0.14, 'sine', 0.1, -600),
  heal: () => { tone(523, 0.18, 'sine', 0.1); setTimeout(() => tone(784, 0.22, 'sine', 0.1), 90); },
  down: () => tone(220, 0.4, 'triangle', 0.14, -160),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 130)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.12), i * 160)),
};
