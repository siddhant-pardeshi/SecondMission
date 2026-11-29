// VOICE ENGINE — premium TTS, time-based wishes, and the English command
// grammar that lets users operate SecondMission by voice ("Jarvis mode").
// Pure/partially-DOM module: matchCommand is pure and unit-testable in Node.

let duckHandler = null;
let speakingHandler = null;

export function setDuckHandler(fn) {
  duckHandler = fn;
}
export function setSpeakingHandler(fn) {
  speakingHandler = fn;
}
export function primeVoices() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

/* ---------- time-based wish ---------- */
export function timeWish(d = new Date()) {
  const h = d.getHours();
  if (h < 5) return "Burning the midnight oil";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Working late";
}

/* ---------- premium voice selection ---------- */
// Rank the genuinely good neural/celebrity-tier system voices first; fall back
// gracefully to any matching locale voice, then to utterance-level lang.
const VOICE_RANKS = {
  en: [
    "Google UK English Female",
    "Google UK English Male",
    "Google US English",
    "Microsoft Aria",
    "Microsoft Libby",
    "Microsoft Sonia",
    "Microsoft Jenny",
    "Microsoft Guy",
    "Samantha",
    "Microsoft Zira",
    "Microsoft Hazel",
  ],
  hi: ["Google हिन्दी", "Microsoft Swara", "Microsoft Madhur", "Microsoft Hemant"],
  mr: ["Microsoft Swara", "Google मराठी"],
};

export function premiumVoice(code = "en") {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  const ranks = VOICE_RANKS[code] || VOICE_RANKS.en;
  for (const rank of ranks) {
    const hit = voices.find((v) => v.name && v.name.toLowerCase().includes(rank.toLowerCase()));
    if (hit) return hit;
  }
  const prefix = code === "hi" ? "hi" : code === "mr" ? "mr" : "en";
  return (
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix + "-in")) ||
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix)) ||
    null
  );
}

/* ---------- speak with auto-ducking of the soundtrack ---------- */
// Voice resolution order:
//   1. ElevenLabs (if the user configured a key — browser-direct, human voice)
//   2. Best premium system voice (speechSynthesis)
// Failures fall back gracefully to the system voice.
export function speak(text, { lang = "en", rate = 1.0, pitch = 1.0, volume = 1.0, onEnd } = {}) {
  const el = readEl();
  if (el?.key && el?.voiceId) {
    speakElevenLabs(text, el, { lang, onEnd });
    return;
  }
  speakSystem(text, { lang, rate, pitch, volume, onEnd });
}

function speakSystem(text, { lang = "en", rate = 1.0, pitch = 1.0, volume = 1.0, onEnd } = {}) {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    onEnd?.();
    return;
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  try {
    duckHandler?.(true);
  } catch {}
  try {
    speakingHandler?.(true);
  } catch {}
  const u = new SpeechSynthesisUtterance(text);
  const v = premiumVoice(lang);
  if (v) {
    u.voice = v;
    u.lang = v.lang;
  } else {
    u.lang = lang === "hi" ? "hi-IN" : lang === "mr" ? "mr-IN" : "en-IN";
  }
  u.rate = rate;
  u.pitch = pitch;
  u.volume = volume;
  const done = () => {
    try {
      duckHandler?.(false);
    } catch {}
    try {
      speakingHandler?.(false);
    } catch {}
    onEnd?.();
  };
  u.onend = done;
  u.onerror = done;
  synth.speak(u);
}

