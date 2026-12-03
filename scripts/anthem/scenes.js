/* SecondMission anthem — shared 2D scene engine.
   `drawFrame(ctx, t, W, H, cues)` is a pure function of time: the offline
   renderer (render_video.mjs) calls it once per frame, so any frame can be
   reproduced exactly at any resolution. Visual language = the app's own tokens
   (navy, amber, Anton + Inter) with monoline glyphs drawn by hand — no emoji,
   no stock art, nothing borrowed from the reference video. */

import { ANTHEM, TEASER, activeLines, chronological, isChant, lineIndexAt, sectionAt, splitCaption, teaserTime, wrapRuns } from "../../lib/anthem.js";
import { CUES } from "../../lib/anthemCues.js";

const C = {
  bg: "#0a0f1c",
  panel: "#101a2e",
  text: "#e8eefc",
  muted: "#93a3c4",
  amber: "#f5a623",
  amber2: "#ffc35c",
  green: "#35d07f",
  blue: "#5b8cff",
  pink: "#ff3d8b",
  purple: "#8b5cf6",
  ink: "#0a0f1c",
};
const F = {
  display: '"Anton", Impact, "Arial Narrow", sans-serif',
  body: '"Inter", "Segoe UI", system-ui, sans-serif',
  dev: '"Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif',
};
const TAU = Math.PI * 2;
const BEAT = 60 / ANTHEM.bpm;
const XFADE = 0.28; // seconds a scene takes to hand over to the next one

const SECTION_LABEL = {
  hook: "THE ANTHEM",
  service: "SERVICE → CIVILIAN",
  guard: "PRIVACY GUARD",
  voice: "ENGLISH · हिंदी · मराठी",
  chorus: "SKILLS TO CAREERS",
  passport: "YOUR TOOLKIT",
  warroom: "OPPORTUNITY WAR ROOM",
  control: "MISSION CONTROL",
  finale: "THIS ONE'S FOR YOU",
};
/* one secondary colour per section — never more than two accents on screen */
const SECTION_ACCENT = {
  guard: C.green,
  voice: C.blue,
  chorus: C.pink,
  passport: C.purple,
  warroom: C.green,
  control: C.blue,
};

/* ---------- maths ---------- */
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 3);
const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const back = (t) => {
  t = clamp(t);
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
/* 0 → 1 starting at t0, taking d seconds */
const rise = (t, t0, d) => clamp((t - t0) / d);
/* rise() with a slight overshoot on arrival. Exactly 0 before t0 — back()
   alone can return a floating-point epsilon at rest. */
const pop01 = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : back(p));
const pop = (t, t0, d) => pop01(rise(t, t0, d));
/* 1 exactly on each beat, decaying until the next — the pulse everything moves to */
const beatPulse = (t, k = 5) => Math.exp(-((t % BEAT) / BEAT) * k);
/* deterministic pseudo-random 0..1 per integer — particles never flicker between frames */
const rnd = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ---------- canvas primitives ---------- */
function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
}

function setFont(ctx, o) {
  ctx.font = (o.weight ?? 800) + " " + o.size + "px " + (F[o.fam ?? "body"]);
  ctx.letterSpacing = (o.track ?? 0) + "px";
}

function measure(ctx, s, o) {
  ctx.save();
  setFont(ctx, o);
  const w = ctx.measureText(s).width;
  ctx.restore();
  return w;
}

/* o: size, fam, weight, color, align, track, alpha, mid (y = visual centre) */
function txt(ctx, s, x, y, o = {}) {
  if (!s || (o.alpha ?? 1) <= 0.004) return;
  ctx.save();
  setFont(ctx, o);
  ctx.fillStyle = o.color ?? C.text;
  ctx.globalAlpha *= o.alpha ?? 1;
  const track = o.track ?? 0;
  ctx.textAlign = o.align ?? "left";
  ctx.textBaseline = "alphabetic";
  let yy = y;
  if (o.mid) {
    const m = ctx.measureText(s);
    yy = y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  }
  ctx.fillText(s, o.align === "center" ? x - track / 2 : x, yy);
  ctx.restore();
}

/* shrink a font until the string fits maxW (never below `min`) */
function fitSize(ctx, s, o, maxW, min = 16) {
  let z = o.size;
  while (z > min && measure(ctx, s, { ...o, size: z }) > maxW) z -= 2;
  return z;
}

function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* the app's panel look: translucent navy, hairline border */
function box(ctx, x, y, w, h, r, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = o.fill ?? "rgba(16,26,46,0.94)";
  ctx.fill();
  if (o.border !== null) {
    ctx.strokeStyle = o.border ?? "rgba(232,238,252,0.12)";
    ctx.lineWidth = o.lw ?? 2;
    ctx.stroke();
  }
  ctx.restore();
}

