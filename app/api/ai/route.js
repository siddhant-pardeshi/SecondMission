import { NextResponse } from "next/server";
import { callLLM } from "@/lib/llm";
import { screenText } from "@/lib/guardrail";
import { buildChatPrompt, buildActionPrompt, listActions } from "@/lib/prompts";
import { offlineAction, offlineChat } from "@/lib/offlineActions";

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "chat");
  const profile = body.profile && typeof body.profile === "object" ? body.profile : null;
  const rawPayload = body.payload && typeof body.payload === "object" ? body.payload : {};
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

  // PRIVACY GUARD — every user-typed free text is screened before any AI sees it.
  const findings = [];
  const cleanField = (v) => {
    if (!v) return v;
    const { sanitized, findings: f } = screenText(String(v).slice(0, 1200));
    findings.push(...f);
    return sanitized;
  };
  const payload = {
    ...rawPayload,
    message: cleanField(rawPayload.message),
    target: cleanField(rawPayload.target),
    company: cleanField(rawPayload.company),
  };

  let text = null;
  try {
    const built =
      action === "chat"
        ? buildChatPrompt({ message: payload.message, history, profile })
        : buildActionPrompt(action, payload, profile);
    text = await callLLM({ system: built.system, user: built.user, temperature: action === "chat" ? 0.7 : 0.5 });
  } catch {
    // fall through
  }

  const mode = text ? "ai" : "offline";
  if (!text) {
    text =
      action === "chat"
        ? offlineChat(payload.message, profile)
        : offlineAction(action, payload, profile);
  }

  return NextResponse.json({ text, mode, action, findings, redacted_count: findings.length });
}

export async function GET() {
  return NextResponse.json({ actions: listActions() });
}
