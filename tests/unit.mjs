// SecondMission unit test suite — run: npm test (node tests/unit.mjs)
// Covers: voice command grammar, exporters, guardrail contract (incl. PII +
// lowercase variants + deepScreen), rate limiter, opportunity matcher,
// language fallbacks (Hindi/Marathi), time wishes.

import { matchCommand, timeWish, elEndpoint } from "../lib/voice.js";
import { buildResumeMd, buildMentorBriefing } from "../lib/exporters.js";
import { screenText, deepScreen, mergeFindings } from "../lib/guardrail.js";
import { checkRateLimit } from "../lib/rateLimit.js";
import { matchOpportunities } from "../lib/opportunities.js";
import { localTranslate } from "../lib/demoMode.js";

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

// 1. Command grammar regression (18 cases)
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

// 3b. Expanded guard: lowercase ops + PII
const g2 = screenText("planned operation rhino quietly, email me at vet.x@gmail.com or call 9876543210, service no AX12345, stay at 12 MG Road colony lane");
t("lowercase operation caught", g2.findings.some((f) => f.cat === "Operation name"));
t("email caught", g2.findings.some((f) => f.cat === "Contact (email)"));
t("phone caught", g2.findings.some((f) => f.cat === "Contact (phone)"));
t("service identifier caught", g2.findings.some((f) => f.cat === "Service identifier"));
t("address-ish caught", g2.findings.some((f) => f.cat === "Address detail"));
t("PII sanitized out", !/gmail\.com|9876543210|MG Road/.test(g2.sanitized));
t("clean text passes untouched", screenText("Led a supply team for 12 years and managed inventory.").safe === true);

// 3c. deepScreen — server boundary canonicalization
const nested = {
  text: "Served with Operation Rhino unit 22",
  profile: { civilian_summary: "Great with email a@b.com", deep: { deeper: ["x".repeat(2000), "unit 7"] } },
  history: [{ role: "user", text: "movement schedule attached" }, { role: "user", text: "ok" }],
};
const ds = deepScreen(nested, { maxStr: 1200 });
t("deepScreen: top string sanitized", !ds.sanitized.text.includes("Rhino"));
t("deepScreen: nested email gone", !JSON.stringify(ds.sanitized).includes("a@b.com"));
t("deepScreen: long string truncated", ds.truncated > 0 && JSON.stringify(ds.sanitized).length < JSON.stringify(nested).length);
t("deepScreen: nested unit caught", ds.findings.some((f) => f.cat === "Unit designation"));
t("deepScreen: history screened", !ds.sanitized.history[0].text.includes("movement schedule"));

// 3d. Rate limiter
const fakeReq = { headers: { get: () => "1.2.3.4, proxy" } };
const r1 = checkRateLimit(fakeReq, { limit: 3, windowMs: 60000, key: "test-a" });
const r2 = checkRateLimit(fakeReq, { limit: 3, windowMs: 60000, key: "test-a" });
const r3 = checkRateLimit(fakeReq, { limit: 3, windowMs: 60000, key: "test-a" });
const r4 = checkRateLimit(fakeReq, { limit: 3, windowMs: 60000, key: "test-a" });
t("rate limit: first 3 pass", r1.ok && r2.ok && r3.ok);
t("rate limit: 4th blocked with retryAfter", !r4.ok && r4.retryAfter > 0);
t("rate limit: other key unaffected", checkRateLimit(fakeReq, { limit: 3, windowMs: 60000, key: "test-b" }).ok);

// 4. Opportunity matcher sanity
const m = matchOpportunities(fixture);
t("opportunities: >0 matches, sorted desc", m.length > 0 && m[0].fit >= (m[1]?.fit || 0));
t("opportunities: fit capped at 96", m.every((o) => o.fit <= 96));

// 5. Language fallbacks — Marathi must never leak Hindi phrasing
const mr = localTranslate("सेना में 12 साल हवलदार रहा। गोदाम का सामान मैनेज किया, 9 की टीम लीड की।", "mr");
t("marathi: summary is Marathi", mr.civilian_summary.includes("शिस्तबद्ध") || mr.civilian_summary.includes("सेवा"));
t("marathi: no Hindi-only 4th bullet", !mr.resume_bullets.some((b) => b.includes("की जिम्मेदारियाँ")));
t("marathi: marathi bullet present", mr.resume_bullets.some((b) => b.includes("जबाबदाऱ्या")));
const hi = localTranslate("सेना में 12 साल हवलदार रहा।", "hi");
t("hindi: hindi bullet intact", hi.resume_bullets.some((b) => b.includes("जिम्मेदारियाँ")));

// 6. Time wishes
t("wish: morning", timeWish(new Date(2026, 10, 29, 9, 0)) === "Good morning");
t("wish: afternoon", timeWish(new Date(2026, 10, 29, 15, 0)) === "Good afternoon");
t("wish: evening", timeWish(new Date(2026, 10, 29, 20, 0)) === "Good evening");
t("wish: late night", timeWish(new Date(2026, 10, 29, 2, 0)) === "Burning the midnight oil");

// 6b. Multilingual command grammar (HI / Devanagari + Roman variants)
const ML = [
  ["अनुवाद करो", "translate"],
  ["सारांश पढ़ो", "readSummary"],
  ["मदद", "help"],
  ["गाना बजाओ", "musicOn"],
  ["गाना बंद", "musicOff"],
  ["चैट खोलो", "chatOpen"],
  ["चुप हो जाओ", "cancel"],
  ["stop speaking", "cancel"],
  ["translate karo", "translate"],
  ["summary padho", "readSummary"],
  ["music chalu", "musicOn"],
  ["chup ho jao", "cancel"],
];
for (const [inp, expected] of ML) {
  t("cmd hi/roman: " + inp, (matchCommand(inp)?.id || null) === expected);
}
t("example arg: उदाहरण दो", matchCommand("उदाहरण दो")?.args?.n === 2);
t("cancel outranks stopListening", matchCommand("stop speaking")?.id === "cancel");

// 7. ElevenLabs voice config
t("EL: valid voice id builds endpoint", elEndpoint("FGY2WhTYpPnrIDTdsKH5") === "https://api.elevenlabs.io/v1/text-to-speech/FGY2WhTYpPnrIDTdsKH5");
t("EL: rejects empty voice id", elEndpoint("") === null);
t("EL: rejects junk voice id", elEndpoint("has space!!") === null);
t("EL: rejects path traversal", elEndpoint("../../secret") === null);

console.log("");
console.log(pass + "/" + total + " unit tests passed" + (pass === total ? " ✓" : " ✗ — FIX REQUIRED"));
process.exit(pass === total ? 0 : 1);
