<div align="center">

# SecondMission

**A privacy-conscious prototype that helps veterans turn high-level service experience into editable civilian-career drafts.**

It does not decide anything for you. It drafts, you review.

[Live prototype](https://secondmission.vercel.app) · [Final deck (PDF)](docs/pitch/SecondMission_Pune_Hacks_Final.pdf) · [Walkthrough video](docs/walkthrough.mp4) · [Source](https://github.com/siddhant-pardeshi/SecondMission)

<img src="docs/pitch/deck-preview.png" alt="SecondMission final deck, slide 3: the safe user journey" width="72%" />

*Pune Hacks 2026 · PS 08 (Military · Veterans & Transition) · Nerds Room × PW IOI*

</div>

---

## The honest one-liner

A resume draft tool with a privacy boundary: it warns against sensitive input, reduces obvious sensitive patterns with a first-pass screen, and always hands the draft back to you for review. **The screen cannot guarantee safety, and the tool is not an eligibility decision or a replacement for a career counsellor.**

## Judge walkthrough (60 seconds, safe data only)

1. Open the [live prototype](https://secondmission.vercel.app). A short skippable intro plays once (Skip button or Escape; skipped entirely for reduced-motion users).
2. Read the red warning above the field: *do not enter classified, unit, deployment, movement, operational, or other sensitive service information.*
3. Press the **safety demo** example card. Its details are obviously fictional and labelled as such. Watch the screen reduce them to █ blocks, by category.
4. Press **Translate**. The draft (civilian title, summary, competencies, resume bullets) is generated and labelled **review before sharing**.
5. Scroll the Command Center: Skill Passport, strengths, **Example pathways** (sample data, each lane links to its official source), 30/60/90 campaign, and a Human Handoff briefing you can export.
6. In the chat guide, ask "What is Privacy Guard?" for the plain-language version.

Everything above works without any API key, network provider, or account.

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

**Not implemented / not claimed:** live verified opportunity feeds, verified placement outcomes, native-speaker-validated translations, eligibility decisions, or any partnership or endorsement.

## Privacy and data-flow boundary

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

## Run and verify

```bash
git clone https://github.com/siddhant-pardeshi/SecondMission.git
cd SecondMission && npm install
npm test          # 117/117 passing in the final checkout (command is the source of truth, not a badge)
npm run build     # production build; /api/tts is registered as a server-only route
npm run dev       # http://localhost:3000
```

`node tests/unit.mjs` covers the voice command grammar, the sensitive-screen contract (categories and counts only), safe-input copy, pathway provenance (official URLs required, no percentages), dock preference clamping, and the TTS server config boundary.

Optional server keys live in `.env.local` (git-ignored) and are documented in `.env.example`. Nothing in the client reads them.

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

## Pilot and evaluation roadmap

No impact is claimed yet. The planned, consent-based evaluation:

1. A 4-week pilot with 10–15 veteran participants, written consent, fictional data first.
2. Measures: drafts completed; user-rated clarity of the wording; counsellor review time per draft versus a plain resume.
3. Interviews and placements reported only where consent and appropriate follow-up exist.
4. Scale moves: verified opportunity feeds with last-checked dates, native-speaker localization review, a published data-handling and escalation page.

## Deck and media

- [Final deck, 9 slides (PDF)](docs/pitch/SecondMission_Pune_Hacks_Final.pdf) · [editable PPTX](docs/pitch/SecondMission_Pune_Hacks_Final.pptx) — every slide visually QA'd from the rendered export.
- [Walkthrough video (3:23)](docs/walkthrough.mp4) — recorded before the final responsible-design pass; the current UI is the source of truth where they differ.
- [`assets/pune-hacks-2026/`](assets/pune-hacks-2026) — build-room photos from the event.

## Credits and context

Built at [Pune Hacks 2026](https://luma.com/8hp1sxzr) — Nerds Room × PW IOI, Hadapsar, Pune · 29 November 2026 · PS 08 (Military · Veterans & Transition).

Built for veterans translating a career, with review always in their hands.
