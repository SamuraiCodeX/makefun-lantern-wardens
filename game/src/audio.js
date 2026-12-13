// Sound: tiny synthesised WebAudio blips — no sound files, no network.
// The context is created lazily on the first user gesture; shot mode never
// touches it, so screenshots stay silent and deterministic.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (ctx === null) {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, duration, type, gainValue, when = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, ac.currentTime + when);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(ac.currentTime + when);
  osc.stop(ac.currentTime + when + duration);
}

/** Call once from a user gesture so later sounds are allowed to play. */
export function unlockAudio() {
  ensureCtx();
}

export function setMuted(value) {
  muted = value;
}

export function playMove() {
  tone(320, 0.08, 'sine', 0.08);
}

export function playHit() {
  tone(160, 0.12, 'triangle', 0.14);
  tone(90, 0.16, 'sine', 0.12, 0.02);
}

export function playMiss() {
  tone(520, 0.14, 'sine', 0.06);
  tone(380, 0.18, 'sine', 0.05, 0.08);
}

export function playAbility() {
  tone(660, 0.1, 'sine', 0.1);
  tone(880, 0.14, 'sine', 0.1, 0.08);
  tone(1320, 0.2, 'sine', 0.08, 0.16);
}

export function playWin() {
  [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.12, i * 0.12));
}

export function playLose() {
  [392, 330, 262, 196].forEach((freq, i) => tone(freq, 0.26, 'sine', 0.1, i * 0.14));
}
