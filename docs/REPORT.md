# SecondMission — Project Report

| | |
|---|---|
| **Project** | SecondMission — *Your service skills, translated* |
| **Problem statement** | PS 08 — Military · Veterans &amp; Transition |
| **Event** | [Pune Hacks 2026](https://luma.com/8hp1sxzr) — Nerds Room × PW IOI, Hadapsar, Pune · 29 November 2026 |
| **Author** | **Siddhant Pardeshi** — words, music, animation, design and code |
| **Live prototype** | <https://secondmission.vercel.app> |
| **Repository** | <https://github.com/siddhant-pardeshi/SecondMission> |
| **Stack** | Next.js 14 (App Router) · React 18 · zero runtime dependencies beyond the framework |
| **Verification** | `npm test` → **164/164** · `npm run build` → clean · [report PDF deck](SecondMission_Pune_Hacks_Final.pdf) |

---

## 1. Abstract

SecondMission is a privacy-conscious web prototype that helps military veterans translate high-level service experience into civilian-career material — a résumé draft, a skill passport, example pathways and interview preparation — while keeping review in the veteran's hands. A first-pass screen (Privacy Guard) reduces obvious sensitive details to category-labelled blocks before anything leaves the device. The prototype is voice-first in English, Hindi and Marathi, works with no API key in demo-safe mode, and ships with an original 60-second animated anthem that states the product's promise in plain words.

## 2. Problem and users

A service career builds real, senior-level competence — leading teams, running logistics, training people — but a civilian résumé filter cannot read that vocabulary, and veterans are often advised to undersell it. Existing tools either demand storytelling the user may not feel safe doing (service details can be operationally sensitive), or produce generic output the user cannot inspect or correct.

The users this prototype is shaped around:

- a transitioning service member who must produce civilian-facing documents without exposing operational details;
- a career counsellor or mentor who needs an editable draft, not a black box;
- a recruiter who needs plain, verifiable civilian language.

**Design stance:** *it drafts, you review.* The tool never submits anything on the user's behalf, never invents eligibility, and never promises outcomes.

## 3. What the system does (all shipped in this build)

| Capability | Status and evidence |
|---|---|
| Typed and spoken intake — EN / हिंदी / मराठी | Browser speech capture; typing is the privacy-default. Multilingual quality is prototype-grade. |
| Safe-input warning above the field | Names exactly what never belongs in the field, before typing. |
| **Privacy Guard** — first-pass screen | Reduces obvious sensitive patterns to █ blocks; reports **categories and counts only** — no samples echoed anywhere (`lib/guardrail.js`). Labelled in-product: *processing, not a guarantee*. |
| Editable career draft | Civilian title, summary, competencies, résumé bullets — always labelled *review before sharing*. |
| Demo-safe offline mode | Deterministic prototype drafts with **no API key, no account, no network provider**. |
| Example pathways | Sample data only: three lanes pointing at real public programs (DGR, Railway RRB ESM quota, NSDC RPL), each with an official-source link. Qualitative signals, never percentages (`lib/opportunities.js`). |
| Optional AI paths | Bring-your-own key (browser-direct, key never touches the server) or a server key; optional ElevenLabs human voice runs through a server-side proxy (`app/api/tts`). |
| Mission guide | Spotlight tour over the real UI, anchored chat dock (drag / keyboard-movable, mobile sheet), 30+ voice commands, help in three languages. |
| Original anthem + in-app player | 60-second original song and animation, one-click player with synced lyrics, shareable [`/anthem`](https://secondmission.vercel.app/anthem) page — see §9. |

**Not implemented / not claimed:** live verified opportunity feeds, verified placement outcomes, native-speaker-validated translations, eligibility decisions, partnerships or endorsements.

## 4. System architecture

```mermaid
flowchart LR
    A["Typed / spoken input<br/>EN · HI · MR"] --> B["Safe-input warning<br/>+ Privacy Guard screen"]
    B -->|"screened draft (screen is not a guarantee)"| C["Translation<br/>server key, your key, or demo-safe mode"]
    B -.->|"categories + counts only"| R["Visible warning report"]
    C --> D["Editable draft<br/>labelled review before sharing"]
    D --> P["Example pathways<br/>sample data + official links"]
    D --> X["Local export<br/>.md résumé · print · briefing"]
```

Key components (repository paths):

| Layer | Files | Role |
|---|---|---|
| Intake & single-page app | `app/page.jsx` | Safe intake, warning, screening status, one persistent UI tree |
| Screen | `lib/guardrail.js` | Regex categories + counts only; unit-tested contract incl. "no samples echoed" |
| Voice | `lib/voice.js` | 30+ command grammar in EN/HI/MR incl. anthem and music control |
| Optional AI | `lib/llm.js`, `lib/byok.js`, `lib/demoMode.js` | Provider calls, browser-direct BYOK, deterministic offline fallback |
| TTS proxy | `app/api/tts/route.js`, `lib/tts.js` | ElevenLabs server-side; key lives only in env vars; strict payload validation |
| Guide | `components/MascotDock.jsx`, `components/TourLayer.jsx`, `lib/guideContent.js` | Anchored dock, spotlight tour, EN/HI/MR copy |
| Anthem | `components/AnthemPlayer.jsx`, `app/anthem/page.jsx`, `lib/anthem*.js` | Player, shareable page, timing/caption/validation single-source-of-truth |
| Design system | `app/globals.css`, `docs/UI_SYSTEM.md` | Tokens, dark theme, reduced-motion behaviour |

The full data-flow picture, animated: [assets/privacy-flow.svg](../assets/privacy-flow.svg).

## 5. Privacy and data-flow boundary

- **Stays in the browser:** the draft while you work, language choice, saved preferences, and any personal key you explicitly store.
- **What can leave:** the screened draft, to the configured AI provider, when the user presses translate or a coach action.
- **What never leaves via this app:** the raw unscreened story as a background process, personal keys (BYOK goes browser → provider directly), the ElevenLabs key (server env vars only).
- **What is never stored:** no accounts, no server-side persistence, no analytics.
- **Stated in-product:** screening is processing and cannot guarantee safety; drafts are review-before-sharing; pathways are sample data.

Regression evidence for this boundary: [docs/PRIVACY_REGRESSION.md](PRIVACY_REGRESSION.md) (unit-tested: category/count contract, no sample echo, PII patterns caught, rate limits).

## 6. Accessibility

- Captioned media: the anthem ships with burned-in captions **and** sidecar WebVTT/SRT plus a full text transcript with visual and sound descriptions ([docs/anthem/TRANSCRIPT.md](anthem/TRANSCRIPT.md)).
- Nothing autoplays with sound; `prefers-reduced-motion` switches the app and the player to static/still experiences (the README banner artwork honours it too).
- Dialog semantics: focus trap, Escape closes the top layer only, focus restored to the opener, body scroll lock.
- Keyboard: Cmd/Ctrl K opens the guide; voice commands and the tour are optional and off by default where they could distract.
- Known gap: multilingual TTS quality is prototype-grade; Hindi/Marathi lines are not native-speaker validated.

## 7. Voice interface

One microphone at a time; "help" lists every command; stop-speaking always wins. Command families: translate, summary, strengths, mission control, music and vibe soundtracks, **anthem** ("play the anthem" / "एंथम बजाओ" / "anthem band"), example loading, printing, export, language switching, time, guide. The grammar is unit-tested per language, including romanised Hinglish.

## 8. Original media: the anthem "Skills to Careers"

An original 60-second anthem-pop song (124 BPM, 0:59) with call-and-response chorus, plain-English verses and one Hindi and one Marathi line that carry on-screen English meaning. Every instrument is synthesised in code; every voice is synthetic (text-to-speech) and pitch-tracked to the melody (median error ≈ 0.42 semitones — roughly in tune, not studio-grade, stated openly). The 9:16 master carries burned-in captions; the player offers video/audio modes with synced lyric sheets and click-to-seek.

- Deliverables: vertical master (1080×1920), landscape teaser, silent GIF loop, MP3 + instrumental, WebVTT/SRT, poster, OG card.
- Written material: [lyrics](anthem/LYRICS.md) · [transcript](anthem/TRANSCRIPT.md) · [storyboard](anthem/STORYBOARD.md) · [asset manifest](anthem/MANIFEST.md) · [how it is made](../scripts/anthem/README.md).
- Originality: nothing is copied, sampled or derived from any reference material; service is described only in plain high-level words (led, trained, kept the pace); no units, no operational detail, no job promises, no medical advice; pathways are called "to verify" in the lyric itself.
- In-app: top-bar **▶ ANTHEM** button, or say *"play the anthem"*. Only one sound source plays at a time; the anthem ducks while the assistant speaks.

## 9. Verification and test evidence

| Check | Command / method | Result |
|---|---|---|
| Unit tests | `npm test` (`tests/unit.mjs`) | **164/164 passed** — voice grammar (EN/HI/MR/romanised), screen contract, pathway provenance, dock prefs, TTS boundary, anthem cues/captions/timing/responsible-lyric rules |
| Production build | `npm run build` | Clean; `/` and `/anthem` static, `/api/*` server routes |
| Source hygiene | `git diff --check` | Clean |
| Browser suite (production server, headless Chromium/Edge) | scripted Playwright probes | **35/35** — playback from click, 9:16 fill, lyric seek, Escape/focus/scroll-lock, resume, mute, audio-only swap, single-sound-source coordination, mobile layout, `/anthem` metadata + no autoplay, reduced-motion path, media served `206` with correct MIME |
| Dev-mode console | `next dev` probes across `/`, dialog flow, `/anthem`, example→translate | No errors or warnings |
| Icon | `GET /favicon.ico`, `/icon.png` | `200`, correct MIME, link tags injected; console clean |
| README rendering | GitHub Markdown API render | All anchors resolve; every local reference resolves to a tracked file |

## 10. Honest limitations

1. The screen **cannot guarantee** safety — it is a first-pass reducer with a visible report, labelled as such in-product.
2. Drafts are prototype-grade and **must be reviewed**; the tool is not an eligibility decision and not a career counsellor.
3. Pathways are **sample data** pointing at official sources for verification; there is no live feed and no placement claim.
4. Translations and the anthem's Hindi/Marathi lines are not native-speaker validated.
5. The singing is synthetic and roughly in tune; the mix was verified by measurement, not by a mastering engineer.
6. No impact study has been run yet — see the consent-based roadmap below.

## 11. Deployment

- Production: **Vercel**, <https://secondmission.vercel.app> — static pages + serverless API routes; no database, no server-side storage.
- Secrets: optional server keys live in `.env.local` (git-ignored), documented in [`.env.example`](../.env.example); nothing in the client reads them.
- Reproduce locally: `git clone → npm install → npm test → npm run build → npm run dev`.

## 12. Roadmap (planned, consent-based — no impact claimed yet)

1. A 4-week pilot with 10–15 veteran participants; written consent; fictional data first.
2. Measures: drafts completed; user-rated clarity; counsellor review time per draft versus a plain résumé.
3. Interviews/placements reported only with consent and appropriate follow-up.
4. Scale moves: verified opportunity feeds with last-checked dates; native-speaker localization review; a published data-handling and escalation page.

## Appendix: repository map

```
app/            routes: / (single-page app), /anthem, /api/{translate,tts,ai}
components/     AnthemPlayer · AnthemShowcase · CommandCenter · Mascot · MascotDock · TourLayer · TranslationReveal
lib/            guardrail · voice · llm · byok · demoMode · opportunities · tts · anthem timing/cues/story
docs/           REPORT (this file) · UI_SYSTEM · PRIVACY_REGRESSION · anthem/{LYRICS,TRANSCRIPT,STORYBOARD,MANIFEST} · pitch deck
public/anthem/  media masters + captions + cue sheet
scripts/anthem/ full reproducible pipeline: synthesis → vocal tuning → render → captions → docs
assets/         README artwork (banner, animated diagrams, event media, teaser)
tests/          unit.mjs — the 164-check contract
```

## Credits

Built at [Pune Hacks 2026](https://luma.com/8hp1sxzr) — Nerds Room × PW IOI · PS 08. The anthem and all code, design and documentation by **Siddhant Pardeshi**. Built for veterans translating a career, with review always in their hands.
