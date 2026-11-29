// BYOK — Bring Your Own Key. The user's API key lives ONLY in their browser
// (localStorage) and their browser talks DIRECTLY to their chosen provider.
// The key never transits the SecondMission server. Free tiers (Groq, OpenRouter
// free models, Z.ai GLM-flash) and paid providers are both supported.
//
// All endpoints are hard-coded literals per provider (no URL is derived from
// input except the Custom option, which the USER enters for their own browser
// to call — client-side, so server-side SSRF rules don't apply).

export const PROVIDERS = [
  { id: "openai", label: "OpenAI (paid)", url: "https://api.openai.com/v1/chat/completions", model: "gpt-4o-mini", keyHint: "sk-..." },
  { id: "groq", label: "Groq (free tier)", url: "https://api.groq.com/openai/v1/chat/completions", model: "llama-3.3-70b-versatile", keyHint: "gsk_..." },
  { id: "openrouter", label: "OpenRouter (has free models)", url: "https://openrouter.ai/api/v1/chat/completions", model: "meta-llama/llama-3.3-70b-instruct:free", keyHint: "sk-or-..." },
  { id: "zai", label: "Z.ai GLM (free flash)", url: "https://api.z.ai/api/paas/v4/chat/completions", model: "glm-4-flash", keyHint: "..." },
  { id: "custom", label: "Custom (OpenAI-compatible)", url: "", model: "", keyHint: "provider-specific" },
];

// KEY STORAGE — session-first by default (per browser tab).
// "Remember on this device" is an explicit opt-in that ALSO writes
// localStorage; Remove clears both. Session storage survives reloads of the
// same tab but is wiped when the tab closes — safer on shared devices.
const SS_KEY = "sm_byok_s";
const LS_KEY = "sm_byok";

export function readByok() {
  try {
    const s = sessionStorage.getItem(SS_KEY);
    if (s) return { ...JSON.parse(s), session: true };
    const l = localStorage.getItem(LS_KEY);
    if (l) return { ...JSON.parse(l), session: false };
  } catch {}
  return null;
}

export function hasDurableByok() {
  try {
    return !!localStorage.getItem(LS_KEY);
  } catch {
    return false;
  }
}

export function saveByok(cfg, remember = false) {
  try {
    sessionStorage.setItem(SS_KEY, JSON.stringify(cfg));
    if (remember) {
      localStorage.setItem(LS_KEY, JSON.stringify(cfg));
    } else {
      localStorage.removeItem(LS_KEY);
    }
    window.dispatchEvent(new Event("sm-byok-changed"));
    return true;
  } catch {
    return false;
  }
}

export function clearByok() {
  try {
    sessionStorage.removeItem(SS_KEY);
    localStorage.removeItem(LS_KEY);
    window.dispatchEvent(new Event("sm-byok-changed"));
  } catch {}
}

function endpointFor(cfg) {
  const preset = PROVIDERS.find((p) => p.id === cfg.provider);
  if (cfg.provider === "custom") {
    const base = String(cfg.baseUrl || "").trim().replace(/\/+$/, "");
    // HTTPS only — user keys must never cross an unencrypted hop
    if (!/^https:\/\//i.test(base)) return null;
    return base.endsWith("/chat/completions") ? base : base + "/chat/completions";
  }
  return preset ? preset.url : null;
}

// Generic OpenAI-protocol call from the BROWSER. Returns text or throws.
export async function byokChat(cfg, { system, user }, { timeoutMs = 45000, temperature = 0.6 } = {}) {
  const endpoint = endpointFor(cfg);
  if (!endpoint) throw new Error("Invalid provider endpoint");
  const key = String(cfg.key || "").trim();
  if (!key) throw new Error("Missing API key");
  const model = String(cfg.model || "").trim() || (PROVIDERS.find((p) => p.id === cfg.provider)?.model ?? "gpt-4o-mini");

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Provider ${res.status}: ${body.slice(0, 140)}`);
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error("Empty response from provider");
    return text;
  } finally {
    clearTimeout(t);
  }
}

export async function testByok(cfg) {
  const text = await byokChat(cfg, { system: "You are a connection tester.", user: "Reply with exactly: OK" }, { timeoutMs: 15000, temperature: 0 });
  return /ok/i.test(text) ? "OK" : text.slice(0, 60);
}