const SPRITES = new Map();
function glow(ctx, color, x, y, r, a = 0.3) {
  if (typeof document === "undefined" || a <= 0.004) return;
  let s = SPRITES.get(color);
  if (!s) {
    s = document.createElement("canvas");
    s.width = s.height = 256;
    const g = s.getContext("2d");
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, rgba(color, 1));
    grad.addColorStop(1, rgba(color, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    SPRITES.set(color, s);
  }
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.drawImage(s, x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/* ---------- layout: one engine, portrait master + landscape teaser ---------- */
export function layout(W, H) {
  const portrait = H > W;
  if (portrait) {
    /* social-safe frame: keep everything essential inside 10.5%–85% of the height */
    const m = Math.round(W * 0.055);
    const top = Math.round(H * 0.108);
    const bottom = Math.round(H * 0.852);
    const headH = Math.round(H * 0.03);
    const side = Math.min(W - 2 * m, Math.round((bottom - top - headH) * 0.64));
    const stage = { x: (W - side) / 2, y: top + headH + Math.round(H * 0.012), w: side, h: side };
    const capTop = stage.y + side + Math.round(H * 0.018);
    return {
      portrait,
      W,
      H,
      k: (W - 2 * m) / 960,
      head: { x: m, y: top, w: W - 2 * m, h: headH },
      stage,
      cap: { x: m, y: capTop, w: W - 2 * m, h: bottom - Math.round(H * 0.03) - capTop },
      dots: { x: W / 2, y: bottom - Math.round(H * 0.012) },
    };
  }
  const m = Math.round(H * 0.075);
  const side = H - 2 * m - Math.round(H * 0.097);
  const top = m + Math.round(H * 0.097);
  const capX = m + side + Math.round(H * 0.097);
  return {
    portrait,
    W,
    H,
    k: (W - capX - m) / 720,
    head: { x: m, y: m, w: W - 2 * m, h: Math.round(H * 0.007) },
    stage: { x: m, y: top, w: side, h: side },
    cap: { x: capX, y: top, w: W - capX - m, h: H - m - top },
    dots: { x: (capX + W - m) / 2, y: H - m - Math.round(H * 0.08) },
  };
}

/* ---------- icons: hand-drawn monoline glyphs in a 100×100 box ---------- */
function person(c, x, y, r) {
  c.beginPath();
  c.arc(x, y - r * 1.35, r * 0.62, 0, TAU);
  c.stroke();
  c.beginPath();
  c.arc(x, y + r * 1.75, r * 1.2, Math.PI * 1.18, Math.PI * 1.82);
  c.stroke();
}

const ICONS = {
  team(c) {
    person(c, 0, -16, 12);
    person(c, -26, 6, 10);
    person(c, 26, 6, 10);
  },
  target(c) {
    c.beginPath();
    c.arc(0, 0, 38, 0, TAU);
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 22, 0, TAU);
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 6, 0, TAU);
    c.fill();
  },
  clock(c, t) {
    c.beginPath();
    c.arc(0, 7, 33, 0, TAU);
    c.stroke();
    c.beginPath();
    c.moveTo(-9, -34);
    c.lineTo(9, -34);
    c.moveTo(0, -28);
    c.lineTo(0, -40);
    c.stroke();
    const a = -Math.PI / 2 + Math.sin(t * 3.4) * 1.2;
    c.beginPath();
    c.moveTo(0, 7);
    c.lineTo(Math.cos(a) * 23, 7 + Math.sin(a) * 23);
    c.stroke();
  },
  doc(c) {
    c.beginPath();
    c.moveTo(-24, -40);
    c.lineTo(12, -40);
    c.lineTo(32, -20);
    c.lineTo(32, 40);
    c.lineTo(-24, 40);
    c.closePath();
    c.stroke();
    c.beginPath();
    c.moveTo(12, -40);
    c.lineTo(12, -20);
    c.lineTo(32, -20);
    c.stroke();
    c.beginPath();
    c.moveTo(-12, -2);
    c.lineTo(20, -2);
    c.moveTo(-12, 14);
    c.lineTo(20, 14);
    c.moveTo(-12, 30);
    c.lineTo(6, 30);
    c.stroke();
  },
  shield(c) {
    c.beginPath();
    c.moveTo(0, -43);
    c.lineTo(34, -29);
    c.lineTo(34, 3);
    c.quadraticCurveTo(34, 31, 0, 45);
    c.quadraticCurveTo(-34, 31, -34, 3);
    c.lineTo(-34, -29);
    c.closePath();
    c.stroke();
    c.beginPath();
    c.moveTo(-13, 1);
    c.lineTo(-4, 11);
    c.lineTo(15, -12);
    c.stroke();
  },
  lock(c) {
    c.beginPath();
    c.arc(0, -13, 15, Math.PI, 0);
    c.lineTo(15, 1);
    c.moveTo(-15, 1);
    c.lineTo(-15, -13);
    c.stroke();
    rr(c, -24, 1, 48, 39, 9);
    c.stroke();
    c.beginPath();
    c.arc(0, 19, 5.5, 0, TAU);
    c.fill();
  },
  mic(c) {
    rr(c, -12, -43, 24, 42, 12);
    c.stroke();
    c.beginPath();
    c.arc(0, -7, 22, 0, Math.PI);
    c.stroke();
    c.beginPath();
    c.moveTo(0, 15);
    c.lineTo(0, 33);
    c.moveTo(-14, 33);
    c.lineTo(14, 33);
    c.stroke();
  },
  passport(c) {
    rr(c, -30, -40, 60, 80, 9);
    c.stroke();
    c.beginPath();
    c.arc(0, -9, 16, 0, TAU);
    c.stroke();
    c.beginPath();
    c.moveTo(-16, -9);
    c.lineTo(16, -9);
    c.moveTo(0, -25);
    c.quadraticCurveTo(10, -9, 0, 7);
    c.quadraticCurveTo(-10, -9, 0, -25);
    c.stroke();
    c.beginPath();
    c.moveTo(-15, 24);
    c.lineTo(15, 24);
    c.stroke();
  },
  trace(c, t, color) {
    c.beginPath();
    c.moveTo(-38, 24);
    c.lineTo(-12, -20);
    c.lineTo(14, 10);
    c.lineTo(38, -26);
    c.stroke();
    for (const [x, y] of [[-38, 24], [-12, -20], [14, 10], [38, -26]]) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, 8, 0, TAU);
      c.fill();
      c.fillStyle = C.bg;
      c.beginPath();
      c.arc(x, y, 3.4, 0, TAU);
      c.fill();
    }
  },
  compass(c, t, color, o) {
    c.beginPath();
    c.arc(0, 0, 39, 0, TAU);
    c.stroke();
    for (let i = 0; i < 4; i++) {
      const b = i * (Math.PI / 2);
      c.beginPath();
      c.moveTo(Math.cos(b) * 32, Math.sin(b) * 32);
      c.lineTo(Math.cos(b) * 38, Math.sin(b) * 38);
      c.stroke();
    }
    c.save();
    c.rotate(o.angle ?? Math.sin(t * 1.4) * 1.1);
    c.beginPath();
    c.moveTo(0, -27);
    c.lineTo(9, 0);
    c.lineTo(0, 27);
    c.lineTo(-9, 0);
    c.closePath();
    c.fill();
    c.restore();
    c.fillStyle = C.bg;
    c.beginPath();
    c.arc(0, 0, 4.5, 0, TAU);
    c.fill();
    c.fillStyle = color;
  },
  list(c) {
    c.beginPath();
    c.moveTo(-38, -24);
    c.lineTo(-8, -24);
    c.moveTo(-38, 0);
    c.lineTo(-8, 0);
    c.moveTo(-38, 24);
    c.lineTo(-8, 24);
    c.stroke();
    for (const y of [-24, 0, 24]) {
      c.beginPath();
      c.moveTo(10, y - 1);
      c.lineTo(18, y + 7);
      c.lineTo(34, y - 9);
      c.stroke();
    }
  },
  lanes(c, t) {
    for (const y of [-25, 0, 25]) {
      c.beginPath();
      c.moveTo(-38, y);
      c.lineTo(38, y);
      c.stroke();
    }
    const x = -30 + ((t * 70) % 60);
    c.beginPath();
    c.arc(x, 0, 8, 0, TAU);
    c.fill();
  },
  path(c, t) {
    c.setLineDash([1, 12]);
    c.beginPath();
    c.moveTo(-36, 30);
    c.quadraticCurveTo(-12, -40, 36, -24);
    c.stroke();
    c.setLineDash([]);
    const k = (t * 0.5) % 1;
    const px = (1 - k) * (1 - k) * -36 + 2 * (1 - k) * k * -12 + k * k * 36;
    const py = (1 - k) * (1 - k) * 30 + 2 * (1 - k) * k * -40 + k * k * -24;
    c.beginPath();
    c.arc(px, py, 8, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(36, -24);
    c.lineTo(36, -44);
    c.stroke();
    c.beginPath();
    c.moveTo(36, -44);
    c.lineTo(50, -38);
    c.lineTo(36, -32);
    c.closePath();
    c.fill();
  },
  timeline(c, t, color, o) {
    c.beginPath();
    c.moveTo(-40, 0);
    c.lineTo(40, 0);
    c.stroke();
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(-28 + i * 28, 0, 8, 0, TAU);
      if (i <= (o.step ?? 2)) c.fill();
      else c.stroke();
    }
  },
  people(c) {
    person(c, -21, 5, 12);
    person(c, 21, 5, 12);
    c.beginPath();
    c.moveTo(-8, 18);
    c.quadraticCurveTo(0, 30, 8, 18);
    c.stroke();
  },
  key(c) {
    c.beginPath();
    c.arc(-18, 0, 15, 0, TAU);
    c.stroke();
    c.beginPath();
    c.moveTo(-3, 0);
    c.lineTo(38, 0);
    c.moveTo(24, 0);
    c.lineTo(24, 14);
    c.moveTo(36, 0);
    c.lineTo(36, 10);
    c.stroke();
  },
  toggle(c, t, color, o) {
    rr(c, -40, -19, 80, 38, 19);
    c.stroke();
    c.beginPath();
    c.arc(-21 + 42 * (o.on ?? 1), 0, 10, 0, TAU);
    c.fill();
  },
  offline(c) {
    c.beginPath();
    c.arc(-16, 8, 16, Math.PI * 0.5, Math.PI * 1.5);
    c.arc(0, -8, 17, Math.PI * 0.85, Math.PI * 1.9);
    c.arc(22, 8, 14, Math.PI * 1.25, Math.PI * 0.5);
    c.closePath();
    c.stroke();
    c.beginPath();
    c.moveTo(-30, -32);
    c.lineTo(32, 34);
    c.stroke();
  },
  linkedin(c, t, color) {
    rr(c, -36, -36, 72, 72, 14);
    c.stroke();
    c.fillStyle = color;
    c.font = "800 46px " + F.body;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("in", 0, 4);
  },
  chat(c) {
    rr(c, -37, -32, 74, 52, 16);
    c.stroke();
    c.beginPath();
    c.moveTo(-14, 20);
    c.lineTo(-4, 36);
    c.lineTo(6, 20);
    c.stroke();
    for (const x of [-16, 0, 16]) {
      c.beginPath();
      c.arc(x, -6, 4.5, 0, TAU);
      c.fill();
    }
  },
  brief(c) {
    rr(c, -33, -14, 66, 46, 9);
    c.stroke();
    rr(c, -12, -26, 24, 12, 4);
    c.stroke();
    c.beginPath();
    c.moveTo(-33, 6);
    c.lineTo(33, 6);
    c.stroke();
  },
  skills(c) {
    for (let i = 0; i < 3; i++) {
      rr(c, -34 + i * 6, -30 + i * 24, 60 - i * 12, 15, 7.5);
      c.stroke();
    }
  },
  arrow(c) {
    c.beginPath();
    c.moveTo(-32, 0);
    c.lineTo(30, 0);
    c.moveTo(14, -16);
    c.lineTo(30, 0);
    c.lineTo(14, 16);
    c.stroke();
  },
};

function icon(ctx, name, size, color, t = 0, o = {}) {
  const fn = ICONS[name];
  if (!fn) return;
  ctx.save();
  ctx.scale(size / 100, size / 100);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = o.lw ?? 7; /* o.lw: thinner stroke for very large glyphs */
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  fn(ctx, t, color, o);
  ctx.restore();
}

function iconAt(ctx, name, x, y, size, color, t = 0, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  icon(ctx, name, size, color, t, o);
  ctx.restore();
}

/* ---------- the hero: a respectful, civilian figure ----------
   Flat vector, civilian clothes, no uniform, no insignia, no rank. Height h
   with the feet at (x, y); `pose` drives the arms. */
