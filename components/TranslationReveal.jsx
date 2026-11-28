"use client";

import { useEffect, useRef, useState } from "react";

/**
 * ACT III — THE TRANSLATION MOMENT
 * "Service signal → civilian value"
 *
 * A short, skippable transformation sequence derived ONLY from structured,
 * safe result data (competency names + civilian equivalents). Raw user text
 * is never displayed here. Reduced-motion callers skip this entirely.
 */
export default function TranslationReveal({ themes = [], civilianTitle, onDone }) {
  const [phase, setPhase] = useState(0); // 0 signal · 1 draw · 2 resolved
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 350);
    const t2 = setTimeout(() => setPhase(2), 1250);
    const t3 = setTimeout(() => doneRef.current?.(), 1900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  const rows = themes.slice(0, 4);

  return (
    <div className="treveal" role="status" aria-label="Translating service experience into civilian strengths" onClick={() => onDone?.()}>
      <div className="treveal-stage">
        <div className="treveal-kicker">ACT III · SIGNAL → VALUE</div>

        <div className="treveal-rows">
          {rows.map((t, i) => (
            <div className={"treveal-row p" + i} key={i} style={{ "--d": i * 220 + "ms" }}>
              <span className="treveal-from">
                <i className="sig" />
                {t.from}
              </span>
              <svg className="treveal-link" viewBox="0 0 90 20" aria-hidden="true">
                <path className={phase >= 1 ? "draw" : ""} d="M2 10 C30 10, 58 10, 88 10" />
                <circle className={phase >= 1 ? "pop" : ""} cx="88" cy="10" r="4" />
              </svg>
              <span className={"treveal-to " + (phase >= 1 ? "lit" : "")}>{t.to}</span>
            </div>
          ))}
        </div>

        <div className={"treveal-title " + (phase >= 2 ? "show" : "")}>
          <span className="treveal-pre">CIVILIAN PROFILE READY</span>
          <span className="treveal-name">{civilianTitle}</span>
        </div>

        <button className="treveal-skip" onClick={(e) => { e.stopPropagation(); onDone?.(); }}>
          Skip →
        </button>
      </div>
    </div>
  );
}
