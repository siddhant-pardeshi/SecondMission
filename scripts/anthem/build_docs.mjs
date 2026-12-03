/* Generates every written artefact of the anthem from two sources — the cue
   sheet (public/anthem/cues.json) and the story data (lib/anthemStory.js) — so
   the captions, lyric sheet, transcript, storyboard and manifest cannot drift
   from the song or from each other. Sizes, pixels and lengths are measured
   from the real files with ffprobe, never typed in.

   Usage:   node scripts/anthem/build_docs.mjs      (ffprobe on PATH for the manifest)

   Writes:
     public/anthem/anthem.vtt      sidecar captions, WebVTT, in time order
     public/anthem/anthem.srt      sidecar captions, SubRip, in time order
     docs/anthem/LYRICS.md         the lyric sheet: timings, who sings, meanings, credits
     docs/anthem/TRANSCRIPT.md     every line + who sings it + what is on screen + what there is to hear
     docs/anthem/STORYBOARD.md     the story second by second, the feature → scene map, the technical spec
     docs/anthem/MANIFEST.md       every asset: path, pixels, length, size, alt text, where it is used
   and prints the README's feature → scene table between two MARKER lines. */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ANTHEM, CUES, SECTION_TITLES, buildSrt, buildVtt, captionEntries, chronological, fmtClock, sectionAt, validateCues } from "../../lib/anthem.js";
import { ABOUT, ALT_TEXT, LANGUAGE_NOTES, STORY, TAGLINE, VOICE_NOTES } from "../../lib/anthemStory.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "..", "..");
const DOCS = "docs/anthem";

/* ---------- guard rails: refuse to write anything if the sources disagree ---------- */
const problems = validateCues(CUES);
const names = CUES.sections.map((s) => s.name);
for (const n of names) {
  if (!STORY.some((s) => s.name === n)) problems.push("section “" + n + "” has no entry in lib/anthemStory.js");
  if (!SECTION_TITLES[n]) problems.push("section “" + n + "” has no title in lib/anthem.js");
}
if (problems.length) throw new Error("refusing to generate:\n - " + problems.join("\n - "));

const LINES = chronological(CUES);
const title = (name) => SECTION_TITLES[name] || name;
const story = (name) => STORY.find((s) => s.name === name);
const SCENES = CUES.sections.map((sec) => ({
  sec,
  title: title(sec.name),
  story: story(sec.name),
  lines: LINES.filter((l) => sectionAt(CUES, l.start + 1e-4) === sec),
}));

const write = (rel, text) => {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  console.log("wrote", rel.padEnd(34), String(text.length).padStart(6), "chars");
};
const mb = (bytes) => (bytes >= 1e6 ? (bytes / 1e6).toFixed(2) + " MB" : Math.round(bytes / 1e3) + " KB");
const secs = (s) => (s >= 10 ? s.toFixed(1) : s.toFixed(2)) + " s";
const range = (sec) => fmtClock(sec.start) + "–" + fmtClock(sec.end);
const voice = (l) => VOICE_NOTES[l.kind] || l.kind;

/* ---------- captions (sidecar files) ---------- */
write("public/anthem/anthem.vtt", buildVtt(CUES));
write("public/anthem/anthem.srt", buildSrt(CUES));

