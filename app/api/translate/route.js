import { NextResponse } from "next/server";
import { callLLM, safeJson } from "@/lib/llm";
import { screenText } from "@/lib/guardrail";
import { buildTranslatePrompt } from "@/lib/prompts";
import { localTranslate } from "@/lib/demoMode";

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const text = String(body.text || "").slice(0, 4000);
  const language = ["en", "hi", "mr"].includes(body.language) ? body.language : "en";
  if (!text.trim()) {
    return NextResponse.json({ error: "Empty input" }, { status: 400 });
  }

  // PRIVACY GUARD — redact sensitive service details BEFORE anything else.
  const { sanitized, findings } = screenText(text);

  const { system, user } = buildTranslatePrompt(sanitized, language);

  let out = null;
  try {
    const raw = await callLLM({ system, user });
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

  return NextResponse.json({
    ...out,
    findings,
    redacted_count: findings.length,
    language,
  });
}
