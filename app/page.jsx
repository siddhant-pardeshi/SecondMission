"use client";

import { useState, useRef, useEffect } from "react";
import { screenText } from "@/lib/guardrail";
import { matchOpportunities } from "@/lib/opportunities";
import { localTranslate, RADAR_CATS } from "@/lib/demoMode";
import { safeJson } from "@/lib/llm";
import { readByok, byokChat, PROVIDERS } from "@/lib/byok";
import { buildTranslatePrompt } from "@/lib/prompts";
import Chatbot from "@/components/Chatbot";

const LANGS = [
  { code: "en", label: "English", speech: "en-IN" },
  { code: "hi", label: "हिंदी", speech: "hi-IN" },
  { code: "mr", label: "मराठी", speech: "mr-IN" },
];

const EXAMPLES = [
  {
    label: "🪖 Army Logistics Havildar (EN)",
    text: "Served 14 years as Havildar in the Army supply and transport wing. Managed depot inventory, supervised a team of 9, coordinated vehicle convoys, maintained records and reports. Trained new recruits on safety drills.",
  },
  {
    label: "📡 Signals Naik — Privacy Guard demo",
    text: "Served 10 years as Naik in Army signals. Maintained radio and communication equipment and repaired electronic systems. Operation Rhino, unit 22 movement schedule, serial number AX4471KQ.",
  },
  {
    label: "🚑 Navy Medical Corpsman (EN)",
    text: "Served 8 years as Medical Assistant in the Navy. Provided first aid and casualty care, maintained medical stores and records, assisted in emergencies. 8 years experience.",
  },
  {
    label: "🪖 हिंदी — सेना हवलदार",
    text: "सेना में 12 साल हवलदार रहा। गोदाम का सामान मैनेज किया, 9 की टीम लीड की, वाहन और रिकॉर्ड संभाले। नए जवानों को सुरक्षा का प्रशिक्षण दिया।",
  },
];

const TICKER_ITEMS = [
  "Pune Hacks 2026",
  "PS 08 · Military · Veterans & Transition",
  "Nerds Room × PW IOI",
  "Privacy Guard · Redacts classified details pre-AI",
  "Voice-first · EN / हिंदी / मराठी",
  "Offline-proof demo mode",
  "29 Nov · PW IOI Pune",
];

/* ---------- cinematic splash title card ---------- */
function Splash({ onDone }) {
  return (
    <div className="splash" onClick={onDone} aria-label="SecondMission intro — click to skip">
      <div className="bar bar-top" />
      <div className="bar bar-bot" />
      <div className="splash-inner">
        <div className="splash-title">SecondMission</div>
        <div className="splash-tag">Service skills, translated</div>
        <div className="splash-strip">Pune Hacks 2026 · PS 08 · Nerds Room × PW IOI</div>
      </div>
      <div className="splash-skip">Click to skip</div>
    </div>
  );
}

/* ---------- scroll reveal wrapper ---------- */
function Reveal({ children, className = "", delay = 0 }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      if (el) el.classList.add("in");
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("in");
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={"reveal " + className} style={{ transitionDelay: delay + "ms" }}>
      {children}
    </div>
  );
}

/* ---------- animated number ---------- */
function CountUp({ to, suffix = "" }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf;
    const t0 = performance.now();
    const dur = 1100;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return (
    <span>
      {v}
      {suffix}
    </span>
  );
}

/* ---------- event ticker ---------- */
function Ticker() {
  const run = TICKER_ITEMS.map((t, i) => (
    <span key={i}>
      <b>◆</b> {t}
    </span>
  ));
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker-track">
        {run}
        {run}
      </div>
    </div>
  );
}

/* ---------- competency radar with draw-on animation ---------- */
function Radar({ levels }) {
  const cx = 150;
  const cy = 128;
  const R = 95;
  const pt = (i, r) => {
    const ang = ((-90 + i * 60) * Math.PI) / 180;
    return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
  };
  const hex = (r) =>
    Array.from({ length: 6 }, (_, i) => pt(i, r).map((n) => n.toFixed(1)).join(",")).join(" ");
  const inner = (lvl) => 18 + (Math.max(0, Math.min(5, lvl)) / 5) * (R - 18);
  const dataPts = RADAR_CATS.map((c, i) => pt(i, inner(levels[c] || 0)).map((n) => n.toFixed(1)).join(",")).join(" ");

  return (
    <svg viewBox="0 0 300 272" width="300" height="272" role="img" aria-label="Competency radar">
      {[0.25, 0.5, 0.75, 1].map((f, i) => (
        <polygon key={f} className="radar-ring" style={{ "--i": i }} points={hex(R * f)} fill="none" stroke="#1e2c47" />
      ))}
      {RADAR_CATS.map((c, i) => {
        const [x, y] = pt(i, R);
        return <line key={c} className="radar-axis" style={{ "--i": i }} x1={cx} y1={cy} x2={x} y2={y} stroke="#1e2c47" />;
      })}
      <polygon className="radar-poly" points={dataPts} fill="rgba(245,166,35,0.20)" stroke="#f5a623" strokeWidth="2" />
      {RADAR_CATS.map((c, i) => {
        const [x, y] = pt(i, R + 20);
        return (
          <text key={c} x={x} y={y} textAnchor="middle" fontSize="11" fill="#93a3c4">
            {c}
          </text>
        );
      })}
    </svg>
  );
}

