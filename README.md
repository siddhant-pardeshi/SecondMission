<div align="center">

<img src="assets/banner.svg" alt="SecondMission — animated banner" width="100%" />

# 🎖️ SECONDMISSION

### *Your service skills, translated.*

[![Next.js 14](https://img.shields.io/badge/Next.js-14-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![React 18](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Privacy screen](https://img.shields.io/badge/🛡_First_pass_screen-Visible_in_UI-35d07f)](#privacy-and-data-flow-boundary)
[![Voice EN·HI·MR](https://img.shields.io/badge/Voice-EN·हिंदी·मराठी-f5a623)](#-voice-commands-cheat-sheet)
[![Anthem](https://img.shields.io/badge/🎵_ANTHEM-60s_original_song-f5a623)](#anthem)
[![Live on Vercel](https://img.shields.io/badge/▲_LIVE-secondmission.vercel.app-black?logo=vercel)](https://secondmission.vercel.app)

**PS 08 — Military · Veterans & Transition** · Nerds Room × PW IOI · Pune Hacks 2026

*A privacy-conscious prototype that helps veterans turn high-level service experience into editable civilian-career drafts. It drafts, you review.*

<div align="center">

<a id="start"></a>

## ⚡ Everything in one click

[![LIVE PROTOTYPE](https://img.shields.io/badge/%F0%9F%8C%90%20LIVE_PROTOTYPE-secondmission.vercel.app-5B8CFF?style=for-the-badge)](https://secondmission.vercel.app)
[![WATCH](https://img.shields.io/badge/%E2%96%B6%20WATCH_TOUR-3%3A23_VIDEO-FF3D8B?style=for-the-badge)](docs/walkthrough.mp4)
[![DECK](https://img.shields.io/badge/%F0%9F%93%84%20DECK-9_SLIDES_PDF-FFC35C?style=for-the-badge)](docs/pitch/SecondMission_Pune_Hacks_Final.pdf)

[![EDIT](https://img.shields.io/badge/%E2%9C%8F%EF%B8%8F_EDIT-DECK_PPTX-8B5CF6?style=for-the-badge)](docs/pitch/SecondMission_Pune_Hacks_Final.pptx)
[![VERIFY](https://img.shields.io/badge/%E2%9C%85%20VERIFY-164%2F164_TESTS-35D07F?style=for-the-badge)](#verify)
[![PRIVACY](https://img.shields.io/badge/%F0%9F%9B%A1%20PRIVACY-DATA_FLOW_BOUNDARY-0B8F6B?style=for-the-badge)](#privacy)

| I want to… | One click |
|---|---|
| **Try it now** | [🌐 Live prototype](https://secondmission.vercel.app) — safe input → review the warning → edit the draft |
| **Read the report** | [📑 Project report](docs/REPORT.md) — abstract → architecture → privacy → tests → honest limits |
| **Listen to the anthem** | [🎵 Play it in the app](https://secondmission.vercel.app/anthem) — 60-second original song, one click, synced lyrics · [lyrics](docs/anthem/LYRICS.md) |
| **Watch** | [▶️ 3:23 walkthrough](docs/walkthrough.mp4) · [teaser GIF](assets/walkthrough-teaser.gif) · [anthem video](public/anthem/anthem-vertical.mp4) |
| **Present** | [📄 Final deck, PDF (9 slides)](docs/pitch/SecondMission_Pune_Hacks_Final.pdf) · [✏️ editable PPTX](docs/pitch/SecondMission_Pune_Hacks_Final.pptx) · [slide preview](#deck) |
| **Check it's real** | [✅ Verify: `npm test` 164/164](#verify) · [🛡 privacy & data-flow boundary](#privacy) · [what is implemented vs claimed](#implemented) |
| **See the build story** | [📸 Event photos + clip](#built-live) · [🎙 voice-command cheat sheet](#voice) · [architecture](#architecture) |
| **Run it myself** | [⚙️ 3 local commands](#verify) · [`.env.example`](.env.example) · [privacy test matrix](docs/PRIVACY_REGRESSION.md) |
| **Where it goes next** | [🗺 pilot + evaluation roadmap](#roadmap) |

</div>

<div align="center">

**Jump to:** [⚡ one-click access](#start) · [📑 project report](docs/REPORT.md) · [🎵 the anthem](#anthem) · [▶️ walkthrough](#watch) · [✅ what's genuinely implemented](#implemented) · [🛡 privacy &amp; data flow](#privacy) · [🎙 voice commands](#voice) · [📄 deck](#deck) · [📸 built at the event](#built-live) · [⚙️ run &amp; verify](#verify) · [🏛 architecture](#architecture) · [🗺 roadmap](#roadmap)

</div>

</div>

---

<a id="anthem"></a>

## 🎵 THE ANTHEM — “Skills to Careers”, 60 seconds, made for this project

*Your service skills, translated — sung.*

<table>
<tr>
<td width="300" valign="top">

[![Silent loop of the anthem's opening: the SecondMission emblem appears and the words “SecondMission!” and “Skills to careers!” flash up, ending on the credit “Created by Siddhant Pardeshi”.](public/anthem/anthem-teaser.gif)](public/anthem/anthem-vertical.mp4)

<sub><b>👆 The loop is silent — tap it for the full song.</b></sub>

</td>
<td valign="top">

**An original anthem-pop song with a call-and-response chorus.** In one minute it walks the whole journey — service skills a résumé cannot show, Privacy Guard, voice in English, Hindi and Marathi, the Skill Passport, the Opportunity War Room and Mission Control — and ends by handing control back to the veteran.

🎧 **Play it:** [in the app — one click, with synced lyrics](https://secondmission.vercel.app/anthem) · [vertical video, 1080×1920, captions burned in](public/anthem/anthem-vertical.mp4) · [landscape teaser, 12 s](public/anthem/anthem-teaser.mp4) · [song (MP3)](public/anthem/anthem.mp3) · [instrumental (MP3)](public/anthem/anthem-instrumental.mp3)

In the app, press **▶ ANTHEM** in the top bar — or say **“play the anthem”** to JARVIS.

✍️ **Written, composed, animated and built by [Siddhant Pardeshi](https://github.com/siddhant-pardeshi).** 124 BPM · 0:59 · 30 lines · every instrument synthesised in code, every voice synthetic (text-to-speech).

📄 [Lyrics](docs/anthem/LYRICS.md) · [full transcript with on-screen and sound descriptions](docs/anthem/TRANSCRIPT.md) · captions [WebVTT](public/anthem/anthem.vtt) / [SRT](public/anthem/anthem.srt) · [storyboard](docs/anthem/STORYBOARD.md) · [asset manifest](docs/anthem/MANIFEST.md) · [how it is made](scripts/anthem/README.md)

🧾 **Original and responsible by design.** An original composition: nothing is copied from any reference — no melody, lyric, chord progression, character or shot. The song describes service only in plain, high-level words (*led, trained, kept the pace*): no units, missions or operational details, no job promises, no medical advice. The pathways are called *“to verify”* in the lyric itself.

♿ **Works for everyone.** Captions are part of the picture. Nothing autoplays — sound starts only when you press play. A reduced-motion setting gets the audio with a still poster. Where video cannot play, as in this README, you get a silent loop and direct links; inside the app the player falls back to the MP3 with captions.

</td>
</tr>
</table>

### What the song walks through

| Time | Scene | Product feature it stands for | The line |
|---|---|---|---|
| 0:00 | Hook | The name and the promise | “SecondMission!” — “Skills to careers!” · *Siddhant Pardeshi* |
| 0:03 | Verse | Service skills a civilian résumé cannot show | “You led, you trained, you kept the pace” |
| 0:07 | Privacy Guard | On-device screening before anything is translated | “Privacy Guard — your story's screened” |
| 0:13 | Voice | JARVIS voice control and spoken intake in three languages | “JARVIS speaks English, Hindi, Marathi” · “मैं सुन रही हूँ — I'm listening” |
| 0:19 | Chorus | The translation: story → skills → résumé → roles | “SecondMission!” — “Skills to careers!” |
| 0:27 | Your toolkit | Skill Passport · Translation Trace · Readiness Compass · recruiter-ready evidence | “Skill Passport — all your strengths” |
| 0:34 | Opportunity War Room | Example pathways to verify · 30/60/90 plan · Human Handoff | “pathways to verify” · “30 · 60 · 90” · “War Room — honest lanes” |
| 0:42 | Mission Control | Application kit · skill-gap plan · ATS support · mock interview · your own key · offline | “your own key, your own choice — offline” · “Siddhant Pardeshi — you stay in control” |
| 0:52 | Finale | The sign-off | “SecondMission — this one's for you” · “Built by Siddhant Pardeshi” |

---

<a id="watch"></a>

<div align="center">

## ▶️ WATCH THE WALKTHROUGH — 3:23, the whole journey on camera

<a href="docs/walkthrough.mp4"><img src="assets/walkthrough-teaser.gif" alt="SecondMission walkthrough teaser — click to watch the full narrated tour" width="52%" /></a>

<sub><b>👆 Tap the teaser — the full narrated tour plays right here on GitHub.</b><br/>
Safe intake → screening status → editable draft → Skill Passport → pathways → Human Handoff.<br/>
<i>Recorded before the final responsible-design pass — the live prototype is the source of truth where they differ.</i></sub>

</div>

---

<div align="center">
<img src="assets/event-banner-animated.gif" alt="Pune Hacks 2026 — animated event banner" width="62%" />
<br/><sub><b>The arena.</b> Cinematically animated from the official event artwork.</sub>
<br/>
<img src="assets/event-banner.avif" alt="Pune Hacks 2026 — official event banner" width="46%" />
<br/><sub><i>Official static banner · Pune Hacks 2026 · 29 November · PW IOI Pune · ₹10L+ prize pool · 8 impact-driven problem statements. SecondMission took PS 08.</i></sub>
</div>

---

## The honest one-liner

A resume-draft tool with a privacy boundary: it warns against sensitive input, reduces obvious sensitive patterns with a first-pass screen, and always hands the draft back to you for review. **The screen cannot guarantee safety, and the tool is not an eligibility decision or a replacement for a career counsellor.**

## Judge walkthrough (60 seconds, safe data only)

1. Open the [live prototype](https://secondmission.vercel.app). A short skippable intro plays once (Skip button or Escape; skipped entirely for reduced-motion users).
2. Read the red warning above the field: *do not enter classified, unit, deployment, movement, operational, or other sensitive service information.*
3. Press the **safety demo** example card. Its details are obviously fictional and labelled as such. Watch the screen reduce them to █ blocks, by category.
4. Press **Translate**. The draft (civilian title, summary, competencies, resume bullets) is generated and labelled **review before sharing**.
5. Scroll the Command Center: Skill Passport, strengths, **Example pathways** (sample data, each lane links to its official source), 30/60/90 campaign, and a Human Handoff briefing you can export.
6. Open the chat guide with **Ctrl/⌘ K** (or the floating guide, or “open mission control” by voice) and ask "What is Privacy Guard?" for the plain-language version.

Everything above works without any API key, network provider, or account.

<a id="implemented"></a>

## What is genuinely implemented

| Capability | Status in this build |
|---|---|
| Typed and spoken intake (EN / Hindi / Marathi) | Shipped. Browser speech capture; typing is the privacy-default. Multilingual quality is prototype-grade. |
| Safe-input warning above the field | Shipped. Names what never belongs in the field. |
| First-pass sensitive-detail screen | Shipped. Reduces obvious patterns to █ blocks, reports categories and counts only. Labelled: processing, not a guarantee. |
| Editable career draft | Shipped. Generated locally or via a configured provider; labelled review before sharing. |
| Demo-safe offline fallback | Shipped. Deterministic prototype drafts when no AI key is configured. Not live AI, and labelled as such. |
| Example pathways | Shipped as sample data. Three lanes point at real public programs (DGR, Railway RRB ESM quota, NSDC RPL), each with an official-source link to verify. Matching shows qualitative signals, not percentages. |
| Optional AI paths | Shipped. Bring-your-own key (browser-direct) or server key; the optional ElevenLabs human voice runs through a server-side proxy so the key never reaches the browser. |
| Guide, tour, voice commands, sound cues | Shipped, all optional and off by default where they could distract. |
| Original anthem + in-app player | Shipped. A 60-second original song and animation with burned-in captions, played from a one-click player with a synced lyric sheet, a shareable `/anthem` page, and “play the anthem” by voice. Nothing autoplays; reduced-motion gets audio with a still poster. The singing is synthetic and roughly in tune (median pitch error 0.34 semitones) — see [how it is made](scripts/anthem/README.md). |

**Not implemented / not claimed:** live verified opportunity feeds, verified placement outcomes, native-speaker-validated translations, eligibility decisions, or any partnership or endorsement.

<a id="privacy"></a>

## Privacy and data-flow boundary

<div align="center">

<img src="assets/privacy-flow.svg" alt="Animated diagram of the data flow: text you type is screened on your device by Privacy Guard; only the screened draft travels to this app's server and on to the configured AI provider. An optional personal key runs straight from your browser to the provider and never touches this server. Nothing is stored." width="90%" />

<sub>The moving picture and the text below describe the same boundary.</sub>

</div>

```
your browser                          this app's server        third parties
────────────────                      ─────────────────        ──────────────
text you type (screened as you type)
   ↓ translate pressed
screened draft ──────────────────→  /api/translate ────→  the configured AI provider
                                                          (server key if configured)
your own key (optional) ─────────→  provider directly from the browser, key never touches this server
human voice (optional) ──────────→  /api/tts only; the ElevenLabs key stays in server env vars
```

- **Stays in your browser:** the draft while you work, your language choice, any keys or preferences you explicitly save in the guide settings.
- **What can be sent:** the screened draft, to the configured AI provider, when you press translate or use a coach action.
- **What is not stored:** no accounts, no server-side persistence, no analytics; the server keeps no copy of drafts.
- **Limits, stated in-product:** screening is processing and cannot guarantee safety; drafts are review-before-sharing; pathways are sample data.

Demo data in this repo is fictional or high-level. The safety-demo example is labelled fictional in its own button text.

<a id="voice"></a>

## 🎙 Voice commands cheat sheet

<div align="center">
<img src="assets/commands.svg" alt="Voice command cheat sheet — English, Hindi and Hinglish commands" width="76%" />
<br/><sub>Optional JARVIS-style control: one microphone at a time, "help" lists everything, stop-speaking always wins. Voice input uses your browser's speech service; typing stays the privacy-default.</sub>
</div>

<a id="deck"></a>

## Deck

<div align="center">
<a href="docs/pitch/SecondMission_Pune_Hacks_Final.pdf"><img src="docs/pitch/deck-preview.png" alt="SecondMission final deck, slide 3: the safe user journey" width="72%" /></a>
<br/><sub><b>Final deck, 9 slides</b> — every slide render-checked. <a href="docs/pitch/SecondMission_Pune_Hacks_Final.pdf"><b>PDF</b></a> · <a href="docs/pitch/SecondMission_Pune_Hacks_Final.pptx"><b>PPTX</b></a></sub>
</div>

<a id="built-live"></a>

## 📸 Built live at the event

<div align="center">

| | |
|---|---|
| <img src="assets/pune-hacks-2026/pune-hacks-room.jpeg" alt="The Pune Hacks build room" width="100%" /> | <img src="assets/pune-hacks-2026/pune-hacks-team-01.jpeg" alt="Team at work during the build" width="100%" /> |
| <img src="assets/pune-hacks-2026/pune-hacks-team-02.jpeg" alt="Team SecondMission on submission day" width="100%" /> | <img src="assets/pune-hacks-2026/pune-hacks-in-motion.gif" alt="Build day in motion" width="100%" /> |

<sub>Hadapsar, Pune · 29 November 2026 · six hours, one safe-by-design prototype.</sub>

</div>

<a id="verify"></a>

## Run and verify

```bash
git clone https://github.com/siddhant-pardeshi/SecondMission.git
cd SecondMission && npm install
npm test          # 164/164 passing in the final checkout (the command is the source of truth, not a badge)
npm run build     # production build; /api/tts is registered as a server-only route, /anthem as a static page
npm run dev       # http://localhost:3000
```

`node tests/unit.mjs` covers the voice command grammar, the sensitive-screen contract (categories and counts only), safe-input copy, pathway provenance (official URLs required, no percentages), dock preference clamping, the TTS server config boundary, and the anthem (cue sheet, caption files, timing, responsible-lyric checks).

Optional server keys live in `.env.local` (git-ignored) and are documented in `.env.example`. Nothing in the client reads them.

<a id="architecture"></a>

## Architecture (what a reviewer needs)

```mermaid
flowchart LR
    A["Typed / spoken input<br/>EN · HI · MR"] --> B["Safe-input warning<br/>+ first-pass screen"]
    B -->|"screened draft (still: screen is not a guarantee)"| C["Translation<br/>server key, or your key, or demo-safe mode"]
    B -.->|"categories + counts only"| R["Visible warning report"]
    C --> D["Editable draft<br/>labelled review before sharing"]
    D --> P["Example pathways<br/>sample data + official links"]
    D --> X["Local export<br/>.md resume · print · briefing"]
```

- `app/page.jsx` — safe intake, warning, screening status, single persistent tree (chat state survives view changes)
- `components/MascotDock.jsx` — optional guide: anchored chat, drag with pointer capture, keyboard move, bottom sheet on mobile
- `components/TourLayer.jsx` — optional spotlight tour over real UI elements; never performs actions for you
- `lib/guardrail.js` — the screen: regex categories + counts only, no samples echoed anywhere
- `lib/opportunities.js` — sample pathways, official-source links, keyword-overlap signals (no percentages)
- `app/api/tts/route.js` + `lib/tts.js` — server-side ElevenLabs proxy; key lives only in env vars
- `components/AnthemPlayer.jsx` + `app/anthem/page.jsx` — the anthem player (dialog, transport, synced lyrics) and its shareable page
- `lib/anthem.js` + `lib/anthemCues.js` — the song's timing, caption builder and validation; the cue sheet mirrored from `public/anthem/cues.json`
- `scripts/anthem/` + `docs/anthem/` — how the song and picture are rebuilt, and the written material around them
- `docs/UI_SYSTEM.md` — the design system behind the interface · `docs/PRIVACY_REGRESSION.md` — the privacy test matrix

<a id="roadmap"></a>

## Pilot and evaluation roadmap

No impact is claimed yet. The planned, consent-based evaluation:

1. A 4-week pilot with 10–15 veteran participants, written consent, fictional data first.
2. Measures: drafts completed; user-rated clarity of the wording; counsellor review time per draft versus a plain resume.
3. Interviews and placements reported only where consent and appropriate follow-up exist.
4. Scale moves: verified opportunity feeds with last-checked dates, native-speaker localization review, a published data-handling and escalation page.

## Credits and context

Built at [Pune Hacks 2026](https://luma.com/8hp1sxzr) — Nerds Room × PW IOI, Hadapsar, Pune · 29 November 2026 · PS 08 (Military · Veterans & Transition).

The anthem [“Skills to Careers”](docs/anthem/LYRICS.md) — words, music, animation and code — is by **Siddhant Pardeshi**. Its voices are synthetic and its instruments are synthesised; no samples or stock footage.

Built for veterans translating a career, with review always in their hands.