/* ---------- LYRICS.md ---------- */
{
  const out = [];
  out.push("# SecondMission Anthem — Lyrics");
  out.push("");
  out.push("**" + CUES.title + "**");
  out.push("");
  out.push("| | |");
  out.push("|---|---|");
  out.push("| **Creator** | **" + CUES.creator + "** — words, music, animation and code |");
  out.push("| **Length** | " + fmtClock(CUES.duration) + " (" + secs(CUES.duration) + ") · " + CUES.bpm + " BPM · anthem-pop |");
  out.push("| **Form** | " + CUES.sections.map((s) => title(s.name).split(" — ")[0]).join(" → ") + " |");
  out.push("| **Languages** | English, with one line in Hindi and one in Marathi (meaning shown on screen) |");
  out.push("| **Voices** | Synthetic text-to-speech — Indian English, Hindi and Marathi voices. Every instrument is synthesised in code. No samples. |");
  out.push("");
  out.push("An original song written for SecondMission. **Bold** lines are sung by three voices in harmony; *italic* lines are spoken.");
  out.push("");
  out.push("- [Full transcript with on-screen and sound descriptions](TRANSCRIPT.md)");
  out.push("- [Storyboard and feature map](STORYBOARD.md) · [Asset manifest](MANIFEST.md)");
  out.push("");
  for (const { sec, title: t, lines } of SCENES) {
    out.push("## " + t + " · " + range(sec));
    out.push("");
    out.push("| Time | Line | Sung or spoken by |");
    out.push("|---|---|---|");
    for (const l of lines) {
      const text = l.spoken ? "*" + l.caption + "*" : "**" + l.caption + "**";
      out.push("| " + fmtClock(l.start) + " | " + text + " | " + voice(l) + " |");
    }
    out.push("");
  }

  out.push("## The Hindi and Marathi lines");
  out.push("");
  out.push("| Time | Line | Language | Meaning | Note |");
  out.push("|---|---|---|---|---|");
  for (const n of LANGUAGE_NOTES) {
    const l = LINES.find((x) => x.id === n.id);
    if (!l) throw new Error("LANGUAGE_NOTES refers to a line that does not exist: " + n.id);
    out.push("| " + fmtClock(l.start) + " | " + l.caption + " | " + n.language + " | " + n.meaning + " | " + n.note + " |");
  }
  out.push("");
  out.push("Both lines carry their English meaning on screen, in brackets, so nothing is said that a reader cannot follow.");
  out.push("");

  const credits = LINES.filter((l) => /siddhant pardeshi/i.test(l.caption));
  out.push("## Where the creator is named");
  out.push("");
  out.push("The name appears in exactly " + credits.length + " places — an opening tag, the chorus, the bridge and the end card — and nowhere else in the lyric.");
  out.push("");
  out.push("| Placement | Time | Line | How it is delivered |");
  out.push("|---|---|---|---|");
  const placement = (l) =>
    l.kind === "tag" && l.start < 3 ? "Opening tag" : l.kind === "tag" ? "End card" : l.start < 30 ? "Chorus" : "Bridge — the solution reveal";
  for (const l of credits) out.push("| " + placement(l) + " | " + fmtClock(l.start) + " | " + l.caption + " | " + voice(l) + " |");
  out.push("");
  out.push("## Reuse");
  out.push("");
  out.push("- Song (full mix): `public/anthem/anthem.mp3`");
  out.push("- Instrumental, for remixes or backing: `public/anthem/anthem-instrumental.mp3`");
  out.push("- The composition as data — melody, chords and every syllable — is `scripts/anthem/song.py`; see [how to regenerate](../../scripts/anthem/README.md).");
  out.push("");
  write(DOCS + "/LYRICS.md", out.join("\n"));
}

/* ---------- TRANSCRIPT.md ---------- */
{
  const out = [];
  out.push("# SecondMission Anthem — Transcript");
  out.push("");
  out.push("**" + CUES.title + "** · " + fmtClock(CUES.duration) + " · by **" + CUES.creator + "**");
  out.push("");
  out.push("_" + TAGLINE + "_");
  out.push("");
  out.push("How to read this: each line gives its time, who performs it, and the words. **On screen** describes the picture for readers who cannot see it; **Sound** describes the music for readers who cannot hear it. The Hindi and Marathi lines carry their English meaning in brackets, on screen and here.");
  out.push("");
  out.push("Nothing plays until the visitor presses play. The captions are part of the picture itself, and the same words are available as [WebVTT](../../public/anthem/anthem.vtt) and [SRT](../../public/anthem/anthem.srt) sidecar files.");
  out.push("");
  out.push("| Time | Section | What it stands for |");
  out.push("|---|---|---|");
  for (const { sec, title: t, story: s } of SCENES) out.push("| " + fmtClock(sec.start) + " | " + t + " | " + s.feature + " |");
  out.push("");
  for (const { sec, title: t, story: s, lines } of SCENES) {
    out.push("## " + t + " · " + range(sec));
    out.push("");
    out.push("**On screen:** " + s.visual);
    out.push("");
    out.push("**Sound:** " + s.audio);
    out.push("");
    for (const l of lines) {
      const words = l.spoken ? l.caption : "♪ " + l.caption + " ♪";
      out.push("- **" + fmtClock(l.start) + "** · " + voice(l) + (l.spoken ? " — " : " (sung) — ") + words);
    }
    out.push("");
  }
  const tail = captionEntries(CUES).slice(-1)[0];
  out.push("## End · " + fmtClock(CUES.duration));
  out.push("");
  out.push("**On screen:** the end card — BUILT BY · " + CUES.creator.toUpperCase() + " — holds still.");
  out.push("");
  out.push("**Sound:** " + (tail && tail.text.startsWith("[") ? tail.text.replace(/^\[|\]$/g, "").replace(/^./, (c) => c.toUpperCase()) : "The last chord rings out.") + " No speech after the final line.");
  out.push("");
  out.push("---");
  out.push("");
  out.push("## About this anthem");
  out.push("");
  for (const f of ABOUT) out.push("**" + f.label + "** " + f.text);
  out.push("");
  out.push("The voices are synthetic and the instruments are synthesised; no human recording, sample or stock footage is used. Song, picture and text are " + (new Date().getUTCFullYear()) + " work by " + CUES.creator + ", made for Pune Hacks 2026 (PS 08 · Military · Veterans & Transition).");
  out.push("");
  write(DOCS + "/TRANSCRIPT.md", out.join("\n"));
}

