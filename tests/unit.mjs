// SecondMission unit test suite — run: node tests/unit.mjs
// Covers: voice command grammar, exporters, guardrail contract, opportunity matcher.

import { matchCommand, timeWish } from "../lib/voice.js";
import { buildResumeMd, buildMentorBriefing } from "../lib/exporters.js";
import { screenText, mergeFindings } from "../lib/guardrail.js";
import { matchOpportunities } from "../lib/opportunities.js";

let pass = 0;
let total = 0;
function t(name, cond) {
  total++;
  if (cond) {
    pass++;
    console.log("PASS | " + name);
  } else {
    console.log("FAIL | " + name);
  }
}

// 1. Command grammar regression (17 intents)
const T = [
  ["hey jarvis translate this", "translate"],
  ["read the summary", "readSummary"],
  ["what are my strengths", "readStrengths"],
  ["open mission control", "chatOpen"],
  ["close the chat", "chatClose"],
  ["print it", "print"],
  ["download resume", "exportResume"],
  ["play some lofi", "musicOn"],
  ["stop the music", "musicOff"],
  ["switch to hindi", "setLangHi"],
  ["load example two", "loadExample"],
  ["start over", "reset"],
  ["clear the input", "clearInput"],
  ["stop listening", "stopListening"],
  ["what is the time", "time"],
  ["help", "help"],
  ["what can you do", "help"],
  ["tell me my name", null],
];
for (const [inp, expected] of T) {
  t("cmd: " + inp, (matchCommand(inp)?.id || null) === expected);
}
t("example arg extraction", matchCommand("load example four")?.args?.n === 4);

// 2. Exporters on a fixture
const fixture = {
  civilian_title: "Operations Supervisor",
  civilian_summary: "14y logistics.",
  competencies: [{ name: "Supply Chain & Logistics", civilian_equivalent: "Inventory ops", category: "Operations", level: 5 }],
  resume_bullets: ["Led daily ops"],
  role_matches: [{ title: "Fleet Coordinator", fit: 88 }],
};
const md = buildResumeMd(fixture);
t("resume md has title + bullets", md.includes("Operations Supervisor") && md.includes("Led daily ops"));
const brief = buildMentorBriefing(fixture);
t("briefing has demo-data note", brief.includes("sample/demo data") && brief.includes("Fleet Coordinator"));
t("briefing has domain snapshot", brief.includes("Operations L5"));

// 3. Guardrail contract: categories + counts ONLY
const g = screenText("Operation Rhino, unit 22 movement schedule, serial AX4471KQ");
t("guardrail: 4 categories", g.findings.length === 4);
t("guardrail: no sample field", !("sample" in (g.findings[0] || {})));
t("guardrail: counts summed to 4", g.findings.reduce((s, f) => s + f.count, 0) === 4);
t("guardrail: sanitized has blocks, no raw", g.sanitized.includes("█") && !g.sanitized.includes("Rhino"));
t("mergeFindings adds counts", mergeFindings([[{ cat: "Operation name", count: 1 }], [{ cat: "Operation name", count: 2 }]])[0].count === 3);

// 4. Opportunity matcher sanity
const m = matchOpportunities(fixture);
t("opportunities: >0 matches, sorted desc", m.length > 0 && m[0].fit >= (m[1]?.fit || 0));
t("opportunities: fit capped at 96", m.every((o) => o.fit <= 96));

// 5. Time wishes
t("wish: morning", timeWish(new Date(2026, 10, 29, 9, 0)) === "Good morning");
t("wish: afternoon", timeWish(new Date(2026, 10, 29, 15, 0)) === "Good afternoon");
t("wish: evening", timeWish(new Date(2026, 10, 29, 20, 0)) === "Good evening");
t("wish: late night", timeWish(new Date(2026, 10, 29, 2, 0)) === "Burning the midnight oil");

console.log("");
console.log(pass + "/" + total + " unit tests passed" + (pass === total ? " ✓" : " ✗ — FIX REQUIRED"));
process.exit(pass === total ? 0 : 1);
