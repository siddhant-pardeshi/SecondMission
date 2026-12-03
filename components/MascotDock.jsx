"use client";

/* MASCOT DOCK — one controller owning mascot position, chat open state,
   panel anchoring, drag, keyboard movement, preferences, guide + tour.
   Replaces the old split Chatbot/fab implementation.

   BUG-FIX CONTRACT (why this file looks the way it does):
   - ONE shared position: the panel is always computed from the mascot
     (measured DOM rects, never guessed dimensions), so it can never appear
     somewhere else than the mascot, and legacy split keys are migrated away.
   - Pointer Capture + pointercancel/lostpointercapture/blur cleanup: drag
     state can never be lost mid-gesture; only the handle areas set
     touch-action:none, so page scroll and text selection are untouched.
   - Clamped on drag end, viewport resize, orientation change, visual-viewport
     (keyboard) changes, and stale saved positions (validated in dockPrefs).
   - Dialog behavior: Escape closes, focus moves into the panel on open and
     returns to the mascot on close; keyboard users can move/reset the dock
     without dragging (✥ handle: Enter starts, arrows nudge, Home resets,
     Escape reverts).
   - Chat state lives in this single persistent instance (page.jsx renders it
     once), so it survives Intake ⇄ Result transitions.
   - Every chat message stores the emotion it was born with. */

import { useState, useRef, useEffect, useLayoutEffect, useCallback } from "react";
import { buildChatPrompt, buildActionPrompt } from "@/lib/prompts";
import { offlineChat, offlineAction } from "@/lib/offlineActions";
import { readByok, hasDurableByok, saveByok, clearByok, testByok, byokChat, PROVIDERS } from "@/lib/byok";
import { screenText } from "@/lib/guardrail";
import { isChatShortcut } from "@/lib/shortcuts";
import { timeWish, ttsMode, resolveTtsStatus } from "@/lib/voice";
import { loadPrefs, savePrefs, clearPrefs } from "@/lib/prefs";
import { cue } from "@/lib/vibe";
import Mascot, { captionFor } from "@/components/Mascot";
import { isTourOpen } from "@/components/TourLayer";
import { isAnthemOpen } from "@/components/AnthemPlayer";
import {
  loadDockPrefs, saveDockPrefs, migrateLegacy, clampPos, defaultPos, FAB_SIZE, isPanelPlaced,
} from "@/lib/dockPrefs";
import { STARTERS, guideAnswer, starterLabel } from "@/lib/guideContent";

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