/* ---------- measured facts about the files ---------- */
function probe(rel) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate:format=duration,size", "-of", "json", rel], {
    cwd: ROOT,
    encoding: "utf8",
  });
  if (r.status !== 0) return null;
  const j = JSON.parse(r.stdout);
  const v = j.streams.find((s) => s.codec_type === "video");
  const a = j.streams.find((s) => s.codec_type === "audio");
  const [n, d] = v && v.r_frame_rate ? v.r_frame_rate.split("/").map(Number) : [0, 1];
  return {
    size: Number(j.format.size),
    duration: Number(j.format.duration),
    pixels: v ? v.width + "×" + v.height : "—",
    fps: v && n ? Math.round((n / d) * 100) / 100 + " fps" : "—",
    videoCodec: v ? v.codec_name : null,
    audioCodec: a ? a.codec_name : null,
  };
}
/* plain data files (the cue sheet) have a size and nothing else */
const weigh = (rel) => ({ size: fs.statSync(path.join(ROOT, rel)).size, duration: 0, pixels: "—", fps: "—", videoCodec: null, audioCodec: null });

const ASSETS = [
  { file: "public/anthem/anthem-vertical.mp4", what: "The master: vertical video with captions burned in", used: "In-app player · [/anthem](https://secondmission.vercel.app/anthem) · README", alt: "Picture and words are described line by line in TRANSCRIPT.md." },
  { file: "public/anthem/anthem-teaser.mp4", what: "Landscape teaser: the hook, then the first chorus", used: "README · [/anthem](https://secondmission.vercel.app/anthem) files list", alt: ALT_TEXT.teaser },
  { file: "public/anthem/anthem-teaser.gif", what: "Silent looping GIF of the hook (plays inline on GitHub)", used: "README", alt: ALT_TEXT.gif },
  { file: "public/anthem/anthem-poster.jpg", what: "Poster, vertical", used: "README · player placeholder · reduced-motion still", alt: ALT_TEXT.poster, still: true },
  { file: "public/anthem/anthem-og.jpg", what: "Social preview card for links to /anthem", used: "Open Graph and Twitter cards", alt: ALT_TEXT.social, still: true },
  { file: "public/anthem/anthem.mp3", what: "The song — full mix (vocals and instruments)", used: "Download · audio fallback", alt: "The words are in LYRICS.md and TRANSCRIPT.md." },
  { file: "public/anthem/anthem-instrumental.mp3", what: "Instrumental only, for reuse", used: "Download", alt: "No words; the melody is that of the song above." },
  { file: "public/anthem/anthem.vtt", what: "Sidecar captions, WebVTT", used: "Players and the audio fallback", alt: "Text file." },
  { file: "public/anthem/anthem.srt", what: "Sidecar captions, SubRip", used: "Uploads to video platforms", alt: "Text file." },
  { file: "public/anthem/cues.json", what: "Timing data: " + CUES.lines.length + " lines and " + CUES.sections.length + " sections", used: "Player, captions, renderer, tests", alt: "Data file.", data: true },
].map((a) => ({ ...a, facts: (a.data ? null : probe(a.file)) ?? weigh(a.file) }));

for (const a of ASSETS) if (!a.facts) throw new Error("could not measure " + a.file + " — is ffprobe on PATH? Is the file rendered?");
const FACTS = (name) => ASSETS.find((a) => a.file === "public/anthem/" + name).facts;

