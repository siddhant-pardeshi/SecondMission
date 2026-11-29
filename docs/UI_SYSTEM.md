# UI system — Mission Guide + motion

This is a maintenance note, not marketing. It records what the interface is
made of, which motion is deliberate, and what is intentionally absent so a
future change does not re-add it by accident.

## Where things live

| Concern | File |
|---|---|
| Chat dock: position, drag, sheet, focus, shortcuts | `components/MascotDock.jsx` |
| 18-emotion mascot SVG + captions | `components/Mascot.jsx` |
| First-run guided tour (selector-driven) | `components/TourLayer.jsx` |
| Tour copy, starters, answers (EN/HI/MR) | `lib/guideContent.js` |
| Shortcut grammar (pure, unit-tested) | `lib/shortcuts.js` |
| All design + motion tokens | `app/globals.css` |

## The overlay rule (do not undo)

`.wrap` carries the `view-fade` animation, and *any* transform on an ancestor
makes it the containing block for `position: fixed` descendants. Overlays
rendered inside `.wrap` therefore stop being viewport-fixed: the guide slid
off-screen at exactly 1:1 with scroll (measured 642 → 242 → -382 px at scroll
0 / 400 / 1024). The splash, dock, tour and translation reveal render as
siblings of `.wrap`, outside it. Keep them there.

Second half of the same bug: on phones the chat is a CSS-anchored bottom
sheet with no measured position, but the `placed` class used to require one,
leaving the sheet at `opacity: 0`. `isPanelPlaced(sheet, panelPos)` in
`lib/dockPrefs.js` is now the single source of truth and is unit-tested.

There are **no** UI or motion dependencies. No Framer Motion, no GSAP, no
Tailwind, no Radix. `package.json` is Next + React only. Motion is CSS
keyframes/transitions plus a handful of IntersectionObserver reveals. Keep it
that way unless a dependency buys something this cannot do.

## The one global shortcut

`Ctrl K` / `⌘ K` opens the Mission Guide and puts the caret in the message
field. `Escape` closes it (or leaves settings first, or cancels keyboard move
mode). The tour owns `Escape` while it is open.

`lib/shortcuts.js` deliberately ignores `Alt` and `Shift` combinations so the
app never swallows a browser or devtools shortcut, and ignores bare `k` so
typing in the intake field is untouched. The FAB carries
`aria-keyshortcuts="Control+K Meta+K"`.

## Motion rules

1. **One entrance per element, never looping** (except ambient aurora/halo,
   which are decorative and pause under reduced motion).
2. **Composited properties first**: `transform`, `opacity`. The two exceptions
   are one-shot and single-element: the splash title's blur and its gradient
   sweep.
3. **Stagger is capped.** Desktop: 90 ms per item. Phones: 45 ms per item,
   capped at 120 ms total. A list must never wait on its own animation.
4. **Phones never hide content to animate it.** `.reveal` starts at opacity 1
   and slides 12 px; `.rise` fades from 0.001 for at most 120 ms. The earlier
   "blank phase on mobile" came from an uncapped stagger plus a blur filter —
   both removed.
5. **Reduced motion is a first-class path**, not a fallback: global duration
   override, `opacity/transform` forced to their final state, splash skipped
   entirely, dock/tour transitions off. See the five
   `@media (prefers-reduced-motion: reduce)` blocks in `globals.css`.

## What is intentionally absent

The final submission pass (`43793d2`) deleted `components/VfxOverlay.jsx`:
missiles, tracers, a patrol tank, the event ticker and other combat motifs.
That was a responsible-design decision for a veteran-facing product, not an
accident, and it is **not** part of this motion system. Do not restore those
motifs to make the page feel busier; earn the "cinematic" feel with timing,
type and depth instead.

## Verifying

```bash
npm test        # pure logic: guardrail, voice grammar, dock prefs, shortcuts
npm run build   # production build; also catches invalid CSS/JSX
```

Manual checks worth repeating after a UI change:

- `Ctrl/⌘ K` opens the guide with the caret in the field; `Escape` returns
  focus to the floating guide.
- No horizontal scroll at 320 / 375 / 390 / 768 / 1024 / 1440 px
  (`document.documentElement.scrollWidth - window.innerWidth <= 0`).
- With reduced motion forced, the splash is skipped and every reveal is
  already in its final state.
