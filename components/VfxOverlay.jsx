"use client";

/* VISUAL EFFECTS OVERLAY — optional, decorative, sci-fi celebration layer.
   HARD RULES (all enforced here):
   - pointer-events: none at all times — nothing on this layer is clickable,
     focusable, or readable by assistive tech; it can never block the page.
   - Clipped to the viewport (.vfx-layer has overflow:hidden) → cannot create
     horizontal overflow or layout shift.
   - Strict concurrency: max 2 cosmetic effects at once, ≥1200 ms between
     spawns, every node removed on completion (animationend or timeout).
   - Disabled entirely by: Effects Off preference, prefers-reduced-motion,
     document.hidden (paused/cleared), or component unmount. All timers are
     owned by this component and cleaned up.
   - Stylized energy arcs / micro-rockets / a friendly patrol tank — no gore,
     no realistic weapons, no damage simulation, no strobing. */

import { useEffect, useRef, useState, useCallback } from "react";
import { TANK_MESSAGE } from "@/lib/guideContent";
import { cue } from "@/lib/vibe";
import { loadDockPrefs } from "@/lib/dockPrefs";

export const TANK_IDLE_MS = 75000; // named constant — tune in one place
const MAX_ACTIVE = 2;
const SPAWN_GAP_MS = 1200;
const TANK_STORE = "sm_tank_seen"; // once per browser session by default

let uid = 0;