/* ---------- ElevenLabs human voice (BYOK — key stays in the browser) ---------- */
const EL_STORE = "sm_el";
export const EL_MODELS = [
  { id: "eleven_turbo_v2_5", label: "Turbo v2.5 — fast, multilingual (recommended on free tier)" },
  { id: "eleven_flash_v2_5", label: "Flash v2.5 — lowest latency" },
  { id: "eleven_multilingual_v2", label: "Multilingual v2 — richest quality (1 credit/char)" },
];
// Well-known ElevenLabs default female voices for quick start
export const EL_VOICE_PRESETS = [
  { label: "Laura — young, sunny female", id: "FGY2WhTYpPnrIDTdsKH5" },
  { label: "Sarah — soft, warm female", id: "EXAVITQu4vr4xnSDxMaL" },
  { label: "Alice — confident female", id: "Xb7hH8MSUJpSbSDYk0k2" },
  { label: "Rachel — calm narrator", id: "21m00Tcm4TlvDq8ikWAM" },
];

export function readEl() {
  try {
    const raw = localStorage.getItem(EL_STORE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
export function saveEl(cfg) {
  try {
    localStorage.setItem(EL_STORE, JSON.stringify(cfg));
    window.dispatchEvent(new Event("sm-el-changed"));
    return true;
  } catch {
    return false;
  }
}
export function clearEl() {
  try {
    localStorage.removeItem(EL_STORE);
    window.dispatchEvent(new Event("sm-el-changed"));
  } catch {}
}
export function elEndpoint(voiceId) {
  // browser-direct; https enforced, voice id allowlisted to safe chars
  const vid = String(voiceId || "").trim();
  if (!/^[A-Za-z0-9]{15,40}$/.test(vid)) return null;
  return "https://api.elevenlabs.io/v1/text-to-speech/" + vid;
}

let audioEl = null;

async function speakElevenLabs(text, cfg, { onEnd } = {}) {
  try {
    const endpoint = elEndpoint(cfg.voiceId);
    if (!endpoint) throw new Error("Invalid voice ID");
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "xi-api-key": String(cfg.key) },
      body: JSON.stringify({
        text: String(text).slice(0, 1200),
        model_id: cfg.model || "eleven_turbo_v2_5",
        voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.2 },
      }),
    });
    if (!res.ok) {
      const b = await res.text().catch(() => "");
      throw new Error("ElevenLabs " + res.status + (b.includes("quota") ? " (quota)" : ""));
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    try {
      duckHandler?.(true);
    } catch {}
    try {
      speakingHandler?.(true);
    } catch {}
    if (audioEl) {
      audioEl.pause();
    }
    audioEl = new Audio(url);
    const done = () => {
      URL.revokeObjectURL(url);
      try {
        duckHandler?.(false);
      } catch {}
      try {
        speakingHandler?.(false);
      } catch {}
      onEnd?.();
    };
    audioEl.onended = done;
    audioEl.onerror = () => {
      URL.revokeObjectURL(url);
      // media failure → system voice fallback
      speakSystem(text, { onEnd });
    };
    await audioEl.play();
  } catch (e) {
    // network/CORS/quota issue → seamless system-voice fallback
    speakSystem(text, { onEnd });
  }
}

// Settings "Test" button — surfaces real errors instead of silent fallback.
export async function testEl(cfg) {
  const endpoint = elEndpoint(cfg.voiceId);
  if (!endpoint) return { ok: false, msg: "Voice ID looks invalid (15–40 letters/numbers)." };
  if (!String(cfg.key || "").trim()) return { ok: false, msg: "API key required." };
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "xi-api-key": String(cfg.key) },
      body: JSON.stringify({
        text: "Hello! I am Mission Control, your SecondMission voice.",
        model_id: cfg.model || "eleven_turbo_v2_5",
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
    });
    if (!res.ok) {
      const b = await res.text().catch(() => "");
      const quota = /quota|unauthorized/i.test(b) ? (res.status === 401 ? " — check the key" : " — free credits exhausted") : "";
      return { ok: false, msg: "ElevenLabs " + res.status + quota };
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    if (audioEl) audioEl.pause();
    audioEl = new Audio(url);
    audioEl.onended = () => URL.revokeObjectURL(url);
    await audioEl.play();
    return { ok: true, msg: "Connection OK — voice playing." };
  } catch (e) {
    return { ok: false, msg: String(e.message || e).slice(0, 160) + " — if this is a network error, check connectivity." };
  }
}

