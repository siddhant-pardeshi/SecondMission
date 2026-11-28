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
export function speak(text, { lang = "en", rate = 1.0, pitch = 1.0, volume = 1.0, onEnd } = {}) {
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
