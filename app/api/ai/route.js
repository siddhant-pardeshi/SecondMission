import { NextResponse } from "next/server";
import { callLLM } from "@/lib/llm";
import { deepScreen, mergeFindings, screenText } from "@/lib/guardrail";
import { buildChatPrompt, buildActionPrompt, listActions } from "@/lib/prompts";
import { offlineAction, offlineChat } from "@/lib/offlineActions";
import { checkRateLimit } from "@/lib/rateLimit";

const KNOWN_ACTIONS = new Set(["chat", "coverletter", "linkedin", "pitch", "gap", "ats", "interview"]);

export async function POST(req) {
  // abuse/cost control (per-instance; edge/WAF limits are the next stage)
  const rl = checkRateLimit(req, { limit: 40, windowMs: 300000, key: "ai" });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Rate limit reached. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }

  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "chat");

  // strict action allowlist — unknown actions get a safe, explicit 400
  if (!KNOWN_ACTIONS.has(action)) {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  // SERVER-BOUNDARY CANONICALIZATION — deep-screen profile, payload AND history.
  // A direct caller can put sensitive data anywhere in this JSON; every string
  // is screened and capped here, regardless of what the browser did.
  const ds = deepScreen(
    { payload: body.payload, profile: body.profile, history: body.history },
    { maxStr: 1600, maxItems: 40, maxDepth: 4 }
  );
  const payload = ds.sanitized.payload || {};
  const profile = ds.sanitized.profile || null;
  const history = Array.isArray(ds.sanitized.history) ? ds.sanitized.history.slice(-8) : [];
  const findings = [...ds.findings];

  let text = null;
  try {
    const built =
      action === "chat"
        ? buildChatPrompt({ message: payload.message, history, profile })
        : buildActionPrompt(action, payload, profile);
    text = await callLLM({ system: built.system, user: built.user, temperature: action === "chat" ? 0.7 : 0.5, json: false });
  } catch {
    // fall through
  }

  const mode = text ? "ai" : "offline";
  if (!text) {
    text = action === "chat" ? offlineChat(payload.message, profile) : offlineAction(action, payload, profile);
  }

  // OUTPUT RE-SCREENING — even deterministic/AI output is screened before it ships.
  const os = screenText(String(text).slice(0, 6000));
  text = os.sanitized;
  findings.push(...os.findings);

  const allFindings = mergeFindings([findings]);
  return NextResponse.json({
    text,
    mode,
    action,
    findings: allFindings,
    redacted_count: allFindings.reduce((s, f) => s + f.count, 0),
  });
}

export async function GET() {
  return NextResponse.json({ actions: listActions() });
}
