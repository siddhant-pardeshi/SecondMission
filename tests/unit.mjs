// SecondMission unit test suite — run: npm test (node tests/unit.mjs)
// Covers: voice command grammar, exporters, guardrail contract (incl. PII +
// lowercase variants + deepScreen), rate limiter, opportunity matcher,
// language fallbacks (Hindi/Marathi), time wishes, ElevenLabs TTS core
// (request validation, length limit, server config, friendly errors), and
// the anthem (cue sheet, captions, timing helpers, story data, voice commands).

import { readFileSync } from "node:fs";
import { matchCommand, timeWish, COMMAND_HELP } from "../lib/voice.js";
import { ANTHEM, CUES, SECTION_TITLES, TEASER, activeLines, buildSrt, buildVtt, captionEntries, chronological, fmtClock, isChant, lineIndexAt, sectionAt, splitCaption, teaserTime, validateCues, wrapRuns, srtTime, vttTime } from "../lib/anthem.js";
import { elTtsEndpoint, validateTtsRequest, elConfig, buildElPayload, mapUpstreamError, MAX_TTS_CHARS } from "../lib/tts.js";
import { clampPos, loadDockPrefs, saveDockPrefs, isPanelPlaced, DOCK_STORE_KEY, LEGACY_KEYS, DEFAULT_PREFS } from "../lib/dockPrefs.js";
import { TOUR_STEPS, guideAnswer, STARTERS } from "../lib/guideContent.js";
import { buildResumeMd, buildMentorBriefing } from "../lib/exporters.js";
import { screenText, deepScreen, mergeFindings } from "../lib/guardrail.js";
import { checkRateLimit } from "../lib/rateLimit.js";
import { matchOpportunities } from "../lib/opportunities.js";
import { localTranslate } from "../lib/demoMode.js";
import { isChatShortcut } from "../lib/shortcuts.js";
import { ABOUT, ALT_TEXT, LANGUAGE_NOTES, STORY, VOICE_NOTES } from "../lib/anthemStory.js";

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
  ["play the anthem", "anthemPlay"],
  ["Jarvis, stop the anthem!", "anthemStop"],
  ["play music", "musicOn"],
  ["music on", "musicOn"],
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

// 4. Example pathways — signals, provenance, honest framing
const m = matchOpportunities(fixture);
t("pathways: >0 matches, sorted by signals", m.length > 0 && m[0].hits >= (m[1]?.hits || 0));
t("pathways: strength bands only — never percentages", m.every((o) => ["Strong signals", "Some signals", "Worth exploring"].includes(o.strength) && o.fit === undefined));
t("pathways: every lane carries an official-source URL", m.every((o) => /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/.test(o.url)));
t("pathways: every lane is labelled sample + has a verify note", m.every((o) => typeof o.note === "string" && o.note.length > 10));
t("pathways: no unverifiable employer-specific listings", m.every((o) => !/amazon|flipkart|tata|mahindra|l&t|hcltech|infosys|gsk|apollo/i.test(o.org)));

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
  ["एंथम बजाओ", "anthemPlay"],
  ["एंथम बंद", "anthemStop"],
  ["anthem bajao", "anthemPlay"],
  ["anthem band", "anthemStop"],
];
for (const [inp, expected] of ML) {
  t("cmd hi/roman: " + inp, (matchCommand(inp)?.id || null) === expected);
}
t("example arg: उदाहरण दो", matchCommand("उदाहरण दो")?.args?.n === 2);
t("cancel outranks stopListening", matchCommand("stop speaking")?.id === "cancel");

// 7. ElevenLabs TTS core — endpoint allowlist (server-side URL builder)
t("EL: valid voice id builds endpoint", elTtsEndpoint("FGY2WhTYpPnrIDTdsKH5") === "https://api.elevenlabs.io/v1/text-to-speech/FGY2WhTYpPnrIDTdsKH5");
t("EL: rejects empty voice id", elTtsEndpoint("") === null);
t("EL: rejects junk voice id", elTtsEndpoint("has space!!") === null);
t("EL: rejects path traversal", elTtsEndpoint("../../secret") === null);
t("EL: rejects query injection", elTtsEndpoint("FGY2WhTYpPnrIDTdsKH5?x=1") === null);

