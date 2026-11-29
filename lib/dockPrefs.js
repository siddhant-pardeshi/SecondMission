// DOCK PREFERENCES — one versioned, validated store for the Mission Guide
// dock: mascot position + user preferences. Replaces the old split
// sm_bot_fab_pos / sm_bot_panel_pos keys (legacy keys are safely removed —
// the panel is now always computed from the mascot, never stored apart).
// Pure helpers are unit-tested in tests/unit.mjs.

export const DOCK_STORE_KEY = "sm_dock_v1";
export const DOCK_VERSION = 1;

// Legacy keys from the old split-position implementation — never trusted.
export const LEGACY_KEYS = ["sm_bot_fab_pos", "sm_bot_panel_pos"];

export const FAB_SIZE = 64;
export const DOCK_MARGIN = 10; // keep-away from viewport edges (px)

export const DEFAULT_PREFS = {
  effects: false, // combat-style VFX removed entirely; ambience stays subtle
  sound: false, // procedural UI cues — off by default (autoplay-safe)
  showMascot: true,
  tourDone: false,
};

function clampNum(n, min, max) {
  const v = Number(n);
  if (!Number.isFinite(v)) return null;
  return Math.min(max, Math.max(min, v));
}

// Clamp a top-left position so the whole box stays inside the viewport.
export function clampPos(x, y, size = FAB_SIZE, vw = 1280, vh = 800, margin = DOCK_MARGIN) {
  const cx = clampNum(x, margin, Math.max(margin, vw - size - margin));
  const cy = clampNum(y, margin, Math.max(margin, vh - size - margin));
  if (cx === null || cy === null) return { x: Math.round(vw - size - 20), y: Math.round(vh - size - 24) };
  return { x: Math.round(cx), y: Math.round(cy) };
}

/* Placement contract for the chat panel.

   Desktop: the panel is measured and anchored beside the mascot (panelPos).
   Mobile:  it is a CSS-anchored bottom sheet, so it has no measured position
            by design.

   It must count as "placed" in BOTH cases. Checking only panelPos left the
   mobile sheet stuck in its pre-placement state (opacity 0, scaled down) —
   an invisible chat on every phone. Keep this predicate tested. */
export function isPanelPlaced(sheet, panelPos) {
  return Boolean(sheet || panelPos);
}

export function defaultPos(vw = 1280, vh = 800) {
  return { x: Math.max(DOCK_MARGIN, Math.round(vw - FAB_SIZE - 20)), y: Math.max(DOCK_MARGIN, Math.round(vh - FAB_SIZE - 96)) };
}

function sanitizePrefs(raw) {
  const p = { ...DEFAULT_PREFS };
  if (raw && typeof raw === "object") {
    if (typeof raw.effects === "boolean") p.effects = raw.effects;
    if (typeof raw.sound === "boolean") p.sound = raw.sound;
    if (typeof raw.showMascot === "boolean") p.showMascot = raw.showMascot;
    if (typeof raw.tourDone === "boolean") p.tourDone = raw.tourDone;
  }
  return p;
}

// Load + validate + clamp. Never throws; a stale/corrupt store falls back to
// defaults so the mascot can never be stranded off-screen.
export function loadDockPrefs(vw = 1280, vh = 800, storage = typeof window === "undefined" ? null : window.localStorage) {
  try {
    migrateLegacy(storage);
    const raw = storage?.getItem(DOCK_STORE_KEY);
    if (!raw) return { pos: defaultPos(vw, vh), prefs: { ...DEFAULT_PREFS } };
    const parsed = JSON.parse(raw);
    const pos =
      parsed?.pos && typeof parsed.pos === "object"
        ? clampPos(parsed.pos.x, parsed.pos.y, FAB_SIZE, vw, vh)
        : defaultPos(vw, vh);
    return { pos, prefs: sanitizePrefs(parsed?.prefs) };
  } catch {
    return { pos: defaultPos(vw, vh), prefs: { ...DEFAULT_PREFS } };
  }
}

export function saveDockPrefs(pos, prefs, storage = typeof window === "undefined" ? null : window.localStorage) {
  try {
    const vw = typeof window === "undefined" ? 1280 : window.innerWidth;
    const vh = typeof window === "undefined" ? 800 : window.innerHeight;
    const safe = clampPos(pos?.x, pos?.y, FAB_SIZE, vw, vh);
    storage?.setItem(
      DOCK_STORE_KEY,
      JSON.stringify({ v: DOCK_VERSION, pos: safe, prefs: sanitizePrefs(prefs) })
    );
    return true;
  } catch {
    return false;
  }
}

// Old split-position keys are removed so nothing stale can resurface.
export function migrateLegacy(storage = typeof window === "undefined" ? null : window.localStorage) {
  try {
    for (const k of LEGACY_KEYS) storage?.removeItem(k);
  } catch {}
}
