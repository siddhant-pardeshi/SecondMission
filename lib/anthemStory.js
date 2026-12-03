/* SecondMission anthem — the story behind the song, as data.
   One source of truth for the /anthem page, the generated docs
   (docs/anthem/TRANSCRIPT.md and STORYBOARD.md, written by
   scripts/anthem/build_docs.mjs) and the unit tests. Plain text only: no
   timing and no logic live here — those are in lib/anthem.js. */

/* the promise, in one line */
export const TAGLINE = "Your service skills, translated — in sixty seconds.";

/* alt text for every picture — used by the player, the page metadata, the
   README and the manifest, so it is written once */
export const ALT_TEXT = Object.freeze({
  poster:
    "Poster for the SecondMission anthem: the project emblem — an amber ring around the figure 2 — above the wordmark, the title “The Anthem” and the credit “Built by Siddhant Pardeshi”.",
  social:
    "The SecondMission anthem — Skills to Careers. The project emblem beside the title, a play button and the credit Built by Siddhant Pardeshi.",
  gif: "Silent loop of the anthem's opening: the SecondMission emblem appears and the words “SecondMission!” and “Skills to careers!” flash up, ending on the credit “Created by Siddhant Pardeshi”.",
  teaser:
    "The anthem's 12-second landscape teaser: the hook and the first chorus, with the same captions as the full song.",
});

/* what each section of the song is about: the product capability it stands
   for, what is on screen, and what there is to hear (for people who cannot
   see the video, or cannot hear the song) */
export const STORY = Object.freeze([
  {
    name: "hook",
    feature: "The name and the promise",
    visual:
      "The SecondMission emblem — an amber ring around the figure 2, with a dotted trajectory and a spark — on a deep navy field. “SecondMission!” and “Skills to careers!” alternate in large display type with each call and response. At 0:02 a nameplate reads CREATED BY · SIDDHANT PARDESHI.",
    audio:
      "Kick, snare and off-beat hats open the track at 124 BPM with a pulsing bass. One voice calls “SecondMission!”, three voices in harmony answer “Skills to careers!”, and a plucked synthesizer doubles the melody. A low male voice speaks the creator tag.",
  },
  {
    name: "service",
    feature: "The problem: service skills a civilian résumé cannot show",
    visual:
      "A friendly figure in an amber jacket walks in from the left along a glowing ground line. Three tiles pop in one after another — Led, Trained, Kept the pace — each with a small line icon. Then the tiles dim, the figure opens its palms, and a résumé card appears in which plain lines break into unreadable fragments beside a large question mark.",
    audio:
      "The drums thin out to closed hats and a bass pulse, with no snare. One voice sings the verse line, slowly and on even notes.",
  },
  {
    name: "guard",
    feature: "Privacy Guard: on-device screening before anything is translated",
    visual:
      "A large shield outline. Beside it a document whose text lines are covered by solid blocks, one stamped on each beat, and a scan sweep passes down the page. A green chip reads PRIVACY GUARD. The scene then shows a phone with a lock and a check badge, and a chip reading ON-DEVICE.",
    audio:
      "Kick and snare return at a slower feel, and a snare fill closes the section. One voice sings the two lines.",
  },
  {
    name: "voice",
    feature: "JARVIS voice control and spoken intake in three languages",
    visual:
      "The figure talks, with a speech bubble that shows a bouncing voice wave and rings spreading from a microphone. Three language chips light up in turn: English, हिंदी, मराठी. Each Indian-language line is printed large with its English meaning underneath: मैं सुन रही हूँ — I'm listening (Hindi), then मी ऐकत आहे — I'm listening (Marathi).",
    audio:
      "The drums drop to a single kick in each bar so the voices lead. A voice says “I'm listening” in Hindi, then another says it in Marathi, and the lead voice answers “just say the word”.",
  },
  {
    name: "chorus",
    feature: "The translation: a service story becomes civilian strengths, a résumé and role matches",
    visual:
      "Sparks burst around the emblem above a row of equaliser bars. A strip shows the change in four steps — Story, Skills, Resume, Roles — joined by arrows. A nameplate reads BUILT BY · SIDDHANT PARDESHI.",
    audio:
      "A rising noise sweep leads into the chorus; a crash cymbal lands on its first beat and the full drum groove plays. The call and response repeats twice, then three voices sing the creator line together while the synthesizer doubles the melody.",
  },
  {
    name: "passport",
    feature: "Skill Passport, Translation Trace, Readiness Compass and recruiter-ready bullets in the Command Center",
    visual:
      "Four cards appear one per line in a two-by-two grid — Skill Passport (all your strengths, one page), Translation Trace (see how it's made), Readiness Compass (your next move, explained) and Recruiter-ready (bullets with real proof) — each with a line icon.",
    audio:
      "A bright arpeggiated synthesizer figure runs under the three lines while the drums keep a steady backbeat.",
  },
  {
    name: "warroom",
    feature: "Opportunity War Room: sample pathways labelled to verify, a 30/60/90 plan and Human Handoff",
    visual:
      "A board titled OPPORTUNITY WAR ROOM with four rows that light up one by one: Honest lanes; Pathways to verify, tagged VERIFIED and TO VERIFY; 30 · 60 · 90, tagged 30, 60 and 90; Human Handoff (bring a mentor in).",
    audio:
      "The arpeggio continues, the bass grows busier and a snare fill closes the section.",
  },
  {
    name: "control",
    feature: "Mission Control: application kit, skill-gap plan, ATS support, mock interview practice, your own key, offline use",
    visual:
      "A dashboard titled MISSION CONTROL. The figure points at kit cards — Cover letter, LinkedIn About, Elevator pitch — under chips reading SKILL-GAP PLAN and ATS SUPPORT. Two speech bubbles act out an interview: “Tell me about a team you led.” and “I led nine people — here's how.” A chip reads MOCK INTERVIEW. Three cards follow — Your own key, Your choice (a toggle) and Works offline — with the line “browser-local keys · no account needed”. A nameplate reads BUILT BY · SIDDHANT PARDESHI over the words “you stay in control”.",
    audio:
      "The groove is at its fullest, with open hats and a second snare hit in each bar. A snare fill ends the section and a rising sweep builds toward the finale.",
  },
  {
    name: "finale",
    feature: "The sign-off: SecondMission belongs to the person whose service story it is",
    visual:
      "Confetti falls around the emblem. The wordmark SECONDMISSION appears over SKILLS TO CAREERS, then an end card: BUILT BY · SIDDHANT PARDESHI.",
    audio:
      "A crash cymbal opens the finale with the full band and the doubled melody. The last chord rings out and the music fades.",
  },
]);