// 7b. TTS request validation — invalid input, length limit, language
t("TTS: rejects missing text", validateTtsRequest({}) .ok === false);
t("TTS: rejects non-string text", validateTtsRequest({ text: 42 }).ok === false);
t("TTS: rejects empty text", validateTtsRequest({ text: "" }).ok === false);
t("TTS: rejects whitespace-only text", validateTtsRequest({ text: "   \n  " }).ok === false);
t("TTS: rejects text over 1200 chars", validateTtsRequest({ text: "a".repeat(MAX_TTS_CHARS + 1) }).ok === false);
t("TTS: accepts exactly 1200 chars", validateTtsRequest({ text: "a".repeat(MAX_TTS_CHARS) }).ok === true);
t("TTS: trims surrounding whitespace", validateTtsRequest({ text: "  hello  " }).text === "hello");
t("TTS: default language is en", validateTtsRequest({ text: "hi" }).lang === "en");
t("TTS: accepts en/hi/mr", ["en", "hi", "mr"].every((l) => validateTtsRequest({ text: "x", lang: l }).lang === l));
t("TTS: normalizes language case", validateTtsRequest({ text: "x", lang: "HI" }).lang === "hi");
t("TTS: rejects unsupported language", validateTtsRequest({ text: "x", lang: "fr" }).ok === false);

// 7c. Outbound payload — text is capped before it ever reaches the provider
const longPayload = buildElPayload("b".repeat(1500));
t("TTS: payload text capped at 1200", longPayload.text.length === 1200);
t("TTS: payload model defaults to turbo v2.5", buildElPayload("hi").model_id === "eleven_turbo_v2_5");

// 7d. Server config — key/voice read from env ONLY, never hardcoded
const savedEnv = { k: process.env.ELEVENLABS_API_KEY, v: process.env.ELEVENLABS_VOICE_ID, m: process.env.ELEVENLABS_MODEL_ID };
process.env.ELEVENLABS_API_KEY = "";
delete process.env.ELEVENLABS_API_KEY;
t("EL config: missing env → not configured", elConfig() === null);
process.env.ELEVENLABS_API_KEY = "test-only-fake-key-value";
process.env.ELEVENLABS_VOICE_ID = "has space!!";
t("EL config: malformed voice id → not configured", elConfig() === null);
process.env.ELEVENLABS_VOICE_ID = "FGY2WhTYpPnrIDTdsKH5";
const cfg = elConfig();
t("EL config: valid env → configured", cfg !== null && cfg.key === "test-only-fake-key-value" && cfg.voiceId === "FGY2WhTYpPnrIDTdsKH5");
t("EL config: model defaults to turbo v2.5", cfg.model === "eleven_turbo_v2_5");
process.env.ELEVENLABS_MODEL_ID = "eleven_flash_v2_5";
t("EL config: model override honored", elConfig().model === "eleven_flash_v2_5");
if (savedEnv.k === undefined) delete process.env.ELEVENLABS_API_KEY; else process.env.ELEVENLABS_API_KEY = savedEnv.k;
if (savedEnv.v === undefined) delete process.env.ELEVENLABS_VOICE_ID; else process.env.ELEVENLABS_VOICE_ID = savedEnv.v;
if (savedEnv.m === undefined) delete process.env.ELEVENLABS_MODEL_ID; else process.env.ELEVENLABS_MODEL_ID = savedEnv.m;

// 7e. Friendly upstream errors — static strings, never echo credentials
const err401 = mapUpstreamError(401);
t("EL errors: 401 is friendly + fallback language", typeof err401 === "string" && err401.includes("system voice"));
t("EL errors: no key material in messages", ["sk_", "xi-api-key", "test-only-fake-key-value"].every((bad) => !err401.includes(bad)));
t("EL errors: 429 mentions credits", mapUpstreamError(429).includes("credits"));
t("EL errors: 422 mentions misconfig", mapUpstreamError(422).includes("isconfigured"));
t("EL errors: 5xx → service unavailable", mapUpstreamError(503).includes("unavailable"));

