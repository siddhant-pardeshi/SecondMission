"use client";

/* GUIDED TOUR — optional, dismissible spotlight walk-through of REAL features.
   - Targets are real selectors (lib/guideContent.js); a step whose target is
     not in the current view is skipped, never faked.
   - Read-only by design: it never types, clicks, submits, enables the mic,
     changes settings, or navigates for the user.
   - Pauses while the user is typing / focused in a field (visible "paused"
     state) and resumes on blur.
   - Escape closes; Back / Next / Skip / Replay are always reachable.
   - Reduced motion: all transitions are disabled via CSS media query.
   - Non-blocking: the spotlight is pointer-events:none; only the callout card
     and its controls accept input. No horizontal overflow (fixed + clipped). */

import { useEffect, useLayoutEffect, useRef, useState, useCallback } from "react";
import { TOUR_STEPS, starterLabel } from "@/lib/guideContent";

let tourOpenFlag = false;
export function isTourOpen() {
  return tourOpenFlag;
}

function reducedMotion() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export default function TourLayer({ lang = "en", view = "input" }) {
  const [idx, setIdx] = useState(-1); // -1 = closed
  const [rect, setRect] = useState(null);
  const [calloutTop, setCalloutTop] = useState(null);
  const [paused, setPaused] = useState(false);
  const calloutRef = useRef(null);
  const rafRef = useRef(0);

  const steps = TOUR_STEPS.filter((s) => s.view === view);
  const step = idx >= 0 ? steps[idx] : null;

  const measure = useCallback(() => {
    if (idx < 0 || !step) return;
    const el = document.querySelector(step.target);
    if (!el) return;
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [idx, step]);

  /* step change: ensure target visible, measure, announce */
  useLayoutEffect(() => {
    if (idx < 0 || !step) return;
    const el = document.querySelector(step.target);
    if (!el) return;
    const reduced = reducedMotion();
    try {
      el.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
    } catch {}
    const t = setTimeout(measure, reduced ? 30 : 240);
    measure();
    return () => clearTimeout(t);
  }, [idx, step, measure]);

  /* keep the spotlight glued to the target on scroll/resize */
  useEffect(() => {
    if (idx < 0) return;
    const onMove = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", onMove, { passive: true });
    window.addEventListener("resize", onMove);
    window.visualViewport?.addEventListener?.("resize", onMove);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("scroll", onMove);
      window.removeEventListener("resize", onMove);
      window.visualViewport?.removeEventListener?.("resize", onMove);
    };
  }, [idx, measure]);

  /* callout placement: below target if it fits, else above; clamped */
  useLayoutEffect(() => {
    if (!rect || !calloutRef.current) return;
    const ch = calloutRef.current.offsetHeight || 220;
    const vh = window.innerHeight;
    const below = rect.top + rect.height + 12;
    setCalloutTop(below + ch < vh - 8 ? below : Math.max(8, rect.top - ch - 12));
  }, [rect, idx]);

  /* bus: start/stop/restart */
  useEffect(() => {
    const onBus = (e) => {
      const action = e?.detail?.action;
      if (action === "start" || action === "restart") {
        setIdx(0);
      } else if (action === "stop") {
        setIdx(-1);
      } else if (action === "toggle") {
        setIdx((i) => (i >= 0 ? -1 : 0));
      }
    };
    window.addEventListener("sm-tour", onBus);
    return () => window.removeEventListener("sm-tour", onBus);
  }, []);

  /* open/close bookkeeping + Escape + pause-on-typing */
  useEffect(() => {
    tourOpenFlag = idx >= 0;
    try {
      window.dispatchEvent(new CustomEvent("sm-guide-busy", { detail: idx >= 0 }));
    } catch {}
    if (idx < 0) return;

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setIdx(-1);
      }
    };
    const onFocusIn = (e) => {
      const t = e.target;
      setPaused(!!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT"));
    };
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("focusin", onFocusIn, true);
    document.addEventListener("focusout", () => setPaused(false), true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("focusin", onFocusIn, true);
      document.removeEventListener("focusout", onFocusIn, true);
    };
  }, [idx]);

  /* a view change that removes every step of the current view ends the tour safely */
  useEffect(() => {
    setIdx((i) => (i >= 0 && steps.length === 0 ? -1 : i >= steps.length ? Math.max(0, steps.length - 1) : i));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  if (idx < 0 || !step || !rect) {
    // still register open flag correctly when closed via view change
    return null;
  }

  const T = (o) => o?.[lang] || o?.en || "";
  const last = idx >= steps.length - 1;

  return (
    <div className={"tour-layer" + (paused ? " tour-paused" : "")} aria-hidden={paused}>
      <div className="tour-spot" style={{ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12 }} />
      <div
        className="tour-callout"
        ref={calloutRef}
        role="dialog"
        aria-label={T(step.title) + " — guided tour"}
        style={{ top: calloutTop ?? Math.max(8, rect.top), left: "50%", transform: "translateX(-50%)" }}
      >
        <div className="tour-count">
          {idx + 1} / {steps.length}
        </div>
        <h3 className="tour-title">{T(step.title)}</h3>
        <p className="tour-body">{T(step.body)}</p>
        {paused && <div className="tour-paused-note">Tour paused while you type — it resumes automatically.</div>}
        <div className="tour-ctrls">
          <button className="tour-btn" onClick={() => setIdx(0)} title="Replay from the start">
            ↺ Replay
          </button>
          <button className="tour-btn" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0}>
            ← Back
          </button>
          <button className="tour-btn primary" onClick={() => setIdx((i) => (last ? -1 : i + 1))}>
            {last ? "Finish ✓" : "Next →"}
          </button>
          <button className="tour-btn ghost" onClick={() => setIdx(-1)} aria-label="Skip tour">
            Skip ✕
          </button>
        </div>
        <p className="tour-hint">The tour only points — it never presses anything for you.</p>
        <span className="visually-hidden" aria-live="polite">
          {`Tour step ${idx + 1} of ${steps.length}: ${T(step.title)}`}
        </span>
      </div>
    </div>
  );
}
