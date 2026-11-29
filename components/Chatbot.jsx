"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { buildChatPrompt, buildActionPrompt } from "@/lib/prompts";
import { offlineChat, offlineAction } from "@/lib/offlineActions";
import { readByok, hasDurableByok, saveByok, clearByok, testByok, byokChat, PROVIDERS } from "@/lib/byok";
import { screenText } from "@/lib/guardrail";
import { timeWish, readEl, hasDurableEl, saveEl, clearEl, testEl, EL_MODELS, EL_VOICE_PRESETS } from "@/lib/voice";
import { loadPrefs, savePrefs, clearPrefs } from "@/lib/prefs";

/* ============================================================
   12 EMOTIONS — one for every user move
   ============================================================ */
const EMOTIONS = {
  idle: "Standing by, soldier.",
  happy: "Mission ready!",
  excited: "Ooh — let's do this!",
  thinking: "Processing your mission…",
  proud: "This profile? Outstanding. 🎖",
  surprised: "Whoa — sensitive details spotted! Guarding…",
  concerned: "Comms glitch — stay calm, we'll route around it.",
  encouraging: "Offline brain online — still got you.",
  celebrating: "MISSION ACCOMPLISHED! 🎉",
  sleepy: "Zzz… tap me when you're back, soldier.",
  love: "Aww — semper fi, friend. 💛",
  curious: "Wheee~ plotting new coordinates!",
};