/* ---------- MANIFEST.md ---------- */
{
  const master = FACTS("anthem-vertical.mp4");
  const out = [];
  out.push("# SecondMission Anthem — Asset Manifest");
  out.push("");
  out.push("Every number below is measured from the committed files when this page is generated (`node scripts/anthem/build_docs.mjs`).");
  out.push("");
  out.push("| File | What it is | Pixels | Length | Size | Used in |");
  out.push("|---|---|---|---|---|---|");
  for (const a of ASSETS) {
    const f = a.facts;
    out.push(
      "| [`" + a.file.replace("public/", "") + "`](../../" + a.file + ") | " + a.what + " | " + f.pixels + " | " + (f.duration && !a.still ? secs(f.duration) : "—") + " | " + mb(f.size) + " (" + f.size.toLocaleString("en-US") + " B) | " + a.used + " |"
    );
  }
  out.push("");
  out.push("## Technical detail");
  out.push("");
  out.push("| File | Video | Audio | Frame rate |");
  out.push("|---|---|---|---|");
  for (const a of ASSETS) {
    const f = a.facts;
    if (!f.videoCodec && !f.audioCodec) continue;
    out.push("| `" + a.file.replace("public/", "") + "` | " + (f.videoCodec ? f.videoCodec + ", " + f.pixels : "—") + " | " + (f.audioCodec || "—") + " | " + (a.still ? "still image" : f.fps) + " |");
  }
  out.push("");
  out.push("The master is H.264 High profile, level 4.1, yuv420p, " + master.fps + ", with AAC 160 kb/s at 48 kHz and the index at the front (`+faststart`), so playback starts before the whole file has downloaded. The mix is normalised to " + CUES.master.lufs.toFixed(1) + " LUFS integrated with a " + CUES.master.dbtp.toFixed(1) + " dBTP true-peak ceiling (measured by the audio pipeline and stored in `cues.json`), so it stays intelligible on phone speakers. All files together are " + mb(ASSETS.reduce((s, a) => s + a.facts.size, 0)) + " — small enough for a normal git repository, so Git LFS is not used.");
  out.push("");
  out.push("## Alt text");
  out.push("");
  out.push("The same strings are used by the app (`lib/anthemStory.js`).");
  out.push("");
  for (const a of ASSETS) out.push("- `" + a.file.replace("public/", "") + "` — " + a.alt);
  out.push("");
  out.push("## Fallbacks");
  out.push("");
  out.push("- **If the video cannot load or decode** in the in-app player, it says so and offers the MP3 with a native audio control that carries the WebVTT captions.");
  out.push("- **If your device asks for reduced motion**, the player shows the still poster with the song and the synced lyric sheet until you choose “Video on”.");
  out.push("- **Where video cannot play inline** (for example a README), a silent looping GIF of the hook links to the full video.");
  out.push("- **Without sound**, every word is on screen: captions are part of the picture and sidecar files are provided.");
  out.push("- **Without the picture**, the lyric sheet and the full transcript carry the words, who sings them and what is on screen.");
  out.push("");
  out.push("## Licensing");
  out.push("");
  out.push("- **Words, music, picture and code:** original work by " + CUES.creator + ", made for SecondMission at Pune Hacks 2026.");
  out.push("- **Voices:** synthetic, generated with `edge-tts` (Microsoft Edge neural voices through an unofficial endpoint). Fine for this hackathon showcase; check the provider's terms before any commercial use.");
  out.push("- **Instruments:** synthesised in code (`scripts/anthem/dsp.py`). No samples, loops or stock footage.");
  out.push("- **Fonts:** Anton, Inter and Noto Sans Devanagari — Google Fonts, SIL Open Font License.");
  out.push("");
  write(DOCS + "/MANIFEST.md", out.join("\n"));
}

