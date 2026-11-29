// Local-only coaching preferences. Never persisted outside the user's browser;
// clearly disclosed to the user before any AI request includes them.
const KEY = "sm_prefs";

export function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || { name: "", tone: "professional", goal: "" };
  } catch {
    return { name: "", tone: "professional", goal: "" };
  }
}

export function savePrefs(p) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
    window.dispatchEvent(new Event("sm-prefs-changed"));
  } catch {}
}

export function clearPrefs() {
  try {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event("sm-prefs-changed"));
  } catch {}
}