/* ---------- the mascot: a little soldier-bot with a beret ---------- */
function Mascot({ emotion = "idle", size = 64 }) {
  const circleEyes = !(["sleepy", "wink", "love", "surprised", "excited", "celebrating"].includes(emotion));
  return (
    <svg
      className={"mascot emo-" + emotion}
      width={size}
      height={size}
      viewBox="0 0 80 80"
      role="img"
      aria-label={"Mission Control is " + emotion}
    >
      {/* beret */}
      <path d="M12 24 Q40 6 68 24 L68 30 Q40 16 12 30 Z" fill="#3a5a40" />
      <circle cx="58" cy="21" r="3.2" fill="#f5a623" />
      {/* face screen */}
      <rect x="10" y="28" width="60" height="42" rx="16" fill="#0b1324" stroke="#26365a" strokeWidth="2" />
      <rect x="5" y="40" width="5" height="14" rx="2.5" fill="#16223a" />
      <rect x="70" y="40" width="5" height="14" rx="2.5" fill="#16223a" />

      {/* eyes */}
      {circleEyes && (
        <g className="eyes-blink">
          {emotion === "thinking" ? (
            <>
              <circle cx="30" cy="37" r="4.5" fill="#e8eefc" />
              <circle cx="50" cy="37" r="4.5" fill="#e8eefc" />
            </>
          ) : emotion === "surprised" ? (
            <>
              <circle cx="30" cy="42" r="6.5" fill="#e8eefc" />
              <circle cx="50" cy="42" r="6.5" fill="#e8eefc" />
              <circle cx="30" cy="42" r="2.4" fill="#0b1324" />
              <circle cx="50" cy="42" r="2.4" fill="#0b1324" />
            </>
          ) : emotion === "curious" ? (
            <>
              <circle cx="30" cy="42" r="4" fill="#e8eefc" />
              <circle cx="51" cy="40" r="5.4" fill="#e8eefc" />
            </>
          ) : (
            <>
              <circle cx="30" cy="42" r="4.5" fill="#e8eefc" />
              <circle cx="50" cy="42" r="4.5" fill="#e8eefc" />
            </>
          )}
        </g>
      )}
      {emotion === "sleepy" && (
        <g stroke="#e8eefc" strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M26 42 H34" />
          <path d="M46 42 H54" />
        </g>
      )}
      {(emotion === "excited" || emotion === "celebrating") && (
        <g stroke="#e8eefc" strokeWidth="2.6" strokeLinecap="round" fill="none">
          <path d="M25 43 Q30 36 35 43" />
          <path d="M45 43 Q50 36 55 43" />
        </g>
      )}
      {emotion === "love" && (
        <g fill="#ff5d8f">
          <path className="heart h1" d="M30 46 c-3-4-8-1.5-8 2 c0 3.5 5 6 8 8.5 c3-2.5 8-5 8-8.5 c0-3.5-5-6-8-2 Z" />
          <path className="heart h2" d="M50 46 c-3-4-8-1.5-8 2 c0 3.5 5 6 8 8.5 c3-2.5 8-5 8-8.5 c0-3.5-5-6-8-2 Z" />
        </g>
      )}

      {/* mouth */}
      {emotion === "idle" && <path className="mouth" d="M32 52 Q40 58 48 52" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
      {emotion === "happy" && <path className="mouth" d="M30 50 Q40 63 50 50 Z" fill="#e8eefc" />}
      {emotion === "excited" && <path className="mouth" d="M29 49 Q40 66 51 49 Z" fill="#e8eefc" />}
      {emotion === "celebrating" && <path className="mouth" d="M29 49 Q40 66 51 49 Z" fill="#e8eefc" />}
      {emotion === "thinking" && <path className="mouth" d="M32 53 H48" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
      {emotion === "proud" && <path className="mouth" d="M30 54 Q42 61 50 49" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
      {emotion === "surprised" && <circle className="mouth" cx="40" cy="54" r="4.5" stroke="#e8eefc" strokeWidth="2.4" fill="none" />}
      {emotion === "concerned" && <path className="mouth" d="M29 59 Q40 50 51 59" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
      {emotion === "encouraging" && <path className="mouth" d="M31 52 Q40 60 49 51" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
      {emotion === "sleepy" && <circle className="mouth" cx="40" cy="55" r="3" fill="#e8eefc" />}
      {emotion === "love" && <path className="mouth" d="M32 55 Q40 61 48 55" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
      {emotion === "curious" && <path className="mouth" d="M32 55 Q40 51 48 55" stroke="#e8eefc" strokeWidth="2.4" fill="none" strokeLinecap="round" />}

      {/* brows for expressive states */}
      {emotion === "proud" && (
        <g stroke="#f5a623" strokeWidth="2.2" strokeLinecap="round">
          <path d="M25 33 L34 31" />
          <path d="M46 31 L55 33" />
        </g>
      )}
      {emotion === "concerned" && (
        <g stroke="#7f9cc9" strokeWidth="2.2" strokeLinecap="round">
          <path d="M25 34 L34 37" />
          <path d="M46 37 L55 34" />
        </g>
      )}

      {/* extras */}
      {(emotion === "excited" || emotion === "celebrating") && (
        <g className="sparkles" fill="#ffc35c">
          <text x="2" y="30" fontSize="11">✦</text>
          <text x="66" y="26" fontSize="13">✦</text>
          <text x="70" y="52" fontSize="9">✦</text>
        </g>
      )}
      {emotion === "celebrating" && (
        <g className="confetti">
          <text x="0" y="14" fontSize="12">🎉</text>
          <text x="66" y="10" fontSize="12">🎊</text>
        </g>
      )}
      {emotion === "thinking" && (
        <g className="threedots" fill="#93a3c4">
          <circle cx="34" cy="20" r="2.2" />
          <circle cx="41" cy="17" r="2.2" />
          <circle cx="48" cy="14" r="2.2" />
        </g>
      )}
      {emotion === "sleepy" && (
        <g className="zzz" fill="#93a3c4" fontFamily="monospace" fontWeight="700">
          <text x="62" y="22" fontSize="10">z</text>
          <text x="68" y="14" fontSize="12">Z</text>
        </g>
      )}
      {emotion === "love" && (
        <g className="hearts-float">
          <text x="64" y="24" fontSize="11">💛</text>
        </g>
      )}
      {emotion === "surprised" && (
        <g className="shieldpop">
          <text x="62" y="14" fontSize="13">🛡</text>
        </g>
      )}
      {emotion === "concerned" && (
        <g className="sweat">
          <path d="M64 26 q3 5 0 8 q-3 -3 0 -8" fill="#5b8cff" />
        </g>
      )}
      {emotion === "curious" && (
        <text className="qmark" x="66" y="20" fontSize="14" fill="#ffc35c" fontWeight="700">?</text>
      )}
    </svg>
  );
}

/* ============================================================
   draggable hook — pointer-based, touch friendly, persisted
   ============================================================ */
function useDrag(storageKey) {
  const [pos, setPosState] = useState(null);
  const posRef = useRef(null);
  useEffect(() => {
    try {
      const s = localStorage.getItem(storageKey);
      if (s) {
        const p = JSON.parse(s);
        posRef.current = p;
        setPosState(p);
      }
    } catch {}
  }, [storageKey]);
  const start = useCallback((e, sizeHint, onDragEmotion) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const cur = posRef.current || {
      x: Math.max(8, window.innerWidth - sizeHint.defaultRight),
      y: Math.max(8, window.innerHeight - sizeHint.defaultBottom),
    };
    const ox = cur.x;
    const oy = cur.y;
    let moved = false;
    const move = (ev) => {
      moved = moved || Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) > 6;
      const p = {
        x: Math.min(Math.max(6, ox + ev.clientX - startX), window.innerWidth - sizeHint.w),
        y: Math.min(Math.max(6, oy + ev.clientY - startY), window.innerHeight - sizeHint.h),
      };
      posRef.current = p;
      setPosState(p);
      if (moved && onDragEmotion) onDragEmotion();
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (moved) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(posRef.current));
        } catch {}
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }, []);
  return { pos, start };
}

/* ---------- minimal markdown: **bold** + newlines ---------- */
function fmt(text) {
  return String(text)
    .split(/(\*\*[^*]+\*\*)/g)
    .map((seg, i) =>
      seg.startsWith("**") && seg.endsWith("**") ? <b key={i}>{seg.slice(2, -2)}</b> : <span key={i}>{seg}</span>
    );
}

const QUICK_ACTIONS = [
  { id: "coverletter", label: "📝 Cover letter", hint: "Company name? (optional)" },
  { id: "linkedin", label: "💼 LinkedIn About", hint: "" },
  { id: "gap", label: "🎯 Skill gap", hint: "Target role?" },
  { id: "ats", label: "🔍 ATS check", hint: "" },
  { id: "interview", label: "🎤 Mock interview", hint: "Target role? (optional)" },
  { id: "pitch", label: "🚀 Elevator pitch", hint: "" },
];

export default function Chatbot({ profile }) {
  const [open, setOpen] = useState(false);
  const [emotion, setEmotion] = useState("idle");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [staged, setStaged] = useState(null); // staged quick action
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [byok, setByok] = useState(null);
  const [draft, setDraft] = useState({ provider: "groq", key: "", model: "", baseUrl: "" });
  const [byokStatus, setByokStatus] = useState(null);
  const [el, setEl] = useState(null);
  const [elDraft, setElDraft] = useState({ key: "", voiceId: "FGY2WhTYpPnrIDTdsKH5", model: "eleven_turbo_v2_5" });
  const [elStatus, setElStatus] = useState(null);
  const [rememberByok, setRememberByok] = useState(false);
  const [rememberEl, setRememberEl] = useState(false);
  const [prefs, setPrefs] = useState({ name: "", tone: "professional", goal: "" });
  const [prefsDraft, setPrefsDraft] = useState({ name: "", tone: "professional", goal: "" });
  const [lastServerMode, setLastServerMode] = useState(null);
  const prefsRef = useRef(null);

  const bodyRef = useRef(null);
  const greeted = useRef(false);
  const idleT = useRef(null);
  const emoT = useRef(null);
  const typingRef = useRef(false);
  const thinkT = useRef(null);
  const historyRef = useRef([]);
  const dragMoved = useRef(false);
  const inputRef = useRef(null);

  const fab = useDrag("sm_bot_fab_pos");
  const panel = useDrag("sm_bot_panel_pos");

  /* byok + human-voice + preferences load + live refresh */
  useEffect(() => {
    const load = () => {
      setByok(readByok());
      setEl(readEl());
      setRememberByok(hasDurableByok());
      setRememberEl(hasDurableEl());
      const p = loadPrefs();
      setPrefs(p);
      prefsRef.current = p;
    };
    load();
    window.addEventListener("sm-byok-changed", load);
    window.addEventListener("sm-el-changed", load);
    window.addEventListener("sm-prefs-changed", load);
    return () => {
      window.removeEventListener("sm-byok-changed", load);
      window.removeEventListener("sm-el-changed", load);
      window.removeEventListener("sm-prefs-changed", load);
    };
  }, []);

  /* history ref for prompt building */
  useEffect(() => {
    historyRef.current = messages;
  }, [messages]);

  /* emotion helpers */
  const setEmotionTemp = useCallback((e, ms = 1500) => {
    if (emoT.current) clearTimeout(emoT.current);
    setEmotion(e);
    emoT.current = setTimeout(() => setEmotion("idle"), ms);
  }, []);
  const backToIdleSoon = useCallback((ms = 1600) => {
    if (emoT.current) clearTimeout(emoT.current);
    emoT.current = setTimeout(() => setEmotion("idle"), ms);
  }, []);

  /* idle → sleepy (30s of no activity while open) */
  useEffect(() => {
    if (!open) return;
    if (idleT.current) clearTimeout(idleT.current);
    idleT.current = setTimeout(() => {
      if (!typingRef.current) setEmotion("sleepy");
    }, 30000);
    return () => idleT.current && clearTimeout(idleT.current);
  }, [open, input, messages, typing]);

  /* reactions to user moves on the main page */
  useEffect(() => {
    if (profile?.civilian_title) setEmotionTemp("proud", 2400);
  }, [profile?.civilian_title, setEmotionTemp]);
  useEffect(() => {
    if (profile?.findings?.length) setEmotionTemp("surprised", 2400);
  }, [profile?.findings?.length, setEmotionTemp]);
  useEffect(() => {
    if (profile?.mode === "demo") setEmotionTemp("encouraging", 2600);
  }, [profile?.mode, setEmotionTemp]);

  /* auto-scroll */
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, typing, open]);

  function pushBot(text, extra = {}) {
    setMessages((m) => [...m, { role: "bot", text, ...extra }]);
  }

  function ensureGreeting() {
    if (greeted.current) return;
    greeted.current = true;
    const p = prefsRef.current || {};
    const nameBit = p.name ? ", " + p.name : "";
    const opener =
      p.tone === "mission"
        ? `${timeWish()}${nameBit}, soldier. 🫡 **Reporting for duty!**`
        : p.tone === "warm"
        ? `${timeWish()}${nameBit}. 💛 I'm really glad you're here.`
        : `${timeWish()}${nameBit}.`;
    pushBot(
      `${opener} **I'm Mission Control** — your AI career coach.\n\n` +
        (profile?.civilian_title
          ? `I can see your profile: **${profile.civilian_title}**. Try 📝 Cover letter, 🎤 Mock interview — or ask me to explain any strength on your radar.\n\n`
          : "Translate your service record first and I'll coach you from it.\n\n") +
        "⚙ Connect AI (free tiers work) or a human ElevenLabs voice — your keys stay on this device."
    );
  }

  function toggleOpen() {
    setOpen((o) => {
      const next = !o;
      if (next) {
        setEmotion("happy");
        backToIdleSoon(1800);
        ensureGreeting();
        setTimeout(() => inputRef.current?.focus(), 350);
      } else {
        setEmotion("idle");
      }
      return next;
    });
  }

  // JARVIS voice-control bus — open/close the coach remotely
  useEffect(() => {
    const open = () => {
      setOpen(true);
      ensureGreeting();
    };
    const close = () => setOpen(false);
    window.addEventListener("sm-chat-open", open);
    window.addEventListener("sm-chat-close", close);
    return () => {
      window.removeEventListener("sm-chat-open", open);
      window.removeEventListener("sm-chat-close", close);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- AI caller: BYOK → server → offline ---------- */
  const callAI = useCallback(
    async (action, payload) => {
      let errNote = null;
      // PRIVACY GUARD — screen chat history before ANY prompt is built or transmitted
      const safeHistory = historyRef.current
        .slice(-8)
        .map((m) => (m.role === "user" ? { ...m, text: screenText(m.text).sanitized } : m));
      const by = readByok();
      if (by?.key) {
        try {
          const built =
            action === "chat"
              ? buildChatPrompt({ message: payload.message, history: safeHistory, profile, prefs: prefsRef.current })
              : buildActionPrompt(action, payload, profile);
          const text = await byokChat(by, built);
          return { text, mode: "byok" };
        } catch (e) {
          errNote = "Your key failed (" + String(e.message || e).slice(0, 90) + ") — fell back to the server engine.";
        }
      }
      try {
        const r = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, payload, profile, history: safeHistory }),
        });
        if (r.ok) {
          const j = await r.json();
          setLastServerMode(j.mode);
          return { text: j.text, mode: j.mode, findings: j.findings };
        }
      } catch {}
      return {
        text: action === "chat" ? offlineChat(payload.message, profile) : offlineAction(action, payload, profile),
        mode: "offline",
        error: errNote,
      };
    },
    [profile]
  );

  async function send(rawText) {
    if (typingRef.current) return;
    // PRIVACY GUARD — the user's own words are sanitized before echo, history, or any prompt
    const { sanitized: safeText, findings: localFindings } = screenText(rawText || "");
    const text = safeText.trim();
    let action = null;
    let payload = {};
    let display = safeText;
    if (staged) {
      action = staged.id;
      payload = { message: safeText, target: safeText, company: safeText };
      display = staged.label + (text ? ` — ${text}` : "");
      setStaged(null);
    } else {
      payload = { message: safeText };
    }
    if (!action && !text) return;

    setMessages((m) => [...m, { role: "user", text: display }]);
    setInput("");
    setTyping(true);
    typingRef.current = true;
    setEmotion("excited");
    thinkT.current = setTimeout(() => typingRef.current && setEmotion("thinking"), 700);

    if (localFindings.length) {
      pushBot(
        "🛡 **Privacy Guard** — " +
          localFindings.reduce((s, f) => s + f.count, 0) +
          " sensitive item(s) redacted on this device before anything left your browser:\n" +
          localFindings.map((f) => `• ${f.cat}${f.count > 1 ? ` ×${f.count}` : ""}`).join("\n"),
        { mode: "guard" }
      );
      setEmotion("surprised");
    }

    const res = await callAI(action || "chat", payload);

    clearTimeout(thinkT.current);
    typingRef.current = false;
    setTyping(false);

    if (res.error) pushBot("⚠️ " + res.error, { mode: "error" });
    if (res.findings?.length) {
      pushBot(
        "🛡 **Privacy Guard** (server re-check) redacted sensitive details before processing:\n" +
          res.findings.map((f) => `• ${f.cat}${f.count > 1 ? ` ×${f.count}` : ""}`).join("\n"),
        { mode: "guard" }
      );
      setEmotion("surprised");
      backToIdleSoon(2000);
    }
    pushBot(res.text, { mode: res.mode });

    if (res.mode === "error" || res.error) setEmotionTemp("concerned", 2200);
    else if (res.mode === "offline") setEmotionTemp("encouraging", 2200);
    else if (action === "coverletter" || action === "linkedin" || action === "pitch") setEmotionTemp("proud", 2400);
    else if (action === "interview" || action === "gap" || action === "ats") setEmotionTemp("excited", 1800);
    else if (/thank|shukriya|धन्यवाद/i.test(text)) setEmotionTemp("love", 2200);
    else setEmotionTemp("happy", 1600);
  }

  function onSendClick() {
    if (staged) send(input);
    else send(input);
  }

  /* ---------- BYOK settings ---------- */
  function openSettings() {
    const cur = readByok();
    setDraft(cur ? { ...cur } : { provider: "groq", key: "", model: "", baseUrl: "" });
    setByokStatus(null);
    setRememberByok(hasDurableByok());
    const e = readEl();
    setElDraft(e ? { ...e } : { key: "", voiceId: "FGY2WhTYpPnrIDTdsKH5", model: "eleven_turbo_v2_5" });
    setRememberEl(hasDurableEl());
    setElStatus(null);
    const p = loadPrefs();
    setPrefsDraft({ ...p });
    setSettingsOpen(true);
    setEmotionTemp("happy", 1200);
  }
  function savePrefsCfg() {
    savePrefs({ ...prefsDraft });
    setElStatus({ ok: true, msg: "Preferences saved — local only, and disclosed to the AI when included." });
  }
  function clearPrefsCfg() {
    clearPrefs();
    setPrefsDraft({ name: "", tone: "professional", goal: "" });
    setElStatus({ ok: true, msg: "Personalisation cleared." });
  }
  async function saveElCfg() {
    if (!String(elDraft.key || "").trim() || !String(elDraft.voiceId || "").trim()) {
      setElStatus({ ok: false, msg: "API key and Voice ID are both required." });
      return;
    }
    saveEl({ ...elDraft }, rememberEl);
    setEl(readEl());
    setElStatus({ ok: true, msg: "Saved in your browser only. Test it below 👇" });
  }
  async function doTestEl() {
    setElStatus({ ok: null, msg: "Generating human voice…" });
    const r = await testEl(elDraft);
    setElStatus(r);
    if (r.ok) setEmotionTemp("celebrating", 2200);
    else setEmotionTemp("concerned", 2000);
  }
  function doClearEl() {
    clearEl();
    setEl(null);
    setElStatus({ ok: true, msg: "Human voice removed — system voice takes over." });
  }
  async function saveSettings() {
    if (!String(draft.key).trim()) {
      setByokStatus({ ok: false, msg: "Key required — or Clear to use server/offline mode." });
      return;
    }
    saveByok({ ...draft }, rememberByok);
    setByok(readByok());
    setByokStatus({ ok: true, msg: "Saved in your browser only. Test it below 👇" });
  }
  async function doTest() {
    setByokStatus({ ok: null, msg: "Testing connection…" });
    try {
      const msg = await testByok(draft);
      setByokStatus({ ok: true, msg: "Connection OK — " + msg });
      setEmotionTemp("celebrating", 2000);
    } catch (e) {
      setByokStatus({ ok: false, msg: String(e.message || e).slice(0, 160) + " — if CORS-blocked, this provider needs a server key instead." });
      setEmotionTemp("concerned", 2000);
    }
  }
  function doClear() {
    clearByok();
    setByok(null);
    setByokStatus({ ok: true, msg: "Key removed from this browser." });
  }

  const voiceLabel = el?.key ? "Human voice" : "System voice";
  const statusLabel =
    (byok?.key ? "Your key · " + (PROVIDERS.find((p) => p.id === byok.provider)?.label.split(" (")[0] || byok.provider) + " · " : "") +
    voiceLabel;

  const caption = EMOTIONS[emotion] || EMOTIONS.idle;

  const panelStyle = panel.pos ? { left: panel.pos.x, top: panel.pos.y, right: "auto", bottom: "auto" } : null;
  const fabStyle = fab.pos ? { left: fab.pos.x, top: fab.pos.y, right: "auto", bottom: "auto" } : null;

  return (
    <>
      {/* ---------- chat window ---------- */}
      {open && (
        <div className={"bot-panel" + (panel.pos ? " dragged" : "")} style={panelStyle} role="dialog" aria-label="Mission Control — AI career coach">
          <div
            className="bot-head"
            onPointerDown={(e) => {
              dragMoved.current = false;
              panel.start(e, { w: 380, h: 120, defaultRight: 400, defaultBottom: 520 }, () => {
                dragMoved.current = true;
                setEmotionTemp("curious", 900);
              });
            }}
          >
            <div className="bot-head-left">
              <Mascot emotion={emotion} size={42} />
              <div>
                <div className="bot-title">MISSION CONTROL</div>
                <div className={"bot-sub " + (byok?.key ? "st-byok" : lastServerMode === "ai" ? "st-ai" : "st-off")}>
                  ● AI Career Coach · {statusLabel}
                </div>
              </div>
            </div>
            {/* eslint-disable-next-line */}
            <div className="bot-head-btns">
              <button className="bot-ib" title="AI provider / API key (free or paid)" onClick={openSettings}>⚙</button>
              <button className="bot-ib" title="Close" onClick={() => setOpen(false)}>✕</button>
            </div>
          </div>

          <div className="bot-caption" aria-live="polite">
            <span className="bot-caption-emo">{emotion.toUpperCase()}</span> {caption}
          </div>

          {settingsOpen ? (
            <div className="bot-settings">
              <div className="bs-title">🔑 Your AI key — free or paid</div>
              <p className="bs-note">
                Stored <b>only in your browser</b> (localStorage) and sent <b>directly to your provider</b> — never
                through our server. Free tiers work great; no key = offline mode still covers everything.
              </p>
              <label className="bs-label">Provider</label>
              <select
                className="bs-input"
                value={draft.provider}
                onChange={(e) => {
                  const p = PROVIDERS.find((x) => x.id === e.target.value);
                  setDraft((d) => ({ ...d, provider: e.target.value, model: p?.model || "", baseUrl: "" }));
                }}
              >
                {PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
              <label className="bs-label">API key</label>
              <input className="bs-input" type="password" placeholder={PROVIDERS.find((p) => p.id === draft.provider)?.keyHint} value={draft.key} onChange={(e) => setDraft((d) => ({ ...d, key: e.target.value }))} />
              {draft.provider === "custom" && (
                <>
                  <label className="bs-label">Base URL (OpenAI-compatible)</label>
                  <input className="bs-input" placeholder="https://your-host/v1" value={draft.baseUrl} onChange={(e) => setDraft((d) => ({ ...d, baseUrl: e.target.value }))} />
                </>
              )}
              <label className="bs-label">Model</label>
              <input className="bs-input" placeholder={PROVIDERS.find((p) => p.id === draft.provider)?.model || "model id"} value={draft.model} onChange={(e) => setDraft((d) => ({ ...d, model: e.target.value }))} />
              {byokStatus && <div className={"bs-status " + (byokStatus.ok === true ? "ok" : byokStatus.ok === false ? "bad" : "")}>{byokStatus.msg}</div>}
              <label className="bs-check">
                <input type="checkbox" checked={rememberByok} onChange={(e) => setRememberByok(e.target.checked)} />
                Remember AI key on this device
              </label>
              <p className="bs-note">
                Unchecked = <b>this session only</b> (survives a reload, cleared when the tab closes). Remembered keys stay
                in this browser until removed — avoid on shared devices.
              </p>
              <div className="bs-row">
                <button className="bs-btn primary" onClick={saveSettings}>Save key</button>
                <button className="bs-btn" onClick={doTest}>Test</button>
                <button className="bs-btn danger" onClick={doClear}>Remove</button>
              </div>

              <div className="bs-divider" />

              <div className="bs-title">🔊 Human voice — ElevenLabs (optional)</div>
              <p className="bs-note">
                Makes JARVIS and every spoken line sound like a real person. Your key stays{" "}
                <b>only in this browser</b> and calls ElevenLabs directly — never through our server.
                Free tier: ~10,000 credits/month. Voice works for English, Hindi and Marathi.
              </p>
              <label className="bs-label">API key (xi-api-key)</label>
              <input className="bs-input" type="password" placeholder="sk_..." value={elDraft.key} onChange={(e) => setElDraft((d) => ({ ...d, key: e.target.value }))} />
              <label className="bs-label">Voice — preset or paste any Voice ID</label>
              <div className="bs-row" style={{ marginBottom: 6 }}>
                {EL_VOICE_PRESETS.map((v) => (
                  <button key={v.id} className={"qa" + (elDraft.voiceId === v.id ? " on" : "")} onClick={() => setElDraft((d) => ({ ...d, voiceId: v.id }))}>
                    {v.label.split(" — ")[0]}
                  </button>
                ))}
              </div>
              <input className="bs-input" value={elDraft.voiceId} onChange={(e) => setElDraft((d) => ({ ...d, voiceId: e.target.value }))} placeholder="Voice ID (e.g. FGY2WhTYpPnrIDTdsKH5 = Laura)" />
              <label className="bs-label">Model</label>
              <select className="bs-input" value={elDraft.model} onChange={(e) => setElDraft((d) => ({ ...d, model: e.target.value }))}>
                {EL_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
              {elStatus && <div className={"bs-status " + (elStatus.ok === true ? "ok" : elStatus.ok === false ? "bad" : "")}>{elStatus.msg}</div>}
              <label className="bs-check">
                <input type="checkbox" checked={rememberEl} onChange={(e) => setRememberEl(e.target.checked)} />
                Remember voice key on this device
              </label>
              <div className="bs-row">
                <button className="bs-btn primary" onClick={saveElCfg}>Save voice</button>
                <button className="bs-btn" onClick={doTestEl}>Test voice</button>
                <button className="bs-btn danger" onClick={doClearEl}>Remove</button>
              </div>

              <div className="bs-divider" />

              <div className="bs-title">🧭 How should we support you? (optional, local-only)</div>
              <p className="bs-note">
                Stored only in this browser. When included in a request, only your name, tone and goal are
                shared with the AI provider — disclosed here, always. Skip it and everything still works.
              </p>
              <label className="bs-label">Preferred name (optional)</label>
              <input className="bs-input" value={prefsDraft.name} onChange={(e) => setPrefsDraft((d) => ({ ...d, name: e.target.value }))} placeholder="What should the coach call you?" />
              <label className="bs-label">Communication style</label>
              <select className="bs-input" value={prefsDraft.tone} onChange={(e) => setPrefsDraft((d) => ({ ...d, tone: e.target.value }))}>
                <option value="professional">Professional — calm and civilian-focused</option>
                <option value="warm">Warm — gentle and encouraging</option>
                <option value="mission">Mission-inspired — light military framing</option>
              </select>
              <label className="bs-label">Goal right now (optional)</label>
              <input className="bs-input" value={prefsDraft.goal} onChange={(e) => setPrefsDraft((d) => ({ ...d, goal: e.target.value }))} placeholder="resume / interview / first civilian role…" />
              <div className="bs-row">
                <button className="bs-btn primary" onClick={savePrefsCfg}>Save preferences</button>
                <button className="bs-btn danger" onClick={clearPrefsCfg}>Clear personalisation</button>
              </div>

              <button className="bs-back" onClick={() => setSettingsOpen(false)}>← Back to chat</button>
            </div>
          ) : (
            <>
              <div className="bot-body" ref={bodyRef}>
                {messages.map((m, i) => (
                  <div key={i} className={"msg " + (m.role === "user" ? "msg-user" : "msg-bot")}>
                    {m.role === "bot" && <span className="msg-ava"><Mascot emotion={emotion} size={26} /></span>}
                    <div className={"bubble " + (m.mode === "offline" ? "bubble-off" : m.mode === "guard" ? "bubble-guard" : m.mode === "error" ? "bubble-err" : "")}>
                      {fmt(m.text)}
                    </div>
                  </div>
                ))}
                {typing && (
                  <div className="msg msg-bot">
                    <span className="msg-ava"><Mascot emotion="thinking" size={26} /></span>
                    <div className="bubble typing"><i /><i /><i /></div>
                  </div>
                )}
              </div>
              <div className="bot-actions">
                {QUICK_ACTIONS.map((a) => (
                  <button
                    key={a.id}
                    className={"qa " + (staged?.id === a.id ? "on" : "")}
                    onClick={() => {
                      setStaged(staged?.id === a.id ? null : a);
                      setEmotionTemp("excited", 1000);
                      inputRef.current?.focus();
                    }}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
              {staged && <div className="bot-staged">🎯 {staged.hint || "Optional note:"} — type and send, or just send empty.</div>}
              <div className="bot-input">
                <input
                  ref={inputRef}
                  value={input}
                  placeholder={staged ? staged.hint || "Type…" : "Ask your career coach anything…"}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      onSendClick();
                    }
                  }}
                />
                <button className="bot-send" onClick={onSendClick} disabled={typing || (!staged && !input.trim())}>➤</button>
              </div>
            </>
          )}
        </div>
      )}

      {/* ---------- floating draggable mascot button ---------- */}
      {!open && (
        <button
          type="button"
          className="bot-fab"
          style={fabStyle}
          title="Mission Control — drag me anywhere!"
          aria-label="Open Mission Control, your AI career coach. Draggable."
          onClick={(e) => {
            if (e.detail === 0) toggleOpen(); // keyboard activation
          }}
          onPointerDown={(e) => {
            dragMoved.current = false;
            fab.start(e, { w: 64, h: 64, defaultRight: 84, defaultBottom: 104 }, () => {
              dragMoved.current = true;
              setEmotionTemp("curious", 900);
            });
          }}
          onPointerUp={() => {
            if (!dragMoved.current) toggleOpen();
          }}
        >
          <Mascot emotion={emotion} size={48} />
          <span className="bot-fab-badge">AI</span>
          <span className="bot-fab-hint">drag me</span>
        </button>
      )}
    </>
  );
}
