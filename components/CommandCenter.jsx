"use client";

import { useState, useMemo } from "react";
import { matchOpportunities } from "@/lib/opportunities";
import { RADAR_CATS } from "@/lib/demoMode";

/* ============================================================
   ACT IV+V — THE CIVILIAN TRANSITION COMMAND CENTER
   Every module derives deterministically from the existing
   structured result. No fake scores, no live-data claims.
   ============================================================ */

const DOMAIN_INFO = {
  Leadership: {
    meaning: "You led, trained and took responsibility for people.",
    helps: "Team lead · Supervisor · Frontline manager",
  },
  Operations: {
    meaning: "You planned, coordinated and executed real work under deadlines.",
    helps: "Operations · Logistics · Supply chain",
  },
  Technical: {
    meaning: "You maintained, repaired and troubleshot critical equipment.",
    helps: "Maintenance lead · Technician · Field service",
  },
  Safety: {
    meaning: "You protected people, assets and standards — every single day.",
    helps: "Safety officer · Security · Compliance",
  },
  Communication: {
    meaning: "You handled signals, systems and the flow of information.",
    helps: "IT/comms support · Coordination roles",
  },
  Administration: {
    meaning: "You kept records, reports and processes perfectly straight.",
    helps: "Admin executive · Documentation · Planning",
  },
};

/* ---------- strength constellation (evolved radar, keyboard-accessible) ---------- */
function StrengthConstellation({ levels, focus, setFocus }) {
  const cx = 150;
  const cy = 132;
  const R = 98;
  const pt = (i, r) => {
    const ang = ((-90 + i * 60) * Math.PI) / 180;
    return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
  };
  const hex = (r) =>
    Array.from({ length: 6 }, (_, i) => pt(i, r).map((n) => n.toFixed(1)).join(",")).join(" ");
  const inner = (lvl) => 20 + (Math.max(0, Math.min(5, lvl)) / 5) * (R - 20);
  const dataPts = RADAR_CATS.map((c, i) => pt(i, inner(levels[c] || 0)).map((n) => n.toFixed(1)).join(",")).join(" ");

  return (
    <figure className="constel">
      <svg viewBox="0 0 300 280" width="100%" className="constel-svg" role="img" aria-label={"Strength constellation across 6 civilian domains. " + RADAR_CATS.map((c) => `${c}: level ${levels[c] || 0} of 5`).join(", ")}>
        {[0.25, 0.5, 0.75, 1].map((f, i) => (
          <polygon key={f} className="radar-ring" style={{ "--i": i }} points={hex(R * f)} fill="none" stroke="#1e2c47" />
        ))}
        {RADAR_CATS.map((c, i) => {
          const [x, y] = pt(i, R);
          return <line key={c} className="radar-axis" style={{ "--i": i }} x1={cx} y1={cy} x2={x} y2={y} stroke="#1e2c47" />;
        })}
        {/* constellation bridges between strong adjacent domains */}
        <polygon
          className={"constel-bridge " + (focus ? "dim" : "")}
          points={dataPts}
          fill="rgba(245,166,35,0.16)"
          stroke="#f5a623"
          strokeWidth="2"
        />
        {RADAR_CATS.map((c, i) => {
          const [x, y] = pt(i, inner(levels[c] || 0));
          const isFocus = focus === c;
          return (
            <g key={c} className={"node" + (isFocus ? " node-focus" : "")} onClick={() => setFocus(isFocus ? null : c)} role="presentation">
              <circle cx={x} cy={y} r={isFocus ? 9 : 6.5} className="node-dot" />
              <circle cx={x} cy={y} r="14" fill="transparent" className="node-hit" />
            </g>
          );
        })}
        {RADAR_CATS.map((c, i) => {
          const [x, y] = pt(i, R + 22);
          return (
            <text key={c} x={x} y={y} textAnchor="middle" fontSize="11" fill={focus === c ? "#ffc35c" : "#93a3c4"} className="node-label" onClick={() => setFocus(focus === c ? null : c)}>
              {c}
            </text>
          );
        })}
      </svg>

      <figcaption className="visually-hidden">
        Interactive constellation — use the domain buttons below for full details.
      </figcaption>

      <div className="constel-keys" role="group" aria-label="Civilian strength domains">
        {RADAR_CATS.map((c) => (
          <button
            key={c}
            className={"keychip" + (focus === c ? " on" : "")}
            aria-pressed={focus === c}
            onClick={() => setFocus(focus === c ? null : c)}
          >
            {c} · L{levels[c] || 0}
          </button>
        ))}
      </div>

      <div className="constel-detail" aria-live="polite">
        {focus && DOMAIN_INFO[focus] ? (
          <>
            <b>{focus} — Level {levels[focus] || 0}/5</b>
            <p>{DOMAIN_INFO[focus].meaning}</p>
            <p className="where">Where it helps: {DOMAIN_INFO[focus].helps}</p>
          </>
        ) : (
          <p className="hint">Tap any node — or a domain chip — to see what it means in civilian terms.</p>
        )}
      </div>
    </figure>
  );
}

