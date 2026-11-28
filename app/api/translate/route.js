import { NextResponse } from "next/server";
import { callLLM, safeJson } from "@/lib/llm";
import { screenText } from "@/lib/guardrail";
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

  const langName = { en: "English", hi: "Hindi (Devanagari script)", mr: "Marathi (Devanagari script)" }[language];
  const system = `You are SecondMission's skills-translation engine for military veterans. Convert a veteran's service description into civilian career language.
ABSOLUTE RULE: never repeat unit numbers, operation names, deployment dates/locations, or movement details — even if present in the sanitized input, do not echo them.
Output language: ${langName}. Keep job titles in English (recruiter convention).
Return STRICT JSON only, no commentary:
{"civilian_title":"...","civilian_summary":"2-3 sentences","verdict":"one encouraging line for the veteran, in ${langName}","competencies":[{"name":"...","civilian_equivalent":"...","category":"Leadership|Operations|Technical|Safety|Communication|Administration","level":4,"evidence":"short proof from the record"}],"resume_bullets":["..."],"role_matches":[{"title":"...","fit":85,"why":"..."}]}
competencies: 5-7 items, level 1-5. resume_bullets: 3-5 achievement bullets. role_matches: 3-4 civilian roles, fit 50-98.`;
  const user = `Service description (sanitized):\n"""${sanitized}"""`;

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
