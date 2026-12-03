"use client";

/* /anthem — the shareable page for the SecondMission anthem: the player, the
   story behind each section of the song, the full transcript (who sings what,
   what is on screen, what there is to hear) and the files.
   Every word and every time comes from lib/anthem.js and lib/anthemStory.js,
   so this page cannot drift from the song itself. */

import Link from "next/link";
import { ANTHEM, CUES, SECTION_TITLES, chronological, fmtClock, sectionAt } from "@/lib/anthem";
import { ABOUT, STORY, TAGLINE, VOICE_NOTES } from "@/lib/anthemStory";
import { AnthemStage, Glyph } from "@/components/AnthemPlayer";

const LINES = chronological(CUES);
const SCENES = CUES.sections.map((sec) => ({
  sec,
  story: STORY.find((s) => s.name === sec.name),
  lines: LINES.filter((l) => sectionAt(CUES, l.start + 1e-4) === sec),
}));

export default function AnthemShowcase() {
  return (
    <main className="anthem-page">
      <header className="anthem-page-top">
        <Link className="brand anthem-brand" href="/">
          <span className="mark">2</span>
          <span className="word">SecondMission</span>
        </Link>
        <Link className="anthem-back" href="/">
          <Glyph name="back" size={16} />
          Back to the app
        </Link>
      </header>

      <div className="anthem-page-head">
        <h1>
          Skills to careers <span>the SecondMission anthem</span>
        </h1>
        <p>
          {TAGLINE} An original 60-second song with a call-and-response chorus, sung in plain English with a
          line of Hindi and a line of Marathi. Built by {ANTHEM.creator} for Pune Hacks 2026 · PS 08 · Veterans &amp;
          Transition.
        </p>
      </div>

      <AnthemStage page />

      <div className="anthem-about">
        <section className="anthem-box">
          <h2>What the song walks through</h2>
          <ol className="anthem-map">
            {SCENES.map(({ sec, story }) => (
              <li key={sec.name}>
                <span className="anthem-map-t">{fmtClock(sec.start)}</span>
                <div>
                  <b>{SECTION_TITLES[sec.name] || sec.name}</b>
                  <p>{story?.feature}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="anthem-box">
          <h2>About this anthem</h2>
          <ul className="anthem-facts">
            {ABOUT.map((f) => (
              <li key={f.label}>
                <b>{f.label}</b> {f.text}
              </li>
            ))}
          </ul>
        </section>

        <section className="anthem-box anthem-about-wide anthem-script">
          <details>
            <summary>Full transcript — every line, who sings it, what is on screen and what there is to hear</summary>
            {SCENES.map(({ sec, story, lines }) => (
              <div className="anthem-scene" key={sec.name}>
                <h3>
                  {SECTION_TITLES[sec.name] || sec.name}
                  <span>
                    {fmtClock(sec.start)}–{fmtClock(sec.end)}
                  </span>
                </h3>
                <p>
                  <b>On screen:</b> {story?.visual}
                </p>
                <p>
                  <b>Sound:</b> {story?.audio}
                </p>
                <ul className="anthem-lines">
                  {lines.map((l) => (
                    <li key={l.id}>
                      <i>{fmtClock(l.start)}</i>
                      <span>
                        {l.caption} <i>({VOICE_NOTES[l.kind] || l.kind})</i>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p style={{ marginTop: 14 }}>
              <b>Ends:</b> the last chord rings out and the music fades under the end card “Built by {ANTHEM.creator}”.
            </p>
          </details>
        </section>

        <section className="anthem-box anthem-about-wide">
          <h2>Files</h2>
          <ul className="anthem-files">
            <li>
              <a href={ANTHEM.video} target="_blank" rel="noopener noreferrer">
                Video, 9:16, captions burned in (MP4)
              </a>
            </li>
            <li>
              <a href={ANTHEM.teaser} target="_blank" rel="noopener noreferrer">
                Landscape teaser (MP4)
              </a>
            </li>
            <li>
              <a href={ANTHEM.audio} download>
                Song (MP3)
              </a>
            </li>
            <li>
              <a href={ANTHEM.instrumental} download>
                Instrumental (MP3)
              </a>
            </li>
            <li>
              <a href={ANTHEM.captionsVtt} target="_blank" rel="noopener noreferrer">
                Captions (WebVTT)
              </a>
            </li>
            <li>
              <a href={ANTHEM.captionsSrt} target="_blank" rel="noopener noreferrer">
                Captions (SRT)
              </a>
            </li>
            <li>
              <a href={ANTHEM.poster} target="_blank" rel="noopener noreferrer">
                Poster (JPG)
              </a>
            </li>
          </ul>
          <p className="anthem-credit-line">
            Words, music, animation and code by {ANTHEM.creator}. Voices are synthetic (text-to-speech), the
            instruments are synthesised in code — no samples, no stock footage.
          </p>
        </section>
      </div>
    </main>
  );
}