export default function MascotDock({ profile, lang = "en" }) {
  /* ---------- dock state (single source of truth) ---------- */
  const [dock, setDock] = useState(null); // { pos, prefs } — hydrated on mount
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(false); // mobile: tethered bottom sheet
  const [panelPos, setPanelPos] = useState(null); // desktop: { left, top }
  const [dragging, setDragging] = useState(false);
  const [moveMode, setMoveMode] = useState(false);
  const [announce, setAnnounce] = useState("");

  /* ---------- chat state (persistent — rendered once per page) ---------- */
  const [emotion, setEmotion] = useState("idle");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [staged, setStaged] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [byok, setByok] = useState(null);
  const [draft, setDraft] = useState({ provider: "groq", key: "", model: "", baseUrl: "" });
  const [byokStatus, setByokStatus] = useState(null);
  const [voiceMode, setVoiceMode] = useState(null);
  const [rememberByok, setRememberByok] = useState(false);
  const [prefsStatus, setPrefsStatus] = useState(null);
  const [prefs, setPrefs] = useState({ name: "", tone: "professional", goal: "" });
  const [prefsDraft, setPrefsDraft] = useState({ name: "", tone: "professional", goal: "" });
  const [lastServerMode, setLastServerMode] = useState(null);

  const fabRef = useRef(null);
  const panelRef = useRef(null);
  const dragRef = useRef(null);
  const justDraggedRef = useRef(false);
  const movePrevRef = useRef(null);
  const bodyRef = useRef(null);
  const greeted = useRef(false);
  const idleT = useRef(null);
  const emoT = useRef(null);
  const typingRef = useRef(false);
  const thinkT = useRef(null);
  const historyRef = useRef([]);
  const dragMoved = useRef(false);
  const inputRef = useRef(null);
  const posRef = useRef(null); // mirror of dock.pos for drag deltas
  const prefsRef = useRef(null);

  /* ---------- hydration + viewport-aware clamping ---------- */
  useEffect(() => {
    migrateLegacy();
    const loaded = loadDockPrefs();
    posRef.current = loaded.pos;
    setDock(loaded);

    const clampNow = () => {
      const vw = window.visualViewport?.width || window.innerWidth;
      const vh = window.visualViewport?.height || window.innerHeight;
      setDock((s) => {
        if (!s) return s;
        const pos = clampPos(s.pos.x, s.pos.y, FAB_SIZE, vw, vh);
        posRef.current = pos;
        return { ...s, pos };
      });
    };
    const onReflow = () => {
      clampNow();
    };
    window.addEventListener("resize", onReflow);
    window.visualViewport?.addEventListener?.("resize", onReflow);
    window.visualViewport?.addEventListener?.("scroll", onReflow);
    // safety net after fonts/layout settle
    const t1 = setTimeout(onReflow, 350);
    const t2 = setTimeout(onReflow, 1200);
    return () => {
      window.removeEventListener("resize", onReflow);
      window.visualViewport?.removeEventListener?.("resize", onReflow);
      window.visualViewport?.removeEventListener?.("scroll", onReflow);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const persist = useCallback((nextDock) => {
    if (!nextDock) return;
    saveDockPrefs(nextDock.pos, nextDock.prefs);
    try {
      window.dispatchEvent(new Event("sm-dock-prefs"));
    } catch {}
  }, []);

  const setPref = useCallback(
    (key, val) => {
      setDock((s) => {
        if (!s) return s;
        const next = { ...s, prefs: { ...s.prefs, [key]: val } };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  /* ---------- panel anchoring: measured, flipped, clamped ---------- */
  useLayoutEffect(() => {
    if (!dock || !open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    const vw = window.visualViewport?.width || window.innerWidth;
    const vh = window.visualViewport?.height || window.innerHeight;
    const mobile = vw < 700;
    if (mobile) {
      setSheet(true);
      setPanelPos(null);
      return;
    }
    setSheet(false);
    const pw = rect.width || 392;
    const ph = rect.height || 540;
    const fx = posRef.current?.x ?? dock.pos.x;
    const fy = posRef.current?.y ?? dock.pos.y;
    // try right of the mascot, flip left, else clamp to the nearest edge
    let left = fx + FAB_SIZE + 14;
    if (left + pw > vw - 8) {
      left = fx - pw - 14;
      if (left < 8) left = Math.max(8, Math.min(vw - pw - 8, fx + FAB_SIZE + 14));
    }
    let top = Math.round(fy + FAB_SIZE / 2 - ph / 2);
    top = Math.max(8, Math.min(vh - ph - 8, top));
    setPanelPos({ left, top });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dock?.pos?.x, dock?.pos?.y, settingsOpen, sheet, messages.length, typing]);

  /* keep the panel inside the viewport when the environment shifts */
  useEffect(() => {
    if (!open) return;
    const onShift = () => {
      if (!panelRef.current) return;
      const r = panelRef.current.getBoundingClientRect();
      const vw = window.visualViewport?.width || window.innerWidth;
      const vh = window.visualViewport?.height || window.innerHeight;
      if (r.right > vw + 2 || r.bottom > vh + 2 || r.left < -2) {
        // force re-anchor (layout effect reads fresh sizes)
        setPanelPos(null);
        requestAnimationFrame(() => {
          const p2 = panelRef.current?.getBoundingClientRect();
          if (!p2) return;
          const pw = p2.width || 392;
          const ph = p2.height || 540;
          const fx = posRef.current?.x ?? 0;
          const fy = posRef.current?.y ?? 0;
          let left = fx + FAB_SIZE + 14;
          if (left + pw > vw - 8) left = Math.max(8, Math.min(vw - pw - 8, fx - pw - 14));
          let top = Math.max(8, Math.min(vh - ph - 8, fy + FAB_SIZE / 2 - ph / 2));
          setPanelPos({ left: Math.round(left), top: Math.round(top) });
        });
      }
    };
    window.addEventListener("resize", onShift);
    window.visualViewport?.addEventListener?.("resize", onShift);
    return () => {
      window.removeEventListener("resize", onShift);
      window.visualViewport?.removeEventListener?.("resize", onShift);
    };
  }, [open]);

  /* ---------- drag: pointer capture, delta-safe, fully cleaned up ---------- */
  function endDrag(e) {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    setDragging(false);
    try {
      e?.currentTarget?.releasePointerCapture?.(d.id);
    } catch {}
    if (d.moved) {
      justDraggedRef.current = true;
      setTimeout(() => (justDraggedRef.current = false), 60);
      persist(posRef.current ? { pos: posRef.current, prefs: dock?.prefs } : null);
      setEmotionTemp("curious", 900);
    }
    // re-anchor the panel to the mascot's final position
    setTimeout(() => {
      if (open) {
        setPanelPos(null); // layout effect recomputes from fresh rects
        requestAnimationFrame(() => setPanelPos((p) => p)); // force pass
      }
    }, 20);
  }

  function onDragMove(e) {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId || !dock) return;
    const vw = window.visualViewport?.width || window.innerWidth;
    const vh = window.visualViewport?.height || window.innerHeight;
    let nx = posRef.current.x;
    let ny = posRef.current.y;
    if (d.which === "fab") {
      nx = e.clientX - d.offX;
      ny = e.clientY - d.offY;
    } else {
      nx += e.clientX - d.lastX;
      ny += e.clientY - d.lastY;
    }
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 6) d.moved = true;
    const pos = clampPos(nx, ny, FAB_SIZE, vw, vh);
    posRef.current = pos;
    setDock((s) => ({ ...s, pos }));
  }

  function startDrag(e, which) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (moveMode) return;
    const el = e.currentTarget;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
    const r = el.getBoundingClientRect();
    dragRef.current = {
      which,
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      offX: e.clientX - r.left,
      offY: e.clientY - r.top,
      moved: false,
    };
    setDragging(true);
    setEmotionTemp("curious", 1200);
  }

  /* ---------- keyboard repositioning (no dragging required) ---------- */
  function startKeyboardMove() {
    if (!dock) return;
    movePrevRef.current = dock.pos;
    setMoveMode(true);
    setAnnounce("Move mode on. Arrow keys nudge the guide, Home resets its position, Enter keeps it, Escape undoes the move.");
  }
  function endKeyboardMove(revert = false) {
    if (revert && movePrevRef.current) {
      posRef.current = movePrevRef.current;
      setDock((s) => (s ? { ...s, pos: movePrevRef.current } : s));
    }
    setMoveMode(false);
    persist({ pos: revert ? movePrevRef.current : posRef.current, prefs: dock?.prefs });
    setAnnounce(revert ? "Move cancelled — position restored." : "Position saved.");
  }
  function onMoveKey(e) {
    if (!moveMode || !dock) return;
    const stepPx = e.shiftKey ? 2 : 16;
    const vw = window.visualViewport?.width || window.innerWidth;
    const vh = window.visualViewport?.height || window.innerHeight;
    const p = posRef.current || dock.pos;
    let np = null;
    if (e.key === "ArrowLeft") np = clampPos(p.x - stepPx, p.y, FAB_SIZE, vw, vh);
    else if (e.key === "ArrowRight") np = clampPos(p.x + stepPx, p.y, FAB_SIZE, vw, vh);
    else if (e.key === "ArrowUp") np = clampPos(p.x, p.y - stepPx, FAB_SIZE, vw, vh);
    else if (e.key === "ArrowDown") np = clampPos(p.x, p.y + stepPx, FAB_SIZE, vw, vh);
    else if (e.key === "Home") np = defaultPos(vw, vh);
    else if (e.key === "Escape") {
      e.preventDefault();
      endKeyboardMove(true);
      return;
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      endKeyboardMove(false);
      return;
    } else return;
    e.preventDefault();
    posRef.current = np;
    setDock((s) => ({ ...s, pos: np }));
  }

  /* ---------- emotion helpers ---------- */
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
    if (profile?.findings?.length) setEmotionTemp("alert", 2400);
  }, [profile?.findings?.length, setEmotionTemp]);
  useEffect(() => {
    if (profile?.mode === "demo") setEmotionTemp("encouraging", 2600);
  }, [profile?.mode, setEmotionTemp]);

  /* byok + voice mode + preferences load + live refresh */
  useEffect(() => {
    const load = () => {
      setByok(readByok());
      setRememberByok(hasDurableByok());
      const p = loadPrefs();
      setPrefs(p);
      prefsRef.current = p;
    };
    load();
    window.addEventListener("sm-byok-changed", load);
    window.addEventListener("sm-prefs-changed", load);
    return () => {
      window.removeEventListener("sm-byok-changed", load);
      window.removeEventListener("sm-prefs-changed", load);
    };
  }, []);

  /* human-voice status — server reports a boolean; no key ever reaches the UI */
  useEffect(() => {
    resolveTtsStatus();
    const sync = () => setVoiceMode(ttsMode());
    sync();
    window.addEventListener("sm-tts-status", sync);
    return () => window.removeEventListener("sm-tts-status", sync);
  }, []);

  /* history ref for prompt building */
  useEffect(() => {
    historyRef.current = messages;
  }, [messages]);

  /* auto-scroll */
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, typing, open]);

  /* no VFX layer in the final build — this hook intentionally removed */

  function pushBot(text, extra = {}) {
    setMessages((m) => [...m, { role: "bot", text, emo: extra.emo || emotion, ...extra }]);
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
      `${opener} **I'm your Mission Guide.**\n\n` +
        (profile?.civilian_title
          ? `I can see your profile: **${profile.civilian_title}**. Ask me to explain it, or tap a starter below.\n\n`
          : "I can walk you through everything — try **“What should I do first?”** below, or **“Give me a quick tour.”**\n\n") +
        "⚙ Connect AI (free tiers work) — your keys stay on this device.",
      { emo: "welcome" }
    );
  }

  function toggleOpen() {
    if (justDraggedRef.current) return; // drag-release must not open the chat
    setOpen((o) => {
      const next = !o;
      if (next) {
        setEmotion("welcome");
        backToIdleSoon(2000);
        ensureGreeting();
        setTimeout(() => panelRef.current?.focus(), 80);
        cue("welcome");
      } else {
        setEmotion("idle");
        setTimeout(() => fabRef.current?.focus(), 60);
      }
      return next;
    });
  }

  // JARVIS voice-control bus — open/close the coach remotely
  useEffect(() => {
    const openFn = () => {
      setOpen(true);
      ensureGreeting();
    };
    const closeFn = () => setOpen(false);
    window.addEventListener("sm-chat-open", openFn);
    window.addEventListener("sm-chat-close", closeFn);
    return () => {
      window.removeEventListener("sm-chat-open", openFn);
      window.removeEventListener("sm-chat-close", closeFn);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Escape closes the chat (tour owns Escape while it is open)
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (isTourOpen()) return; // the tour handles its own Escape
      if (isAnthemOpen()) return; // the anthem player handles its own Escape
      if (settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      setOpen(false);
      setEmotion("idle");
      setTimeout(() => fabRef.current?.focus(), 60);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, settingsOpen]);

  // ⌘K / Ctrl+K opens the guide from anywhere — the one global shortcut we
  // own (grammar lives in lib/shortcuts.js and is unit-tested). Escape still
  // closes it; the tour keeps its own Escape while open.
  useEffect(() => {
    const onKey = (e) => {
      if (!isChatShortcut(e)) return;
      if (isTourOpen()) return; // never punch through the guided tour
      if (isAnthemOpen()) return; // …nor through the anthem player
      e.preventDefault();
      if (open) {
        setSettingsOpen(false);
        setTimeout(() => inputRef.current?.focus(), 40);
        return;
      }
      setOpen(true);
      setSettingsOpen(false);
      setEmotion("welcome");
      backToIdleSoon(2000);
      ensureGreeting();
      setTimeout(() => inputRef.current?.focus(), 140);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // tour finished → remember so the guide stops nudging about it
  useEffect(() => {
    const onDone = () => setPref("tourDone", true);
    window.addEventListener("sm-tour-finished", onDone);
    return () => window.removeEventListener("sm-tour-finished", onDone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- AI caller: BYOK → server → offline ---------- */
  const callAI = useCallback(
    async (action, payload) => {
      let errNote = null;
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
          " sensitive item(s) reduced on this device — a first-pass screen, not a guarantee:\n" +
          localFindings.map((f) => `• ${f.cat}${f.count > 1 ? ` ×${f.count}` : ""}`).join("\n"),
        { mode: "guard", emo: "surprised" }
      );
      setEmotion("surprised");
    }

    const res = await callAI(action || "chat", payload);

    clearTimeout(thinkT.current);
    typingRef.current = false;
    setTyping(false);

    if (res.error) pushBot("⚠️ " + res.error, { mode: "error", emo: "apology" });
    if (res.findings?.length) {
      pushBot(
        "🛡 **Privacy Guard** (server re-check) reduced obvious sensitive details before sending:\n" +
          res.findings.map((f) => `• ${f.cat}${f.count > 1 ? ` ×${f.count}` : ""}`).join("\n"),
        { mode: "guard", emo: "surprised" }
      );
      setEmotion("surprised");
      backToIdleSoon(2000);
    }
    let outEmo = "happy";
    if (res.mode === "offline") outEmo = "encouraging";
    else if (action === "coverletter" || action === "linkedin" || action === "pitch") outEmo = "proud";
    else if (action === "interview" || action === "gap" || action === "ats") outEmo = "excited";
    pushBot(res.text, { mode: res.mode, emo: outEmo });

    if (res.mode === "error" || res.error) setEmotionTemp("concerned", 2200);
    else if (res.mode === "offline") setEmotionTemp("encouraging", 2200);
    else if (action === "coverletter" || action === "linkedin" || action === "pitch") setEmotionTemp("proud", 2400);
    else if (action === "interview" || action === "gap" || action === "ats") setEmotionTemp("excited", 1800);
    else if (/thank|shukriya|धन्यवाद/i.test(text)) setEmotionTemp("love", 2200);
    else setEmotionTemp("happy", 1600);
  }

  function onSendClick() {
    send(input);
  }

  /* ---------- guide starters: real answers about real features ---------- */
  function runStarter(s) {
    const label = starterLabel(s, lang);
    if (s.id === "tour") {
      pushBot(label, {});
      setMessages((m) => [...m, { role: "bot", text: guideAnswer("first", lang) || "", emo: "helping", mode: "guide" }]);
      setOpen(false); // give the spotlight a clean stage
      setTimeout(() => window.dispatchEvent(new CustomEvent("sm-tour", { detail: { action: "start" } })), 260);
      cue("step");
      return;
    }
    setMessages((m) => [...m, { role: "user", text: label }]);
    const ans = guideAnswer(s.id, lang);
    if (ans) {
      pushBot(ans, { emo: "helping", mode: "guide" });
      setEmotion("helping");
      backToIdleSoon(2600);
      cue("step");
    }
    if (s.id === "next" && profile?.civilian_title) setEmotionTemp("proud", 1800);
    if (s.id === "example") setEmotionTemp("encouraging", 1800);
  }

  /* ---------- settings ---------- */
  function openSettings() {
    const cur = readByok();
    setDraft(cur ? { ...cur } : { provider: "groq", key: "", model: "", baseUrl: "" });
    setByokStatus(null);
    setRememberByok(hasDurableByok());
    const p = loadPrefs();
    setPrefsDraft({ ...p });
    setSettingsOpen(true);
    setEmotionTemp("happy", 1200);
  }
  function savePrefsCfg() {
    savePrefs({ ...prefsDraft });
    setPrefsStatus({ ok: true, msg: "Preferences saved — local only, and disclosed to the AI when included." });
  }
  function clearPrefsCfg() {
    clearPrefs();
    setPrefsDraft({ name: "", tone: "professional", goal: "" });
    setPrefsStatus({ ok: true, msg: "Personalisation cleared." });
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
      cue("success"); // optional, off by default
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

  /* ---------- dock preference actions ---------- */
  function resetPosition() {
    const vw = window.visualViewport?.width || window.innerWidth;
    const vh = window.visualViewport?.height || window.innerHeight;
    const np = defaultPos(vw, vh);
    posRef.current = np;
    setDock((s) => (s ? { ...s, pos: np } : s));
    persist({ pos: np, prefs: dock?.prefs });
    setAnnounce("Guide position reset.");
  }
  function startTour() {
    setOpen(false);
    setTimeout(() => window.dispatchEvent(new CustomEvent("sm-tour", { detail: { action: "start" } })), 220);
  }
  function toggleSound() {
    const next = !(dock?.prefs.sound ?? false);
    setPref("sound", next);
    if (next) cue("welcome"); // direct user gesture — autoplay-safe
  }
  function toggleMascot() {
    const next = !(dock?.prefs.showMascot ?? true);
    setPref("showMascot", next);
    if (!next) setOpen(false);
  }

  const voiceLabel = voiceMode === "human" ? "Human voice" : "System voice";
  const statusLabel =
    (byok?.key ? "Your key · " + (PROVIDERS.find((p) => p.id === byok.provider)?.label.split(" (")[0] || byok.provider) + " · " : "") +
    voiceLabel;
  const caption = captionFor(emotion);
  const soundOn = dock?.prefs.sound ?? false;
  const showMascot = dock?.prefs.showMascot ?? true;

  const fabStyle = dock ? { left: dock.pos.x, top: dock.pos.y, right: "auto", bottom: "auto" } : null;
  const panelStyle = sheet ? null : panelPos ? { left: panelPos.left, top: panelPos.top, right: "auto", bottom: "auto" } : null;
  const hidden = dock && !showMascot && !open;

  return (
    <>
      {/* re-show pill: hiding the mascot must never strand the user */}
      {hidden && (
        <button className="dock-reshow" onClick={() => setPref("showMascot", true)} aria-label="Show the Mission Guide">
          👋 Show guide
        </button>
      )}

      {/* ---------- chat window ---------- */}
      {open && dock && (
        <div
          ref={panelRef}
          tabIndex={-1}
          className={
            "dock-panel" + (sheet ? " sheet" : "") + (dragging ? " dragging" : "") + (isPanelPlaced(sheet, panelPos) ? " placed" : "") + (moveMode ? " moving" : "")
          }
          style={panelStyle}
          role="dialog"
          aria-label="Mission Guide — chat"
        >
          {!sheet && <span className="dock-tether" aria-hidden="true" />}
          <div
            className="dock-head"
            onPointerDown={(e) => startDrag(e, "panel")}
            onPointerMove={(e) => onDragMove(e)}
            onPointerUp={(e) => endDrag(e)}
            onPointerCancel={(e) => endDrag(e)}
            onLostPointerCapture={(e) => endDrag(e)}
          >
            <div className="dock-head-left">
              <Mascot emotion={emotion} size={42} />
              <div>
                <div className="bot-title">MISSION GUIDE</div>
                <div className={"bot-sub " + (byok?.key ? "st-byok" : lastServerMode === "ai" ? "st-ai" : "st-off")}>
                  ● AI Career Coach · {statusLabel}
                </div>
              </div>
            </div>
            <div className="bot-head-btns">
              <button className="bot-ib" title="AI provider / API key (free or paid)" onClick={openSettings}>⚙</button>
              <button className="bot-ib" title="Close chat (Escape)" onClick={() => { setOpen(false); setTimeout(() => fabRef.current?.focus(), 60); }}>✕</button>
            </div>
          </div>

          <div className="bot-caption" aria-live="polite">
            <span className="bot-caption-emo">{emotion.toUpperCase()}</span> {caption}
          </div>

          {settingsOpen ? (
            <div className="bot-settings" onWheel={(e) => e.stopPropagation()}>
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

              <div className="bs-title">🔊 Voice — status</div>
              {voiceMode === "human" ? (
                <p className="bs-note">
                  <b className="bs-status ok">Human voice enabled</b> — JARVIS and every spoken line
                  use a natural ElevenLabs voice configured <b>server-side</b>. No key is stored in
                  this browser. If credits run out or the service hiccups, the app drops to the
                  system voice automatically. English, Hindi and Marathi supported.
                </p>
              ) : (
                <p className="bs-note">
                  <b className="bs-status">Using system voice</b> — your browser's built-in speech.
                  Human voice activates automatically once the deployment is configured for it;
                  nothing to paste here by design.
                </p>
              )}

              <div className="bs-divider" />

              <div className="bs-title">🎛 Guide settings</div>
              <div className="bs-row wrap">
                <button className={"qa" + (soundOn ? " on" : "")} onClick={toggleSound} aria-pressed={soundOn}>
                  🔊 Sound cues {soundOn ? "on" : "off"}
                </button>
                <button className="qa" onClick={toggleMascot}>🙈 Hide mascot</button>
                <button className="qa" onClick={resetPosition}>⭯ Reset position</button>
                <button className="qa" onClick={startTour}>▶ Restart tour</button>
              </div>
              <p className="bs-note">
                Sound cues stay off until you enable them here, and your system's reduced-motion
                setting always wins over any animation in the app.
              </p>

              <div className="bs-divider" />

              <div className="bs-title">🧭 How should we support you? (optional, local-only)</div>
              <p className="bs-note">
                Stored only in this browser. When included in a request, only your name, tone and goal are
                shared with the AI provider — disclosed here, always. Skip it and everything still works.
              </p>
              <label className="bs-label">Preferred name (optional)</label>
              <input className="bs-input" value={prefsDraft.name} onChange={(e) => setPrefsDraft((d) => ({ ...d, name: e.target.value }))} placeholder="What should the guide call you?" />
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
              {prefsStatus && <div className={"bs-status " + (prefsStatus.ok ? "ok" : "bad")}>{prefsStatus.msg}</div>}

              <button className="bs-back" onClick={() => setSettingsOpen(false)}>← Back to chat</button>
            </div>
          ) : (
            <>
              <div className="bot-body" ref={bodyRef}>
                {messages.map((m, i) => (
                  <div key={i} className={"msg " + (m.role === "user" ? "msg-user" : "msg-bot")}>
                    {m.role === "bot" && <span className="msg-ava"><Mascot emotion={m.emo || "idle"} size={26} /></span>}
                    <div className={"bubble " + (m.mode === "offline" ? "bubble-off" : m.mode === "guard" ? "bubble-guard" : m.mode === "error" ? "bubble-err" : m.mode === "guide" ? "bubble-guide" : "")}>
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
                {STARTERS.map((s) => (
                  <button key={s.id} className="qa guide" onClick={() => runStarter(s)}>
                    {starterLabel(s, lang)}
                  </button>
                ))}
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
                  placeholder={staged ? staged.hint || "Type…" : "Ask your guide anything…"}
                  onChange={(e) => setInput(e.target.value)}
                  onFocus={() => setEmotionTemp("listening", 4000)}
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

      {/* ---------- floating mascot (drag anywhere · click to chat) ---------- */}
      {dock && showMascot && !open && (
        <div className="dock-fab-wrap" style={fabStyle}>
          <button
            ref={fabRef}
            type="button"
            className={"dock-fab" + (dragging ? " dragging" : "")}
            title="Mission Guide — drag me anywhere, click to chat, or press Ctrl/⌘ K"
            aria-label="Open the Mission Guide chat. Shortcut Control or Command plus K. Draggable; press the ✥ handle to move with the keyboard."
            aria-keyshortcuts="Control+K Meta+K"
            aria-expanded={open}
            onClick={toggleOpen}
            onPointerDown={(e) => startDrag(e, "fab")}
            onPointerMove={(e) => onDragMove(e)}
            onPointerUp={(e) => endDrag(e)}
            onPointerCancel={(e) => endDrag(e)}
            onLostPointerCapture={(e) => endDrag(e)}
          >
            <span className="dock-halo" aria-hidden="true" />
            <Mascot emotion={emotion} size={48} />
            <span className="bot-fab-badge">AI</span>
            <span className="bot-fab-hint">drag me</span>
          </button>
          <button
            type="button"
            className={"dock-move" + (moveMode ? " on" : "")}
            onKeyDown={onMoveKey}
            onClick={startKeyboardMove}
            title="Move with the keyboard (arrows nudge · Home resets · Escape cancels)"
            aria-label="Keyboard move mode for the Mission Guide"
          >
            ✥
          </button>
          <span className="visually-hidden" aria-live="polite">{announce}</span>
        </div>
      )}
    </>
  );
}