// 8. Dock preferences — validation, clamping, legacy migration
t("dock: clamp keeps position inside viewport", (() => {
  const c = clampPos(5000, 5000, 64, 800, 600);
  return c.x === 800 - 64 - 10 && c.y === 600 - 64 - 10;
})());
t("dock: clamp floors at margin", clampPos(-500, -500, 64, 800, 600).x === 10 && clampPos(-500, -500, 64, 800, 600).y === 10);
t("dock: clamp rejects NaN → sensible default", clampPos("abc", undefined, 64, 800, 600).x > 0);
t("dock: tiny viewport never traps at negative", clampPos(0, 0, 64, 40, 40).x >= 10);
const fakeStore = (() => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
})();
fakeStore.setItem(LEGACY_KEYS[0], '{"x":1,"y":2}');
fakeStore.setItem(LEGACY_KEYS[1], '{"x":1,"y":2}');
const loaded = loadDockPrefs(1000, 800, fakeStore);
t("dock: legacy split keys are migrated away", fakeStore.getItem(LEGACY_KEYS[0]) === null);
t("dock: empty store → default position + prefs", loaded.prefs.effects === false && loaded.prefs.sound === false);
t("dock: corrupt JSON → safe defaults", (() => {
  fakeStore.setItem(DOCK_STORE_KEY, "{not json");
  const l = loadDockPrefs(1000, 800, fakeStore);
  return JSON.stringify(l.pos) === JSON.stringify({ x: 1000 - 64 - 20, y: 800 - 64 - 96 }) && l.prefs.showMascot === true;
})());
t("dock: stale off-screen position is clamped on load", (() => {
  fakeStore.setItem(DOCK_STORE_KEY, JSON.stringify({ v: 1, pos: { x: 99999, y: -999 }, prefs: {} }));
  const l = loadDockPrefs(1000, 800, fakeStore);
  return l.pos.x <= 1000 - 64 && l.pos.y >= 10;
})());
t("dock: prefs sanitize unknown fields", (() => {
  fakeStore.setItem(DOCK_STORE_KEY, JSON.stringify({ v: 1, pos: { x: 100, y: 100 }, prefs: { effects: false, evil: "x" } }));
  const l = loadDockPrefs(1000, 800, fakeStore);
  return l.prefs.effects === false && !("evil" in l.prefs) && l.prefs.sound === DEFAULT_PREFS.sound;
})());
t("dock: save → load roundtrip keeps clamped pos", (() => {
  saveDockPrefs({ x: 120, y: 90 }, { effects: false }, fakeStore);
  const l = loadDockPrefs(1000, 800, fakeStore);
  return l.pos.x === 120 && l.pos.y === 90 && l.prefs.effects === false;
})());
t("dock: a mobile sheet counts as placed (chat is visible)", isPanelPlaced(true, null));
t(
  "dock: desktop panel is placed only with a measured position",
  isPanelPlaced(false, { left: 10, top: 10 }) && !isPanelPlaced(false, null)
);

