// Provider-agnostic LLM client (OpenAI chat-completions protocol).
//
// SSRF-safe BY CONSTRUCTION: the request endpoint is one compile-time string
// literal — never derived from env vars, config, or user input. Environment
// supplies ONLY credentials/model (payload data, never the URL).
//
// To switch providers (all speak the OpenAI chat-completions protocol),
// change this ONE literal:
const ENDPOINT = "https://api.openai.com/v1/chat/completions";
//   Groq:       "https://api.groq.com/openai/v1/chat/completions"
//   Z.ai GLM:   "https://api.z.ai/api/paas/v4/chat/completions"
//   Together:   "https://api.together.xyz/v1/chat/completions"
//   OpenRouter: "https://openrouter.ai/api/v1/chat/completions"
//
// Missing key or failed call → null → the app falls back to local DEMO MODE.

export async function callLLM({ system, user, temperature = 0.5, json = true, timeoutMs = 45000 }) {
  const key = process.env.LLM_API_KEY;
  if (!key) return null; // no key → demo mode

  const model = process.env.LLM_MODEL || "gpt-4o-mini";
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);

  const body = (jsonMode) => ({
    model,
    temperature,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
  });

  // JSON-mode only for structured actions (translate). Chat/actions: plain text.
  const attempts = json ? [true, false] : [false];
  try {
    for (const jsonMode of attempts) {
      try {
        const res = await fetch(ENDPOINT, {
          method: "POST",
          signal: ctrl.signal,
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
          body: JSON.stringify(body(jsonMode)),
        });
        if (!res.ok) continue;
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (text) return text;
      } catch {
        // try next attempt; if all fail, return null → demo mode
      }
    }
  } finally {
    clearTimeout(timer);
  }
  return null;
}

// Tolerant JSON extraction: strips code fences, grabs outermost braces.
export function safeJson(text) {
  if (!text) return null;
  const cleaned = String(text).replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}
