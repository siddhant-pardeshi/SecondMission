/* SecondMission anthem — shared, dependency-free helpers.
   Imported by the in-app player (components/AnthemPlayer.jsx), the offline
   renderer (scripts/anthem/) and the unit tests. Pure functions only: no DOM,
   no network, so the same timing logic works in React, Node and canvas. */

import { CUES } from "./anthemCues.js";

export { CUES };

export const ANTHEM = Object.freeze({
  title: CUES.title,
  creator: CUES.creator,
  bpm: CUES.bpm,
  duration: CUES.duration,
  video: "/anthem/anthem-vertical.mp4",
  teaser: "/anthem/anthem-teaser.mp4",
  poster: "/anthem/anthem-poster.jpg",
  social: "/anthem/anthem-og.jpg",
  audio: "/anthem/anthem.mp3",
  instrumental: "/anthem/anthem-instrumental.mp3",
  captionsVtt: "/anthem/anthem.vtt",
  captionsSrt: "/anthem/anthem.srt",
  page: "/anthem",
});

/* Landscape README teaser = the hook, then the first full chorus.
   Every boundary is a real section boundary in cues.json (asserted in tests). */
const TEASER_SEGMENTS = Object.freeze([
  [0, 3.871],
  [19.355, 27.097],
]);
export const TEASER = Object.freeze({
  segments: TEASER_SEGMENTS,
  duration: TEASER_SEGMENTS.reduce((s, [a, b]) => s + b - a, 0),
});

/* teaser time → position in the full song */
export function teaserTime(t) {
  let acc = 0;
  for (const [a, b] of TEASER_SEGMENTS) {
    const len = b - a;
    if (t < acc + len) return a + (t - acc);
    acc += len;
  }
  return TEASER_SEGMENTS[TEASER_SEGMENTS.length - 1][1];
}

export const LINES = CUES.lines;
export const SECTIONS = CUES.sections;

/* short heading for each section of the song (player, captions, docs) */
export const SECTION_TITLES = Object.freeze({
  hook: "Hook",
  service: "Verse — service, in plain words",
  guard: "Privacy Guard",
  voice: "Voice — English, Hindi, Marathi",
  chorus: "Chorus — call and response",
  passport: "Your toolkit",
  warroom: "Opportunity War Room",
  control: "Mission Control",
  finale: "Finale",
});

export function sectionAt(cues, t) {
  const s = cues.sections;
  for (let i = s.length - 1; i >= 0; i--) if (t >= s[i].start - 1e-6) return s[i];
  return s[0];
}

/* cues.json lists lines in song order (the spoken tag is defined before the
   chant it sits on top of), so every timing lookup goes through this
   start-time-sorted view. */
const SORTED = new WeakMap();
export function chronological(cues) {
  let s = SORTED.get(cues);
  if (!s) {
    s = [...cues.lines].sort((a, b) => a.start - b.start);
    SORTED.set(cues, s);
  }
  return s;
}

/* index into chronological(cues) of the last line that has started at t
   (-1 before the first line) */
