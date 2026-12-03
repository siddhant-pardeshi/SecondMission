"use client";

/* SECONDMISSION ANTHEM — the one-click player.
   One <AnthemStage> powers the dialog on the home page and the shareable
   /anthem page: the captioned video master, a custom transport, and the lyric
   sheet synced to the song (it doubles as the transcript).

   - Sound starts only from a control the visitor activated. Nothing autoplays
     on page load.
   - prefers-reduced-motion: audio with a still poster unless the visitor asks
     for the video ("Video on"); every transition is switched off in CSS.
   - The captions are part of the picture, so they are always visible; the
     lyric sheet carries the same words for screen readers and for seeking.
   - Dialog: focus is trapped, Escape closes, focus returns to the opener and
     the page behind does not scroll. */

import { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import Link from "next/link";
import { ANTHEM, CUES, SECTION_TITLES, chronological, fmtClock, isChant, lineIndexAt, sectionAt } from "@/lib/anthem";
import { ALT_TEXT } from "@/lib/anthemStory";
import { isTourOpen } from "@/components/TourLayer";

let openFlag = false;
/* the guide checks this so Escape closes only the top layer (same contract as
   the tour's isTourOpen) */
export function isAnthemOpen() {
  return openFlag;
}

const LINES = chronological(CUES);
/* lyric sheet grouped by section of the song */
const GROUPS = CUES.sections.map((sec) => ({
  sec,
  lines: LINES.filter((l) => sectionAt(CUES, l.start + 1e-4) === sec),
}));
const POSTER_ALT = ALT_TEXT.poster;
/* anthem volume while JARVIS is speaking */
const DUCK = 0.22;

/* monoline glyphs on a 24-grid — the same hand as the video's icons */
const GLYPHS = {
  play: "M8 5.2v13.6L19 12z",
  pause: "M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z",
  restart: "M5.6 8.6A7.2 7.2 0 1 1 5 12M5 4.4v4.4h4.4",
  sound: "M4.5 9.5v5h3.3l4.2 3.4V6.1L7.8 9.5zM15.2 9.6a3.4 3.4 0 0 1 0 4.8M17.8 7.3a6.8 6.8 0 0 1 0 9.4",
  muted: "M4.5 9.5v5h3.3l4.2 3.4V6.1L7.8 9.5zM15.4 9.8l4.8 4.4M20.2 9.8l-4.8 4.4",
  close: "M6.4 6.4l11.2 11.2M17.6 6.4L6.4 17.6",
  film: "M4.5 6h15v12h-15zM4.5 10h15M8.5 6v12M15.5 6v12",
  note: "M9.6 17.4V7.2l8.4-1.9v10.1M9.6 17.4a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 0 1 4.6 0zM18 15.4a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 0 1 4.6 0z",
  back: "M14.5 6l-6 6 6 6",
};
export function Glyph({ name, size = 18, solid = false }) {
  return (
    <svg className={"anthem-glyph" + (solid ? " solid" : "")} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={GLYPHS[name]} />
    </svg>
  );
}

/* null until measured (after mount), then the visitor's preference */
function useReducedMotion() {
  const [reduce, setReduce] = useState(null);
  useEffect(() => {
    if (!window.matchMedia) {
      setReduce(false);
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduce(mq.matches);
    on();
    if (mq.addEventListener) mq.addEventListener("change", on);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", on);
    };
  }, []);
  return reduce;
}

/* The player itself: video (or audio + poster) · transport · synced lyrics.
   Imperative handle: { play, pause } so the page can start it from the click
   that opened the dialog, inside the user's activation. */
export const AnthemStage = forwardRef(function AnthemStage({ onPlayingChange, ducked = false, page = false, autoplay = false }, ref) {
  const media = useRef(null);
  const list = useRef(null);
  const cb = useRef(onPlayingChange);
  const reduce = useReducedMotion();
  const [choice, setChoice] = useState(null); // the visitor's own choice, once made
  // reduced motion → audio + still poster until the visitor asks for the video.
  // The mode is derived from the measured setting and the media element mounts
  // once it is known: a mount-then-swap would abort the first play().
  const video = choice === null ? !reduce : choice;
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [muted, setMuted] = useState(false);
  const [broken, setBroken] = useState(false);
  const [time, setTime] = useState(0);
  const restore = useRef(null); // position to carry across a video ⇄ audio swap
  const follow = useRef(true); // false for a while after the visitor scrolls the lyrics
  const followT = useRef(0);
  const selfScroll = useRef(-1);

  useEffect(() => {
    cb.current = onPlayingChange;
  }, [onPlayingChange]);

  useEffect(() => {
    if (reduce !== null) setReady(true);
  }, [reduce]);

  const setPlayState = (b) => {
    setPlaying(b);
    cb.current?.(b);
  };

  const play = useCallback(() => {
    const v = media.current;
    if (!v) return;
    if (v.ended) v.currentTime = 0;
    const p = v.play();
    if (p && p.catch) {
      p.catch((err) => {
        setPlaying(false);
        cb.current?.(false);
        // only a real decode failure falls back to the audio; a blocked or
        // interrupted play just leaves the controls as they are
        const name = err && err.name;
        if (name === "NotSupportedError" || name === "NotFoundError") setBroken(true);
      });
    }
  }, []);
  const pause = useCallback(() => {
    media.current?.pause();
  }, []);

  const seek = useCallback((t) => {
    const v = media.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(t, ANTHEM.duration - 0.05));
    setTime(v.currentTime);
    follow.current = true; // a lyric click is a request to follow again
  }, []);

  useImperativeHandle(ref, () => ({ play, pause, seek }), [play, pause, seek]);

  // the dialog asks for this only from a click or a voice command
  useEffect(() => {
    if (ready && autoplay) play();
  }, [ready, autoplay, play]);

  // 10 Hz clock while playing: the transport, the highlighted lyric and the
  // lyric sheet's scroll position all read this one number
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = -1;
    const tick = () => {
      const v = media.current;
      if (v) {
        const q = Math.round(v.currentTime * 10);
        if (q !== last) {
          last = q;
          setTime(v.currentTime);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  useEffect(() => {
    const v = media.current;
    if (v) v.volume = ducked ? DUCK : 1;
  }, [ducked]);
  useEffect(() => {
    const v = media.current;
    if (v) v.muted = muted;
  }, [muted]);

  // nothing is "now" before the song has ever started
  const idx = time <= 0.05 && !playing ? -1 : lineIndexAt(CUES, time);

  // keep the current lyric centred unless the visitor is reading elsewhere
  useEffect(() => {
    const box = list.current;
    const el = box && box.querySelector('[aria-current="true"]');
    if (!el || !follow.current) return;
    selfScroll.current = Math.max(0, el.offsetTop - box.clientHeight / 2 + el.offsetHeight / 2);
    box.scrollTop = selfScroll.current;
  }, [idx]);

  const onListScroll = () => {
    const box = list.current;
    if (!box || Math.abs(box.scrollTop - selfScroll.current) < 2) return; // our own move
    follow.current = false;
    clearTimeout(followT.current);
    followT.current = setTimeout(() => {
      follow.current = true;
    }, 5000);
  };
  useEffect(() => () => clearTimeout(followT.current), []);

  function toggleVideo() {
    const v = media.current;
    if (v) restore.current = { t: v.currentTime, play: !v.paused, ducked, muted };
    setChoice(!video);
  }
  // a swapped-in element picks up where the other one stopped
  const onLoaded = (e) => {
    const v = e.currentTarget;
    v.volume = ducked ? DUCK : 1;
    v.muted = muted;
    const r = restore.current;
    if (!r) return;
    restore.current = null;
    v.volume = r.ducked ? DUCK : 1;
    v.muted = r.muted;
    try {
      v.currentTime = Math.min(r.t, Math.max(0, (v.duration || ANTHEM.duration) - 0.05));
    } catch {}
    if (r.play) v.play().catch(() => {});
  };

  const mediaProps = {
    ref: media,
    src: ANTHEM.video,
    playsInline: true,
    preload: "metadata",
    onLoadedMetadata: onLoaded,
    onPlay: () => setPlayState(true),
    onPause: () => {
      setPlayState(false);
      setBuffering(false);
    },
    onEnded: () => {
      setPlayState(false);
      setBuffering(false);
    },
    onWaiting: () => setBuffering(true),
    onPlaying: () => setBuffering(false),
    onError: () => setBroken(true),
  };
  const pct = Math.min(100, (time / ANTHEM.duration) * 100) + "%";

  return (
    <div className={"anthem-stage" + (page ? " anthem-stage-page" : "")}>
      <div className="anthem-body">
        <div className="anthem-left">
          <div className="anthem-screen">
            {!ready ? (
              // server markup + first paint: the poster, until the motion check has run
              <img className="anthem-still" src={ANTHEM.poster} alt={POSTER_ALT} width={1080} height={1920} />
            ) : broken ? (
              /* honest fallback: the master would not load here */
              <div className="anthem-fallback">
                <img src={ANTHEM.poster} alt={POSTER_ALT} width={1080} height={1920} />
                <p>The video could not be loaded here. The song, the lyrics and the captions still work:</p>
                <audio controls src={ANTHEM.audio} preload="metadata">
                  <track kind="captions" src={ANTHEM.captionsVtt} srcLang="en" label="English" default />
                </audio>
              </div>
            ) : video ? (
              <video {...mediaProps} className="anthem-video" poster={ANTHEM.poster} aria-label="SecondMission anthem — video with burned-in captions" />
            ) : (
              <>
                <img className="anthem-still" src={ANTHEM.poster} alt={POSTER_ALT} width={1080} height={1920} />
                <video {...mediaProps} className="anthem-video anthem-video-hidden" tabIndex={-1} aria-label="SecondMission anthem — audio" />
              </>
            )}
            {!broken && (
              <button
                type="button"
                className={"anthem-cover" + (playing ? " is-playing" : "")}
                onClick={playing ? pause : play}
                aria-label={playing ? "Pause the anthem" : "Play the anthem"}
              >
                {/* the poster carries its own play button; the overlay glyph only
                    appears once the song has moved off the poster (paused mid-way) */}
                {!playing && !buffering && time > 0.05 && <Glyph name="play" size={46} solid />}
              </button>
            )}
            {buffering && (
              <span className="anthem-spinner" role="status" aria-label="Loading the anthem" />
            )}
          </div>

          <div className="anthem-transport" role="group" aria-label="Anthem playback controls">
            <button type="button" className="anthem-ctl" onClick={() => { seek(0); play(); }} aria-label="Play from the start" title="From the start">
              <Glyph name="restart" />
            </button>
            <button
              type="button"
              className="anthem-ctl anthem-ctl-main"
              onClick={playing ? pause : play}
              aria-label={playing ? "Pause the anthem" : "Play the anthem"}
            >
              <Glyph name={playing ? "pause" : "play"} size={22} solid />
            </button>
            <button
              type="button"
              className={"anthem-ctl" + (muted ? " on" : "")}
              onClick={() => setMuted((m) => !m)}
              aria-pressed={muted}
              aria-label={muted ? "Unmute" : "Mute"}
            >
              <Glyph name={muted ? "muted" : "sound"} />
            </button>
            <input
              className="anthem-seek"
              style={{ "--p": pct }}
              type="range"
              min={0}
              max={ANTHEM.duration}
              step={0.1}
              value={Math.min(time, ANTHEM.duration)}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek"
              aria-valuetext={fmtClock(time) + " of " + fmtClock(ANTHEM.duration)}
            />
            <span className="anthem-clock">{fmtClock(time)} / {fmtClock(ANTHEM.duration)}</span>
          </div>

          <div className="anthem-modes">
            <button type="button" className={"anthem-mode" + (video ? " on" : "")} onClick={toggleVideo} aria-pressed={video}>
              <Glyph name={video ? "film" : "note"} size={16} />
              {video ? "Video on" : "Audio only"}
            </button>
            <span className="anthem-hint">{video ? "Captions are part of the picture." : "Still poster — the song and the lyrics go on."}</span>
          </div>
        </div>

        <div className="anthem-right">
          <div className="anthem-meta">
            <p className="anthem-kicker">The anthem · 60 seconds · captions on</p>
            <h2 className="anthem-title">Skills to careers</h2>
            <p className="anthem-credit">
              An original song for <b>SecondMission</b>, built by <b>{ANTHEM.creator}</b>. Tap any line to jump to it.
            </p>
          </div>

          <div className="anthem-lyrics" ref={list} onScroll={onListScroll} aria-label="Lyrics, synced to the song">
            {GROUPS.map(({ sec, lines }) => (
              <section key={sec.name} className="anthem-part">
                <h3>
                  {SECTION_TITLES[sec.name] || sec.name} <span className="anthem-part-t">{fmtClock(sec.start)}</span>
                </h3>
                <ol>
                  {lines.map((l) => {
                    const i = LINES.indexOf(l);
                    const now = i === idx;
                    return (
                      <li key={l.id} className={isChant(l) ? "chant" : undefined}>
                        <button
                          type="button"
                          className={now ? "now" : undefined}
                          onClick={() => seek(l.start + 0.02)}
                          aria-current={now ? "true" : undefined}
                          title="Play from this line"
                        >
                          <span className="anthem-line-t">{fmtClock(l.start)}</span>
                          <span className="anthem-line-x">{l.caption}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>

          <nav className="anthem-links" aria-label="Anthem files">
            <a className="anthem-file" href={ANTHEM.audio} download>
              MP3
            </a>
            <a className="anthem-file" href={ANTHEM.instrumental} download>
              Instrumental
            </a>
            <a className="anthem-file" href={ANTHEM.captionsVtt} target="_blank" rel="noopener noreferrer">
              Captions (.vtt)
            </a>
            <a className="anthem-file" href={ANTHEM.captionsSrt} target="_blank" rel="noopener noreferrer">
              Captions (.srt)
            </a>
            {!page && (
              <Link className="anthem-file anthem-file-more" href={ANTHEM.page}>
                Transcript &amp; storyboard
              </Link>
            )}
          </nav>
        </div>
      </div>
    </div>
  );
});

/* Home page: the entry card. The poster is the play button. */
export function AnthemCard({ onPlay }) {
  return (
    <section className="card anthem-card" aria-labelledby="anthem-card-title">
      <button type="button" className="anthem-card-poster" onClick={onPlay} aria-label="Play the SecondMission anthem — 60 seconds, with captions">
        <img src={ANTHEM.poster} alt={POSTER_ALT} width={1080} height={1920} loading="lazy" decoding="async" />
      </button>
      <div className="anthem-card-body">
        <p className="anthem-kicker">The anthem · 60 seconds · captions on</p>
        <h2 id="anthem-card-title">Skills to careers</h2>
        <p className="sub">
          An original song and animation for SecondMission — Privacy Guard, voice in English, Hindi and Marathi, the
          Skill Passport, the Opportunity War Room and Mission Control, sung in plain words. Built by {ANTHEM.creator}.
        </p>
        <div className="anthem-card-actions">
          <button type="button" className="anthem-cta" onClick={onPlay}>
            <Glyph name="play" size={15} solid />
            Play the anthem
          </button>
          <Link className="anthem-more" href={ANTHEM.page}>
            Lyrics, transcript &amp; files
          </Link>
        </div>
      </div>
    </section>
  );
}

/* Home page: the full-screen player. Stays mounted after the first open so a
   half-heard song resumes where it stopped. `autoplay` starts the song when
   the dialog opens — it is only ever set from a click or a voice command. */
export const AnthemModal = forwardRef(function AnthemModal({ open, onClose, ducked = false, onPlayingChange, autoplay = false }, ref) {
  const panel = useRef(null);
  const stage = useRef(null);
  const close = useRef(onClose);
  const opener = useRef(null);
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  close.current = onClose;

  useImperativeHandle(ref, () => ({ play: () => stage.current?.play(), pause: () => stage.current?.pause() }), []);

  useEffect(() => {
    openFlag = open;
    if (open) {
      setMounted(true);
      opener.current = document.activeElement;
      // one thing on stage at a time: the spotlight tour steps aside
      if (isTourOpen()) window.dispatchEvent(new CustomEvent("sm-tour", { detail: { action: "stop" } }));
    } else {
      stage.current?.pause();
    }
  }, [open]);

  // focus lands on the play/pause surface as soon as the player is on screen
  useEffect(() => {
    if (open && mounted) panel.current?.querySelector(".anthem-cover")?.focus({ preventScroll: true });
  }, [open, mounted]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close.current();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll("button, [href], input, video, audio, [tabindex]:not([tabindex='-1'])")].filter(
        (el) => !el.disabled && el.offsetParent !== null && el.tabIndex >= 0
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (!panel.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prev;
      openFlag = false;
      opener.current?.focus?.({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    mounted && (
      <div className={"anthem-modal" + (open ? " is-open" : "")}>
        <div className="anthem-backdrop" onClick={() => close.current()} />
        <div className="anthem-panel" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={panel}>
          <h2 id={titleId} className="visually-hidden">
            SecondMission anthem — Skills to careers
          </h2>
          <button type="button" className="anthem-close" onClick={() => close.current()} aria-label="Close the anthem player">
            <Glyph name="close" />
          </button>
          <AnthemStage ref={stage} ducked={ducked} onPlayingChange={onPlayingChange} autoplay={autoplay && open} />
        </div>
      </div>
    )
  );
});
