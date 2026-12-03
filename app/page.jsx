"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { screenText, mergeFindings } from "@/lib/guardrail";
import { localTranslate } from "@/lib/demoMode";
import { safeJson } from "@/lib/llm";
import { readByok, byokChat, PROVIDERS } from "@/lib/byok";
import { buildTranslatePrompt } from "@/lib/prompts";
import { matchCommand, timeWish, speak as premiumSpeak, cancelSpeech, setDuckHandler, setSpeakingHandler, primeVoices, COMMAND_HELP } from "@/lib/voice";
import { toggleVibe, setDuck, blip, cue } from "@/lib/vibe";
import { buildResumeMd } from "@/lib/exporters";
import { matchOpportunities } from "@/lib/opportunities";
import MascotDock from "@/components/MascotDock";
import TourLayer from "@/components/TourLayer";
import TranslationReveal from "@/components/TranslationReveal";
import CommandCenter from "@/components/CommandCenter";
import { AnthemCard, AnthemModal, Glyph as AnthemGlyph } from "@/components/AnthemPlayer";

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
    label: "🧪 Safety demo — fictional details, not real",
    text: "Training demo with invented details only: Operation Moontide, fictional unit 77 movement plan, sample equipment serial ZZ0000X. None of this is real; it shows how the sensitive-detail warning works.",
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

/* ---------- intro transition: calm, skippable, never blocking ----------
   First visit only, 1.2 s maximum; skipped entirely for repeat visits,
   prefers-reduced-motion and prefers-reduced-data. A real 44px Skip button
   plus Enter/Space/Escape all dismiss it; no focus or scroll trapping. */
