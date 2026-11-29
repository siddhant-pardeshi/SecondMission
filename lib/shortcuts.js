/* Keyboard shortcuts — pure predicates so the grammar is testable without a
   DOM. One shortcut today: ⌘K / Ctrl+K opens the Mission Guide.

   Deliberate exclusions:
   - Alt and Shift combos are left to the browser (Ctrl+Shift+K is devtools
     in Firefox, for example). We never swallow a shortcut we do not own.
   - Plain "k" is ignored, so typing in the intake field is untouched. */

export const CHAT_SHORTCUT_KEY = "k";

export function isChatShortcut(event) {
  if (!event) return false;
  if (String(event.key || "").toLowerCase() !== CHAT_SHORTCUT_KEY) return false;
  if (!event.metaKey && !event.ctrlKey) return false;
  if (event.altKey || event.shiftKey) return false;
  return true;
}
