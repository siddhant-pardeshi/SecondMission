// VIBE ENGINE — procedurally generated soundtracks via Web Audio API.
// No audio assets, no copyright risk, starts ONLY on user gesture, low volume,
// and auto-ducks whenever the voice engine speaks. Two moods:
//   "lofi"  — 84 BPM boom-bap hats/kick, warm chord pads, vinyl crackle
//   "synth" — 116 BPM synthwave bass pulse + delayed arp

let ctx = null;
let master = null;
let duckG = null;
let bus = null;
let schedTimer = null;
let step = 0;
let nextTime = 0;
let current = null;
let noiseBuf = null;
let crackleSrc = null;
let delayNode = null;

function ensure() {
  if (typeof window === "undefined") return false;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    duckG = ctx.createGain();
    duckG.gain.value = 1;
    duckG.connect(master);
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") {
    ctx.resume();
  }
  return true;
}

export function setDuck(on) {
  if (ctx && duckG) {
    duckG.gain.setTargetAtTime(on ? 0.1 : 1, ctx.currentTime, 0.12);
  }
}

// Short confirmation blip for voice commands (routed through duck bus).
export function blip(freq = 780) {
  if (!ensure()) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "sine";
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
  o.connect(g);
  g.connect(duckG);
  o.start();
  o.stop(ctx.currentTime + 0.22);
}

/* ---------- optional guide sound cues ---------- */
// Tiny procedural notes for welcome / guide steps / success / tracers / tank.
// Muted by default: gated by the user's Sound-cues preference (dockPrefs) and
// only ever called from real user-gesture handlers (autoplay-safe). No
// realistic weapon or alarm sounds — soft chimes and a gentle hum only.
import { loadDockPrefs } from "./dockPrefs";

const CUE_NOTES = {
  welcome: [[523.25, 0], [659.25, 0.09]],
  step: [[659.25, 0], [880, 0.07]],
  success: [[523.25, 0], [659.25, 0.08], [783.99, 0.16]],
  tracer: [[196, 0], [392, 0.05]],
  tank: [[98, 0], [130.81, 0.18]],
};

export function cue(name) {
  try {
    if (!loadDockPrefs().prefs.sound) return;
  } catch {
    return;
  }
  if (!ensure()) return;
  const notes = CUE_NOTES[name] || CUE_NOTES.step;
  for (const [freq, at] of notes) {
    const t0 = ctx.currentTime + at;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.07, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
    o.connect(g);
    g.connect(duckG);
    o.start(t0);
    o.stop(t0 + 0.2);
  }
}

function getNoise() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

function tone(type, midi, t, dur, vol, filterHz) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let dest = bus;
  if (filterHz) {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = filterHz;
    o.connect(f);
    f.connect(g);
  } else {
    o.connect(g);
  }
  g.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function kick(t) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(120, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(0.5, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(g);
  g.connect(bus);
  o.start(t);
  o.stop(t + 0.25);
}

function snare(t, vol = 0.16) {
  const s = ctx.createBufferSource();
  s.buffer = getNoise();
  const f = ctx.createBiquadFilter();
  f.type = "highpass";
  f.frequency.value = 1400;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  s.connect(f);
  f.connect(g);
  g.connect(bus);
  s.start(t);
  s.stop(t + 0.2);
}

function hat(t, vol = 0.05) {
  const s = ctx.createBufferSource();
  s.buffer = getNoise();
  const f = ctx.createBiquadFilter();
  f.type = "highpass";
  f.frequency.value = 6500;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  s.connect(f);
  f.connect(g);
  g.connect(bus);
  s.start(t);
  s.stop(t + 0.08);
}

// Am7 · Fmaj7 · Cmaj7 · G6 — warm, familiar, non-intrusive
const LOFI_CHORDS = [
  [57, 60, 64, 67],
  [53, 57, 60, 64],
  [48, 55, 60, 64],
  [55, 59, 62, 64],
];

function scheduleLofi(stepN, t, stepDur) {
  const s = stepN % 8;
  if (s === 0 || s === 4) kick(t);
  if (s === 4) snare(t);
  hat(t, s % 2 === 0 ? 0.05 : 0.022);
  if (s === 0) {
    const chord = LOFI_CHORDS[Math.floor(stepN / 8) % LOFI_CHORDS.length];
    for (const n of chord) tone("triangle", n, t, stepDur * 7.5, 0.05, 900);
    tone("sine", chord[0] - 12, t, stepDur * 7, 0.07, 500);
  }
  if (s === 6) {
    const chord = LOFI_CHORDS[Math.floor(stepN / 8) % LOFI_CHORDS.length];
    tone("triangle", chord[2] + 12, t, stepDur * 2, 0.03, 1400);
  }
}

const SYNTH_BASS = [33, 33, 36, 31, 33, 38, 36, 31]; // A · A · C · G …

function scheduleSynth(stepN, t, stepDur) {
  const s = stepN % 8;
  tone("sawtooth", SYNTH_BASS[s], t, stepDur * 0.9, 0.09, 700);
  if (s % 2 === 0) kick(t);
  if (s === 4) snare(t, 0.1);
  hat(t, s % 2 === 0 ? 0.035 : 0.05);
  const arp = [69, 72, 76, 72, 69, 76, 81, 76][s];
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.045, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 0.8);
  const o = ctx.createOscillator();
  o.type = "square";
  o.frequency.value = 440 * Math.pow(2, (arp - 69) / 12);
  o.connect(g);
  g.connect(delayNode);
  o.start(t);
  o.stop(t + stepDur);
}