/* ---------- English command grammar ---------- */
// Pure function: transcript (any case/punctuation) -> { id, args, phrase } | null
const RULES = [
  { id: "stopListening", re: "stop listening|jarvis (stop|sleep|off)|go (quiet|offline)|that('s| is) all|goodbye" },
  { id: "help", re: "^(help|help me( out)?|commands)$|(what can (you|u) do|show (the )?commands|available commands|need help)" },
  { id: "musicOff", re: "((stop|turn off|kill|mute|pause) (the )?(music|beats|soundtrack)|music off)" },
  { id: "musicOn", re: "((play|start|turn on|give me) (some )?(lofi|lo-fi|synth|synthwave|music|beats)|music on)" },
  { id: "readSummary", re: "((read|say|tell me|give) (me )?(the |my )?(civilian )?(summary|profile|passport|identity))" },
  { id: "readStrengths", re: "((read|say|tell me|what are|list) (my |the )?(strengths|competencies|radar|skills))" },
  { id: "readRoles", re: "((read|tell me|what are|show) (me )?(my |the )?(role|roles|role paths|matches))" },
  { id: "readOpps", re: "((read|show|tell me|any|what) (the )?(opportunit\\w*|lanes|jobs|openings|vacanc\\w*))" },
  { id: "exportResume", re: "((download|export|save) (my |the )?(resume|markdown|md file))" },
  { id: "print", re: "(print( it| this| the passport| the brief| now)?|save (it |this )?as (a )?pdf)" },
  { id: "chatClose", re: "((close|hide|dismiss) (the )?(chat|mission control|assistant|coach))" },
  { id: "chatOpen", re: "((open|wake|show|start) (the )?(chat|mission control|assistant|coach)|talk to (the )?(coach|assistant)|mission control)" },
  { id: "clearInput", re: "(clear (the |my )?(input|text|field|box))" },
  { id: "reset", re: "((start|go) (over|again|from scratch)|new translation|reset( everything)?|clear everything)" },
  { id: "setLangEn", re: "(switch|change|set) .*(english)" },
  { id: "setLangHi", re: "(switch|change|set) .*(hindi)" },
  { id: "setLangMr", re: "(switch|change|set) .*(marathi)" },
  { id: "loadExample", re: "(load|use|try|show) (example|sample) (one|1|two|2|three|3|four|4)" },
  { id: "time", re: "what('s| is) the time|current time|tell me the time" },
  { id: "translate", re: "(translate( (this|it|my (service|record)))?|analyse|analyze|run (the )?translation|go ahead|begin)" },
];

export function matchCommand(transcript) {
  if (!transcript) return null;
  let t = String(transcript).toLowerCase().replace(/[.,!?;:"']/g, " ").replace(/\s+/g, " ").trim();
  const hadWake = /\bjarvis\b/.test(t);
  t = t.replace(/\bjarvis\b/g, " ").replace(/\s+/g, " ").trim();
  if (!t && !hadWake) return null;
  for (const rule of RULES) {
    const re = new RegExp("(?:^|\\b)(?:" + rule.re + ")(?:\\b|$)", "i");
    const m = t.match(re);
    if (m) {
      const args = {};
      if (rule.id === "loadExample") {
        const w = m[0].match(/(one|1|two|2|three|3|four|4)\s*$/i);
        const n = w ? String(w[1]).toLowerCase() : "1";
        args.n = { one: 1, "1": 1, two: 2, "2": 2, three: 3, "3": 3, four: 4, "4": 4 }[n];
      }
      return { id: rule.id, args, phrase: String(transcript).trim(), wake: hadWake };
    }
  }
  return null;
}

export const COMMAND_HELP =
  "Try: translate. Read the summary. Read my strengths. Read roles. Open chat. Print. Download resume. Play music. Stop music. Switch to Hindi. Load example two. Start over. Stop listening.";
