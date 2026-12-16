// Tiny synthesized sound effects (WebAudio, no audio files).
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}
export function isMuted() {
  return muted;
}

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = "sine", gain = 0.16) {
  const ac = ensure();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function sfxFound(combo = 0) {
  const base = 660 * Math.pow(1.059, Math.min(combo, 6));
  tone(base, 0, 0.22, "sine", 0.18);
  tone(base * 1.5, 0.07, 0.3, "sine", 0.16);
}

export function sfxWrong() {
  tone(170, 0, 0.22, "square", 0.07);
  tone(128, 0.09, 0.28, "square", 0.07);
}

export function sfxHint() {
  tone(880, 0, 0.16, "triangle", 0.12);
  tone(1174, 0.1, 0.24, "triangle", 0.12);
}

export function sfxWin() {
  [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.11, 0.42, "triangle", 0.17));
}

export function sfxLose() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.4, "triangle", 0.15));
}

export function sfxClick() {
  tone(520, 0, 0.07, "triangle", 0.08);
}