export function lineIndexAt(cues, t) {
  const L = chronological(cues);
  let lo = 0;
  let hi = L.length - 1;
  let idx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (L[mid].start <= t + 1e-6) {
      idx = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return idx;
}

/* A caption stays up until the next line begins, but never lingers more than
   HOLD_S past the end of its own audio. Spoken tags overlap sung lines, so
   more than one line can be on screen at once. */
const HOLD_S = 0.4;
export function captionUntil(cues, i) {
  const L = chronological(cues);
  const line = L[i];
  const next = L[i + 1];
  if (!next) return line.end;
  return Math.min(Math.max(line.end, next.start), line.end + HOLD_S);
}

export function activeLines(cues, t) {
  const out = [];
  for (let i = lineIndexAt(cues, t); i >= 0; i--) {
    if (t < captionUntil(cues, i) - 1e-6) out.push({ line: chronological(cues)[i], index: i, until: captionUntil(cues, i) });
  }
  return out.reverse();
}

export function isChant(line) {
  return line.kind === "call" || line.kind === "response";
}

/* "Privacy Guard — your story's screened" → feature name, separator, plain
   phrase, so the renderer can colour the feature name without parsing prose. */
const KEY_PREFIX = /^(Siddhant Pardeshi|SecondMission|JARVIS|Privacy Guard)(?=\b)/;
export function splitCaption(text) {
  const em = text.indexOf(" — ");
  if (em >= 0) {
    return [
      { text: text.slice(0, em), color: "key" },
      { text: "—", color: "dash" },
      { text: text.slice(em + 3), color: "text" },
    ];
  }
  const hit = text.match(KEY_PREFIX);
  if (hit) {
    return [{ text: hit[1], color: "key" }, { text: text.slice(hit[1].length).trim(), color: "text" }].filter((r) => r.text);
  }
  return [{ text, color: "text" }];
}

/* Word-wrap for mixed-colour captions. `measure(text)` returns the width of
   a string in the caption font; returns lines of {text, color, x} runs.
   With `balance`, a two-line caption is broken near its middle so neither
   line is left with a single orphaned word. */
export function wrapRuns(runs, maxW, measure, maxLines = 3, balance = false) {
  const words = [];
  for (const run of runs) {
    for (const w of run.text.split(/\s+/)) if (w) words.push({ text: w, color: run.color });
  }
  const space = measure(" ");
  const widths = words.map((w) => measure(w.text));
  const width = (a, b) => {
    let w = 0;
    for (let i = a; i < b; i++) w += widths[i];
    return w + space * Math.max(0, b - a - 1);
  };
  const lines = [];
  let start = 0;
  for (let i = 1; i <= words.length; i++) {
    if (i === words.length || width(start, i + 1) > maxW) {
      lines.push([start, i]);
      start = i;
    }
  }
  if (balance && lines.length === 2) {
    let best = lines;
    let bestW = Infinity;
    for (let k = 1; k < words.length; k++) {
      const w = Math.max(width(0, k), width(k, words.length));
      if (w < bestW) {
        bestW = w;
        best = [[0, k], [k, words.length]];
      }
    }
    lines.splice(0, 2, ...best);
  }
  return lines.slice(0, maxLines).map(([a, b]) => words.slice(a, b).map((w, j) => ({ text: w.text, color: w.color, x: width(a, a + j) + space * Math.min(1, j) })));
}

/* ---------- captions: sidecar files ---------- */
export function fmtClock(s) {
  const m = Math.floor(s / 60);
  const r = Math.floor(s - m * 60);
  return m + ":" + String(r).padStart(2, "0");
}

const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, "0");
const pad3 = (n) => String(Math.max(0, Math.floor(n))).padStart(3, "0");
const hhmmss = (ms) => pad2(Math.floor(ms / 3600000)) + ":" + pad2(Math.floor(ms / 60000) % 60) + ":" + pad2(Math.floor(ms / 1000) % 60);
export function srtTime(s) {
  const ms = Math.round(s * 1000);
  return hhmmss(ms) + "," + pad3(ms % 1000);
}
export function vttTime(s) {
  const ms = Math.round(s * 1000);
  return hhmmss(ms) + "." + pad3(ms % 1000);
}

/* Sung lines carry the closed-captioning music mark; spoken lines do not.
   Cues are written in time order even where a spoken tag overlaps a chant. */
export function captionEntries(cues) {
  const sorted = chronological(cues);
  const out = sorted.map((l) => ({
    start: l.start,
    end: l.end,
    text: l.spoken ? l.caption : "♪ " + l.caption + " ♪",
  }));
  const last = sorted[sorted.length - 1];
  if (last && cues.duration - last.end > 0.5) {
    out.push({ start: last.end, end: cues.duration, text: "[music fades out]" });
  }
  return out;
}

export function buildSrt(cues) {
  return captionEntries(cues).map((c, i) => (i + 1) + "\n" + srtTime(c.start) + " --> " + srtTime(c.end) + "\n" + c.text + "\n").join("\n");
}

