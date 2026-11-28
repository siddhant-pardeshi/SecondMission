# Privacy Regression Matrix — SecondMission

**Run:** 29 Nov 2026 (pre-event) · **Sensitive fixture:** the built-in "Signals Naik — Privacy Guard demo" example, which deliberately contains:

- Operation name — `Operation Rhino`
- Unit designation — `unit 22`
- Equipment serial — `serial number AX4471KQ`
- Movement detail — `movement schedule`

**Reporting contract:** redaction reports expose **categories + counts only** (`lib/guardrail.js` returns `{ cat, count }`; no sample field exists anywhere in the codebase).

| # | Surface | Must contain | Must NOT contain | Result |
|---|---------|--------------|------------------|--------|
| 1 | Client preview (input screen, `screenText(text)`) | categories + counts, █ blocks in textarea | raw sensitive strings outside the user's own editing box | ✅ PASS |
| 2 | Browser-direct BYOK payload (`buildTranslatePrompt(sanitized)`) | sanitized text only | `Rhino`, `unit 22`, `AX4471KQ`, `movement schedule` | ✅ PASS — prompt is built from `sanitized` exclusively |
| 3 | Server `/api/translate` request body | `text: sanitized` (defense-in-depth re-screen server-side) | raw sensitive strings | ✅ PASS — page sends `sanitized`; server re-screens |
| 4 | Server `/api/translate` response `findings` | `{cat, count}` | any `sample` field | ✅ PASS |
| 5 | Chat message path (`Chatbot.send`) | sanitized echo + category-only guard note | raw echo of sensitive input | ✅ PASS — user bubbles show sanitized text |
| 6 | Chat prompt history (BYOK + server) | per-message `screenText().sanitized` | raw history strings | ✅ PASS — `safeHistory` in `callAI` |
| 7 | `/api/ai` response findings | `{cat, count}` | samples | ✅ PASS |
| 8 | Resume `.md` export | civilian content only | sensitive strings, guard internals | ✅ PASS — export built from structured result |
| 9 | Mentor briefing export | civilian content only + demo-data note | sensitive strings | ✅ PASS |
| 10 | localStorage | bot positions, BYOK key, splash flag | service records, chat transcripts, results | ✅ PASS — nothing else persisted |
| 11 | Model-output rendering | React text nodes only (`fmt()` uses no `dangerouslySetInnerHTML`) | raw HTML injection | ✅ PASS |
| 12 | Server-side endpoint safety | compile-time literal endpoint in `lib/llm.js` | env/user-derived URLs | ✅ PASS — unchanged |

**Re-run procedure:** set the sensitive fixture as input → complete translation → grep every artifact (chat transcript state, exported `.md`/`.txt`, network payloads via DevTools) for `Rhino` / `unit 22` / `AX4471KQ` / `movement schedule` — all must be absent outside the user's own pre-submit editing box.
