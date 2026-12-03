# SecondMission anthem — how it is made

Everything in this folder rebuilds the anthem from source. None of it runs in
the app or is needed to run it: what ships is the committed media in
`public/anthem/` and the small player in `components/AnthemPlayer.jsx`.

## What lives where

| File | Role |
|---|---|
| [`song.py`](song.py) | The composition as data: tempo, chords, every syllable with its note and length, the section map, which voices sing. One source of truth. |
| [`dsp.py`](dsp.py) | Synthesis and analysis in numpy — oscillators, envelopes, filters, reverb, limiter, pitch tracking. ffmpeg is used only for resampling, time-stretching and loudness, with fixed argument lists and raw audio on pipes. |
| [`vocal.py`](vocal.py) | The singing. A neural text-to-speech voice speaks each line; syllables are cut out, pitch-shifted to their melody note and time-stretched to their rhythm. No human recording, no samples. |
| [`render_audio.py`](render_audio.py) | Arrangement (drums, bass, pads, plucked synth, risers, crashes), the mix, loudness, and the cue sheet. Run this to make the audio. |
| [`scenes.js`](scenes.js) | The picture: one deterministic canvas engine. `drawFrame(t)` draws the frame at time `t` and nothing else — same time, same picture. |
| [`stage.html`](stage.html) | Loads the fonts and the engine for the renderer; `?play=1` previews in real time in a browser. |
| [`render_video.mjs`](render_video.mjs) | Offline renderer: headless Edge/Chrome draws the frames, ffmpeg encodes them with the mastered audio. |
| [`sync_cues.mjs`](sync_cues.mjs) | Mirrors `public/anthem/cues.json` into `lib/anthemCues.js` so the app reads the timing with no extra request. |
| [`build_docs.mjs`](build_docs.mjs) | Writes the caption files and `docs/anthem/*` from the cue sheet and `lib/anthemStory.js`. |

Shared logic that the app, the renderer and the tests all import lives in
`lib/anthem.js` (timing, captions, validation), `lib/anthemCues.js`
(generated mirror of the cue sheet) and `lib/anthemStory.js` (the words:
features, on-screen and sound descriptions, alt text).

## Rebuild everything, in order

```bash
# 1 · audio  — Python 3.11, numpy, edge-tts; ffmpeg on PATH with the rubberband filter
py -3.11 -m venv .venv && .venv/Scripts/python.exe -m pip install numpy edge-tts
.venv/Scripts/python.exe scripts/anthem/render_audio.py
#    → public/anthem/anthem.mp3, anthem-instrumental.mp3, cues.json
#    The first run fetches the spoken lines from the text-to-speech service and
#    caches them in tmp/anthem-cache/ (git-ignored); later runs are offline.

# 2 · cue sheet → app
node scripts/anthem/sync_cues.mjs

# 3 · picture  — needs a local Edge or Chrome; playwright-core is optional and never enters package.json
npm i --no-save playwright-core
node scripts/anthem/render_video.mjs vertical      # 1080×1920 master (about 3 minutes)
node scripts/anthem/render_video.mjs teaser        # 1280×720 landscape teaser
node scripts/anthem/render_video.mjs gif           # silent loop of the hook
node scripts/anthem/render_video.mjs poster        # poster
node scripts/anthem/render_video.mjs og            # social card
#    Quick look first:  node scripts/anthem/render_video.mjs stills --t 2.6,10,22,45
#    writes review frames to tmp/anthem-stills/    (add "draft" to any mode for a half-size run)

# 4 · captions + documents
node scripts/anthem/build_docs.mjs                 # needs ffprobe on PATH

# 5 · prove it
npm test && npm run build
```

Change a lyric line and everything follows: the sung audio, the cue sheet, the
captions, the lyric sheet, the transcript, the storyboard and the player.

## The pacing rule (why the 2026-12 lyric was re-flowed)

A syllable that gets less than ~0.4 beats (~194 ms at 124 BPM) has to be
time-compressed past legibility, and the first build packed 4.1–6.2 syllables
per second into every bar — the render came out as fast, unintelligible
chatter. The lyric now keeps 30 lines at a comfortable 2–3 syllables per
second: `song.validate()` refuses any syllable below 0.4 beats, and
`vocal.py` refuses any line whose natural spoken length cannot fit its slot
even at the TTS engine's maximum +30 % rate. Both guards raise loudly instead
of rendering mush — do not weaken them.

## How the singing is made

1. The whole line is spoken by a neural voice. Word start times arrive with
   the audio and are snapped to the nearest energy rise.
2. Each word is cut out at its onset and split into syllables at the quietest
   points of its energy curve.
3. Every syllable is pitch-shifted to its melody note and time-stretched to its
   rhythmic slot with Rubber Band, formants preserved, so the voice stays the
   same person. Long notes are sustained on the syllable's vowel rather than by
   smearing its consonants.
4. The result is measured again; notes that drifted more than a quarter tone
   are corrected in a second pass.

The cast: one Indian-English lead voice, a harmony voice, a low male voice an
octave down, and native Hindi and Marathi voices for the two spoken lines.
Calls ("SecondMission!") are sung by the lead alone; responses and anthem lines
are three voices stacked.

## What the last build measured

| | |
|---|---|
| Length | 59.96 s (30 bars at 124 BPM, plus ring-out) |
| Hook | first sung note at 0:00 |
| Creator named | 0:02 (spoken tag), 0:25 (chorus), 0:50 (bridge), 0:56 (end card) |
| Master loudness | −15.1 LUFS integrated, −0.7 dBTP true peak |
| Vocal tuning | 224 syllables verified · median pitch error **0.34 semitones** · **59 % within half a step** |
| Vertical master | 1080×1920, 30 fps, H.264 + AAC, 8.6 MB |

## Known limits, stated plainly

- **The singing is roughly in tune, not precisely in tune.** With a median
  pitch error of 0.34 semitones, a trained ear will hear notes sitting beside
  the centre. The plucked synth doubles the melody in the hook, chorus and
  finale, which helps it read as a style rather than a mistake. A human singer
  — or one more correction pass in `vocal.py` — is the single biggest upgrade.
- **The mix was verified by measurement, not by ear.** Loudness, peaks, timing
  and spectral balance were checked numerically during the build. Listen to
  `anthem.mp3` on a phone speaker and on headphones before you publish it.
- **The Hindi and Marathi lines were checked for meaning, not by native
  speakers.** Both say "I'm listening" and carry the English on screen.
- **Voice licensing.** The voices come from `edge-tts` (Microsoft Edge neural
  voices through an unofficial endpoint). That is fine for a hackathon
  showcase; check the provider's terms before any commercial use. The
  instrumental in `public/anthem/` has no voices at all if you need a clean
  option.

## Using the assets elsewhere

`docs/anthem/MANIFEST.md` lists every file with its measured size, dimensions,
length and alt text, and the fallbacks that exist. `docs/anthem/STORYBOARD.md`
has the story map and the feature-to-scene table. The composition itself —
melody, chords, every syllable — is in `song.py`.
