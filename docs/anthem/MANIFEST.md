# SecondMission Anthem — Asset Manifest

Every number below is measured from the committed files when this page is generated (`node scripts/anthem/build_docs.mjs`).

| File | What it is | Pixels | Length | Size | Used in |
|---|---|---|---|---|---|
| [`anthem/anthem-vertical.mp4`](../../public/anthem/anthem-vertical.mp4) | The master: vertical video with captions burned in | 1080×1920 | 60.0 s | 9.12 MB (9,118,083 B) | In-app player · [/anthem](https://secondmission.vercel.app/anthem) · README |
| [`anthem/anthem-teaser.mp4`](../../public/anthem/anthem-teaser.mp4) | Landscape teaser: the hook, then the first chorus | 1280×720 | 11.6 s | 1.36 MB (1,357,390 B) | README · [/anthem](https://secondmission.vercel.app/anthem) files list |
| [`anthem/anthem-teaser.gif`](../../public/anthem/anthem-teaser.gif) | Silent looping GIF of the hook (plays inline on GitHub) | 404×720 | 4.00 s | 1.59 MB (1,587,392 B) | README |
| [`anthem/anthem-poster.jpg`](../../public/anthem/anthem-poster.jpg) | Poster, vertical | 1080×1920 | — | 129 KB (129,381 B) | README · player placeholder · reduced-motion still |
| [`anthem/anthem-og.jpg`](../../public/anthem/anthem-og.jpg) | Social preview card for links to /anthem | 1200×630 | — | 78 KB (77,622 B) | Open Graph and Twitter cards |
| [`anthem/anthem.mp3`](../../public/anthem/anthem.mp3) | The song — full mix (vocals and instruments) | — | 60.0 s | 1.44 MB (1,440,749 B) | Download · audio fallback |
| [`anthem/anthem-instrumental.mp3`](../../public/anthem/anthem-instrumental.mp3) | Instrumental only, for reuse | — | 60.0 s | 1.44 MB (1,440,749 B) | Download |
| [`anthem/anthem.vtt`](../../public/anthem/anthem.vtt) | Sidecar captions, WebVTT | — | — | 2 KB (2,235 B) | Players and the audio fallback |
| [`anthem/anthem.srt`](../../public/anthem/anthem.srt) | Sidecar captions, SubRip | — | — | 2 KB (2,152 B) | Uploads to video platforms |
| [`anthem/cues.json`](../../public/anthem/cues.json) | Timing data: 30 lines and 9 sections | — | — | 7 KB (7,042 B) | Player, captions, renderer, tests |

## Technical detail

| File | Video | Audio | Frame rate |
|---|---|---|---|
| `anthem/anthem-vertical.mp4` | h264, 1080×1920 | aac | 30 fps |
| `anthem/anthem-teaser.mp4` | h264, 1280×720 | aac | 30 fps |
| `anthem/anthem-teaser.gif` | gif, 404×720 | — | 12 fps |
| `anthem/anthem-poster.jpg` | mjpeg, 1080×1920 | — | still image |
| `anthem/anthem-og.jpg` | mjpeg, 1200×630 | — | still image |
| `anthem/anthem.mp3` | — | mp3 | — |
| `anthem/anthem-instrumental.mp3` | — | mp3 | — |

The master is H.264 High profile, level 4.1, yuv420p, 30 fps, with AAC 160 kb/s at 48 kHz and the index at the front (`+faststart`), so playback starts before the whole file has downloaded. The mix is normalised to -15.1 LUFS integrated with a -0.7 dBTP true-peak ceiling (measured by the audio pipeline and stored in `cues.json`), so it stays intelligible on phone speakers. All files together are 15.16 MB — small enough for a normal git repository, so Git LFS is not used.

## Alt text

The same strings are used by the app (`lib/anthemStory.js`).

- `anthem/anthem-vertical.mp4` — Picture and words are described line by line in TRANSCRIPT.md.
- `anthem/anthem-teaser.mp4` — The anthem's 12-second landscape teaser: the hook and the first chorus, with the same captions as the full song.
- `anthem/anthem-teaser.gif` — Silent loop of the anthem's opening: the SecondMission emblem appears and the words “SecondMission!” and “Skills to careers!” flash up, ending on the credit “Created by Siddhant Pardeshi”.
- `anthem/anthem-poster.jpg` — Poster for the SecondMission anthem: the project emblem — an amber ring around the figure 2 — above the wordmark, the title “The Anthem” and the credit “Built by Siddhant Pardeshi”.
- `anthem/anthem-og.jpg` — The SecondMission anthem — Skills to Careers. The project emblem beside the title, a play button and the credit Built by Siddhant Pardeshi.
- `anthem/anthem.mp3` — The words are in LYRICS.md and TRANSCRIPT.md.
- `anthem/anthem-instrumental.mp3` — No words; the melody is that of the song above.
- `anthem/anthem.vtt` — Text file.
- `anthem/anthem.srt` — Text file.
- `anthem/cues.json` — Data file.

## Fallbacks

- **If the video cannot load or decode** in the in-app player, it says so and offers the MP3 with a native audio control that carries the WebVTT captions.
- **If your device asks for reduced motion**, the player shows the still poster with the song and the synced lyric sheet until you choose “Video on”.
- **Where video cannot play inline** (for example a README), a silent looping GIF of the hook links to the full video.
- **Without sound**, every word is on screen: captions are part of the picture and sidecar files are provided.
- **Without the picture**, the lyric sheet and the full transcript carry the words, who sings them and what is on screen.

## Licensing

- **Words, music, picture and code:** original work by Siddhant Pardeshi, made for SecondMission at Pune Hacks 2026.
- **Voices:** synthetic, generated with `edge-tts` (Microsoft Edge neural voices through an unofficial endpoint). Fine for this hackathon showcase; check the provider's terms before any commercial use.
- **Instruments:** synthesised in code (`scripts/anthem/dsp.py`). No samples, loops or stock footage.
- **Fonts:** Anton, Inter and Noto Sans Devanagari — Google Fonts, SIL Open Font License.
