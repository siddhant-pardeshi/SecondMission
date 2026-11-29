import { NextResponse } from "next/server";
import { callLLM, safeJson } from "@/lib/llm";
import { screenText, deepScreen, mergeFindings } from "@/lib/guardrail";
import { buildTranslatePrompt } from "@/lib/prompts";
import { localTranslate } from "@/lib/demoMode";
import { checkRateLimit } from "@/lib/rateLimit";

export async function POST(req) {
  // abuse/cost control (per-instance; edge/WAF limits are the next stage)
  const rl = checkRateLimit(req, { limit: 30, windowMs: 300000, key: "translate" });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Rate limit reached. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }

  const body = await req.json().catch(() => ({}));
  const language = ["en", "hi", "mr"].includes(body.language) ? body.language : "en";

  // SERVER-BOUNDARY CANONICALIZATION — never trust the client's redaction.
  // Deep-screen + cap the whole body; incoming clientRedactions are ignored
  // (the server computes its own findings).
  const ds = deepScreen(body, { maxStr: 4000 });
  const text = String(ds.sanitized.text || "").slice(0, 4000);
  if (!text.trim()) {
    return NextResponse.json({ error: "Empty input" }, { status: 400 });
  }

  // PRIVACY GUARD — authoritative server-side screening.
  const { sanitized, findings } = screenText(text);

  const { system, user } = buildTranslatePrompt(sanitized, language);

  let out = null;
  try {
    const raw = await callLLM({ system, user, json: true });
    const j = safeJson(raw);
    if (j && Array.isArray(j.competencies) && j.competencies.length > 0 && j.civilian_summary) {
      out = { mode: "ai", ...j };
    }
  } catch {
    // fall through to demo mode
  }

  if (!out) {
    out = { ...localTranslate(sanitized, language), mode: "demo" };
  }

  // OUTPUT RE-SCREENING — model output is never trusted raw either.
  for (const field of ["civilian_summary", "verdict"]) {
    if (typeof out[field] === "string") {
      const os = screenText(out[field]);
      out[field] = os.sanitized;
      findings.push(...os.findings);
    }
  }
  for (const arr of ["resume_bullets"]) {
    if (Array.isArray(out[arr])) {
      out[arr] = out[arr].map((b) => {
        if (typeof b !== "string") return String(b);
        const os = screenText(b);
        findings.push(...os.findings);
        return os.sanitized;
      });
    }
  }

  const allFindings = mergeFindings([findings, ds.findings]);
  return NextResponse.json({
    ...out,
    findings: allFindings,
    redacted_count: allFindings.reduce((s, f) => s + f.count, 0),
    language,
  });
}