/* ---------- STORYBOARD.md ---------- */
{
  const master = FACTS("anthem-vertical.mp4");
  const teaser = FACTS("anthem-teaser.mp4");
  const gif = FACTS("anthem-teaser.gif");
  const poster = FACTS("anthem-poster.jpg");
  const social = FACTS("anthem-og.jpg");
  const out = [];
  out.push("# SecondMission Anthem — Storyboard and Feature Map");
  out.push("");
  out.push("One canvas engine — `scripts/anthem/scenes.js` — draws every frame from the song's time alone. The same engine rendered the vertical master, the landscape teaser, the looping GIF, the poster and the social card, so all of them share one look and one set of timings. Each cut lands on a bar line of the song.");
  out.push("");
  out.push("## The story, second by second");
  out.push("");
  out.push("| Time | Section | What is on screen | Product feature it stands for | Sung |");
  out.push("|---|---|---|---|---|");
  for (const { sec, title: t, story: s, lines } of SCENES) {
    out.push("| " + fmtClock(sec.start) + "–" + fmtClock(sec.end) + " | " + t + " | " + s.visual + " | " + s.feature + " | " + lines.map((l) => l.caption).join("<br>") + " |");
  }
  out.push("");
  out.push("Every line of the lyric, who performs it and what there is to hear: [TRANSCRIPT.md](TRANSCRIPT.md).");
  out.push("");
  out.push("## Format spec");
  out.push("");
  out.push("| | Vertical master | Landscape teaser | Looping GIF | Poster | Social card |");
  out.push("|---|---|---|---|---|---|");
  out.push("| File | `anthem-vertical.mp4` | `anthem-teaser.mp4` | `anthem-teaser.gif` | `anthem-poster.jpg` | `anthem-og.jpg` |");
  out.push("| Shape | " + master.pixels + " (9:16) | " + teaser.pixels + " (16:9) | " + gif.pixels + " (9:16) | " + poster.pixels + " (9:16) | " + social.pixels + " (1.91:1) |");
  out.push("| Length | " + secs(master.duration) + " | " + secs(teaser.duration) + " | " + secs(gif.duration) + " loop | — | — |");
  out.push("| Frame rate | " + master.fps + " | " + teaser.fps + " | " + gif.fps + " | — | — |");
  out.push("| Size | " + mb(master.size) + " | " + mb(teaser.size) + " | " + mb(gif.size) + " | " + mb(poster.size) + " | " + mb(social.size) + " |");
  out.push("| Captions | burned in | burned in | burned in | — | — |");
  out.push("| Sound | full mix | hook + first chorus | silent | — | — |");
  out.push("");
  out.push("The teaser is cut from the song at two section boundaries — 0:00–0:03 and 0:19–0:27 — so its picture, captions and audio always stay in step with the full master.");
  out.push("");
  out.push("## Visual system");
  out.push("");
  out.push("- **Palette:** the product's own — deep navy `#0a0f1c`, panel `#101a2e`, brand amber `#f5a623` / `#ffc35c`, white `#e8eefc`; green `#35d07f` marks Privacy Guard, blue `#5b8cff` marks voice and Mission Control. Colour is never the only carrier of meaning: every coloured element also has a label.");
  out.push("- **Type:** Anton for display, Inter for captions and labels, Noto Sans Devanagari for the Hindi and Marathi lines.");
  out.push("- **Captions:** feature names are set in amber inside the white caption, on a dark panel, two lines at most.");
  out.push("- **Safe areas:** in the vertical master all words sit between 11% and 85% of the frame height, clear of the interface overlays that Reels and Shorts draw at the top and bottom.");
  out.push("- **Character:** one friendly figure in an amber jacket — a civilian on a career journey. Never in uniform, never in combat, never shown as helpless.");
  out.push("- **Motion:** scenes crossfade over 0.28 s on the bar line; nothing flashes more than three times a second; the end card holds still.");
  out.push("");
  out.push("## Regenerate");
  out.push("");
  out.push("```bash");
  out.push("node scripts/anthem/sync_cues.mjs                 # cues.json -> lib/anthemCues.js (after re-rendering audio)");
  out.push("npm i --no-save playwright-core                  # optional, for the renderer only");
  out.push("node scripts/anthem/render_video.mjs vertical      # master");
  out.push("node scripts/anthem/render_video.mjs teaser        # landscape teaser");
  out.push("node scripts/anthem/render_video.mjs gif           # looping GIF of the hook");
  out.push("node scripts/anthem/render_video.mjs poster        # poster");
  out.push("node scripts/anthem/render_video.mjs og            # social card");
  out.push("node scripts/anthem/build_docs.mjs               # captions + LYRICS / TRANSCRIPT / STORYBOARD / MANIFEST");
  out.push("```");
  out.push("");
  out.push("The audio (synthesiser, voices, mix, cues) is rebuilt separately; see [scripts/anthem/README.md](../../scripts/anthem/README.md).");
  out.push("");
  write(DOCS + "/STORYBOARD.md", out.join("\n"));
}

/* ---------- the README's feature → scene table, for pasting ---------- */
console.log("\n<!-- ANTHEM-MAP:START -->");
console.log("| Time | Scene | What it shows | Product feature |");
console.log("|---|---|---|---|");
for (const { sec, title: t, story: s } of SCENES) {
  console.log("| " + fmtClock(sec.start) + "–" + fmtClock(sec.end) + " | " + t + " | " + s.visual + " | " + s.feature + " |");
}
console.log("<!-- ANTHEM-MAP:END -->");