function reducedMotion() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export default function VfxOverlay() {
  const [nodes, setNodes] = useState([]); // {id, type, style, cls}
  const [tank, setTank] = useState(null); // null | "rolling" | "parked" | "leaving"
  const timersRef = useRef([]);
  const lastSpawnRef = useRef(0);
  const activeRef = useRef(0);
  const reducedRef = useRef(false);
  const effectsOnRef = useRef(true);
  const busyRef = useRef(false); // typing / dialog / tour open → no tank
  const tankTimerRef = useRef(null);

  const clearTimers = useCallback(() => {
    for (const t of timersRef.current) clearTimeout(t);
    timersRef.current = [];
  }, []);

  const removeNode = useCallback((id) => {
    setNodes((n) => {
      const next = n.filter((x) => x.id !== id);
      activeRef.current = Math.max(0, activeRef.current - 1);
      return next;
    });
  }, []);

  const spawn = useCallback((type) => {
    if (typeof window === "undefined") return;
    if (!effectsOnRef.current || reducedRef.current || document.hidden) return;
    if (activeRef.current >= MAX_ACTIVE) return;
    const now = Date.now();
    if (now - lastSpawnRef.current < SPAWN_GAP_MS) return;
    lastSpawnRef.current = now;

    const id = ++uid;
    const ttl = type === "missile" ? 3000 : 1800;
    if (type === "tracers") {
      const shots = [0, 180, 360];
      const created = shots.map((delay, i) => ({
        id: id + i,
        type,
        cls: "vfx-tracer",
        style: { "--d": `${delay}ms`, top: `${58 + i * 9}%` },
      }));
      setNodes((n) => [...n, ...created]);
      activeRef.current += created.length;
      created.forEach((c) => timersRef.current.push(setTimeout(() => removeNode(c.id), ttl + 500)));
      cue("tracer");
    } else if (type === "missile") {
      setNodes((n) => [...n, { id, type, cls: "vfx-missile", style: {} }]);
      activeRef.current += 1;
      timersRef.current.push(setTimeout(() => removeNode(id), ttl + 400));
      cue("success");
    }
  }, [removeNode]);

  const dismissTank = useCallback((leave = true) => {
    if (tankTimerRef.current) clearInterval(tankTimerRef.current);
    tankTimerRef.current = null;
    setTank((t) => (t && leave ? "leaving" : null));
    if (leave) {
      timersRef.current.push(setTimeout(() => setTank(null), 800));
    }
  }, []);

  const fireTank = useCallback(() => {
    if (typeof window === "undefined") return;
    if (!effectsOnRef.current || reducedRef.current || document.hidden) return;
    if (busyRef.current) return;
    if (document.querySelector(".dock-panel.placed, .tour-layer")) return; // chat/tour active
    const ae = document.activeElement;
    if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.tagName === "SELECT")) return;
    if (sessionStorage.getItem(TANK_STORE)) return; // once per session
    try {
      sessionStorage.setItem(TANK_STORE, "1");
    } catch {}
    setTank("rolling");
    cue("tank");
    // after the roll-in, it parks and speaks; dismissed by any real activity
    timersRef.current.push(setTimeout(() => setTank("parked"), 2600));
    // hard safety: never stays longer than 25 s even if activity never fires
    timersRef.current.push(setTimeout(() => dismissTank(true), 25000));
  }, [dismissTank]);

  /* prefs + reduced-motion wiring */
  useEffect(() => {
    const syncPrefs = () => {
      effectsOnRef.current = loadDockPrefs().prefs.effects;
    };
    syncPrefs();
    reducedRef.current = reducedMotion();
    const onRM = () => {
      reducedRef.current = reducedMotion();
      if (reducedRef.current) {
        setNodes([]);
        activeRef.current = 0;
        dismissTank(false);
      }
    };
    window.addEventListener("sm-dock-prefs", syncPrefs);
    try {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener?.("change", onRM);
      return () => {
        window.removeEventListener("sm-dock-prefs", syncPrefs);
        mq.removeEventListener?.("change", onRM);
      };
    } catch {
      return () => window.removeEventListener("sm-dock-prefs", syncPrefs);
    }
  }, [dismissTank]);

  /* spawn bus + tank idle detection + global dismissals */
  useEffect(() => {
    if (typeof window === "undefined") return;

    const onSpawn = (e) => {
      const type = e?.detail?.type;
      if (type === "tracers" || type === "missile") spawn(type);
      if (type === "celebrate") {
        spawn("tracers");
        timersRef.current.push(setTimeout(() => spawn("missile"), 900));
      }
    };
    const onBusy = (e) => {
      busyRef.current = !!e?.detail;
    };

    const activity = () => {
      // meaningful user activity resets the idle watch and dismisses the tank
      if (tankTimerRef.current) clearTimeout(tankTimerRef.current);
      if (tank) dismissTank(true);
      armIdle();
    };
    const onKey = (e) => {
      if (e.key === "Escape") dismissTank(true);
    };
    const onVis = () => {
      if (document.hidden) {
        setNodes([]);
        activeRef.current = 0;
        dismissTank(true);
      }
    };

    const armIdle = () => {
      if (tankTimerRef.current) clearTimeout(tankTimerRef.current);
      tankTimerRef.current = setTimeout(fireTank, TANK_IDLE_MS);
    };

    window.addEventListener("sm-vfx", onSpawn);
    window.addEventListener("sm-guide-busy", onBusy);
    window.addEventListener("keydown", onKey, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    for (const ev of ["pointerdown", "keydown", "wheel", "touchstart", "sm-chat-open", "sm-chat-close", "sm-tour"]) {
      window.addEventListener(ev, activity, { passive: true });
    }
    armIdle();

    return () => {
      window.removeEventListener("sm-vfx", onSpawn);
      window.removeEventListener("sm-guide-busy", onBusy);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVis);
      for (const ev of ["pointerdown", "keydown", "wheel", "touchstart", "sm-chat-open", "sm-chat-close", "sm-tour"]) {
        window.removeEventListener(ev, activity);
      }
      if (tankTimerRef.current) clearTimeout(tankTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spawn, dismissTank, fireTank, tank]);

  /* unmount: everything cleans up after itself */
  useEffect(() => () => clearTimers(), [clearTimers]);

  return (
    <div className="vfx-layer" aria-hidden="true">
      {nodes.map((n) => (
        <div key={n.id} className={n.cls} style={n.style}>
          {n.type === "missile" && (
            <svg width="54" height="20" viewBox="0 0 54 20" aria-hidden="true">
              <path d="M2 10 L36 10" stroke="rgba(245,166,35,0.0)" strokeWidth="3" strokeLinecap="round" />
              <path className="vfx-trail" d="M0 10 H34" stroke="url(#vfxgrad)" strokeWidth="3" strokeLinecap="round" />
              <defs>
                <linearGradient id="vfxgrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="rgba(139,92,246,0)" />
                  <stop offset="0.6" stopColor="rgba(255,61,139,0.7)" />
                  <stop offset="1" stopColor="#ffc35c" />
                </linearGradient>
              </defs>
              <g transform="translate(34 3)">
                <path d="M0 0 L14 7 L0 14 Q4 7 0 0 Z" fill="#ffc35c" />
                <path d="M0 3 L-6 0 L-2 7 L-6 14 L0 11 Z" fill="#ff8a3d" opacity="0.9" />
              </g>
            </svg>
          )}
        </div>
      ))}
      {tank && (
        <div className={"vfx-tank vfx-tank-" + tank}>
          <svg width="132" height="76" viewBox="0 0 132 76" aria-hidden="true">
            {/* stylized friendly scout tank — holographic, non-aggressive */}
            <g className="vfx-tank-tread">
              <rect x="18" y="48" width="96" height="18" rx="9" fill="#16223a" stroke="#2a3c63" />
              {[...Array(7)].map((_, i) => (
                <circle key={i} cx={30 + i * 12} cy="57" r="5.5" fill="#0b1324" stroke="#3a4f7d" />
              ))}
            </g>
            <path d="M30 48 Q30 30 52 28 L84 28 Q102 30 102 48 Z" fill="#1a2947" stroke="#2a3c63" />
            <rect x="44" y="16" width="34" height="14" rx="6" fill="#22345a" stroke="#2a3c63" />
            <rect x="74" y="20" width="30" height="6" rx="3" fill="#2a3c63" />
            <circle cx="79" cy="23" r="2.4" fill="#ffc35c" className="vfx-tank-light" />
            <path d="M22 44 h84" stroke="rgba(245,166,35,0.35)" strokeWidth="1.5" className="vfx-tank-stripe" />
            <g transform="translate(96 44)">
              <circle r="4" fill="#35d07f" className="vfx-tank-dot" />
            </g>
          </svg>
          {tank === "parked" && (
            <div className="vfx-tank-bubble" role="status">
              {TANK_MESSAGE}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
