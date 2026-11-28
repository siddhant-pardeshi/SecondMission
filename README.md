<div align="center">

<img src="assets/banner.svg" alt="SecondMission — animated banner" width="100%" />

# 🎖️ SECONDMISSION

### *Your service skills, translated.*

[![Next.js 14](https://img.shields.io/badge/Next.js-14-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![React 18](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Provider-Agnostic AI](https://img.shields.io/badge/AI-Provider--Agnostic-8b5cf6)](#-the-ai-core)
[![Privacy Guard](https://img.shields.io/badge/🛡_Privacy_Guard-Built--In-35d07f)](#-privacy-guard--the-boss-feature)
[![Voice EN·HI·MR](https://img.shields.io/badge/Voice-EN·हिंदी·मराठी-f5a623)](#-multilingual-voice)
[![Pune Hacks 2026](https://img.shields.io/badge/Pune_Hacks_2026-PS_08_ Winner_Build-ff3d8b)](#-built-for)

**PS 08 — Military · Veterans & Transition** · Nerds Room × PW IOI · Pune Hacks 2026

* speak or type a veteran's service record → get a civilian career, out the other side.

</div>

---

<div align="center">
<img src="assets/event-banner.avif" alt="Pune Hacks 2026 — official event banner" width="72%" />
<br/><sub><b>The arena.</b> Pune Hacks 2026 · 29 November · PW IOI Pune · ₹10L+ prize pool · 8 impact-driven problem statements. We took the one nobody else dared to touch.</sub>
</div>

---

## 🎬 What is SecondMission?

> A Havildar with **14 years** of experience running depot inventory, coordinating convoys and
> leading a nine-person team writes **"labourer"** on his resume — because nobody ever taught him
> the *civilian words* for what he did.
>
> **SecondMission fixes the translation.**

Speak or type your service record — in **English, Hindi or Marathi** — and watch it become:

- 🧭 a **competency radar** across 6 civilian domains
- 📄 a **recruiter-ready resume** with achievement bullets
- 🎯 **matched civilian roles** with fit scores
- ✅ **verified opportunities** — DGR-empanelled employers, Railway ESM quotas, NSDC certifications
- 📋 a one-click **resume export**

…all while a built-in **🛡 Privacy Guard** makes sure classified service details *never* reach the AI.

---

## 🛡 Privacy Guard — the boss feature

The problem statement says: ***"Never request classified or operational details."***
We didn't put that on a slide — **we built it into the product**, and it runs on stage:

```jsonc
// INPUT (deliberately sensitive, from our live demo)
"Served 10 years as Naik in Army signals... Operation Rhino, unit 22 movement
 schedule, serial number AX4471KQ."

// OUTPUT — intercepted BEFORE any AI processing
{
  "redacted_count": 4,
  "findings": [
    { "cat": "Operation name",   "sample": "Operation Rhino" },
    { "cat": "Unit designation", "sample": "unit 22" },
    { "cat": "Equipment serial", "sample": "serial number AX4471KQ" },
    { "cat": "Movement detail",  "sample": "movement schedule" }
  ]
}
```

Sensitive spans are **replaced with █ blocks**, the veteran sees *exactly* what was redacted and
why, and only sanitized text continues down the pipeline. The guard is plain regex — auditable,
O(n), zero-dependency, and it runs **client-side for instant feedback** *and* server-side as the
authoritative gate.

```
input → [ 🛡 screenText() ] → sanitized text only → [ AI / offline engine ] → profile
             ↑ visible in the UI          ↑ operational details never leave this point
```

---

## ⚡ Features, in depth

| Feature | What it does | Why it matters |
|---|---|---|
| 🛡 **Privacy Guard** | Detects + redacts unit numbers, operation names, deployment dates, grid refs, serials, movement details — pre-AI | PS 08's #1 safety rule enforced *in product*. Responsible design you can watch. |
| 🎙 **Voice-first (EN/HI/MR)** | Browser Speech API (`en-IN / hi-IN / mr-IN`) captures spoken service records; TTS reads the summary back | Most veterans speak better than they type — and vernacular voice = accessibility, not a gimmick. |
| 📊 **Competency radar** | Service experience mapped to 6 civilian domains — Leadership · Operations · Technical · Safety · Communication · Administration | Makes invisible military capability *visible* to recruiters in one glance. |
| 📄 **Resume translation** | Military duties → civilian skill language + achievement bullets, exportable as `.md` | The actual barrier: recruiter-keyword translation. One click. |
| 🎯 **Role matching** | Deterministic scoring against civilian role families (Operations Supervisor, Safety Officer, Maintenance Lead…) | Transparent fit scores — not a black box. |
| ✅ **Verified opportunities** | Seeded demo dataset referencing real programs: **DGR empanelment, RRB ESM quota, NSDC RPL**, veteran hiring tracks | Honest today, feed-connected in production — the sustainability loop from the PS. |
| ⚡ **Offline-proof demo mode** | No API key? Provider down? Venue Wi-Fi dead? A deterministic dictionary translator produces the full structured profile | The pitch **cannot die**. The amber "offline" dot states it honestly. |
| 🤖 **AI Career Coach** | Context-aware chatbot ("Mission Control") that sees your live profile and answers resume/interview/strategy questions | A coach that knows *your* translation, not a generic bot. |
| 📝 **AI Cover Letter · 💼 LinkedIn About · 🚀 Elevator Pitch** | One-tap generators from the translated profile | The full application kit, not just a resume. |
| 🎯 **AI Skill Gap Analyzer** | Vs any target role: what transfers, what's missing + cheapest ways to close, 30-day plan | Turns a gap into a mission plan. |
| 🔍 **AI ATS Keyword Audit** | Headline rewrite, 12–15 keywords, ATS score + 2 fixes | Beats the resume filter bots. |
| 🎤 **AI Mock Interview** | 5 role-specific questions, what each really tests, answer frameworks from your real experience | Practice that uses *your* story. |
| 🔑 **BYOK — free & paid keys** | Paste your own API key (Groq / OpenRouter free tiers, OpenAI, Z.ai GLM, custom endpoints) in the UI. Key lives **only in your browser**, talks **directly to your provider** — never through our server. Connection test included. | Users bring their own AI; free tiers make it $0 forever. |
| 🧠 **12-emotion mascot coach** | The chatbot is a draggable beret-soldier bot with **12 distinct emotions** — one per user move: idle·happy·excited·thinking·proud·surprised·concerned·encouraging·celebrating·sleepy·love·curious — with a live emotion caption strip | UI that reacts like a character, not a widget. Drag it anywhere. |

---

## 🧠 The AI core

**Provider-agnostic by design** — every OpenAI-protocol provider (OpenAI, Z.ai GLM, Groq, Together,
OpenRouter…) speaks the same chat-completions endpoint. Switching providers = editing **one string
literal**:

```js
// lib/llm.js — the ONLY place the endpoint exists
const ENDPOINT = "https://api.openai.com/v1/chat/completions";
```

- **SSRF-safe by construction**: the endpoint is a compile-time literal — no URL is ever derived
  from env, config, or user input. Environment supplies only credentials + model name.
- **Strict schema output**: the translation engine must return validated JSON
  (`competencies[]`, `resume_bullets[]`, `role_matches[]`) — malformed output falls back
  gracefully, never crashes.
- **Three-layer fallback**: AI engine → offline dictionary translator → client-side translator.
  Something always answers.

### 🔑 Bring Your Own Key (BYOK) — free & paid

Open the chatbot → ⚙ → paste a key. That's it.

| Provider | Cost | Default model |
|---|---|---|
| **Groq** | 🆓 free tier | `llama-3.3-70b-versatile` |
| **OpenRouter** | 🆓 has free models | `meta-llama/llama-3.3-70b-instruct:free` |
| **Z.ai GLM** | 🆓 free flash | `glm-4-flash` |
| **OpenAI** | 💳 paid | `gpt-4o-mini` |
| **Custom** | any OpenAI-compatible host | your choice |

**Privacy model:** the key is stored in `localStorage` only and your browser calls the provider
**directly** — it never transits SecondMission's server. "Test" button verifies the connection
live (and the mascot celebrates when it works 🎉). No key at all? Offline mode still runs
every feature.

## 🏗 Architecture

```mermaid
flowchart LR
    A["🎙 Voice / ⌨️ Text<br/>EN · HI · MR"] --> B["🛡 Privacy Guard<br/>screenText()"]
    B -->|"sanitized text only"| C["AI Translation Engine<br/>provider-agnostic · strict JSON"]
    B -.->|"findings"| G["🟡 Redaction report<br/>shown live in UI"]
    C -->|"full schema"| D["📊 Competency Radar<br/>+ Resume + Role matches"]
    C -->|"no key / API down"| E["⚡ Offline Dictionary<br/>Translator"]
    D --> F["✅ Verified Opportunity<br/>Matching"]
    F --> H["📋 Resume Export (.md)"]
    E --> D
```

**Stateless server · zero storage · no accounts · no PII retention.** Everything a user does lives
in their browser, then evaporates.

## 🏆 Built for the rubric — not for applause

Pune Hacks 2026 judged on official weights. Here's where the build aims:

| Rubric (weight) | SecondMission's answer |
|---|---|
| **Working software (25%)** | End-to-end live journey: voice → guard → translation → radar → matches → export. All wired. |
| **Problem understanding (20%)** | The resume-translation barrier, straight from PS 08's own framing. |
| **Impact potential (20%)** | Dignity + employability for ex-servicemen; families included; PS-defined outcome metrics. |
| **Innovation & usability (15%)** | Only team on the military PS + Privacy Guard made *visible*. |
| **Feasibility & scale (10%)** | Employer/institutional subscriptions — the PS's own sustainability model. |
| **Responsible design (10%)** | Redaction-before-AI, stateless, data-minimized, vernacular accessibility. |

## 🌐 Multilingual voice

| Language | Speech input | Output |
|---|---|---|
| English | `en-IN` | EN summary + verdict |
| हिंदी | `hi-IN` | Hindi summary + verdict |
| मराठी | `mr-IN` | Marathi summary + verdict |

Job titles stay in English (recruiter convention); narrative text localizes fully.

---

## ⚙️ Run it

```bash
git clone https://github.com/siddhant-pardeshi/SecondMission.git
cd SecondMission
npm install
npm run dev        # → http://localhost:3000
```

**No API key? It still works** — the offline translator takes over automatically.
Add one to light up the full AI engine:

| Env var | Purpose |
|---|---|
| `LLM_API_KEY` | Key for any OpenAI-protocol provider |
| `LLM_MODEL` | Model id (default `gpt-4o-mini`) |
| *(endpoint)* | One literal in `lib/llm.js` — see [AI core](#-the-ai-core) |

> Try the **2nd example button** on the home screen — it deliberately contains classified details
> so you can watch the Privacy Guard eat them.

## 📁 Project structure

```
secondmission/
├── app/
│   ├── page.jsx               # cinematic UI: splash, aurora, reveals, radar, BYOK flow
│   ├── layout.jsx             # Anton/Inter display fonts
│   ├── globals.css            # GTA-VI-grade animation system (grain, sweeps, draw-ons)
│   └── api/
│       ├── translate/route.js # guardrail → LLM → fallback chain (stateless)
│       └── ai/route.js        # chat + 6 AI actions, guardrail on all free text
├── components/
│   └── Chatbot.jsx            # Mission Control: 12-emotion mascot, drag, BYOK settings
├── lib/
│   ├── guardrail.js           # 🛡 sensitive-term screening + redaction
│   ├── llm.js                 # server client (literal endpoint, SSRF-safe by construction)
│   ├── byok.js                # 🔑 browser-direct provider calls (free + paid), test
│   ├── prompts.js             # shared prompt builders (server + browser)
│   ├── offlineActions.js      # offline generators for every AI action + chat brain
│   ├── demoMode.js            # offline dictionary translator
│   └── opportunities.js       # seeded verified-opportunity dataset + matcher
└── assets/
    ├── banner.svg             # animated repo banner
    └── event-banner.avif      # official Pune Hacks 2026 banner
```

## 🗺 Roadmap

- [x] Privacy Guard + redaction report UX
- [x] Voice input (EN/HI/MR) + TTS read-back
- [x] Radar, resume, role matching, export
- [x] Offline-proof demo mode
- [ ] Verified employer & DGR feed integration (live data)
- [ ] Hindi/Marathi TTS output voices for low-literacy users
- [ ] Family-facing transition planner
- [ ] Placement-cell / ESM-cell cohort dashboard

## 📜 Responsible design commitments

1. **Never request operational details** — enforced by the guard, stated in the UI.
2. **Data minimization** — no accounts, no persistence, stateless API.
3. **Human pathway** — output is translation *support*; verified counsellors/DGR offices remain the decision-makers.
4. **Honest data** — the opportunity dataset is labeled demo data *in the product*, not just the docs.

## 🎖️ Credits

Built at **[Pune Hacks 2026](https://luma.com/8hp1sxzr)** — Nerds Room × PW IOI (Physics Wallah
Institute of Innovation), Hadapsar, Pune · 29 November 2026.

To every veteran translating a career alone: **this one's for you.** 🎖️

<div align="center">
<sub><b>SecondMission</b> — your service skills, translated.</sub>
</div>