const POSE = {
  idle: { l: -0.18, r: 0.15 },
  walk: { l: -0.08, r: 0.08 },
  point: { l: -0.3, r: 2.25 },
  present: { l: 0.5, r: 0.95 },
  cheer: { l: -2.7, r: 2.7 },
  talk: { l: -0.12, r: 0.8 },
};
function hero(ctx, x, y, h, t, o = {}) {
  const a = o.alpha ?? 1;
  if (a <= 0.004) return;
  const u = h / 100;
  const pose = POSE[o.pose] || POSE.idle;
  const walking = o.pose === "walk";
  const sw = walking ? Math.sin(t * 7.5) : 0;
  const bob = walking ? -Math.abs(Math.sin(t * 7.5)) * 1.4 * u : Math.sin(t * 2.4) * 0.5 * u;
  const gest = o.pose === "talk" ? Math.sin(t * 5.2) * 0.22 : 0;
  const skin = "#c48a63";
  const hair = "#141a2b";
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(x, y + bob);
  if (o.flip) ctx.scale(-1, 1);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  /* legs + shoes */
  ctx.strokeStyle = "#24345e";
  ctx.lineWidth = 10 * u;
  ctx.fillStyle = C.text;
  for (const side of [-1, 1]) {
    const ang = side * 0.4 * sw;
    const ax = side * 8 * u + Math.sin(ang) * 32 * u;
    const ay = -37 * u + Math.cos(ang) * 32 * u;
    ctx.beginPath();
    ctx.moveTo(side * 8 * u, -37 * u);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    rr(ctx, ax - 4 * u, ay - 2.5 * u, 15 * u, 5.5 * u, 2.75 * u);
    ctx.fill();
  }
  const arm = (sx, ang) => {
    const x0 = sx * u;
    const y0 = -67 * u;
    const x1 = x0 + Math.sin(ang) * 33 * u;
    const y1 = y0 + Math.cos(ang) * 33 * u;
    ctx.strokeStyle = C.amber;
    ctx.lineWidth = 8.5 * u;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(x1, y1, 4.6 * u, 0, TAU);
    ctx.fill();
  };
  arm(-16, pose.l - 0.5 * sw); /* far arm, behind the torso */
  /* torso: amber jacket over a light shirt */
  ctx.fillStyle = C.amber;
  rr(ctx, -19 * u, -74 * u, 38 * u, 40 * u, 11 * u);
  ctx.fill();
  ctx.fillStyle = "#f4f7ff";
  ctx.beginPath();
  ctx.moveTo(-6.5 * u, -74 * u);
  ctx.lineTo(6.5 * u, -74 * u);
  ctx.lineTo(0, -61 * u);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#c97f0c";
  ctx.lineWidth = 1.5 * u;
  ctx.beginPath();
  ctx.moveTo(-6.5 * u, -74 * u);
  ctx.lineTo(0, -61 * u);
  ctx.lineTo(6.5 * u, -74 * u);
  ctx.stroke();
  /* neck, head, hair, a light friendly face */
  ctx.fillStyle = skin;
  rr(ctx, -4.5 * u, -80 * u, 9 * u, 8 * u, 2 * u);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -89 * u, 11 * u, 0, TAU);
  ctx.fill();
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(0, -90 * u, 11.6 * u, Math.PI * 1.03, Math.PI * 1.97);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(3.6 * u, -88.8 * u, 1.25 * u, 0, TAU);
  ctx.arc(8.2 * u, -88.8 * u, 1.25 * u, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = hair;
  ctx.lineWidth = 1.1 * u;
  ctx.beginPath();
  ctx.arc(5.9 * u, -86.2 * u, 3 * u, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();
  arm(16, pose.r + 0.5 * sw + gest); /* near arm, in front */
  ctx.restore();
}

/* ---------- brand pieces ---------- */
function spark(ctx, x, y, R, color, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + R, y);
  ctx.lineTo(x + R * 0.18, y + R * 0.18);
  ctx.lineTo(x, y + R);
  ctx.lineTo(x - R * 0.18, y + R * 0.18);
  ctx.lineTo(x - R, y);
  ctx.lineTo(x - R * 0.18, y - R * 0.18);
  ctx.lineTo(x, y - R);
  ctx.lineTo(x + R * 0.18, y - R * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/* thin rays breathing with the beat — motion, never a flash */
function rays(ctx, x, y, r, t, a, color = C.amber) {
  if (a <= 0.004) return;
  ctx.save();
  const a0 = ctx.globalAlpha;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineWidth = 2.6;
  const p = beatPulse(t, 5);
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * TAU + t * 0.12;
    const r1 = r * 1.14;
    const r2 = r * (1.2 + 0.12 * p);
    ctx.globalAlpha = a0 * a * (0.2 + 0.3 * p);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * r1, y + Math.sin(ang) * r1);
    ctx.lineTo(x + Math.cos(ang) * r2, y + Math.sin(ang) * r2);
    ctx.stroke();
  }
  ctx.restore();
}

/* the project mark: the brand "2" inside a mission ring, with a trajectory
   lifting to the upper right — the second mission. */
function emblem(ctx, x, y, r, t, o = {}) {
  const a0base = ctx.globalAlpha;
  ctx.save();
  ctx.translate(x, y);
  glow(ctx, C.amber, 0, 0, r * 1.9, 0.2 + 0.1 * (o.pulse ? beatPulse(t) : 0));
  const g = ctx.createRadialGradient(0, -r * 0.4, r * 0.1, 0, 0, r);
  g.addColorStop(0, "#1b2b4d");
  g.addColorStop(1, "#0c1527");
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.035);
  ctx.strokeStyle = C.amber;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.stroke();
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(3, r * 0.06);
  ctx.strokeStyle = C.amber2;
  ctx.beginPath();
  ctx.arc(0, 0, r, t * 1.1, t * 1.1 + 0.9);
  ctx.stroke();
  ctx.globalAlpha = a0base * 0.9;
  ctx.strokeStyle = C.blue;
  ctx.beginPath();
  ctx.arc(0, 0, r, t * 1.1 + Math.PI, t * 1.1 + Math.PI + 0.6);
  ctx.stroke();
  ctx.globalAlpha = a0base;
  txt(ctx, "2", 0, r * 0.02, { fam: "display", size: r * 1.42, weight: 400, color: C.text, align: "center", mid: true });
  for (let i = 0; i < 4; i++) {
    const th = ((104 - 25 * i) * Math.PI) / 180;
    const rr2 = r * 1.3;
    ctx.globalAlpha = a0base * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.9)));
    ctx.fillStyle = C.amber2;
    ctx.beginPath();
    ctx.arc(Math.cos(th) * rr2, Math.sin(th) * rr2, r * (0.035 + 0.012 * i), 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = a0base;
  const th = (6 * Math.PI) / 180;
  spark(ctx, Math.cos(th) * r * 1.46, Math.sin(th) * r * 1.46, r * 0.11, C.text, 0.75 + 0.25 * Math.sin(t * 3));
  ctx.restore();
}

/* creator credit: label, name in the display face, rule underneath */
function nameplate(ctx, cx, cy, t, o = {}) {
  const p = o.p ?? 1;
  const a = o.alpha ?? 1;
  if (p <= 0 || a <= 0.004) return;
  const size = o.size ?? 100;
  ctx.save();
  ctx.globalAlpha *= a;
  txt(ctx, o.label ?? "BUILT BY", cx, cy - size * 0.62 - (1 - easeOut(rise(p, 0, 0.5))) * 16, {
    size: 30,
    weight: 700,
    color: C.amber,
    align: "center",
    track: 6,
    alpha: rise(p, 0, 0.5),
  });
  txt(ctx, ANTHEM.creator, cx, cy + (1 - easeOut(rise(p, 0.1, 0.6))) * 26, {
    fam: "display",
    size,
    weight: 400,
    align: "center",
    mid: true,
    track: 1.5,
    alpha: rise(p, 0.1, 0.6),
  });
  const rw = (size * 4.3) * easeOut(rise(p, 0.25, 0.6));
  if (rw > 1) {
    ctx.fillStyle = C.amber;
    rr(ctx, cx - rw / 2, cy + size * 0.66, rw, 4, 2);
    ctx.fill();
  }
  ctx.restore();
}

function chip(ctx, cx, cy, s, color, o = {}) {
  const a = o.alpha ?? 1;
  if (a <= 0.004) return;
  const size = o.size ?? 29;
  const w = measure(ctx, s, { size, weight: 700, track: 3 }) + 56;
  const h = size + 26;
  box(ctx, cx - w / 2, cy - h / 2, w, h, h / 2, { fill: rgba(color, 0.12), border: color, lw: 2, alpha: a });
  txt(ctx, s, cx, cy, { size, weight: 700, color, align: "center", mid: true, track: 3, alpha: a });
}