export default function Home() {
  const [splash, setSplash] = useState(true);
  const [view, setView] = useState("input");
  const [text, setText] = useState("");
  const [lang, setLang] = useState("en");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState(null);
  const [aiSrc, setAiSrc] = useState(null);
  const recRef = useRef(null);

  // live AI-source indicator (updates when the user saves a key in the chatbot settings)
  useEffect(() => {
    const load = () => setAiSrc(readByok());
    load();
    window.addEventListener("sm-byok-changed", load);
    return () => window.removeEventListener("sm-byok-changed", load);
  }, []);

  // cinematic title card: once per session, auto-dismiss, click to skip
  useEffect(() => {
    if (typeof sessionStorage !== "undefined" && sessionStorage.getItem("sm_splash_seen")) {
      setSplash(false);
      return;
    }
    const t = setTimeout(() => {
      setSplash(false);
      try {
        sessionStorage.setItem("sm_splash_seen", "1");
      } catch {}
    }, 2900);
    return () => clearTimeout(t);
  }, []);
  const closeSplash = () => {
    setSplash(false);
    try {
      sessionStorage.setItem("sm_splash_seen", "1");
    } catch {}
  };

  const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  const preview = text ? screenText(text) : { findings: [], safe: true };

  function speak(t, code) {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    const want = code === "mr" ? ["mr", "hi"] : [code];
    const voices = window.speechSynthesis.getVoices();
    let pick = null;
    for (const w of want) pick = pick || voices.find((v) => v.lang.toLowerCase().startsWith(w));
    if (pick) u.voice = pick;
    u.lang = pick ? pick.lang : code === "hi" ? "hi-IN" : code === "mr" ? "mr-IN" : "en-IN";
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  }

  function toggleMic() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    if (!SR) {
      setError("Voice input needs Chrome or Edge. Typing works exactly the same.");
      return;
    }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = LANGS.find((l) => l.code === lang)?.speech || "en-IN";
    rec.onresult = (e) => {
      let inter = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const seg = e.results[i][0].transcript;
        if (e.results[i].isFinal) setText((prev) => (prev ? prev + " " : "") + seg.trim());
        else inter += seg;
      }
      setInterim(inter);
    };
    rec.onend = () => setListening(false);
    rec.onerror = (ev) => {
      setListening(false);
      if (ev.error === "not-allowed") setError("Mic blocked — allow mic permission, or type instead.");
    };
    recRef.current = rec;
    setText((prev) => (prev ? prev + " " : ""));
    setInterim("");
    rec.start();
    setListening(true);
  }

  async function translate() {
    const clean = text.trim();
    if (!clean || loading) return;
    setLoading(true);
    setError(null);

    // PRIVACY GUARD first — client and server both enforce it.
    const { sanitized, findings } = screenText(clean);

    // Layer 1: BYOK — user's own key, browser → provider directly, never via our server.
    let data = null;
    const by = readByok();
    if (by?.key) {
      try {
        const raw = await byokChat(by, buildTranslatePrompt(sanitized, lang), { timeoutMs: 60000 });
        const j = safeJson(raw);
        if (j && Array.isArray(j.competencies) && j.competencies.length && j.civilian_summary) {
          data = { mode: "byok", ...j, findings, redacted_count: findings.length, language: lang };
        }
      } catch (e) {
        setError("Your key didn't respond (" + String(e.message || e).slice(0, 70) + ") — trying the server engine…");
      }
    }

    // Layer 2: server engine (env key on the server, never exposed to the browser).
    if (!data) {
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: clean, language: lang }),
        });
        if (!res.ok) throw new Error("server");
        data = await res.json();
      } catch {
        // Layer 3: offline dictionary translator — the demo never dies.
        setError("Network issue — switched to built-in offline translation.");
        data = { ...localTranslate(sanitized, lang), findings, redacted_count: findings.length, language: lang };
      }
    }

    setResult(data);
    setView("result");
    setLoading(false);
  }

  function reset() {
    setView("input");
    setResult(null);
    setError(null);
  }

  function exportResume(r) {
    const md = [
      "# " + (r.civilian_title || "Civilian Profile"),
      "",
      r.civilian_summary || "",
      "",
      "## Key competencies",
      ...(r.competencies || []).map((c) => `- ${c.name} — ${c.civilian_equivalent} (Level ${c.level}/5)`),
      "",
      "## Resume highlights",
      ...(r.resume_bullets || []).map((b) => "- " + b),
      "",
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

  const chrome = (
    <>
      <div className="aurora" aria-hidden="true">
        <div className="orb orb-a" />
        <div className="orb orb-b" />
        <div className="orb orb-c" />
      </div>
      <div className="grain" aria-hidden="true" />
    </>
  );

  if (view === "input") {
    return (
      <div className="wrap view-fade">
        {chrome}
        {splash && <Splash onDone={closeSplash} />}

        <TopBar mode={null} />
        <Ticker />

        <h1 className="hero-title">
          {["Years", "of", "service."].map((w, i) => (
            <span key={i} className="rise" style={{ "--i": i }}>
              {w}{" "}
            </span>
          ))}
          <span className="grad rise" style={{ "--i": 3 }}>
            Translated
          </span>{" "}
          <span className="rise" style={{ "--i": 4 }}>
            into your second career.
          </span>
        </h1>
        <p className="hero-sub rise" style={{ "--i": 5 }}>
          Speak or type your service experience — SecondMission converts it into civilian
          competencies, a recruiter-ready resume and matched, verified opportunities.
          <b> In English, Hindi or Marathi.</b>
        </p>

        <div className="privacy-note rise" style={{ "--i": 6 }}>
          <span>🛡</span>
          <span>
            <b>Privacy Guard is always on.</b> Unit numbers, operation names, deployment details and
            grid references are detected and redacted <i>before</i> any AI processing. We never
            request operational information.
          </span>
        </div>

        <Reveal>
          <div className="card">
            <div className="chips-row" style={{ marginBottom: 10 }}>
              {LANGS.map((l) => (
                <button key={l.code} className={"chip " + (lang === l.code ? "on" : "")} onClick={() => setLang(l.code)}>
                  🎙 {l.label}
                </button>
              ))}
              <span className="mic-hint" style={{ marginLeft: 4 }}>
                — answer language (voice + output)
              </span>
            </div>

            <textarea
              className="textarea"
              placeholder="Describe your service: role, years, what you managed, led, maintained, trained…"
              value={text + (interim ? " " + interim : "")}
              onChange={(e) => setText(e.target.value)}
              readOnly={listening}
            />

            {!preview.safe && (
              <div className="guard-banner" style={{ margin: "12px 0 0" }}>
                <b>🛡 Privacy Guard:</b> {preview.findings.length} sensitive item(s) will be redacted
                before processing:
                {preview.findings.map((f, i) => (
                  <span key={i} className="finding" style={{ "--i": i }}>
                    {f.cat} <span className="s">“{f.sample}”</span>
                  </span>
                ))}
              </div>
            )}

          <div className="mic-row">
            <button className={"mic " + (listening ? "listening" : "")} onClick={toggleMic} title="Voice input">
              🎤
            </button>
            <div>
              <div className="mic-hint">
                {listening ? "Listening… speak your service experience." : "Tap the mic to speak, or just type."}
              </div>
              <div className="interim">{interim}</div>
            </div>
          </div>

          <div className="ai-src-line">
            🤖 AI source:{" "}
            {aiSrc?.key
              ? "**your own key** (" + (PROVIDERS.find((p) => p.id === aiSrc.provider)?.label.split(" (")[0] || aiSrc.provider) + ") — browser-direct, private"
              : "built-in engine (or offline fallback)"}{" "}
            · add a free/paid key via the chatbot's ⚙
          </div>

          <div style={{ marginTop: 16 }}>
            <button className="btn btn-primary" onClick={translate} disabled={!text.trim() || loading}>
              {loading ? "Translating…" : "Translate my service →"}
            </button>
          </div>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="card">
            <h2>Try a real example</h2>
            <p className="sub">Tap to prefill — the second one deliberately contains sensitive details to demo the Privacy Guard.</p>
            <div className="examples">
              {EXAMPLES.map((ex) => (
                <button key={ex.label} className="example" onClick={() => { setText(ex.text); setInterim(""); }}>
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
        </Reveal>

        {error && <div className="err">⚠ {error}</div>}

        <div className="footer">
          🔒 No accounts · no server-side storage · stateless translation · sensitive terms redacted pre-AI
          <br />
          <b>SecondMission</b> — built for Pune Hacks 2026 · PS 08 · Nerds Room × PW IOI
        </div>
        <Chatbot profile={null} />
      </div>
    );
  }

  const r = result || localTranslate("", lang);
  const opps = matchOpportunities(r);
  const levels = {};
  for (const c of RADAR_CATS) levels[c] = 0;
  for (const c of r.competencies || []) levels[c.category] = Math.max(levels[c.category] || 0, c.level || 0);

  return (
    <div className="wrap view-fade">
      {chrome}

      <TopBar mode={r.mode} />

      <div className="resulthead">
        <h1>{r.civilian_title || "Civilian Profile"}</h1>
        <span className="chip green">✅ Ready for recruiters</span>
      </div>
      {r.verdict && <p className="verdict">{r.verdict}</p>}

      {r.findings && r.findings.length > 0 && (
        <div className="guard-banner">
          <b>🛡 Privacy Guard active — {r.findings.length} item(s) redacted before AI processing.</b> Operational
          details never reach the translation engine:
          {r.findings.map((f, i) => (
            <span key={i} className="finding" style={{ "--i": i }}>
              {f.cat} <span className="s">“{f.sample}”</span>
            </span>
          ))}
        </div>
      )}

      <div className="grid2">
        <Reveal>
          <div className="card">
            <h2>Civilian competency radar</h2>
            <p className="sub">Service experience mapped to 6 civilian domains</p>
            <div className="radar-wrap">
              <Radar levels={levels} />
            </div>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <div className="card">
            <h2>Civilian summary</h2>
            <p className="sub">What a recruiter reads first</p>
            <p>{r.civilian_summary}</p>
            <button className="btn btn-small btn-ghost" onClick={() => speak(r.civilian_summary, lang)}>
              🔊 Listen
            </button>
          </div>
        </Reveal>
      </div>

      <Reveal>
        <div className="card">
          <h2>Translated competencies</h2>
          <p className="sub">Military experience → civilian skill language</p>
          {(r.competencies || []).map((c, i) => (
            <div className="competency" key={i}>
              <div className="comp-row">
                <span>
                  <b>{c.name}</b> <span style={{ color: "var(--muted)" }}>· {c.category}</span>
                </span>
                <span className="lvl">L{c.level}/5</span>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${(c.level / 5) * 100}%`, "--i": i }} />
              </div>
              <div className="comp-evid">
                {c.civilian_equivalent} — {c.evidence}
              </div>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal>
        <div className="card">
          <h2>Recruiter-ready resume bullets</h2>
          <p className="sub">Copy-paste into any job application</p>
          <ul className="bullets">
            {(r.resume_bullets || []).map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
          <button className="btn btn-small" onClick={() => exportResume(r)}>
            📋 Copy & download resume (.md)
          </button>
        </div>
      </Reveal>

      <Reveal>
        <div className="card">
          <h2>Matched civilian roles</h2>
          <p className="sub">Where this experience fits best</p>
          {(r.role_matches || []).map((m, i) => (
            <div className="rolecard" key={i}>
              <div className="rt">
                <b>{m.title}</b>
                <span className="fit">
                  <CountUp to={m.fit} suffix="%" />
                </span>
              </div>
              <div className="why">{m.why}</div>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal>
        <div className="card">
          <h2>Verified opportunities (demo dataset)</h2>
          <p className="sub">Production connects verified employer feeds — DGR empanelment, RRB ESM quota, NSDC RPL</p>
          {opps.map((o, i) => (
            <div className="oppcard" key={i}>
              <div>
                <b>{o.org}</b> — {o.program}
                <div className="meta">
                  {o.type} · {o.location}
                </div>
              </div>
              <span className="fit">
                <CountUp to={o.fit} suffix="%" />
              </span>
            </div>
          ))}
        </div>
      </Reveal>

      <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
        <button className="btn" onClick={reset}>
          ← New translation
        </button>
      </div>

      <div className="footer">
        🔒 Privacy-first by design: stateless server, zero storage, redaction before AI
        <br />
        <b>SecondMission</b> — built for Pune Hacks 2026 · PS 08 · Nerds Room × PW IOI
      </div>
      <Chatbot profile={r} />
    </div>
  );
}

function TopBar({ mode }) {
  return (
    <div className="topbar">
      <div>
        <div className="brand">
          <span className="mark">2</span> SecondMission
        </div>
        <div className="tagline">Service skills, translated. — PS 08 · Pune Hacks 2026</div>
      </div>
      <div className={"mode-dot " + (mode === "ai" ? "ai" : mode === "demo" ? "demo" : "")}>
        <span className="d" />
        {mode === "ai" ? "AI engine live" : mode === "demo" ? "Offline demo mode" : "Privacy Guard ready"}
      </div>
    </div>
  );
}
