# SecondMission Anthem — Storyboard and Feature Map

One canvas engine — `scripts/anthem/scenes.js` — draws every frame from the song's time alone. The same engine rendered the vertical master, the landscape teaser, the looping GIF, the poster and the social card, so all of them share one look and one set of timings. Each cut lands on a bar line of the song.

## The story, second by second

| Time | Section | What is on screen | Product feature it stands for | Sung |
|---|---|---|---|---|
| 0:00–0:03 | Hook | The SecondMission emblem — an amber ring around the figure 2, with a dotted trajectory and a spark — on a deep navy field. “SecondMission!” and “Skills to careers!” alternate in large display type with each call and response. At 0:02 a nameplate reads CREATED BY · SIDDHANT PARDESHI. | The name and the promise | SecondMission!<br>Skills to careers!<br>SecondMission!<br>Siddhant Pardeshi<br>Skills to careers! |
| 0:03–0:07 | Verse — service, in plain words | A friendly figure in an amber jacket walks in from the left along a glowing ground line. Three tiles pop in one after another — Led, Trained, Kept the pace — each with a small line icon. Then the tiles dim, the figure opens its palms, and a résumé card appears in which plain lines break into unreadable fragments beside a large question mark. | The problem: service skills a civilian résumé cannot show | You led, you trained, you kept the pace<br>but the civilian world can't tell |
| 0:07–0:13 | Privacy Guard | A large shield outline. Beside it a document whose text lines are covered by solid blocks, one stamped on each beat, and a scan sweep passes down the page. A green chip reads PRIVACY GUARD. The scene then shows a phone with a lock and a check badge, and a chip reading ON-DEVICE. | Privacy Guard: on-device screening before anything is translated | Privacy Guard — your story's screened<br>sensitive parts get redacted first<br>screened on your device — safe to translate |
| 0:13–0:19 | Voice — English, Hindi, Marathi | The figure talks, with a speech bubble that shows a bouncing voice wave and rings spreading from a microphone. Three language chips light up in turn: English, हिंदी, मराठी. Each Indian-language line is printed large with its English meaning underneath: मैं सुन रही हूँ — I'm listening (Hindi), then मी ऐकत आहे — I'm listening (Marathi). | JARVIS voice control and spoken intake in three languages | JARVIS speaks English, Hindi, Marathi<br>मैं सुन रही हूँ — I'm listening (Hindi)<br>मी ऐकत आहे — I'm listening (Marathi)<br>just say the word |
| 0:19–0:27 | Chorus — call and response | Sparks burst around the emblem above a row of equaliser bars. A strip shows the change in four steps — Story, Skills, Resume, Roles — joined by arrows. A nameplate reads BUILT BY · SIDDHANT PARDESHI. | The translation: a service story becomes civilian strengths, a résumé and role matches | SecondMission!<br>Skills to careers!<br>your service story, in civilian words<br>SecondMission!<br>Skills to careers!<br>Siddhant Pardeshi built this for you |
| 0:27–0:34 | Your toolkit | Four cards appear one per line in a two-by-two grid — Skill Passport (all your strengths, one page), Translation Trace (see how it's made), Readiness Compass (your next move, explained) and Recruiter-ready (bullets with real proof) — each with a line icon. | Skill Passport, Translation Trace, Readiness Compass and recruiter-ready bullets in the Command Center | Skill Passport — all your strengths, one page<br>Translation Trace — see how it's made<br>Readiness Compass — your next move, explained<br>recruiter-ready bullets — real proof |
| 0:34–0:42 | Opportunity War Room | A board titled OPPORTUNITY WAR ROOM with four rows that light up one by one: Honest lanes; Pathways to verify, tagged VERIFIED and TO VERIFY; 30 · 60 · 90, tagged 30, 60 and 90; Human Handoff (bring a mentor in). | Opportunity War Room: sample pathways labelled to verify, a 30/60/90 plan and Human Handoff | Opportunity War Room — honest lanes<br>pathways to verify — labelled and plain<br>30 · 60 · 90 — your day-by-day plan<br>Human Handoff — bring a mentor in |
| 0:42–0:52 | Mission Control | A dashboard titled MISSION CONTROL. The figure points at kit cards — Cover letter, LinkedIn About, Elevator pitch — under chips reading SKILL-GAP PLAN and ATS SUPPORT. Two speech bubbles act out an interview: “Tell me about a team you led.” and “I led nine people — here's how.” A chip reads MOCK INTERVIEW. Three cards follow — Your own key, Your choice (a toggle) and Works offline — with the line “browser-local keys · no account needed”. A nameplate reads BUILT BY · SIDDHANT PARDESHI over the words “you stay in control”. | Mission Control: application kit, skill-gap plan, ATS support, mock interview practice, your own key, offline use | Mission Control is in your corner<br>cover letters, LinkedIn, elevator pitch<br>practise the interview 'til it feels like you<br>your own key, your own choice, works offline<br>Siddhant Pardeshi — you stay in control |
| 0:52–0:58 | Finale | Confetti falls around the emblem. The wordmark SECONDMISSION appears over SKILLS TO CAREERS, then an end card: BUILT BY · SIDDHANT PARDESHI. | The sign-off: SecondMission belongs to the person whose service story it is | SecondMission!<br>Skills to careers!<br>SecondMission — this one's for you<br>Built by Siddhant Pardeshi |

Every line of the lyric, who performs it and what there is to hear: [TRANSCRIPT.md](TRANSCRIPT.md).

## Format spec

| | Vertical master | Landscape teaser | Looping GIF | Poster | Social card |
|---|---|---|---|---|---|
| File | `anthem-vertical.mp4` | `anthem-teaser.mp4` | `anthem-teaser.gif` | `anthem-poster.jpg` | `anthem-og.jpg` |
| Shape | 1080×1920 (9:16) | 1280×720 (16:9) | 404×720 (9:16) | 1080×1920 (9:16) | 1200×630 (1.91:1) |
| Length | 60.0 s | 11.6 s | 4.00 s loop | — | — |
| Frame rate | 30 fps | 30 fps | 12 fps | — | — |
| Size | 9.12 MB | 1.36 MB | 1.59 MB | 129 KB | 78 KB |
| Captions | burned in | burned in | burned in | — | — |
| Sound | full mix | hook + first chorus | silent | — | — |

The teaser is cut from the song at two section boundaries — 0:00–0:03 and 0:19–0:27 — so its picture, captions and audio always stay in step with the full master.

## Visual system

- **Palette:** the product's own — deep navy `#0a0f1c`, panel `#101a2e`, brand amber `#f5a623` / `#ffc35c`, white `#e8eefc`; green `#35d07f` marks Privacy Guard, blue `#5b8cff` marks voice and Mission Control. Colour is never the only carrier of meaning: every coloured element also has a label.
- **Type:** Anton for display, Inter for captions and labels, Noto Sans Devanagari for the Hindi and Marathi lines.
- **Captions:** feature names are set in amber inside the white caption, on a dark panel, two lines at most.
- **Safe areas:** in the vertical master all words sit between 11% and 85% of the frame height, clear of the interface overlays that Reels and Shorts draw at the top and bottom.
- **Character:** one friendly figure in an amber jacket — a civilian on a career journey. Never in uniform, never in combat, never shown as helpless.
- **Motion:** scenes crossfade over 0.28 s on the bar line; nothing flashes more than three times a second; the end card holds still.

## Regenerate

```bash
node scripts/anthem/sync_cues.mjs                 # cues.json -> lib/anthemCues.js (after re-rendering audio)
npm i --no-save playwright-core                  # optional, for the renderer only
node scripts/anthem/render_video.mjs vertical      # master
node scripts/anthem/render_video.mjs teaser        # landscape teaser
node scripts/anthem/render_video.mjs gif           # looping GIF of the hook
node scripts/anthem/render_video.mjs poster        # poster
node scripts/anthem/render_video.mjs og            # social card
node scripts/anthem/build_docs.mjs               # captions + LYRICS / TRANSCRIPT / STORYBOARD / MANIFEST
```

The audio (synthesiser, voices, mix, cues) is rebuilt separately; see [scripts/anthem/README.md](../../scripts/anthem/README.md).