function Splash({ onDone }) {
  useEffect(() => {
    const onKey = (e) => {
      // onDone is idempotent — the focused Skip button's own click is harmless
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") onDone();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDone]);

  return (
    <div className="splash" role="status" aria-label="SecondMission is loading">
      <div className="splash-inner">
        <div className="splash-title">SecondMission</div>
        <div className="splash-tag">Your service skills, translated</div>
        <span className="visually-hidden">Loading. Continue with the Skip button or Escape.</span>
      </div>
      <button className="splash-skip" onClick={onDone}>
        Skip intro
      </button>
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

/* ---------- ACT II · privacy signal (categories + counts only) ---------- */
function PrivacySignal({ findings }) {
  if (!findings.length) {
    return (
      <div className="privacy-safe" role="status">
        <span className="safe-dot" aria-hidden="true" /> Screened as you type — <b>no obvious sensitive details found.</b> The screen is a first pass, not a guarantee.
      </div>
    );
  }
  return (
    <div className="guard-banner" role="alert">
      <b>🛡 Privacy Guard — {findings.reduce((s, f) => s + f.count, 0)} sensitive item(s) reduced before sending.</b>
      <div className="guard-cats">
        {findings.map((f, i) => (
          <span key={i} className="finding" style={{ "--i": i }}>
            {f.cat}{f.count > 1 ? ` ×${f.count}` : ""}
          </span>
        ))}
      </div>
      <span className="safe-line">Matched spans are replaced with █ blocks. Screening is processing, and it is a first pass — it cannot guarantee safety, so review the reduced draft and avoid entering sensitive details at all.</span>
    </div>
  );
}

/* ---------- event ticker: removed in the final submission pass ----------
   The cropped infinite marquee pushed the primary action below the fold on
   phones and read as spectacle; event details live in the README instead. */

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
  const [showReveal, setShowReveal] = useState(false);
  const [jarvisOn, setJarvisOn] = useState(false);
  const [musicState, setMusicState] = useState("off");
  const [heard, setHeard] = useState("");
  const [toast, setToast] = useState(null);
  const [wish, setWish] = useState("");
  // anthem: dialog open flag, "the song is sounding" flag, and whether JARVIS
  // is speaking right now (the anthem ducks under his voice)
  const [anthemOpen, setAnthemOpen] = useState(false);
  const [anthemPlaying, setAnthemPlaying] = useState(false);
  const [talking, setTalking] = useState(false);
  const recRef = useRef(null);
  const jarvisRef = useRef(false);
  const viewRef = useRef("input");
  const speakRef = useRef(false);
  const toastT = useRef(null);
  const actionsRef = useRef(null);
  const silenceT = useRef(null);
  const anthemRef = useRef(null);

  // intro transition: first visit only, ≤1.2 s, skipped for reduced-motion /
  // reduced-data users; repeat visits in the same session skip entirely
  useEffect(() => {
    let skip = false;
    try {
      if (sessionStorage.getItem("sm_splash_seen")) skip = true;
      sessionStorage.setItem("sm_splash_seen", "1");
    } catch {}
    if (!skip) {
      try {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) skip = true;
      } catch {}
    }
    if (!skip && navigator.connection?.saveData) skip = true; // prefers-reduced-data intent
    if (skip) {
      setSplash(false);
      return;
    }
    const t = setTimeout(() => {
      setSplash(false);
      try {
        window.scrollTo(0, 0);
      } catch {}
    }, 1200);
    return () => clearTimeout(t);
  }, []);
  const closeSplash = () => {
    setSplash(false);
    try {
      window.scrollTo(0, 0);
    } catch {}
    setTimeout(() => document.getElementById("svc-input")?.focus(), 80);
  };

  // live AI-source indicator (updates when the user saves a key in chatbot settings)
  useEffect(() => {
    const load = () => setAiSrc(readByok());
    load();
    window.addEventListener("sm-byok-changed", load);
    return () => window.removeEventListener("sm-byok-changed", load);
  }, []);

  // time wish (mount-gated to avoid SSR hydration mismatch)
  useEffect(() => {
    setWish(timeWish());
  }, []);

  // keep a ref of the current view for the voice command bus
  useEffect(() => {
    viewRef.current = view;
    if (view === "result") {
      setTimeout(() => document.getElementById("result-title")?.focus(), 350);
    }
  }, [view]);

  // voice engine wiring: TTS ↔ soundtrack ducking + speaking flag
  useEffect(() => {
    setSpeakingHandler((b) => {
      speakRef.current = b;
      setTalking(b);
    });
    setDuckHandler((b) => setDuck(b));
    primeVoices();
  }, []);

  // the anthem is the soundtrack while it plays: the procedural music, the
  // dictation mic and JARVIS step aside — one thing making sound at a time
  useEffect(() => {
    if (!anthemPlaying) return;
    if (musicState !== "off") setMusic(musicState);
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {}
      setListening(false);
      if (silenceT.current) clearInterval(silenceT.current);
    }
    if (jarvisOn) setJarvisOn(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anthemPlaying]);

  const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  const preview = text ? screenText(text) : { findings: [], safe: true };

  function speak(t, code = "en") {
    premiumSpeak(t, { lang: code, rate: 0.95 });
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
    // one microphone, one intention — dictation takes over from command mode
    if (jarvisOn) setJarvisOn(false);
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = LANGS.find((l) => l.code === lang)?.speech || "en-IN";
    let lastVoice = Date.now();
    rec.onresult = (e) => {
      lastVoice = Date.now();
      let inter = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const seg = e.results[i][0].transcript;
        if (e.results[i].isFinal) setText((prev) => (prev ? prev + " " : "") + seg.trim());
        else inter += seg;
      }
      setInterim(inter);
    };
    rec.onend = () => {
      setListening(false);
      if (silenceT.current) clearInterval(silenceT.current);
    };
    rec.onerror = (ev) => {
      setListening(false);
      if (silenceT.current) clearInterval(silenceT.current);
      if (ev.error === "not-allowed") setError("Mic blocked — allow mic permission, or type instead.");
    };
    recRef.current = rec;
    setText((prev) => (prev ? prev + " " : ""));
    setInterim("");
    rec.start();
    setListening(true);
    // silence auto-stop: 8s without speech ends the session cleanly
    if (silenceT.current) clearInterval(silenceT.current);
    silenceT.current = setInterval(() => {
      if (Date.now() - lastVoice > 8000) {
        try {
          rec.stop();
        } catch {}
      }
    }, 1000);
  }

  async function translate() {
    const clean = text.trim();
    if (!clean || loading) return;
    setLoading(true);
    setError(null);

    // PRIVACY GUARD FIRST — on-device screening.
    const { sanitized, findings } = screenText(clean);

    // Layer 1: BYOK — user's own key, browser → provider directly, sanitized text only.
    let data = null;
    const by = readByok();
    if (by?.key) {
      try {
        const raw = await byokChat(by, buildTranslatePrompt(sanitized, lang), { timeoutMs: 60000 });
        const j = safeJson(raw);
        if (j && Array.isArray(j.competencies) && j.competencies.length && j.civilian_summary) {
          data = { mode: "byok", ...j, findings, redacted_count: findings.reduce((s, f) => s + f.count, 0), language: lang };
        }
      } catch (e) {
        setError("Your key didn't respond (" + String(e.message || e).slice(0, 70) + ") — trying the server engine…");
      }
    }

    // Layer 2: server engine. ONLY sanitized text leaves this device.
    if (!data) {
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: sanitized, language: lang, clientRedactions: findings }),
        });
        if (!res.ok) throw new Error("server");
        data = await res.json();
      } catch {
        // Layer 3: deterministic offline translator — labelled demo-safe.
        setError("Network issue — switched to demo-safe draft mode (deterministic prototype output, not live AI).");
        data = {
          ...localTranslate(sanitized, lang),
          findings,
          redacted_count: findings.reduce((s, f) => s + f.count, 0),
          language: lang,
        };
      }
    }

    // merge any extra server-side detections (defense in depth) for the report
    const serverFindings = Array.isArray(data.findings) ? data.findings : [];
    data.findings = mergeFindings([findings, serverFindings]);
    data.redacted_count = data.findings.reduce((s, f) => s + f.count, 0);

    setResult(data);
    setView("result");
    setLoading(false);
    // ACT III — skip the staged reveal entirely for reduced-motion users
    let reduced = false;
    try {
      reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {}
    setShowReveal(!reduced);
    try {
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    } catch {}
    cue("success"); // optional, off by default — calm chime instead of spectacle
  }

  function reset() {
    // privacy-first reset: the service record is cleared by default
    setView("input");
    setResult(null);
    setError(null);
    setShowReveal(false);
    setText("");
    setInterim("");
    setTimeout(() => document.getElementById("svc-input")?.focus(), 80);
  }

  /* ============================================================
     JARVIS — voice command bus (English)
     ============================================================ */
  function showToast(msg, kind = "ok") {
    clearTimeout(toastT.current);
    setToast({ msg, kind });
    toastT.current = setTimeout(() => setToast(null), 3200);
  }

  function setMusic(kind) {
    // choosing another soundtrack pauses the anthem (it resumes on reopen)
    if (anthemPlaying && kind !== musicState) anthemRef.current?.pause();
    const st = toggleVibe(kind);
    setMusicState(st);
    return st;
  }

  // the only way the anthem starts: a click, or the "play the anthem" command
  function openAnthem() {
    cancelSpeech();
    setAnthemOpen(true);
  }

  function toggleJarvis() {
    // one microphone, one intention — command mode takes over from dictation
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {}
      setListening(false);
      if (silenceT.current) clearInterval(silenceT.current);
    }
    setJarvisOn((v) => !v);
  }

  function cycleMusic() {
    const order = ["off", "lofi", "synth", "dream"];
    const next = order[(order.indexOf(musicState) + 1) % order.length];
    const st = setMusic(next);
    showToast(
      st === "off"
        ? "🎵 Music off"
        : st === "lofi"
        ? "🎵 Lo-fi focus · on (ducks under voice)"
        : st === "synth"
        ? "🎛 Synth drive · on (ducks under voice)"
        : "🌙 Dream ambient · on (ducks under voice)"
    );
    blip(660);
  }

  function doVoiceAction(cmd) {
    blip(760);
    showToast("🎙 “" + cmd.phrase + "”", "cmd");
    const r = result;
    const inResult = viewRef.current === "result";
    const say = (t) => premiumSpeak(t);

    switch (cmd.id) {
      case "cancel":
        cancelSpeech();
        if (listening) {
          try {
            recRef.current?.stop();
          } catch {}
          setListening(false);
        }
        showToast("Stopped — mic and voice are quiet now.");
        break;
      case "translate":
        if (viewRef.current === "input" && text.trim()) {
          premiumSpeak("Translating now.");
          translate();
        } else if (inResult) {
          say("Already translated. Say start over for a new record.");
        } else {
          say("Type or load a service record first — say: load example two.");
        }
        break;
      case "clearInput":
        setText("");
        say("Input cleared.");
        break;
      case "reset":
        if (inResult) {
          reset();
          say("Ready for a new record.");
        } else {
          setText("");
          say("Cleared.");
        }
        break;
      case "chatOpen":
        window.dispatchEvent(new Event("sm-chat-open"));
        say("Mission Control open.");
        break;
      case "chatClose":
        window.dispatchEvent(new Event("sm-chat-close"));
        say("Closing Mission Control.");
        break;
      case "print":
        if (inResult) {
          say("Opening print dialog. Choose Save as PDF for the one-pager.");
          setTimeout(() => window.print(), 600);
        } else {
          say("Translate a record first.");
        }
        break;
      case "exportResume":
        if (inResult && r) {
          const md = buildResumeMd(r);
          navigator.clipboard?.writeText(md).catch(() => {});
          const blob = new Blob([md], { type: "text/markdown" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "secondmission-resume.md";
          a.click();
          URL.revokeObjectURL(a.href);
          say("Resume copied and downloaded.");
        } else {
          say("Nothing to export yet.");
        }
        break;
      case "readSummary":
        if (inResult && r) {
          say(r.civilian_title + ". " + r.civilian_summary);
        } else {
          say("Translate a record first, then ask me to read the summary.");
        }
        break;
      case "readStrengths":
        if (inResult && r) {
          const list = (r.competencies || []).map((c) => c.name + ", level " + c.level).join(". ");
          say("Your strengths: " + (list || "none mapped yet") + ".");
        } else {
          say("Translate a record first.");
        }
        break;
      case "readRoles":
        if (inResult && r) {
          const rl = (r.role_matches || []).map((m) => m.title + ", " + m.fit + " percent fit").join(". ");
          say("Matched roles: " + (rl || "none yet") + ".");
        } else {
          say("Translate a record first.");
        }
        break;
      case "readOpps":
        if (inResult && r) {
          const op = matchOpportunities(r)
            .slice(0, 3)
            .map((o) => o.org + " — " + o.program)
            .join(". ");
          say("Top sample lanes: " + (op || "none") + ". These are sample data — verify before applying.");
        } else {
          say("Translate a record first.");
        }
        break;
      case "musicOn":
        if (musicState === "off") setMusic("lofi");
        say("Music on. It ducks while I speak.");
        break;
      case "musicOff":
        if (musicState !== "off") setMusic(musicState);
        say("Music off.");
        break;
      case "anthemPlay":
        openAnthem();
        break;
      case "anthemStop":
        setAnthemOpen(false);
        showToast("Anthem closed.");
        break;
      case "setLangEn":
        setLang("en");
        say("Language set to English.");
        break;
      case "setLangHi":
        setLang("hi");
        say("Language set to Hindi.");
        break;
      case "setLangMr":
        setLang("mr");
        say("Language set to Marathi.");
        break;
      case "loadExample": {
        const ex = EXAMPLES[(cmd.args.n || 1) - 1];
        if (ex) {
          setText(ex.text);
          setInterim("");
          say("Example " + (cmd.args.n || 1) + " loaded. Say translate when ready.");
        }
        break;
      }
      case "time":
        say("It is " + new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) + ".");
        break;
      case "help":
        say(COMMAND_HELP);
        showToast(COMMAND_HELP, "cmd");
        break;
      case "stopListening":
        premiumSpeak("Going quiet. Tap the microphone to wake me.");
        setJarvisOn(false);
        break;
      default:
        break;
    }
  }
  actionsRef.current = doVoiceAction;

  // recognition lifecycle — restart on end while JARVIS is on
  useEffect(() => {
    jarvisRef.current = jarvisOn;
    if (!jarvisOn) {
      try {
        if (recRef.current) {
          recRef.current.onend = null;
          recRef.current.stop();
        }
      } catch {}
      recRef.current = null;
      return;
    }
    if (!SR) {
      showToast("Voice control needs Chrome or Edge", "warn");
      setJarvisOn(false);
      return;
    }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-IN";
    rec.onresult = (e) => {
      if (speakRef.current) return; // ignore echo of our own TTS
      const t = e.results[e.results.length - 1][0].transcript.trim();
      setHeard(t);
      const cmd = matchCommand(t);
      if (cmd) actionsRef.current?.(cmd);
      else showToast("Not a recognised command — say “help”", "warn");
    };
    rec.onend = () => {
      if (jarvisRef.current) {
        try {
          rec.start();
        } catch {}
      }
    };
    rec.onerror = (ev) => {
      if (ev.error === "not-allowed") {
        showToast("Mic blocked — voice control off", "warn");
        setJarvisOn(false);
      }
    };
    recRef.current = rec;
    try {
      rec.start();
    } catch {}
    premiumSpeak(timeWish() + ". Voice control online. Say help for commands.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jarvisOn]);

  const chrome = (
    <>
      <div className="aurora" aria-hidden="true">
        <div className="orb orb-a" />
        <div className="orb orb-b" />
        <div className="orb orb-c" />
      </div>
      <div className="grain" aria-hidden="true" />
      {jarvisOn && heard && <div className="heard-pill" aria-hidden="true">heard: “{heard}”</div>}
      {toast && (
        <div className={"cmd-toast " + toast.kind} role="status">
          {toast.msg}
        </div>
      )}
    </>
  );

  // result view data — computed for either branch of the single render tree
  const r = view === "result" ? result || localTranslate("", lang) : null;
  const oppsCount = r ? matchOpportunities(r).length : 0;

  /* ONE persistent tree: the Mission Guide and the tour stay mounted at the
     root, so chat state, drag position and tour progress survive the
     Intake ⇄ Result transition (old bug: the chat remounted per view).

     IMPORTANT: every fixed overlay (splash, guide, tour, reveal) is rendered
     OUTSIDE .wrap. .wrap animates a transform (view-fade), and a transformed
     ancestor becomes the containing block for position:fixed descendants —
     that made the "floating" guide scroll away with the page and resolved
     the mobile sheet against the wrong box. Keep overlays out here. */
  return (
    <>
    {chrome}
    <div className="wrap view-fade">

      {view === "input" ? (
        <>
          <TopBar mode={null} wish={wish} musicState={musicState} onCycleMusic={cycleMusic} jarvisOn={jarvisOn} onToggleJarvis={toggleJarvis} onAnthem={openAnthem} />

          <h1 className="hero-title">
            {["Your", "experience"].map((w, i) => (
              <span key={i} className="rise" style={{ "--i": i, marginRight: "0.28em" }}>
                {w}
              </span>
            ))}
            <span className="grad rise" style={{ "--i": 2 }}>
              did not disappear.
            </span>
          </h1>
          <p className="hero-sub rise" style={{ "--i": 3 }}>
            Turn a high-level description of your service into an editable civilian-career draft —
            competencies, resume bullets and example pathways. <b>English, Hindi or Marathi.</b>
          </p>

          <div className="safe-warning rise" style={{ "--i": 4 }} role="note">
            <span aria-hidden="true">⚠️</span>
            <span>
              <b>Do not enter classified, unit, deployment, movement, operational, or other
              sensitive service information.</b> Describe your work at a high level only — role,
              years, what you managed, led, maintained or trained.
            </span>
          </div>

          <Reveal>
            <div className="card intake">
              <div className="intake-head">
                <span className="intake-tag">PROTECTED INTAKE</span>
                {LANGS.map((l) => (
                  <button key={l.code} className={"chip " + (lang === l.code ? "on" : "")} onClick={() => setLang(l.code)} aria-pressed={lang === l.code}>
                    🎙 {l.label}
                  </button>
                ))}
              </div>

              <label className="visually-hidden" htmlFor="svc-input">Your service record (high-level, non-sensitive)</label>
              <textarea
                id="svc-input"
                className="textarea"
                placeholder="High-level description only: role, years, what you managed, led, maintained, trained…"
                value={text + (interim ? " " + interim : "")}
                onChange={(e) => setText(e.target.value)}
                readOnly={listening}
              />

              <PrivacySignal findings={preview.findings} />

              <div className="mic-row">
                <button className={"mic " + (listening ? "listening" : "")} onClick={toggleMic} title="Voice input" aria-label={listening ? "Stop voice input" : "Start voice input"}>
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
                  ? "your own key (" + (PROVIDERS.find((p) => p.id === aiSrc.provider)?.label.split(" (")[0] || aiSrc.provider) + ") — browser-direct, private"
                  : "demo-safe draft mode (deterministic prototype output, not live AI)"}{" "}
                · add a free/paid key via the guide's ⚙
              </div>

              <details className="how-handled">
                <summary>How your draft is handled</summary>
                <ul>
                  <li><b>Stays in your browser:</b> the text you type, your language choice, and any keys or preferences you save in the guide's settings.</li>
                  <li><b>What can be sent:</b> when you press translate, the screened draft is sent to this app's translation API. If you configured your own AI key, your browser sends it directly to that provider instead.</li>
                  <li><b>What is not stored:</b> the app has no accounts and no server-side storage; the server keeps no copy of your draft.</li>
                  <li><b>What to avoid:</b> classified, unit, deployment, movement, operational, or other sensitive service information — the first-pass screen reduces obvious matches, but it cannot guarantee safety.</li>
                  <li><b>Demo mode:</b> without a configured AI key, the app produces deterministic prototype drafts — clearly labelled, not live AI advice.</li>
                </ul>
              </details>

              <div style={{ marginTop: 16 }}>
                <button className="btn btn-primary" onClick={translate} disabled={!text.trim() || loading}>
                  {loading ? "Translating…" : "Translate my service into civilian strengths →"}
                </button>
              </div>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="card">
              <h2>Try a safe example</h2>
              <p className="sub">Tap to prefill. The safety demo uses obviously fictional details to show how the sensitive-detail warning works — nothing in it is real.</p>
              <div className="examples">
                {EXAMPLES.map((ex) => (
                  <button key={ex.label} className="example" onClick={() => { setText(ex.text); setInterim(""); }}>
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={200}>
            <AnthemCard onPlay={openAnthem} />
          </Reveal>

          {error && <div className="err" role="alert">⚠ {error}</div>}

          <div className="footer">
            🔒 No accounts · no server-side storage · first-pass screening reduces obvious sensitive details (no guarantee)
            <br />
            <b>SecondMission</b> — built for Pune Hacks 2026 · PS 08 · Nerds Room × PW IOI
            <br />
            <Link href="/anthem">▶ The SecondMission anthem</Link> — a 60-second song, captioned
          </div>
        </>
      ) : (
        <>
          <TopBar mode={r.mode} wish={wish} musicState={musicState} onCycleMusic={cycleMusic} jarvisOn={jarvisOn} onToggleJarvis={toggleJarvis} onAnthem={openAnthem} />

          <div className="resulthead">
            <h1 id="result-title" tabIndex={-1}>{r.civilian_title || "Civilian Profile"}</h1>
            <span className="chip green">📝 Draft — review before sharing</span>
            <span className="chip">🛡 Guard: {r.redacted_count || 0} screened</span>
            <span className="chip">🎯 {oppsCount} lanes</span>
          </div>
          {r.verdict && <p className="verdict">{r.verdict}</p>}

          {r.findings && r.findings.length > 0 && <PrivacySignal findings={r.findings} />}

          <CommandCenter r={r} />

          <div style={{ display: "flex", gap: 10, marginTop: 6 }} className="no-print">
            <button className="btn" onClick={reset}>
              ← New translation
            </button>
          </div>

          <div className="footer no-print">
            🔒 No accounts · no server-side storage · first-pass screening reduces obvious sensitive details (no guarantee)
            <br />
            <b>SecondMission</b> — built for Pune Hacks 2026 · PS 08 · Nerds Room × PW IOI
            <br />
            <Link href="/anthem">▶ The SecondMission anthem</Link> — a 60-second song, captioned
          </div>
        </>
      )}
    </div>

    {splash && view === "input" && <Splash onDone={closeSplash} />}
    <MascotDock profile={view === "result" ? r : null} lang={lang} />
    <TourLayer lang={lang} view={view} />
    {/* anthem player: a fixed overlay, so it lives outside .wrap (see the note above) */}
    <AnthemModal ref={anthemRef} open={anthemOpen} autoplay onClose={() => setAnthemOpen(false)} ducked={talking} onPlayingChange={setAnthemPlaying} />
    {view === "result" && showReveal && (
      <TranslationReveal
        themes={(r.competencies || []).slice(0, 4).map((c) => ({ from: c.name, to: c.civilian_equivalent }))}
        civilianTitle={r.civilian_title}
        onDone={() => setShowReveal(false)}
      />
    )}
    </>
  );
}

function TopBar({ mode, wish, musicState, onCycleMusic, jarvisOn, onToggleJarvis, onAnthem }) {
  return (
    <div className="topbar">
      <div>
        <div className="brand">
          <span className="mark">2</span> SecondMission
        </div>
        <div className="tagline">Your service skills, translated. — PS 08 · Pune Hacks 2026</div>
        {wish && <div className="wish-line">🌅 {wish}</div>}
      </div>
      <div className="topbar-right">
        <div className={"mode-dot " + (mode === "ai" ? "ai" : mode === "demo" ? "demo" : mode === "byok" ? "ai" : "")}>
          <span className="d" />
          {mode === "ai" ? "AI engine live" : mode === "byok" ? "Your key · private" : mode === "demo" ? "Demo-safe draft mode" : "Privacy screen ready"}
        </div>
        <div className="ctrl-cluster">
          <button
            type="button"
            className="ctrl-btn anthem"
            onClick={onAnthem}
            aria-haspopup="dialog"
            aria-label="Play the SecondMission anthem: a 60-second song with captions"
            title="Play the anthem (60 s)"
          >
            <AnthemGlyph name="play" size={12} solid />
            ANTHEM
          </button>
          <button
            type="button"
            className={"ctrl-btn" + (musicState !== "off" ? " on" : "")}
            onClick={onCycleMusic}
            aria-label={"Soundtrack: " + musicState + ". Click to cycle off, lo-fi, synth, dream."}
          >
            {musicState === "lofi" ? "🎵 LO-FI" : musicState === "synth" ? "🎛 SYNTH" : musicState === "dream" ? "🌙 DREAM" : "🎵 MUSIC"}
          </button>
          <button
            type="button"
            className={"ctrl-btn jarvis" + (jarvisOn ? " on" : "")}
            onClick={onToggleJarvis}
            aria-pressed={jarvisOn}
            aria-label="Toggle Jarvis voice control. Commands work in English."
          >
            🎙 {jarvisOn ? "LISTENING" : "JARVIS"}
          </button>
        </div>
      </div>
    </div>
  );
}
