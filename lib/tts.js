// ELEVENLABS TTS CORE — pure, Node-testable, server-safe.
//
// Trust model: the API key lives ONLY in server environment variables
// (ELEVENLABS_API_KEY). It never reaches browser code, localStorage, URLs,
// logs, or error messages. The browser talks to /api/tts on this origin;
// this module builds the outbound request and validates the inbound one.
//
// Pure functions here are covered by tests/unit.mjs.

export const MAX_TTS_CHARS = 1200;
export const TTS_LANGS = new Set(["en", "hi", "mr"]);
export const DEFAULT_TTS_MODEL = "eleven_turbo_v2_5";
export const TTS_FETCH_TIMEOUT_MS = 25000;

/* ---------- inbound request validation (browser → /api/tts) ---------- */
export function validateTtsRequest({ text, lang } = {}) {
  if (typeof text !== "string") return { ok: false, error: "Text is required." };
  const clean = text.trim();
  if (!clean) return { ok: false, error: "Nothing to speak — the text is empty." };
  if (clean.length > MAX_TTS_CHARS) {
    return { ok: false, error: `Text is too long for one utterance (${clean.length}/${MAX_TTS_CHARS} characters).` };
  }
  const l = lang === undefined || lang === null || lang === "" ? "en" : String(lang).toLowerCase();
  if (!TTS_LANGS.has(l)) {
    return { ok: false, error: "Unsupported language — use en, hi or mr." };
  }
  return { ok: true, text: clean, lang: l };
}

/* ---------- outbound request building (server → ElevenLabs) ---------- */
// SSRF-safe by construction: the endpoint is a fixed literal plus an
// allowlisted voice id (15–40 letters/numbers only — no dots, slashes or
// query characters can ever enter the URL path).
export function elTtsEndpoint(voiceId) {
  const vid = String(voiceId || "").trim();
  if (!/^[A-Za-z0-9]{15,40}$/.test(vid)) return null;
  return "https://api.elevenlabs.io/v1/text-to-speech/" + vid;
}

// Server-side credential reader. Returns null when unconfigured or malformed —
// the route answers 503 "not configured" and the app stays on the system voice.
export function elConfig(env = process.env) {
  const key = String(env.ELEVENLABS_API_KEY || "").trim();
  const voiceId = String(env.ELEVENLABS_VOICE_ID || "").trim();
  if (!key || !voiceId) return null;
  if (!elTtsEndpoint(voiceId)) return null;
  const model = String(env.ELEVENLABS_MODEL_ID || "").trim() || DEFAULT_TTS_MODEL;
  return { key, voiceId, model };
}

export function buildElPayload(text, model = DEFAULT_TTS_MODEL) {
  return {
    text: String(text).slice(0, MAX_TTS_CHARS),
    model_id: String(model) || DEFAULT_TTS_MODEL,
    voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.2 },
  };
}

/* ---------- friendly upstream error mapping (never echoes the key) ---------- */
// Maps an ElevenLabs response status to a user-facing message. Messages are
// static strings — no request material, no credentials, no raw body text.
export function mapUpstreamError(status) {
  if (status === 401 || status === 403) {
    return "Human voice is temporarily unavailable (the server's voice key was rejected). Falling back to the system voice.";
  }
  if (status === 422 || status === 404) {
    return "Human voice is misconfigured server-side (voice or model not found). Falling back to the system voice.";
  }
  if (status === 429) {
    return "Human voice is out of credits for now — using the system voice instead.";
  }
  return "Human voice service is unavailable right now — using the system voice instead.";
}