function tile(ctx, cx, cy, s, o) {
  const p = o.p;
  if (p <= 0) return;
  const k = 0.6 + 0.4 * pop01(p);
  ctx.save();
  ctx.globalAlpha *= (o.alpha ?? 1) * clamp(p * 2);
  ctx.translate(cx, cy);
  ctx.scale(k, k);
  rr(ctx, -s / 2, -s / 2, s, s, s * 0.2);
  ctx.fillStyle = "rgba(16,26,46,0.94)";
  ctx.fill();
  ctx.strokeStyle = o.active ? C.amber : "rgba(232,238,252,0.14)";
  ctx.lineWidth = o.active ? 3.5 : 2;
  ctx.stroke();
  if (o.active) {
    ctx.fillStyle = rgba(C.amber, 0.16);
    rr(ctx, -s / 2 + 5, -s / 2 + 5, s - 10, s * 0.42, s * 0.16);
    ctx.fill();
  }
  o.icon(ctx, s * 0.46, o.active ? C.amber2 : C.text);
  ctx.restore();
}

function bubble(ctx, x, y, w, h, s, mine, a) {
  if (a <= 0.004) return;
  const size = fitSize(ctx, s, { size: 30, weight: 600 }, w - 56, 18);
  box(ctx, x, y, w, h, 30, { fill: mine ? C.amber : "rgba(16,26,46,0.96)", border: mine ? null : "rgba(232,238,252,0.2)", lw: 2, alpha: a });
  txt(ctx, s, x + w / 2, y + h / 2, { size, weight: 600, color: mine ? C.ink : C.text, align: "center", mid: true, alpha: a });
}

function cardRow(ctx, t, ltp, items, y, h, a) {
  items.forEach(([ic, label, o], i) => {
    const p = rise(ltp, i * 0.42, 0.38);
    if (p <= 0) return;
    const x = 90 + i * 285;
    const w = 250;
    ctx.save();
    ctx.globalAlpha *= a * p;
    ctx.translate(0, (1 - pop01(p)) * 36);
    box(ctx, x, y, w, h, 24, { border: "rgba(232,238,252,0.16)" });
    iconAt(ctx, ic, x + w / 2, y + h * 0.37, 92, C.amber2, t, o || {});
    txt(ctx, label, x + w / 2, y + h * 0.8, { size: 28, weight: 800, align: "center" });
    ctx.restore();
  });
}