// ---- DREAM: slow ambient drift — detuned pads, sub, echoing pentatonic plucks
const DREAM_CHORDS = [
  [45, 52, 57, 64], // A
  [43, 50, 57, 62], // G
  [41, 48, 55, 62], // F
  [45, 52, 59, 64], // A7-ish
];
const DREAM_PLUCK = [76, 79, 83, 86, 79, 81, 84, 79];

function pluck(midiNote, t) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "sine";
  o.frequency.value = 440 * Math.pow(2, (midiNote - 69) / 12);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.035, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
  o.connect(g);
  g.connect(delayNode);
  o.start(t);
  o.stop(t + 1.5);
}

function scheduleDream(stepN, t, stepDur) {
  const s = stepN % 16;
  if (s === 0) {
    const chord = DREAM_CHORDS[Math.floor(stepN / 16) % DREAM_CHORDS.length];
    for (const n of chord) {
      tone("sine", n, t, stepDur * 30, 0.05);
      tone("sine", n, t, stepDur * 30, 0.028); // doubled layer = slow phase shimmer
      tone("sine", n + 12, t, stepDur * 30, 0.018);
    }
    tone("sine", chord[0] - 12, t, stepDur * 30, 0.07);
  }
  if (s % 2 === 0 && delayNode) {
    pluck(DREAM_PLUCK[(stepN / 2) % DREAM_PLUCK.length], t);
  }
}

function startLoop(kind) {
  if (!ensure()) return false;
  stopVibe();
  current = kind;
  bus = ctx.createGain();
  bus.gain.value = 1;
  bus.connect(duckG);
  const bpm = kind === "lofi" ? 84 : kind === "dream" ? 60 : 116;
  const stepDur = 60 / bpm / 2;
  if (kind === "synth" || kind === "dream") {
    delayNode = ctx.createDelay(2.0);
    delayNode.delayTime.value = kind === "dream" ? 1.1 : stepDur * 1.5;
    const fb = ctx.createGain();
    fb.gain.value = kind === "dream" ? 0.45 : 0.35;
    const wet = ctx.createGain();
    wet.gain.value = kind === "dream" ? 0.55 : 0.5;
    delayNode.connect(fb);
    fb.connect(delayNode);
    delayNode.connect(wet);
    wet.connect(bus);
  }
  if (kind === "lofi") {
    crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer = getNoise();
    crackleSrc.loop = true;
    const cf = ctx.createBiquadFilter();
    cf.type = "bandpass";
    cf.frequency.value = 3200;
    const cg = ctx.createGain();
    cg.gain.value = 0.012;
    crackleSrc.connect(cf);
    cf.connect(cg);
    cg.connect(bus);
    crackleSrc.start();
  }
  step = 0;
  nextTime = ctx.currentTime + 0.12;
  schedTimer = setInterval(() => {
    while (nextTime < ctx.currentTime + 0.3) {
      if (current === "lofi") scheduleLofi(step, nextTime, stepDur);
      else if (current === "dream") scheduleDream(step, nextTime, stepDur);
      else scheduleSynth(step, nextTime, stepDur);
      step++;
      nextTime += stepDur;
    }
  }, 90);
  return true;
}

export function stopVibe() {
  if (schedTimer) clearInterval(schedTimer);
  schedTimer = null;
  if (crackleSrc) {
    try {
      crackleSrc.stop();
    } catch {}
    crackleSrc = null;
  }
  if (bus) {
    try {
      bus.disconnect();
    } catch {}
    bus = null;
  }
  if (delayNode) {
    try {
      delayNode.disconnect();
    } catch {}
    delayNode = null;
  }
  current = null;
}

// Returns the resulting state: the requested kind, or "off" when toggled off.
export function toggleVibe(kind) {
  if (!ensure()) return "off";
  if (current === kind) {
    stopVibe();
    return "off";
  }
  return startLoop(kind) ? kind : "off";
}