/* ---------- skill passport (printable identity card) ---------- */
function SkillPassport({ r, levels, dateStr }) {
  return (
    <div className="passport" aria-label="Skill passport — printable civilian identity card">
      <div className="passport-head">
        <span className="passport-brand">SECONDMISSION · SKILL PASSPORT</span>
        <span className="passport-no">SM-{String(new Date(dateStr).getTime()).slice(-6)}</span>
      </div>
      <div className="passport-title">{r.civilian_title}</div>
      <p className="passport-sum">{r.civilian_summary}</p>
      <div className="passport-grid">
        {RADAR_CATS.map((c) => (
          <span key={c} className="passport-sig">
            <i style={{ width: ((levels[c] || 0) / 5) * 100 + "%" }} />
            {c} L{levels[c] || 0}
          </span>
        ))}
      </div>
      <div className="passport-foot">
        <span>Issued {dateStr} · generated locally on this device</span>
        <span>Review before sharing · not an official credential</span>
      </div>
    </div>
  );
}

/* ---------- translation trace (explainable AI) ---------- */
function TranslationTrace({ r }) {
  const rows = (r.competencies || []).slice(0, 5);
  return (
    <div className="trace">
      <div className="trace-cols" aria-hidden="true">
        <span>SAFE SERVICE THEME</span>
        <span>TRANSFERABLE STRENGTH</span>
        <span>RECRUITER LANGUAGE</span>
      </div>
      {rows.map((c, i) => (
        <div className="trace-row" key={i} style={{ "--i": i }}>
          <span className="t-from">{c.name}</span>
          <svg viewBox="0 0 40 12" aria-hidden="true"><path className="trace-line" d="M1 6 H39" /></svg>
          <span className="t-mid">{DOMAIN_INFO[c.category]?.meaning.split(".")[0] || c.category}</span>
          <svg viewBox="0 0 40 12" aria-hidden="true"><path className="trace-line" d="M1 6 H39" /></svg>
          <span className="t-to">{c.civilian_equivalent}</span>
        </div>
      ))}
      <p className="trace-note">Derived from your sanitized record only — redacted content never enters this chain.</p>
    </div>
  );
}