export function buildVtt(cues) {
  const head =
    "WEBVTT\n\nNOTE\nTitle: " + cues.title + "\nCreator: " + cues.creator +
    "\nCaptions: burned into the vertical master; this sidecar mirrors them.\n\n";
  // WebVTT timestamps always carry the hours field
  return head + captionEntries(cues).map((c) => vttTime(c.start) + " --> " + vttTime(c.end) + "\n" + c.text + "\n").join("\n");
}

/* ---------- integrity: used by tests and the renderer ---------- */
const REQUIRED = ["privacy guard", "secondmission", "skills to careers", "siddhant pardeshi"];

export function validateCues(cues) {
  const bad = [];
  if (!cues || typeof cues !== "object") return ["cues: not an object"];
  if (cues.creator !== ANTHEM.creator) bad.push("creator must be exactly “" + ANTHEM.creator + "”");
  const dur = Number(cues.duration);
  if (!(dur >= 50 && dur <= 60.5)) bad.push("duration " + dur + " is outside the 50–60 s brief");

  const L = Array.isArray(cues.lines) ? cues.lines : [];
  if (L.length < 20) bad.push("expected a full lyric sheet, found " + L.length + " lines");
  const ids = new Set();
  L.forEach((l, i) => {
    if (typeof l.id !== "string" || ids.has(l.id)) bad.push("line " + i + ": missing or duplicate id");
    ids.add(l.id);
    if (typeof l.caption !== "string" || !l.caption.trim()) bad.push("line " + i + ": empty caption");
    if (!(l.start >= 0 && l.end > l.start && l.end <= dur + 1e-6)) bad.push("line " + (l.id || i) + ": bad time range " + l.start + "–" + l.end);
    // every non-English line must carry its English meaning on screen
    if (/[ऀ-ॿ]/.test(l.caption) && !/\(.*\)/.test(l.caption)) bad.push("line " + (l.id || i) + ": Devanagari caption without an English gloss");
  });
  const byStart = [...L].sort((a, b) => a.start - b.start);
  byStart.forEach((l, i) => {
    if (i > 0) {
      const p = byStart[i - 1];
      if (Math.abs(l.start - p.start) < 1e-3) bad.push("line " + l.id + ": starts at the same time as " + p.id);
      // only spoken tags may overlap a sung line (opening credit over the chant)
      if (l.start < p.end - 1e-3 && !(l.spoken || p.spoken)) bad.push("line " + l.id + ": overlaps " + p.id);
    }
  });

  const S = Array.isArray(cues.sections) ? cues.sections : [];
  S.forEach((s, i) => {
    if (!(s.end > s.start)) bad.push("section " + s.name + ": bad range");
    if (i === 0 && s.start !== 0) bad.push("first section must start at 0");
    if (i > 0 && Math.abs(s.start - S[i - 1].end) > 1e-3) bad.push("section " + s.name + ": gap before it");
    if (s.end > dur + 1e-6) bad.push("section " + s.name + ": runs past the end of the song");
  });
  for (const [a, b] of TEASER.segments) {
    for (const x of [a, b]) {
      if (!S.some((s) => Math.abs(s.start - x) < 1e-3 || Math.abs(s.end - x) < 1e-3)) bad.push("teaser boundary " + x + " is not a section boundary");
    }
  }

  const all = L.map((l) => l.caption.toLowerCase()).join("\n");
  for (const r of REQUIRED) if (!all.includes(r)) bad.push("lyrics never say “" + r + "”");
  if (!L.length || L[0].start > 1.5) bad.push("the hook must arrive within the first 1.5 s");
  if (!L.some((l) => /siddhant pardeshi/i.test(l.caption) && l.start < 3)) bad.push("creator tag must land inside the first 3 s");
  if (!L.some((l) => l.kind === "anthem" && /siddhant pardeshi/i.test(l.caption))) bad.push("creator missing from the chorus");
  if (!L.some((l) => l.kind === "tag" && l.start > 40 && /siddhant pardeshi/i.test(l.caption))) bad.push("creator missing from the bridge");
  const fin = L[L.length - 1];
  if (!fin || !/^Built by Siddhant Pardeshi$/.test(fin.caption)) bad.push("final line must be “Built by Siddhant Pardeshi”");
  return bad;
}