// 9. Guide content — real-feature contract
t("guide: every tour step targets a real selector shape", TOUR_STEPS.every((s) => /^[.#][A-Za-z-]/.test(s.target)));
t("guide: every tour step has EN + HI + MR copy", TOUR_STEPS.every((s) => s.title?.en && s.title?.hi && s.title?.mr && s.body?.en && s.body?.hi && s.body?.mr));
t("guide: tour steps are split across both views", TOUR_STEPS.some((s) => s.view === "input") && TOUR_STEPS.some((s) => s.view === "result"));
t("guide: result steps use real CommandCenter ids", TOUR_STEPS.filter((s) => s.view === "result").every((s) => ["#cc-id", "#cc-st", "#cc-ev", "#cc-cp", "#cc-op", "#cc-ho"].includes(s.target)));
t("guide: all starters have localized labels", STARTERS.every((s) => s.en && s.hi && s.mr));
t("guide: answers exist for every starter except tour", STARTERS.filter((s) => s.id !== "tour").every((s) => guideAnswer(s.id, "en") && guideAnswer(s.id, "hi") && guideAnswer(s.id, "mr")));
t("guide: unknown id → null", guideAnswer("does-not-exist") === null);
t("guide: language fallback to EN", guideAnswer("guard", "xx") === guideAnswer("guard", "en"));
t("guide: tour includes the safety-boundary step", TOUR_STEPS.some((s) => s.target === ".safe-warning" && /never|do not enter/i.test(s.body.en)));
t("guide: no combat-era copy remains", !/war room|tank|missile|soldier/i.test(JSON.stringify(TOUR_STEPS) + STARTERS.map((s) => s.en).join(" ")));

// 10. Keyboard shortcut grammar — ⌘K / Ctrl+K only, never a browser combo
t("shortcut: ctrl+k opens the guide", isChatShortcut({ key: "k", ctrlKey: true }));
t("shortcut: meta+k (shifted K) opens the guide", isChatShortcut({ key: "K", metaKey: true }));
t("shortcut: plain k stays in the text field", !isChatShortcut({ key: "k" }));
t(
  "shortcut: alt/shift combos are left to the browser",
  !isChatShortcut({ key: "k", ctrlKey: true, shiftKey: true }) &&
    !isChatShortcut({ key: "k", metaKey: true, altKey: true })
);
t("shortcut: other keys and missing events are ignored", !isChatShortcut({ key: "j", ctrlKey: true }) && !isChatShortcut(null));

// 11. Anthem — cue sheet, captions, timing helpers and the story behind the song
{
  const L = chronological(CUES);
  const disk = (p) => readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
  t("anthem: lib mirror is identical to public/anthem/cues.json", JSON.stringify(CUES) === JSON.stringify(JSON.parse(disk("../public/anthem/cues.json"))));
  t("anthem: cue sheet passes validation", validateCues(CUES).length === 0);
  t("anthem: validator rejects a broken cue sheet", validateCues({ ...CUES, creator: "S Pardeshi", duration: 20 }).length >= 2);
  t("anthem: creator spelled exactly, everywhere", CUES.creator === "Siddhant Pardeshi" && ANTHEM.creator === "Siddhant Pardeshi");
  t("anthem: 50–60 s and 120–130 BPM", CUES.duration >= 50 && CUES.duration <= 60 && CUES.bpm >= 120 && CUES.bpm <= 130);
  t("anthem: the hook lands inside the first 1.5 s", L[0].start <= 1.5 && /secondmission/i.test(L[0].caption));
  const named = L.filter((l) => /siddhant pardeshi/i.test(l.caption));
  t(
    "anthem: creator named exactly four times — tag, chorus, bridge, end card",
    named.length === 4 &&
      named[0].kind === "tag" &&
      named[0].start < 3 &&
      named[1].kind === "anthem" &&
      named[1].start < 30 &&
      named[2].kind === "anthem" &&
      named[2].start > 40 &&
      named[3].caption === "Built by Siddhant Pardeshi" &&
      named[3] === L[L.length - 1]
  );
  const all = L.map((l) => l.caption).join("\n").toLowerCase();
  t("anthem: says the four required phrases", ["privacy guard", "secondmission", "skills to careers", "siddhant pardeshi"].every((p) => all.includes(p)));
  t(
    "anthem: no sensitive, combat, job-promise or medical wording",
    !/\b(operation|operations|unit|battalion|brigade|regiment|deployment|classified|rank|weapon|rifle|kill|battle|combat|salary|guarantee|disability|ptsd|compensation)\b/.test(all) &&
      !/war(?! room)/.test(all) // "Opportunity War Room" is the product's own feature name
  );
  t(
    "anthem: Indian-language lines carry their English meaning on screen",
    LANGUAGE_NOTES.length === 2 &&
      LANGUAGE_NOTES.every((n) => {
        const l = L.find((x) => x.id === n.id);
        return l && /[ऀ-ॿ]/.test(l.caption) && l.caption.includes("(" + n.language + ")");
      })
  );
  t(
    "anthem: every section has a title and a full story entry",
    CUES.sections.length === 9 &&
      CUES.sections.every((s) => SECTION_TITLES[s.name] && STORY.some((x) => x.name === s.name && x.feature && x.visual.length > 80 && x.audio.length > 60))
  );
  t("anthem: every line kind has a voice note", L.every((l) => VOICE_NOTES[l.kind]));
  t(
    "anthem: alt text exists for every picture and names the creator where the credit is in the picture",
    [ALT_TEXT.poster, ALT_TEXT.social, ALT_TEXT.gif, ALT_TEXT.teaser].every((a) => a.length > 60) &&
      [ALT_TEXT.poster, ALT_TEXT.social, ALT_TEXT.gif].every((a) => a.includes("Siddhant Pardeshi"))
  );
  t(
    "anthem: the three facts about the song are written, and never promise reach",
    ABOUT.length === 3 &&
      ABOUT.every((f) => f.label && f.text.length > 80) &&
      ABOUT[0].text.includes("Written for this project") &&
      ABOUT[1].text.includes("no unit") &&
      !/viral/i.test(ABOUT.map((f) => f.text).join(" "))
  );

  t("anthem: lineIndexAt finds the line that has started at t", lineIndexAt(CUES, -1) === -1 && L.every((l, i) => lineIndexAt(CUES, l.start + 0.01) === i));
  t("anthem: sectionAt resolves by time", sectionAt(CUES, 0).name === "hook" && sectionAt(CUES, 10).name === "guard" && sectionAt(CUES, CUES.duration - 0.1).name === "finale");
  t("anthem: the spoken tag and the chant under it are on screen together", activeLines(CUES, 2.5).length === 2);
  t(
    "anthem: the teaser maps its cut time onto the song",
    teaserTime(0) === 0 && teaserTime(3.871) === 19.355 && Math.abs(teaserTime(TEASER.duration) - 27.097) < 1e-6 && Math.abs(TEASER.duration - 11.613) < 1e-6
  );

  const entries = captionEntries(CUES);
  t(
    "anthem: clock and caption timestamps",
    fmtClock(0) === "0:00" &&
      fmtClock(59.965) === "0:59" &&
      fmtClock(61.2) === "1:01" &&
      srtTime(58.5) === "00:00:58,500" &&
      srtTime(3661.234) === "01:01:01,234" &&
      vttTime(0) === "00:00:00.000" &&
      vttTime(59.965) === "00:00:59.965"
  );
  t(
    "anthem: caption entries are in time order, marked for song and speech, and end with the fade",
    entries.length === L.length + 1 &&
      entries.every((c, i) => i === 0 || c.start >= entries[i - 1].start) &&
      entries[0].text === "♪ SecondMission! ♪" &&
      entries.some((c) => c.text === "Siddhant Pardeshi") &&
      entries[entries.length - 1].text === "[music fades out]" &&
      entries[entries.length - 1].start === L[L.length - 1].end
  );
  const srt = buildSrt(CUES);
  const vtt = buildVtt(CUES);
  t(
    "anthem: SRT is numbered and well-formed",
    srt.startsWith("1\n00:00:00,000 --> 00:00:00,968\n♪ SecondMission! ♪\n") &&
      (srt.match(/-->/g) || []).length === entries.length &&
      srt.includes("37\n00:00:56,371 --> 00:00:58,500\nBuilt by Siddhant Pardeshi")
  );
  t(
    "anthem: WebVTT has its header, the creator and full timestamps",
    vtt.startsWith("WEBVTT\n") &&
      vtt.includes("Creator: Siddhant Pardeshi") &&
      vtt.split("\n").filter((x) => x.includes("-->")).every((x) => /^\d{2}:\d{2}:\d{2}\.\d{3} --> \d{2}:\d{2}:\d{2}\.\d{3}$/.test(x))
  );
  t("anthem: committed caption files match the cue sheet", disk("../public/anthem/anthem.srt") === srt && disk("../public/anthem/anthem.vtt") === vtt);

  const len10 = (s) => s.length * 10;
  const plain = (lines) => lines.map((l) => l.map((w) => w.text).join(" ")).join(" / ");
  t(
    "anthem: caption wrap keeps word spacing and can balance two lines",
    plain(wrapRuns([{ text: "aa bb cc dd e" }], 90, len10)) === "aa bb cc / dd e" && plain(wrapRuns([{ text: "aa bb cc dd e" }], 90, len10, 3, true)) === "aa bb / cc dd e"
  );
  t("anthem: wrapped words carry their x offset", wrapRuns([{ text: "aa bb cc" }], 90, len10)[0].map((w) => w.x).join(",") === "0,30,60");
  t("anthem: wrap respects maxLines", wrapRuns([{ text: "aa bb cc dd e" }], 40, len10, 1).length === 1);
  const sc = splitCaption("Privacy Guard — your story's screened");
  t(
    "anthem: feature name, dash and phrase split into coloured runs",
    sc.map((r) => r.color).join(",") === "key,dash,text" && sc.map((r) => r.text).join(" ") === "Privacy Guard — your story's screened"
  );
  const sj = splitCaption("JARVIS speaks English, Hindi, Marathi");
  t("anthem: a bare feature name is the key run", sj.length === 2 && sj[0].text === "JARVIS" && sj[0].color === "key" && sj[1].text === "speaks English, Hindi, Marathi");
  t("anthem: an ordinary line is one run", splitCaption("You led, you trained, you kept the pace").length === 1);
  t("anthem: calls and responses are chants, verses are not", isChant({ kind: "call" }) && isChant({ kind: "response" }) && !isChant({ kind: "lead" }));
  t(
    "anthem: every asset path is under /anthem",
    Object.values(ANTHEM).filter((v) => typeof v === "string" && v.startsWith("/")).every((v) => v.startsWith("/anthem"))
  );
  t("anthem: JARVIS help lists the anthem commands", COMMAND_HELP.includes("Play the anthem") && COMMAND_HELP.includes("Stop the anthem"));
}

console.log("");
console.log(pass + "/" + total + " unit tests passed" + (pass === total ? " - ALL GREEN" : " - FIX REQUIRED"));
process.exit(pass === total ? 0 : 1);