/* ---------- readiness compass (explainable, non-authoritative) ---------- */
function Compass({ r, levels }) {
  const comps = r.competencies || [];
  const avg = comps.length ? comps.reduce((s, c) => s + (c.level || 0), 0) / comps.length : 0;
  const factors = useMemo(() => {
    const evidence = Math.min(1, (r.resume_bullets || []).length / 4);
    const alignment = Math.min(1, Math.max(0, ((r.role_matches || [])[0]?.fit || 55) - 50) / 45);
    const strengths = Math.min(1, avg / 4.5);
    const momentum = (r.civilian_summary ? 0.5 : 0) + ((r.role_matches || []).length >= 3 ? 0.5 : 0);
    return [
      { key: "Strengths", val: strengths, why: `${comps.length} strengths mapped, average level ${avg.toFixed(1)}/5` },
      { key: "Evidence", val: evidence, why: `${(r.resume_bullets || []).length} recruiter-ready bullets prepared` },
      { key: "Alignment", val: alignment, why: `Top role match at ${(r.role_matches || [])[0]?.fit || 55}% fit` },
      { key: "Momentum", val: momentum, why: "Summary, matches and plan are in place — keep moving" },
    ];
  }, [r, avg, comps.length]);

  const weakest = factors.reduce((w, f, i) => (f.val < factors[w].val ? i : w), 0);
  const guidance = ["Keep building your evidence — add one quantified bullet.", "Prepare one application story per matched role.", "Book one real conversation via your ESM/DGR cell.", "Run the mock interview in Mission Control today."][weakest];
  const angle = -60 + weakest * 40;

  return (
    <div className="compass" aria-label="Transition readiness snapshot — derived from your profile, not a hiring prediction">
      <div className="compass-visual" aria-hidden="true">
        <svg viewBox="0 0 120 120" width="120" height="120">
          <circle cx="60" cy="60" r="52" fill="none" stroke="#1e2c47" strokeWidth="2" />
          <circle cx="60" cy="60" r="40" fill="none" stroke="#16223a" />
          {["N", "E", "S", "W"].map((d, i) => (
            <text key={d} x={60 + (i === 1 ? 46 : i === 3 ? -46 : 0)} y={60 + (i === 0 ? -38 : i === 2 ? 46 : 4)} textAnchor="middle" fontSize="10" fill="#5c6f96">{d}</text>
          ))}
          <g className="needle" style={{ transform: `rotate(${angle}deg)`, transformOrigin: "60px 60px" }}>
            <path d="M60 20 L64 60 L60 66 L56 60 Z" fill="#f5a623" />
          </g>
          <circle cx="60" cy="60" r="5" fill="#ffc35c" />
        </svg>
      </div>
      <div className="compass-factors">
        <div className="compass-disclaimer">TRANSITION READINESS SNAPSHOT · derived from your profile — not a hiring prediction</div>
        {factors.map((f) => (
          <div className="factor" key={f.key}>
            <div className="factor-row">
              <span>{f.key}</span>
              <span className="factor-pct">{Math.round(f.val * 100)}%</span>
            </div>
            <div className="bar-track"><div className="bar-fill factor-fill" style={{ width: f.val * 100 + "%" }} /></div>
            <div className="factor-why">{f.why}</div>
          </div>
        ))}
        <div className="factor-next">➤ Next move: {guidance}</div>
      </div>
    </div>
  );
}

