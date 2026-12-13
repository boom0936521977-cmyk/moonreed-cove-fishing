// Moonreed Cove — all sound is synthesized with WebAudio. No audio files.
let ctx = null;
let enabled = true;

export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", vol = 0.12, slideTo = null, delay = 0) {
  if (!enabled) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol = 0.08, freq = 800, delay = 0) {
  if (!enabled) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

export const sfx = {
  cast() { noise(0.35, 0.05, 1400); tone(500, 0.3, "sine", 0.04, 900); },
  splash() { noise(0.3, 0.14, 600); tone(220, 0.18, "sine", 0.06, 90); },
  bite() { tone(880, 0.12, "square", 0.07); tone(1174, 0.16, "square", 0.07, null, 0.1); },
  hook() { tone(660, 0.15, "triangle", 0.12, 990); noise(0.2, 0.1, 900); },
  reelTick() { tone(1400, 0.03, "square", 0.025); },
  creak() { tone(140, 0.2, "sawtooth", 0.05, 110); },
  snap() { noise(0.15, 0.2, 2400); tone(300, 0.3, "sawtooth", 0.08, 60); },
  escape() { tone(500, 0.35, "sine", 0.09, 220); noise(0.3, 0.08, 500); },
  caught(rarity = 1) {
    const base = [523, 659, 784, 1046];
    base.forEach((f, i) => tone(f, 0.28, "triangle", 0.12, null, i * 0.11));
    if (rarity >= 4) [1318, 1568].forEach((f, i) => tone(f, 0.4, "triangle", 0.12, null, 0.45 + i * 0.13));
    noise(0.4, 0.1, 700);
  },
  coin() { tone(1568, 0.1, "square", 0.06); tone(2093, 0.22, "square", 0.06, null, 0.08); },
  click() { tone(700, 0.06, "triangle", 0.06); },
  quest() { [784, 988, 1174].forEach((f, i) => tone(f, 0.25, "triangle", 0.1, null, i * 0.1)); },
  night() { tone(392, 0.6, "sine", 0.07); tone(523, 0.8, "sine", 0.06, null, 0.25); },
};
