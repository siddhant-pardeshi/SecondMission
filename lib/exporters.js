// Shared exporters — resume markdown + mentor briefing.
// Built ONLY from the structured, sanitized result. Never includes guard
// internals, sensitive content, or raw model output.

import { RADAR_CATS } from "@/lib/demoMode";

export function buildResumeMd(r) {
  return [
    "# " + (r?.civilian_title || "Civilian Profile"),
    "",
    r?.civilian_summary || "",
    "",
    "## Key competencies",
    ...(r?.competencies || []).map((c) => `- ${c.name} — ${c.civilian_equivalent} (Level ${c.level}/5)`),
    "",
    "## Resume highlights",
    ...(r?.resume_bullets || []).map((b) => "- " + b),
    "",
    "— Translated by SecondMission (Pune Hacks 2026)",
  ].join("\n");
}

export function buildMentorBriefing(r) {
  const levels = {};
  for (const c of RADAR_CATS) levels[c] = 0;
  for (const c of r?.competencies || []) levels[c.category] = Math.max(levels[c.category] || 0, c.level || 0);
  const dateStr = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return [
    "SECONDMISSION — MENTOR BRIEFING (safe civilian profile only)",
    `Generated ${dateStr} · screened for sensitive details before generation`,
    "",
    `CIVILIAN TITLE: ${r?.civilian_title || "—"}`,
    "",
    `SUMMARY: ${r?.civilian_summary || "—"}`,
    "",
    "STRENGTHS:",
    ...(r?.competencies || []).map((c) => `  • ${c.name} (${c.category}, L${c.level}/5) — ${c.civilian_equivalent}`),
    "",
    "DOMAIN SNAPSHOT: " + RADAR_CATS.map((c) => `${c} L${levels[c]}`).join(" · "),
    "",
    "RESUME BULLETS:",
    ...(r?.resume_bullets || []).map((b) => `  • ${b}`),
    "",
    "TARGET ROLES:",
    ...(r?.role_matches || []).map((m) => `  • ${m.title} (${m.fit}% fit)`),
    "",
    "NOTE: Opportunities referenced by SecondMission are sample/demo data pending verified feeds.",
    "The veteran owns this briefing — nothing was stored or sent anywhere.",
  ].join("\n");
}
