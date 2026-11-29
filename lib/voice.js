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
const EL_STORE_S = "sm_el_s";
const EL_STORE_D = "sm_el";

export function readEl() {
  try {
    const s = sessionStorage.getItem(EL_STORE_S);
    if (s) return { ...JSON.parse(s), session: true };
    const l = localStorage.getItem(EL_STORE_D);
    if (l) return { ...JSON.parse(l), session: false };
  } catch {}
  return null;
}
export function hasDurableEl() {
  try {
    return !!localStorage.getItem(EL_STORE_D);
  } catch {
    return false;
  }
}
export function saveEl(cfg, remember = false) {
  try {
    sessionStorage.setItem(EL_STORE_S, JSON.stringify(cfg));
    if (remember) {
      localStorage.setItem(EL_STORE_D, JSON.stringify(cfg));
    } else {
      localStorage.removeItem(EL_STORE_D);
    }
    window.dispatchEvent(new Event("sm-el-changed"));
    return true;
  } catch {
    return false;
  }
}
export function clearEl() {
  try {
    sessionStorage.removeItem(EL_STORE_S);
    localStorage.removeItem(EL_STORE_D);
    window.dispatchEvent(new Event("sm-el-changed"));
  } catch {}
}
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

/* ---------- multilingual command grammar (EN / HI / MR / Roman variants) ---------- */
// Pure function: transcript (any case/punctuation/script) -> { id, args, phrase, lang } | null
// Cancellation and stop always win — they are evaluated first.
const RULES = [
  { id: "cancel", re: "stop speaking|stop talking|cancel|go quiet now|chup ho jao|bolna band|awaz band|रुको|चुप|बोलना बंद" },
  { id: "stopListening", re: "stop listening|jarvis (stop|sleep|off)|go (quiet|offline)|that('s| is) all|goodbye|सुनना बंद|सुनना छोड़ो" },
  { id: "help", re: "^(help|help me( out)?|commands)$|(what can (you|u) do|show (the )?commands|available commands|need help)|^(मदद|मदद करो)$|(क्या कर सकते)" },
  { id: "musicOff", re: "((stop|turn off|kill|mute|pause) (the )?(music|beats|soundtrack)|music off|गाना बंद|म्यूज़िक बंद|music band kar)" },
  { id: "musicOn", re: "((play|start|turn on|give me) (some )?(lofi|lo-fi|synth|dream|music|beats)|music on|गाना बजाओ|म्यूज़िक चालू|music chalu)" },
  { id: "readSummary", re: "((read|say|tell me|give) (me )?(the |my )?(civilian )?(summary|profile|passport|identity))|(सारांश पढ़ो|सारांश बताओ|summary padho|profile batao)" },
  { id: "readStrengths", re: "((read|say|tell me|what are|list) (my |the )?(strengths|competencies|radar|skills))|(ताकतें बताओ|strengths batao)" },
  { id: "readRoles", re: "((read|tell me|what are|show) (me )?(my |the )?(role|roles|role paths|matches))|(भूमिकाएँ बताओ|roles batao)" },
  { id: "readOpps", re: "((read|show|tell me|any|what) (the )?(opportunit\\w*|lanes|jobs|openings|vacanc\\w*))|(मौके बताओ|opportunities batao)" },
  { id: "exportResume", re: "((download|export|save) (my |the )?(resume|markdown|md file))" },
  { id: "print", re: "(print( it| this| the passport| the brief| now)?|save (it |this )?as (a )?pdf)" },
  { id: "chatClose", re: "((close|hide|dismiss) (the )?(chat|mission control|assistant|coach))|(चैट बंद करो)" },
  { id: "chatOpen", re: "((open|wake|show|start) (the )?(chat|mission control|assistant|coach)|talk to (the )?(coach|assistant)|mission control)|(चैट खोलो|कोच खोलो)" },
  { id: "clearInput", re: "(clear (the |my )?(input|text|field|box))" },
  { id: "reset", re: "((start|go) (over|again|from scratch)|new translation|reset( everything)?|clear everything)|(नई शुरुआत|reset karo)" },
  { id: "setLangEn", re: "(switch|change|set|बदलो) .*(english|अंग्रेज़ी|angrezi)" },
  { id: "setLangHi", re: "(switch|change|set|बदलो) .*(hindi|हिंदी)" },
  { id: "setLangMr", re: "(switch|change|set|बदलो) .*(marathi|मराठी)" },
  { id: "loadExample", re: "(load|use|try|show) (example|sample) (one|1|two|2|three|3|four|4)|(उदाहरण (एक|दो|तीन|चार)|example (ek|do|teen|char))" },
  { id: "time", re: "what('s| is) the time|current time|tell me the time|(कितने बजे|समय क्या|time kya hua)" },
  { id: "translate", re: "(translate( (this|it|my (service|record)))?|analyse|analyze|run (the )?translation|go ahead|begin)|(अनुवाद करो|अनुवाद शुरू|translate karo|anuvad karo)" },
];

export function matchCommand(transcript) {
  if (!transcript) return null;
  let t = String(transcript).toLowerCase().replace(/[.,!?;:"']/g, " ").replace(/\s+/g, " ").trim();
  const hadWake = /\bjarvis\b/.test(t);
  t = t.replace(/\bjarvis\b/g, " ").replace(/\s+/g, " ").trim();
  if (!t && !hadWake) return null;
  // language hint from script/keywords — used for localized confirmations
  const lang = /[\u0900-\u097F]/.test(t) ? (/मराठी|आहे|नको|कशा/.test(t) ? "mr" : "hi") : /karo|batao|padho|chalu|band|kya|hua|jao/.test(t) ? "hi" : "en";
  for (const rule of RULES) {
    // NOTE: no \b wrapper — JavaScript \b is ASCII-only and breaks mid-phrase
    // Devanagari alternatives. Rule specificity + ordering carries precision.
    const re = new RegExp(rule.re, "i");
    const m = t.match(re);
    if (m) {
      const args = { lang };
      if (rule.id === "loadExample") {
        const w = m[0].match(/(one|1|two|2|three|3|four|4|एक|दो|तीन|चार|ek|do|teen|char)\s*$/i);
        const n = w ? String(w[1]).toLowerCase() : "1";
        args.n = { one: 1, "1": 1, two: 2, "2": 2, three: 3, "3": 3, four: 4, "4": 4, "एक": 1, "दो": 2, "तीन": 3, "चार": 4, ek: 1, do: 2, teen: 3, char: 4 }[n] || 1;
      }
      return { id: rule.id, args, phrase: String(transcript).trim(), wake: hadWake };
    }
  }
  return null;
}

export const COMMAND_HELP =
  "Try: translate. Read the summary. Read my strengths. Read roles. Open chat. Print. Download resume. Play music. Stop music. Switch to Hindi. Load example two. Start over. Stop listening.";
export const COMMAND_HELP_HI =
  "बोलिए: अनुवाद करो। सारांश पढ़ो। ताकतें बताओ। चैट खोलो। गाना बजाओ। गाना बंद। उदाहरण दो दिखाओ। नई शुरुआत। सुनना बंद।";

// Global interruption — cancels any speech instantly (TTS + ElevenLabs audio).
export function cancelSpeech() {
  if (typeof window === "undefined") return;
  try {
    window.speechSynthesis?.cancel();
  } catch {}
  try {
    if (audioEl) {
      audioEl.pause();
      audioEl = null;
    }
  } catch {}
  try {
    duckHandler?.(false);
  } catch {}
  try {
    speakingHandler?.(false);
  } catch {}
}