/* ---------- transition campaign (30/60/90, session-only progress) ---------- */
function TransitionCampaign() {
  const [done, setDone] = useState({});
  const phases = [
    {
      tag: "DAYS 0–30", name: "Clarify the narrative", items: [
        "Review your Skill Passport and fix anything that undersells you",
        "Run the ATS keyword audit in Mission Control",
        "List 10 target roles from your matched lanes",
        "Tell one family member your new civilian headline",
      ],
    },
    {
      tag: "DAYS 31–60", name: "Close practical gaps", items: [
        "Register for NSDC RPL (recognition of prior learning)",
        "Start one free course in your weakest domain",
        "Draft your cover letter + LinkedIn About",
        "Submit your first 3 applications",
      ],
    },
    {
      tag: "DAYS 61–90", name: "Make verified connections", items: [
        "Visit your ESM / DGR cell with your passport",
        "Run 3 mock interviews in Mission Control",
        "Follow up every application with a human",
        "Verify each lead's status before accepting anything",
      ],
    },
  ];
  const toggle = (k) => setDone((d) => ({ ...d, [k]: !d[k] }));
  return (
    <div className="campaign">
      <p className="campaign-note">Derived from your profile. Progress is kept <b>in this session only</b> — by design, nothing about you is stored.</p>
      <div className="campaign-phases">
        {phases.map((p, pi) => {
          const total = p.items.length;
          const got = p.items.filter((_, ii) => done[pi + "-" + ii]).length;
          return (
            <div className="phase" key={p.tag}>
              <div className="phase-head">
                <span className="phase-tag">{p.tag}</span>
                <span className="phase-name">{p.name}</span>
                <span className="phase-count">{got}/{total}</span>
              </div>
              {p.items.map((it, ii) => (
                <label className="phase-item" key={ii}>
                  <input type="checkbox" checked={!!done[pi + "-" + ii]} onChange={() => toggle(pi + "-" + ii)} />
                  <span>{it}</span>
                </label>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- opportunity war room (honest demo data) ---------- */
function OpportunityWarRoom({ opps }) {
  const [type, setType] = useState("All");
  const [fitMin, setFitMin] = useState(0);
  const lanes = opps.filter((o) => (type === "All" || o.type === type) && o.fit >= fitMin);
  return (
    <div className="warroom">
      <div className="wr-filters" role="group" aria-label="Opportunity filters">
        <span className="wr-label">TYPE</span>
        {["All", "Employment", "Certification"].map((t) => (
          <button key={t} className={"chip" + (type === t ? " on" : "")} aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>
        ))}
        <span className="wr-label">RELEVANCE</span>
        {[0, 70].map((f) => (
          <button key={f} className={"chip" + (fitMin === f ? " on" : "")} aria-pressed={fitMin === f} onClick={() => setFitMin(f)}>{f === 0 ? "Any" : "High fit ≥70"}</button>
        ))}
      </div>
      {lanes.map((o, i) => (
        <div className="lane" key={i} style={{ "--i": i }}>
          <div className="lane-main">
            <b>{o.org}</b> — {o.program}
            <div className="meta">{o.type} · {o.location} · <span className="lane-fit">{o.fit}% relevance</span></div>
          </div>
          <div className="lane-side">
            <span className="demo-tag">📄 Sample data</span>
            <span className="lane-step">Next: verify current openings on the org's veteran/DGR channel, then tailor one bullet.</span>
          </div>
        </div>
      ))}
      {lanes.length === 0 && <p className="hint">No lanes at this filter — loosen the relevance filter.</p>}
      <p className="wr-note">Every lane is <b>sample/demo data pending verified feeds</b>. Always verify the opening exists before applying — we will never fake availability.</p>
    </div>
  );
}

/* ---------- human handoff ---------- */
function HumanHandoff({ r, levels, dateStr }) {
  const [copied, setCopied] = useState(false);
  const briefing = useMemo(() => {
    const lines = [
      "SECONDMISSION — MENTOR BRIEFING (safe civilian profile only)",
      `Generated ${dateStr} · screened for sensitive details before generation`,
      "",
      `CIVILIAN TITLE: ${r.civilian_title}`,
      "",
      `SUMMARY: ${r.civilian_summary}`,
      "",
      "STRENGTHS:",
      ...(r.competencies || []).map((c) => `  • ${c.name} (${c.category}, L${c.level}/5) — ${c.civilian_equivalent}`),
      "",
      "RESUME BULLETS:",
      ...(r.resume_bullets || []).map((b) => `  • ${b}`),
      "",
      "TARGET ROLES:",
      ...(r.role_matches || []).map((m) => `  • ${m.title} (${m.fit}% fit)`),
      "",
      "NOTE: Opportunities referenced by SecondMission are sample/demo data pending verified feeds.",
      "The veteran owns this briefing — nothing was stored or sent anywhere.",
    ];
    return lines.join("\n");
  }, [r, levels, dateStr]);

  function copy() {
    navigator.clipboard?.writeText(briefing).then(() => setCopied(true)).catch(() => {});
    setTimeout(() => setCopied(false), 2200);
  }
  function download() {
    const blob = new Blob([briefing], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "secondmission-mentor-briefing.txt";
    a.click();
    URL.revokeObjectURL(a.href);
  }
  return (
    <div className="handoff">
      <p className="hint">A clean, exportable briefing built from your safe civilian profile — for a mentor, counsellor or family member. <b>You own what is shared.</b> Nothing is uploaded; no account needed.</p>
      <div className="handoff-btns">
        <button className="btn btn-small" onClick={copy}>{copied ? "✓ Copied" : "📋 Copy briefing"}</button>
        <button className="btn btn-small" onClick={download}>⬇ Download .txt</button>
      </div>
    </div>
  );
}

/* ============================================================
   THE COMMAND CENTER
   ============================================================ */
export default function CommandCenter({ r }) {
  const [focusDom, setFocusDom] = useState(null);
  const levels = useMemo(() => {
    const lv = {};
    for (const c of RADAR_CATS) lv[c] = 0;
    for (const c of r.competencies || []) lv[c.category] = Math.max(lv[c.category] || 0, c.level || 0);
    return lv;
  }, [r]);
  const opps = useMemo(() => matchOpportunities(r), [r]);
  const dateStr = useMemo(() => new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }), []);

  function exportResume() {
    const md = [
      "# " + (r.civilian_title || "Civilian Profile"), "",
      r.civilian_summary || "", "",
      "## Key competencies",
      ...(r.competencies || []).map((c) => `- ${c.name} — ${c.civilian_equivalent} (Level ${c.level}/5)`), "",
      "## Resume highlights",
      ...(r.resume_bullets || []).map((b) => "- " + b), "",
      "— Translated by SecondMission (Pune Hacks 2026)",
    ].join("\n");
    navigator.clipboard?.writeText(md).catch(() => {});
    const blob = new Blob([md], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "secondmission-resume.md";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const themes = (r.competencies || []).slice(0, 4).map((c) => ({ from: c.name, to: c.civilian_equivalent }));

  return (
    <div className="cc">
      {/* print-only recruiter sheet */}
      <div className="print-only" aria-hidden="true">
        <h1>{r.civilian_title}</h1>
        <p>{r.civilian_summary}</p>
        <h2>Competencies</h2>
        <ul>{(r.competencies || []).map((c, i) => <li key={i}>{c.name} — {c.civilian_equivalent} (L{c.level}/5)</li>)}</ul>
        <h2>Resume highlights</h2>
        <ul>{(r.resume_bullets || []).map((b, i) => <li key={i}>{b}</li>)}</ul>
        <p className="pr-foot">Translated by SecondMission · generated locally · not an official credential</p>
      </div>

      {/* ACT IV-1 · identity */}
      <section className="cc-sec" aria-labelledby="cc-id">
        <div className="sec-num">01</div>
        <div className="sec-head"><h2 id="cc-id">Civilian identity</h2><p>You are not starting from zero.</p></div>
        <div className="cc-grid cc-grid-id">
          <SkillPassport r={r} levels={levels} dateStr={dateStr} />
          <div className="passport-actions">
            <button className="btn btn-small" onClick={() => window.print()}>🖨 Print / Save as PDF</button>
            <p className="hint">Opens your browser's print dialog — the sheet contains your passport + recruiter brief only. Generated locally; review before sharing.</p>
            <TranslationTrace r={r} />
          </div>
        </div>
      </section>

      {/* ACT IV-3 · constellation */}
      <section className="cc-sec" aria-labelledby="cc-st">
        <div className="sec-num">02</div>
        <div className="sec-head"><h2 id="cc-st">Strength constellation</h2><p>Six civilian domains, drawn from your service signal.</p></div>
        <div className="cc-grid cc-grid-st">
          <StrengthConstellation levels={levels} focus={focusDom} setFocus={setFocusDom} />
          <Compass r={r} levels={levels} />
        </div>
      </section>

      {/* ACT IV-5 · evidence */}
      <section className="cc-sec" aria-labelledby="cc-ev">
        <div className="sec-num">03</div>
        <div className="sec-head"><h2 id="cc-ev">Recruiter-ready evidence</h2><p>Civilian language, your real record.</p></div>
        <div className="cc-grid cc-grid-ev">
          <div className="evidence">
            {(r.resume_bullets || []).map((b, i) => (
              <div className="ev-card" key={i} style={{ "--i": i }}>
                <span className="ev-num">{String(i + 1).padStart(2, "0")}</span>
                <p>{b}</p>
              </div>
            ))}
          </div>
          <div className="ev-actions">
            <button className="btn btn-primary" onClick={exportResume}>📋 Copy & download resume (.md)</button>
            <button className="btn btn-small" onClick={() => window.print()}>🖨 Print one-pager</button>
            {(r.role_matches || []).length > 0 && (
              <div className="rolestack">
                <h3>Civilian role paths</h3>
                {(r.role_matches || []).map((m, i) => (
                  <div className="rolecard" key={i}>
                    <div className="rt"><b>{m.title}</b><span className="fit">{m.fit}% fit</span></div>
                    <div className="why">{m.why}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ACT V-1 · campaign */}
      <section className="cc-sec" aria-labelledby="cc-cp">
        <div className="sec-num">04</div>
        <div className="sec-head"><h2 id="cc-cp">Transition campaign</h2><p>30 · 60 · 90 — the next mission, in three phases.</p></div>
        <TransitionCampaign />
      </section>

      {/* ACT V-2 · war room */}
      <section className="cc-sec" aria-labelledby="cc-op">
        <div className="sec-num">05</div>
        <div className="sec-head"><h2 id="cc-op">Opportunity war room</h2><p>Honest lanes. Sample data, labelled as such.</p></div>
        <OpportunityWarRoom opps={opps} />
      </section>

      {/* ACT V-3 · handoff */}
      <section className="cc-sec" aria-labelledby="cc-ho">
        <div className="sec-num">06</div>
        <div className="sec-head"><h2 id="cc-ho">Human handoff</h2><p>Bring a mentor, counsellor or family member in — on your terms.</p></div>
        <HumanHandoff r={r} levels={levels} dateStr={dateStr} />
      </section>
    </div>
  );
}