/* ---------- background ---------- */
let DOT_TILE = null;
function background(ctx, t, W, H, sec) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  const R = Math.max(W, H) * 0.9;
  const p = beatPulse(t, 4);
  const acc = SECTION_ACCENT[sec.name] || C.amber;
  glow(ctx, acc, W * (0.5 + 0.08 * Math.sin(t * 0.21)), H * (0.36 + 0.04 * Math.cos(t * 0.17)), R, 0.2 + 0.05 * p);
  glow(ctx, C.blue, W * (0.12 + 0.05 * Math.cos(t * 0.13)), H * (0.78 + 0.03 * Math.sin(t * 0.19)), R * 0.8, 0.16);
  glow(ctx, C.pink, W * (0.9 - 0.05 * Math.sin(t * 0.15)), H * 0.62, R * 0.6, 0.08);
  /* fine dot grid drifting upward, like the app's grain */
  if (typeof document !== "undefined") {
    if (!DOT_TILE) {
      DOT_TILE = document.createElement("canvas");
      DOT_TILE.width = DOT_TILE.height = 56;
      const g = DOT_TILE.getContext("2d");
      g.fillStyle = "rgba(232,238,252,0.06)";
      g.beginPath();
      g.arc(28, 28, 1.3, 0, TAU);
      g.fill();
    }
    ctx.save();
    ctx.fillStyle = ctx.createPattern(DOT_TILE, "repeat");
    ctx.translate(0, -((t * 10) % 56));
    ctx.fillRect(0, -56, W, H + 112);
    ctx.restore();
  }
  const v = ctx.createRadialGradient(W / 2, H / 2, R * 0.35, W / 2, H / 2, R);
  v.addColorStop(0, "rgba(4,7,14,0)");
  v.addColorStop(1, "rgba(4,7,14,0.55)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

/* ---------- scene: hook — emblem, chant, creator tag ---------- */
function sceneHook(ctx, t, lt, S) {
  const line = S.line;
  const punch = line && isChant(line) ? 0.06 * beatPulse(t - line.start, 9) : 0;
  rays(ctx, 500, 395, 235, t, easeOut(rise(lt, 0.1, 0.5)));
  emblem(ctx, 500, 395, 202 * lerp(0.62, 1, pop(lt, 0, 0.5)) * (1 + punch + 0.025 * beatPulse(t)), t, { pulse: true });
  /* the spoken tag lands on a credit card, so the name is read as well as heard */
  nameplate(ctx, 500, 858, t, { p: rise(t, 2.0, 0.45), label: "CREATED BY" });
}

/* ---------- scene: service — lived experience → "can't tell" ---------- */
function sceneService(ctx, t, lt, S) {
  const v2 = lt >= 1.935;
  const p2 = rise(lt, 1.935, 0.45);
  /* ground line: the journey starts here */
  const g = ctx.createLinearGradient(60, 0, 940, 0);
  g.addColorStop(0, rgba(C.amber, 0));
  g.addColorStop(0.5, rgba(C.amber, 0.7));
  g.addColorStop(1, rgba(C.amber, 0));
  ctx.fillStyle = g;
  rr(ctx, 60, 846, 880 * easeOut(rise(lt, 0, 0.6)), 4, 2);
  ctx.fill();
  /* the hero walks in, then waits — palms up once the résumé makes no sense */
  hero(ctx, lerp(-40, 250, easeOut(rise(lt, 0.05, 1.25))), 850, 400, t, { pose: lt < 1.4 ? "walk" : v2 ? "present" : "idle" });
  const SKILLS = [
    ["team", "Led"],
    ["target", "Trained"],
    ["clock", "Kept the pace"],
  ];
  SKILLS.forEach(([ic, label], i) => {
    const t0 = 0.02 + i * 0.62;
    const p = rise(lt, t0, 0.42);
    if (p <= 0) return;
    const cx = 230 + i * 270;
    tile(ctx, cx, 300, 168, { p, active: !v2 && lt < t0 + 0.62, alpha: v2 ? 0.42 : 1, icon: (c, s, col) => icon(c, ic, s, col, t) });
    txt(ctx, label, cx, 420, { size: 29, weight: 600, color: v2 ? C.muted : C.text, align: "center", track: 3, alpha: p * (v2 ? 0.7 : 1) });
  });
  if (p2 > 0) {
    const a0 = ctx.globalAlpha;
    ctx.save();
    ctx.globalAlpha *= p2;
    ctx.translate(0, (1 - easeOut(p2)) * 40);
    const x = 560;
    const y = 480;
    const w = 360;
    const h = 350;
    glow(ctx, C.blue, x + w / 2, y + h / 2, 330, 0.2);
    box(ctx, x, y, w, h, 22, { fill: "rgba(16,26,46,0.96)", border: "rgba(232,238,252,0.16)" });
    ctx.fillStyle = rgba(C.amber, 0.9);
    ctx.beginPath();
    ctx.arc(x + 62, y + 70, 30, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(232,238,252,0.55)";
    rr(ctx, x + 108, y + 56, 150, 14, 7);
    ctx.fill();
    ctx.fillStyle = "rgba(232,238,252,0.25)";
    rr(ctx, x + 108, y + 80, 100, 10, 5);
    ctx.fill();
    /* plain bars break into unreadable fragments — abstract, never real data */
    [250, 200, 262, 170].forEach((lw, i) => {
      const ly = y + 142 + i * 46;
      const m = rise(lt, 2.4 + i * 0.13, 0.4);
      if (m < 1) {
        ctx.globalAlpha = a0 * p2 * (1 - m);
        ctx.fillStyle = "rgba(232,238,252,0.3)";
        rr(ctx, x + 50, ly, lw, 12, 6);
        ctx.fill();
      }
      if (m > 0) {
        ctx.globalAlpha = a0 * p2 * m;
        ctx.fillStyle = "rgba(232,238,252,0.34)";
        let fx = x + 50;
        for (let j = 0; j < 4; j++) {
          const fw = 16 + 30 * rnd(i * 9 + j);
          rr(ctx, fx, ly, fw, 12, 6);
          ctx.fill();
          fx += fw + 12 + 16 * rnd(i * 9 + j + 40);
        }
      }
    });
    ctx.globalAlpha = a0 * p2;
    txt(ctx, "?", x + 296, y + 78 + Math.sin(t * 3) * 6, { fam: "display", size: 120, weight: 400, color: C.amber, align: "center", mid: true });
    ctx.restore();
  }
}

/* ---------- scene: Privacy Guard — screen, redact, stay on-device ---------- */
function sceneGuard(ctx, t, lt, S) {
  const pb = rise(lt, 3.871, 0.4);
  const aA = 1 - smooth(pb);
  const aB = smooth(pb);
  if (aA > 0) {
    ctx.save();
    ctx.globalAlpha *= aA;
    ctx.translate(-70 * easeIn(pb), 0);
    glow(ctx, C.green, 500, 470, 470, 0.24);
    iconAt(ctx, "shield", 500, 470, 720, rgba(C.green, 0.8), t, { lw: 2.4 });
    const dx = 335;
    const dy = 255;
    const dw = 330;
    const dh = 400;
    box(ctx, dx, dy, dw, dh, 16, { fill: "rgba(12,19,34,0.96)", border: "rgba(232,238,252,0.16)" });
    ctx.fillStyle = rgba(C.green, 0.9);
    rr(ctx, dx + 32, dy + 34, 96, 12, 6);
    ctx.fill();
    const flagged = [1, 3, 5];
    for (let i = 0; i < 6; i++) {
      const ly = dy + 76 + i * 50;
      const lw = 210 + 60 * rnd(i + 3);
      const f = flagged.indexOf(i);
      ctx.fillStyle = f >= 0 ? "rgba(232,238,252,0.42)" : "rgba(232,238,252,0.26)";
      rr(ctx, dx + 32, ly, lw, 13, 6.5);
      ctx.fill();
      if (f >= 0) {
        /* a redaction block stamps over the span, one per beat */
        const stamp = pop(lt, 1.935 + f * 0.484, 0.22);
        if (stamp > 0) {
          ctx.save();
          ctx.translate(dx + 32 + lw / 2, ly + 6.5);
          ctx.scale(lerp(1.6, 1, stamp), lerp(1.6, 1, stamp));
          box(ctx, -lw / 2 - 10, -17, lw + 20, 47, 7, { fill: C.ink, border: C.amber, lw: 3 });
          ctx.restore();
        }
      }
    }
    /* scan sweep while the story is being screened */
    if (lt < 2.3) {
      const sa = lt < 1.935 ? 1 : 1 - (lt - 1.935) / 0.365;
      const sy = dy + ((lt * 1.05) % 1) * dh;
      const sg = ctx.createLinearGradient(0, sy - 46, 0, sy);
      sg.addColorStop(0, rgba(C.amber, 0));
      sg.addColorStop(1, rgba(C.amber, 0.26 * sa));
      ctx.fillStyle = sg;
      ctx.fillRect(dx - 12, sy - 46, dw + 24, 46);
      ctx.fillStyle = rgba(C.amber2, sa);
      rr(ctx, dx - 12, sy - 1.5, dw + 24, 3, 1.5);
      ctx.fill();
    }
    chip(ctx, 500, 880, "PRIVACY GUARD", C.green, { size: 32 });
    ctx.restore();
  }
  if (aB > 0) {
    ctx.save();
    ctx.globalAlpha *= aB;
    ctx.translate(70 * (1 - easeOut(pb)), 0);
    const px = 360;
    const py = 150;
    const pw = 280;
    const ph = 620;
    glow(ctx, C.green, 500, 440, 430, 0.22);
    box(ctx, px, py, pw, ph, 44, { fill: "rgba(12,19,34,0.98)", border: "rgba(232,238,252,0.3)", lw: 3.5 });
    ctx.fillStyle = "rgba(232,238,252,0.25)";
    rr(ctx, 465, py + 20, 70, 9, 4.5);
    ctx.fill();
    /* the screened story, now on the phone: spans stay as amber blocks */
    box(ctx, px + 44, py + 64, 192, 230, 14, { border: "rgba(232,238,252,0.14)" });
    for (let i = 0; i < 6; i++) {
      const hit = i % 2 === 1;
      ctx.fillStyle = hit ? rgba(C.amber, 0.85) : "rgba(232,238,252,0.22)";
      rr(ctx, px + 64, py + 88 + i * 34, hit ? 152 : 90 + (i % 3) * 26, 13, 6.5);
      ctx.fill();
    }
    iconAt(ctx, "lock", 500, 548, 140, C.green, t);
    /* a green check lands beside the lock: screened, safe to translate */
    const ck = rise(lt, 4.5, 0.35);
    if (ck > 0) {
      ctx.save();
      ctx.translate(582, 428);
      ctx.scale(pop01(ck), pop01(ck));
      ctx.fillStyle = C.green;
      ctx.beginPath();
      ctx.arc(0, 0, 40, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(-5, 12);
      ctx.lineTo(17, -13);
      ctx.stroke();
      ctx.restore();
    }
    chip(ctx, 500, 866, "ON-DEVICE", C.green, { size: 32 });
    ctx.restore();
  }
}

/* ---------- scene: voice — JARVIS listens in three languages ---------- */
function sceneVoice(ctx, t, lt, S) {
  const line = S.line;
  const id = line ? line.id : "";
  const a0 = ctx.globalAlpha;
  hero(ctx, 250, 850, 400, t, { pose: "talk" });
  const bx = 440;
  const by = 210;
  const bw = 470;
  const bh = 230;
  const p = rise(lt, 0, 0.4);
  ctx.save();
  ctx.globalAlpha *= p;
  box(ctx, bx, by, bw, bh, 34, { fill: "rgba(16,26,46,0.96)", border: rgba(C.blue, 0.7), lw: 2.5 });
  ctx.beginPath();
  ctx.moveTo(bx + 36, by + bh);
  ctx.lineTo(bx + 4, by + bh + 52);
  ctx.lineTo(bx + 92, by + bh);
  ctx.fillStyle = "rgba(16,26,46,0.96)";
  ctx.fill();
  ctx.strokeStyle = rgba(C.blue, 0.7);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (id === "p2") {
    /* "just say the word" — the mic, with rings that swell and fade */
    iconAt(ctx, "mic", bx + bw / 2, by + bh / 2, 120, C.amber2, t);
    for (let k = 0; k < 2; k++) {
      const ph = (t * 0.9 + k * 0.5) % 1;
      ctx.strokeStyle = rgba(C.blue, (1 - ph) * 0.5);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx + bw / 2, by + bh / 2, 62 + ph * 70, 0, TAU);
      ctx.stroke();
    }
  } else {
    /* voice wave */
    for (let i = 0; i < 20; i++) {
      const hgt = (16 + 70 * Math.abs(Math.sin(t * 7.3 + i * 0.9) * Math.sin(t * 3.1 + i * 0.37))) * (line && !line.spoken ? 1 : 0.55);
      ctx.fillStyle = i % 3 === 1 ? C.amber : C.blue;
      rr(ctx, bx + 58 + i * 18.7, by + bh / 2 - hgt, 9, hgt * 2, 4.5);
      ctx.fill();
    }
  }
  ctx.restore();
  /* language chips light up in turn */
  const langs = [
    ["English", "en"],
    ["हिंदी", "hi"],
    ["मराठी", "mr"],
  ];
  let active = -1;
  if (id === "p1") active = Math.min(2, Math.floor(lt / 0.64));
  else if (id === "hi") active = 1;
  else if (id === "mr") active = 2;
  else active = 3;
  let rx = 910;
  const widths = langs.map(([s]) => measure(ctx, s, { size: 32, weight: 700 }) + 60);
  const total = widths.reduce((s, w) => s + w, 0) + 18 * 2;
  let lx = 910 - total;
  langs.forEach(([s], i) => {
    const on = active === i || active === 3;
    const col = on ? (active === 3 ? C.text : C.amber) : C.muted;
    box(ctx, lx, 520, widths[i], 68, 34, { fill: on ? (active === 3 ? "rgba(232,238,252,0.1)" : rgba(C.amber, 0.18)) : "rgba(16,26,46,0.9)", border: on ? col : "rgba(232,238,252,0.14)", lw: 2, alpha: p });
    txt(ctx, s, lx + widths[i] / 2, 554, { size: 32, weight: 700, color: on ? col : C.muted, align: "center", mid: true, fam: i ? "dev" : "body", alpha: p });
    lx += widths[i] + 18;
  });
  /* the native line, big, with its English meaning right underneath */
  if (id === "hi" || id === "mr") {
    const q = rise(t, line.start, 0.25);
    const gloss = id === "hi" ? ["मैं सुन रही हूँ", "I'm listening — Hindi"] : ["मी ऐकत आहे", "I'm listening — Marathi"];
    ctx.save();
    ctx.globalAlpha = a0 * q;
    txt(ctx, gloss[0], 676, 704, { fam: "dev", size: 66, weight: 600, align: "center", mid: true });
    txt(ctx, gloss[1], 676, 770, { size: 33, weight: 600, color: C.amber2, align: "center", mid: true, track: 1 });
    ctx.restore();
  }
}

/* ---------- scene: chorus — chant, transformation, credit ---------- */
function transformStrip(ctx, t, lt, a) {
  ctx.save();
  ctx.globalAlpha *= a;
  const STEPS = [
    ["doc", "Story"],
    ["skills", "Skills"],
    ["list", "Resume"],
    ["brief", "Roles"],
  ];
  STEPS.forEach(([ic, label], i) => {
    const p = rise(lt, 1.95 + i * 0.42, 0.36);
    if (p <= 0) return;
    const x = 56 + i * 236;
    const y = 640 + (1 - easeOut(p)) * 30;
    ctx.save();
    ctx.globalAlpha *= p;
    box(ctx, x, y, 180, 190, 22, { border: i === 3 ? C.amber : "rgba(232,238,252,0.16)", lw: i === 3 ? 3 : 2 });
    iconAt(ctx, ic, x + 90, y + 76, 84, i === 3 ? C.amber2 : C.text, t);
    txt(ctx, label, x + 90, y + 160, { size: 27, weight: 700, align: "center", track: 2 });
    ctx.restore();
    const q = i < 3 ? rise(lt, 2.25 + i * 0.42, 0.3) : 0;
    if (q > 0) {
      ctx.save();
      ctx.globalAlpha *= q;
      iconAt(ctx, "arrow", x + 208, y + 95, 44, C.amber, t);
      ctx.restore();
    }
  });
  ctx.restore();
}

function sceneChorus(ctx, t, lt, S) {
  /* slow rising sparks — a celebration, never a strobe */
  for (let i = 0; i < 26; i++) {
    const ph = (t * (0.09 + 0.07 * rnd(i + 50)) + rnd(i + 9)) % 1;
    const x = 70 + 860 * rnd(i) + Math.sin(t * 1.4 + i) * 24;
    const y = 930 - ph * 860;
    ctx.save();
    ctx.globalAlpha *= Math.sin(ph * Math.PI) * 0.75;
    ctx.fillStyle = [C.amber, C.pink, C.blue, C.text][i % 4];
    ctx.beginPath();
    ctx.arc(x, y, 3 + 6 * rnd(i + 3), 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  emblem(ctx, 500, 292, 150, t, { pulse: true });
  const strip = smooth((lt - 1.9) / 0.3) * (1 - smooth((lt - 3.72) / 0.22));
  const name = smooth(rise(lt, 5.806, 0.4));
  const bars = (1 - strip) * (1 - name);
  if (bars > 0) {
    ctx.save();
    ctx.globalAlpha *= bars;
    ctx.fillStyle = C.amber;
    for (let i = 0; i < 5; i++) {
      const hgt = 70 + 170 * Math.abs(Math.sin(t * 5.1 + i * 0.9)) * (0.55 + 0.45 * beatPulse(t, 4));
      rr(ctx, 500 + (i - 2) * 112 - 27, 880 - hgt, 54, hgt, 12);
      ctx.fill();
    }
    ctx.restore();
  }
  if (strip > 0) transformStrip(ctx, t, lt, strip);
  nameplate(ctx, 500, 790, t, { p: name, label: "BUILT BY" });
}

/* ---------- scene: toolkit — Passport, Trace, Compass, evidence ---------- */
function scenePassport(ctx, t, lt, S) {
  const CARDS = [
    ["passport", "Skill Passport", "all your strengths, one page"],
    ["trace", "Translation Trace", "see how it's made"],
    ["compass", "Readiness Compass", "your next move, explained"],
    ["list", "Recruiter-ready", "bullets with real proof"],
  ];
  const cur = Math.min(3, Math.floor(lt / 1.935));
  CARDS.forEach(([ic, title, sub], i) => {
    const p = rise(lt, i * 1.935, 0.42);
    if (p <= 0) return;
    const active = i === cur;
    const cx = i % 2 ? 715 : 285;
    const cy = i > 1 ? 700 : 300;
    ctx.save();
    ctx.globalAlpha *= p * (active ? 1 : 0.82);
    ctx.translate(0, (1 - pop01(p)) * 40);
    if (active) glow(ctx, C.purple, cx, cy, 330, 0.2);
    box(ctx, cx - 200, cy - 150, 400, 300, 26, { border: active ? C.amber : "rgba(232,238,252,0.14)", lw: active ? 3.5 : 2 });
    iconAt(ctx, ic, cx - 108, cy - 62, 104, active ? C.amber2 : C.text, t, { angle: (1 - easeOut(rise(lt, 3.871, 0.9))) * 7 });
    txt(ctx, title, cx - 150, cy + 48, { fam: "display", size: 40, weight: 400 });
    txt(ctx, sub, cx - 150, cy + 96, { size: fitSize(ctx, sub, { size: 27, weight: 600 }, 340), weight: 600, color: C.muted });
    ctx.restore();
  });
}

/* ---------- scene: War Room — lanes, pathways, 30/60/90, Human Handoff ---------- */
function sceneWarroom(ctx, t, lt, S) {
  const p = rise(lt, 0, 0.4);
  ctx.save();
  ctx.globalAlpha *= p;
  box(ctx, 70, 96, 860, 820, 30, { fill: "rgba(13,21,38,0.9)", border: "rgba(232,238,252,0.12)" });
  txt(ctx, "OPPORTUNITY WAR ROOM", 120, 164, { size: 30, weight: 700, color: C.amber, track: 4 });
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(860 - i * 26, 154, 6, 0, TAU);
    ctx.fillStyle = i === 0 ? C.green : "rgba(232,238,252,0.2)";
    ctx.fill();
  }
  ctx.restore();
  const ROWS = [
    ["lanes", "Honest lanes", "verified, or clearly labelled", null],
    ["path", "Pathways to verify", "labelled and plain", ["VERIFIED", "TO VERIFY"]],
    ["timeline", "30 · 60 · 90", "your day-by-day plan", ["30", "60", "90"]],
    ["people", "Human Handoff", "bring a mentor in", null],
  ];
  const cur = Math.min(3, Math.floor(lt / 1.935));
  ROWS.forEach(([ic, title, sub, tags], i) => {
    const q = rise(lt, i * 1.935, 0.4);
    if (q <= 0) return;
    const y = 206 + i * 166;
    const x = 110;
    const w = 780;
    const h = 142;
    ctx.save();
    ctx.globalAlpha *= q * (i === cur ? 1 : 0.78);
    ctx.translate((1 - easeOut(q)) * 50, 0);
    box(ctx, x, y, w, h, 20, { fill: "rgba(16,26,46,0.9)", border: "rgba(232,238,252,0.1)" });
    iconAt(ctx, ic, x + 78, y + h / 2, 80, C.amber2, t, { step: Math.floor((lt - i * 1.935) * 2) });
    txt(ctx, title, x + 150, y + 62, { size: 34, weight: 800 });
    txt(ctx, sub, x + 150, y + 104, { size: 26, weight: 600, color: C.muted });
    if (tags) {
      /* tags sit on the sub-line so they never collide with the row title */
      let rx = x + w - 28;
      for (let j = tags.length - 1; j >= 0; j--) {
        const col = j === 0 ? C.green : j === 1 ? C.amber : C.muted;
        const tw = measure(ctx, tags[j], { size: 24, weight: 700, track: 2 }) + 34;
        const on = j <= Math.floor((lt - i * 1.935) / 0.484);
        box(ctx, rx - tw, y + 100 - 23, tw, 46, 23, { fill: on ? rgba(col, 0.16) : "rgba(232,238,252,0.04)", border: on ? col : "rgba(232,238,252,0.14)", lw: 2 });
        txt(ctx, tags[j], rx - tw / 2, y + 100, { size: 24, weight: 700, color: on ? col : C.muted, align: "center", mid: true, track: 2 });
        rx -= tw + 14;
      }
    }
    ctx.restore();
  });
}

/* ---------- scene: Mission Control — kit, coach, your key ---------- */
function sceneControl(ctx, t, lt, S) {
  const b2 = rise(lt, 1.935, 0.35);
  const b3 = rise(lt, 3.871, 0.35);
  const b4 = rise(lt, 5.806, 0.35);
  const b5 = smooth(rise(lt, 7.742, 0.4));
  /* the dashboard stays for the whole section; it dims for the credit */
  ctx.save();
  ctx.globalAlpha *= 1 - 0.55 * b5;
  txt(ctx, "MISSION CONTROL", 92, 122, { size: 30, weight: 700, color: C.amber, track: 4, alpha: rise(lt, 0, 0.3) });
  for (let i = 0; i < 3; i++) {
    const p = rise(lt, 0.05 + i * 0.22, 0.4);
    if (p <= 0) continue;
    const x = 90 + i * 285;
    const y = 150;
    ctx.save();
    ctx.globalAlpha *= p;
    ctx.translate(0, (1 - easeOut(p)) * 30);
    box(ctx, x, y, 250, 170, 20, { border: "rgba(232,238,252,0.14)" });
    ctx.fillStyle = "rgba(232,238,252,0.25)";
    rr(ctx, x + 24, y + 22, 70, 8, 4);
    ctx.fill();
    if (i === 0) {
      for (let j = 0; j < 5; j++) {
        const bh = 30 + 70 * Math.abs(Math.sin(t * 2.1 + j));
        ctx.fillStyle = j === 3 ? C.amber : rgba(C.blue, 0.8);
        rr(ctx, x + 30 + j * 40, y + 146 - bh, 22, bh, 6);
        ctx.fill();
      }
    } else if (i === 1) {
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      [40, 74, 56, 92, 72, 110].forEach((hh, j) => (j ? ctx.lineTo(x + 30 + j * 38, y + 146 - hh) : ctx.moveTo(x + 30, y + 146 - hh)));
      ctx.stroke();
      ctx.fillStyle = C.text;
      ctx.beginPath();
      ctx.arc(x + 30 + 5 * 38, y + 146 - 110, 5.5, 0, TAU);
      ctx.fill();
    } else {
      const cxg = x + 125;
      const cyg = y + 112;
      ctx.lineCap = "round";
      ctx.lineWidth = 12;
      ctx.strokeStyle = "rgba(232,238,252,0.15)";
      ctx.beginPath();
      ctx.arc(cxg, cyg, 62, Math.PI * 0.75, Math.PI * 2.25);
      ctx.stroke();
      ctx.strokeStyle = C.amber;
      ctx.beginPath();
      ctx.arc(cxg, cyg, 62, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * (0.55 + 0.2 * Math.sin(t * 1.3)));
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  /* "in your corner": the hero points at the dashboard, then hands over to it */
  hero(ctx, 265, 905, 380, t, { pose: "point", alpha: rise(lt, 0.15, 0.4) * (1 - b2) });

  if (b2 > 0 && b3 < 1) {
    const a = b2 * (1 - b3);
    cardRow(
      ctx,
      t,
      lt - 1.935,
      [
        ["doc", "Cover letter"],
        ["linkedin", "LinkedIn About"],
        ["chat", "Elevator pitch"],
      ],
      372,
      250,
      a
    );
    const q = rise(lt, 3.235, 0.4);
    chip(ctx, 355, 716, "SKILL-GAP PLAN", C.blue, { size: 24, alpha: a * q });
    chip(ctx, 640, 716, "ATS SUPPORT", C.blue, { size: 24, alpha: a * q });
  }
  if (b3 > 0 && b4 < 1) {
    const a = b3 * (1 - b4);
    const ltp = lt - 3.871;
    hero(ctx, 265, 880, 380, t, { pose: "talk", alpha: a });
    bubble(ctx, 455, 392, 470, 118, "Tell me about a team you led.", false, a * rise(ltp, 0.1, 0.3));
    bubble(ctx, 535, 548, 390, 118, "I led nine people — here's how.", true, a * rise(ltp, 0.75, 0.3));
    chip(ctx, 500, 770, "MOCK INTERVIEW", C.blue, { size: 26, alpha: a * rise(ltp, 1.3, 0.35) });
  }
  if (b4 > 0 && b5 < 1) {
    const a = b4 * (1 - b5);
    const ltp = lt - 5.806;
    cardRow(
      ctx,
      t,
      ltp,
      [
        ["key", "Your own key"],
        ["toggle", "Your choice", { on: easeOut(rise(ltp, 0.77, 0.5)) }],
        ["offline", "Works offline"],
      ],
      392,
      250,
      a
    );
    txt(ctx, "browser-local keys · no account needed", 500, 762, { size: 27, weight: 600, color: C.muted, align: "center", alpha: a * rise(ltp, 1.25, 0.4) });
  }
  if (b5 > 0) {
    nameplate(ctx, 500, 470, t, { p: b5, label: "BUILT BY" });
    txt(ctx, "you stay in control", 500, 612, { size: 36, weight: 600, color: C.muted, align: "center", alpha: b5 });
    hero(ctx, 760, 900, 340, t, { pose: "present", alpha: b5, flip: true });
  }
}

/* ---------- scene: finale — big chorus, lockup, end card ---------- */
function sceneFinale(ctx, t, lt, S) {
  /* confetti behind everything: slow drift, small pieces, inside the stage */
  for (let i = 0; i < 44; i++) {
    const sp = 90 + 110 * rnd(i + 7);
    const y = (t * sp + rnd(i) * 1000) % 1000;
    const x = 50 + 900 * rnd(i) + Math.sin(t * 1.2 + i) * 26;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * (0.8 + rnd(i + 2)) * (i % 2 ? 1 : -1));
    ctx.fillStyle = [C.amber, C.amber2, C.pink, C.blue, C.green, C.text][i % 6];
    rr(ctx, -7, -11, 14, 22, 4);
    ctx.fill();
    ctx.restore();
  }
  const lock = easeOut(rise(lt, 1.935, 0.5)); /* chant → logo lockup */
  const end = rise(lt, 4.113, 0.5); /* "Built by …" end card */
  const r = lerp(230, 160, lock) * lerp(1, 0.9, end);
  const ey = lerp(400, 330, lock);
  rays(ctx, 500, ey, r + 20, t, 0.9 - 0.5 * lock);
  emblem(ctx, 500, ey, r, t, { pulse: lock < 0.5 });
  if (lock > 0) {
    ctx.save();
    ctx.globalAlpha *= lock;
    txt(ctx, "SECONDMISSION", 500, lerp(760, 600, lock), { fam: "display", size: lerp(150, 128, lock), weight: 400, align: "center", mid: true, track: 2 });
    txt(ctx, "SKILLS TO CAREERS", 500, lerp(860, 690, lock), { size: 36, weight: 700, color: C.amber, align: "center", mid: true, track: 9 });
    ctx.restore();
  }
  nameplate(ctx, 500, 850, t, { p: end, label: "BUILT BY", size: 84 });
}

const SCENES = {
  hook: sceneHook,
  service: sceneService,
  guard: sceneGuard,
  voice: sceneVoice,
  chorus: sceneChorus,
  passport: scenePassport,
  warroom: sceneWarroom,
  control: sceneControl,
  finale: sceneFinale,
};

/* ---------- chrome: stage frame, header, captions, beat dots ---------- */
function inStage(ctx, L, alpha, dy, fn) {
  if (alpha <= 0.004) return;
  const s = L.stage.w / 1000;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(L.stage.x, L.stage.y + dy * s);
  ctx.scale(s, s);
  fn();
  ctx.restore();
}

function header(ctx, clock, L, sec, dur) {
  const k = L.k;
  const h = L.head;
  const r = Math.max(3, 7 * k);
  const p = clamp(clock / dur);
  ctx.save();
  ctx.fillStyle = "rgba(232,238,252,0.12)";
  rr(ctx, h.x, h.y, h.w, r, r / 2);
  ctx.fill();
  if (p > 0.002) {
    ctx.fillStyle = C.amber;
    rr(ctx, h.x, h.y, Math.max(r, h.w * p), r, r / 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(h.x + h.w * p, h.y + r / 2, r * 0.95, 0, TAU);
  ctx.fillStyle = C.text;
  ctx.fill();
  const y = h.y + r + 30 * k;
  txt(ctx, SECTION_LABEL[sec.name] ?? sec.name, h.x, y, { size: 23 * k, weight: 700, color: C.amber, track: 4 * k });
  /* the app's own tagline; the creator is credited on the stage nameplates instead of a watermark */
  txt(ctx, "Your service skills, translated", h.x + h.w, y, { size: 21 * k, weight: 600, color: C.muted, align: "right", track: 1.5 * k });
  ctx.restore();
}

/* One block per active line. Returns {h, draw(cy)} in caption pixels. */
function captionBlock(ctx, act, L, t) {
  const k = L.k;
  const w = L.cap.w;
  const line = act.line;
  const a = Math.min(rise(t, line.start, 0.09), 1 - rise(t, act.until - 0.1, 0.1));
  if (a <= 0.004) return null;

  if (isChant(line)) {
    const size = fitSize(ctx, line.caption, { fam: "display", size: 118 * k, weight: 400 }, w);
    const p = pop(t, line.start, 0.18);
    const col = line.kind === "call" ? C.amber : C.text;
    return {
      chant: true,
      h: size * 1.3,
      draw(cy) {
        ctx.save();
        ctx.globalAlpha *= a;
        ctx.translate(L.cap.x + w / 2, cy);
        ctx.scale(lerp(0.82, 1, p), lerp(0.82, 1, p));
        txt(ctx, line.caption, 0, -6 * k, { fam: "display", size, weight: 400, color: col, align: "center", mid: true, track: 1 * k });
        const uw = measure(ctx, line.caption, { fam: "display", size, weight: 400 }) * smooth(rise(t, line.start + 0.04, 0.25));
        if (uw > 1) {
          ctx.fillStyle = line.kind === "call" ? C.amber2 : C.muted;
          rr(ctx, -uw / 2, size * 0.6, uw, 4 * k, 2 * k);
          ctx.fill();
        }
        ctx.restore();
      },
    };
  }

  /* spoken creator tags are not repeated here: the stage nameplate
     ("Created by / Built by Siddhant Pardeshi") is their caption, and the
     sidecar files carry them as cues */

  /* feature line: feature name in amber, the plain phrase in white */
  const padX = 36 * k;
  const padY = 22 * k;
  const runs = splitCaption(line.caption);
  let size = 48 * k;
  const meas = (s) => measure(ctx, s, { size, weight: 800 });
  let rows = wrapRuns(runs, w - 2 * padX, meas, 3, true);
  if (rows.length > 2) {
    size = 41 * k;
    rows = wrapRuns(runs, w - 2 * padX, meas, 3, true);
  } else if (rows.length === 1) {
    /* a single line that only just fits looks cramped — give it a little air */
    const row = rows[0];
    const rw = row[row.length - 1].x + meas(row[row.length - 1].text);
    if (rw > (w - 2 * padX) * 0.93) {
      size = 44 * k;
      rows = wrapRuns(runs, w - 2 * padX, meas, 3, true);
    }
  }
  const lh = size * 1.34;
  const colors = { key: C.amber2, text: C.text, dash: C.muted };
  return {
    h: rows.length * lh + 2 * padY,
    draw(cy) {
      ctx.save();
      ctx.globalAlpha *= a;
      box(ctx, L.cap.x, cy - (rows.length * lh) / 2 - padY, w, rows.length * lh + 2 * padY, 28 * k, { fill: "rgba(10,15,28,0.8)", border: "rgba(232,238,252,0.16)", lw: 1.5 * k });
      rows.forEach((row, i) => {
        const rw = row.length ? row[row.length - 1].x + meas(row[row.length - 1].text) : 0;
        const x0 = L.cap.x + (w - rw) / 2;
        const y = cy - ((rows.length - 1) * lh) / 2 + i * lh + lh * 0.74;
        for (const word of row) txt(ctx, word.text, x0 + word.x, y, { size, weight: 800, color: colors[word.color] });
      });
      ctx.restore();
    },
  };
}

function captions(ctx, t, L, acts) {
  /* spoken creator tags stay off the band — the stage nameplate is their caption */
  const block = acts.filter((act) => act.line.kind !== "tag").map((act) => captionBlock(ctx, act, L, t)).find(Boolean);
  if (!block) return;
  block.draw(L.cap.y + L.cap.h / 2);
}

function beatDots(ctx, t, L) {
  const k = L.k;
  const n = 4;
  const bi = Math.floor(t / BEAT + 1e-6) % n;
  const p = beatPulse(t, 7);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const on = i === bi;
    ctx.beginPath();
    ctx.arc(L.dots.x + (i - (n - 1) / 2) * 26 * k, L.dots.y, (on ? 6 + 2.5 * p : 4.2) * k, 0, TAU);
    ctx.fillStyle = on ? C.amber : "rgba(232,238,252,0.22)";
    ctx.fill();
  }
  ctx.restore();
}

/* the most recently started line — what the stage reacts to */
function leadLine(cues, t) {
  const i = lineIndexAt(cues, t);
  return i >= 0 ? chronological(cues)[i] : null;
}

/* ---------- entry points ---------- */
/* opts.teaser: landscape cut; opts.duration is the cut's length and
   opts.clock the cut's own playhead (song time jumps between its segments). */
export function drawFrame(ctx, t, W, H, cues = CUES, opts = {}) {
  const L = layout(W, H);
  const dur = opts.duration ?? cues.duration;
  const clock = opts.clock ?? t;
  const sec = sectionAt(cues, t);
  const idx = cues.sections.indexOf(sec);
  const line = leadLine(cues, t);

  background(ctx, t, W, H, sec);
  const xf = smooth((t - sec.start) / XFADE);
  if (idx > 0 && xf < 1) {
    const prev = cues.sections[idx - 1];
    inStage(ctx, L, 1 - xf, -46 * xf, () => SCENES[prev.name](ctx, t, t - prev.start, { sec: prev, cues, line }));
  }
  inStage(ctx, L, idx === 0 ? 1 : xf, 46 * (1 - xf), () => SCENES[sec.name](ctx, t, t - sec.start, { sec, cues, line }));

  header(ctx, clock, L, sec, dur);
  captions(ctx, t, L, activeLines(cues, t));
  beatDots(ctx, t, L);

  if (opts.teaser && clock > dur - 3.2) {
    const a = rise(clock, dur - 3.2, 0.3);
    chip(ctx, L.cap.x + L.cap.w / 2, L.cap.y + L.cap.h - 34 * L.k, "Full 60-second anthem — link in the README", C.amber, { size: 22 * L.k, alpha: a });
  }
  const fade = smooth((clock - (dur - 0.5)) / 0.5);
  if (fade > 0) {
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

/* the teaser shares the engine; it just skips to the hook and the chorus */
export function drawTeaser(ctx, t, W, H, cues = CUES) {
  drawFrame(ctx, teaserTime(t), W, H, cues, { teaser: true, duration: TEASER.duration, clock: t });
}

function playButton(ctx, x, y, r) {
  glow(ctx, C.amber, x, y, r * 2.6, 0.35);
  ctx.fillStyle = C.amber;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.3, y - r * 0.46);
  ctx.lineTo(x + r * 0.52, y);
  ctx.lineTo(x - r * 0.3, y + r * 0.46);
  ctx.closePath();
  ctx.fill();
}

/* still frame for the README poster and the social preview card */
export function drawPoster(ctx, W, H, cues = CUES) {
  const L = layout(W, H);
  background(ctx, 1.25, W, H, { name: "hook" });
  const k = L.k;
  if (L.portrait) {
    inStage(ctx, L, 1, 0, () => {
      rays(ctx, 500, 320, 250, 1.25, 0.7);
      emblem(ctx, 500, 320, 228, 1.25, {});
      txt(ctx, "SECONDMISSION", 500, 736, { fam: "display", size: 132, weight: 400, align: "center", mid: true, track: 2 });
      txt(ctx, "THE ANTHEM", 500, 830, { size: 40, weight: 700, color: C.amber, align: "center", mid: true, track: 10 });
    });
    const cx = W / 2;
    const py = L.cap.y + L.cap.h * 0.2;
    playButton(ctx, cx, py, 72 * k);
    txt(ctx, "60 SECONDS · CAPTIONED · 9:16", cx, py + 104 * k, { size: 27 * k, weight: 700, color: C.muted, align: "center", mid: true, track: 4 * k });
    nameplate(ctx, cx, L.cap.y + L.cap.h * 0.8, 1.25, { label: "BUILT BY", size: 60 * k });
  } else {
    inStage(ctx, L, 1, 0, () => {
      rays(ctx, 500, 400, 250, 1.25, 0.7);
      emblem(ctx, 500, 400, 228, 1.25, {});
      txt(ctx, "SECONDMISSION", 500, 790, { fam: "display", size: 110, weight: 400, align: "center", mid: true, track: 2 });
    });
    const x = L.cap.x;
    const y = L.cap.y;
    const w = L.cap.w;
    txt(ctx, "THE ANTHEM", x, y + 48, { size: 32 * k, weight: 700, color: C.amber, track: 8 * k, mid: true });
    const size = fitSize(ctx, "Skills to careers", { fam: "display", size: 112 * k, weight: 400 }, w);
    txt(ctx, "Skills to careers", x, y + 48 + 32 * k + 30 * k + size * 0.55, { fam: "display", size, weight: 400, mid: true });
    const by = y + 48 + 32 * k + 30 * k + size * 1.25 + 40 * k;
    playButton(ctx, x + 44 * k, by, 44 * k);
    txt(ctx, "Play the 60-second anthem", x + 112 * k, by, { size: 30 * k, weight: 700, mid: true });
    txt(ctx, "Built by Siddhant Pardeshi", x, by + 84 * k, { size: 30 * k, weight: 600, color: C.muted, mid: true });
    txt(ctx, "Pune Hacks 2026 · PS 08 Veterans & Transition", x, by + 128 * k, { size: 25 * k, weight: 600, color: C.muted, mid: true });
  }
}