/* who performs each kind of line (used in the transcript and the lyric sheet) */
export const VOICE_NOTES = Object.freeze({
  call: "Lead voice, calling",
  response: "Three voices in harmony, answering",
  lead: "Lead voice",
  anthem: "Three voices in harmony",
  tag: "Spoken — a low male voice",
  hi: "Spoken in Hindi",
  mr: "Spoken in Marathi",
});

/* the two Indian-language lines: what they mean, for the lyric sheet */
export const LANGUAGE_NOTES = Object.freeze([
  {
    id: "hi",
    language: "Hindi",
    meaning: "I'm listening",
    note: "spoken by a Hindi voice; सुन रही हूँ is the form a woman would use, which matches the voice",
  },
  {
    id: "mr",
    language: "Marathi",
    meaning: "I'm listening",
    note: "spoken by a Marathi voice; मी ऐकत आहे is the standard present-continuous form and reads the same for any speaker",
  },
]);

/* the three things to know before pressing play — label + text, read by the
   /anthem page, the transcript and the tests */
export const ABOUT = Object.freeze([
  {
    label: "An original song.",
    text:
      "Written for this project. It takes only production lessons from the reference video the team studied — a call-and-response hook, a verse that names real features, a bridge that hands control back. No melody, lyric, chord progression, vocal delivery, character, logo, colour system or shot from that reference is copied, quoted or adapted.",
  },
  {
    label: "Responsible by design.",
    text:
      "The lyric describes service experience only in plain, high-level words (led, trained, kept the pace). It contains no unit, deployment, mission, rank or operational detail; promises no job, salary or outcome; and gives no medical, benefits or legal advice. Opportunity pathways in the product are sample data to verify — and the song says so.",
  },
  {
    label: "Plays only on request.",
    text:
      "The song starts when you press play. If your device asks for reduced motion, you get the audio with a still poster until you choose “Video on”. Captions are part of the picture, and the lyric sheet beside the player follows the song.",
  },
]);
export const NOTE_ORIGINALITY = ABOUT[0].text;
export const NOTE_SAFETY = ABOUT[1].text;
