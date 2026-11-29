// /api/tts — secure server-side ElevenLabs text-to-speech proxy.
//
// POST { text, lang? }  →  audio/mpeg (MP3)
// GET                   →  { enabled: boolean }  ( NOTHING else — no key,
//                           no voice id; the UI uses this for its
//                           "Human voice enabled / Using system voice" badge)
//
// Security model:
// - The API key lives ONLY in server env vars and is attached here, in the
//   xi-api-key header, on this server. It is never sent to the browser,
//   never logged, never embedded in error text, never stored.
// - Input is validated + capped (1,200 chars) before any upstream call.
// - Rate limited per IP (per-instance, like /api/ai).
// - Hard timeout on the upstream fetch; friendly static error strings.
// - Any failure is safe: the client falls back to the system voice.

import { NextResponse } from "next/server";
import {
  validateTtsRequest,
  elConfig,
  elTtsEndpoint,
  buildElPayload,
  mapUpstreamError,
  TTS_FETCH_TIMEOUT_MS,
} from "@/lib/tts";
import { checkRateLimit } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

/* ---------- status probe (safe: boolean only) ---------- */
export async function GET() {
  return NextResponse.json(
    { enabled: !!elConfig() },
    { headers: { "Cache-Control": "no-store" } }
  );
}

/* ---------- speech synthesis ---------- */
export async function POST(req) {
  // abuse/cost control (per-instance; edge/WAF limits are the next stage)
  const rl = checkRateLimit(req, { limit: 60, windowMs: 300000, key: "tts" });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Voice request limit reached — resting for a moment. Using the system voice meanwhile." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid request — expected JSON." }, { status: 400 });
  }

  const v = validateTtsRequest({ text: body.text, lang: body.lang });
  if (!v.ok) {
    return NextResponse.json({ error: v.error }, { status: 400 });
  }

  const cfg = elConfig();
  if (!cfg) {
    // Not configured: honest, quiet, and non-fatal for the caller.
    return NextResponse.json(
      { error: "Human voice is not configured on this deployment — using the system voice." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const endpoint = elTtsEndpoint(cfg.voiceId);
  if (!endpoint) {
    return NextResponse.json(
      { error: mapUpstreamError(422) },
      { status: 502 }
    );
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TTS_FETCH_TIMEOUT_MS);

  let upstream;
  try {
    upstream = await fetch(endpoint, {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": cfg.key, // server-side only — never returned or logged
        Accept: "audio/mpeg",
      },
      body: JSON.stringify(buildElPayload(v.text, cfg.model)),
    });
  } catch {
    clearTimeout(timer);
    const timedOut = ctrl.signal.aborted;
    return NextResponse.json(
      {
        error: timedOut
          ? "Human voice took too long to respond — using the system voice instead."
          : "Human voice service could not be reached — using the system voice instead.",
      },
      { status: timedOut ? 504 : 502 }
    );
  }
  clearTimeout(timer);

  if (!upstream.ok) {
    // Static friendly message only — upstream body text is discarded unread
    // for anything but status, so no credential or raw payload can leak.
    return NextResponse.json({ error: mapUpstreamError(upstream.status) }, { status: 502 });
  }

  const audio = await upstream.arrayBuffer().catch(() => null);
  if (!audio || audio.byteLength === 0) {
    return NextResponse.json(
      { error: "Human voice returned no audio — using the system voice instead." },
      { status: 502 }
    );
  }

  return new NextResponse(audio, {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-store",
    },
  });
}
