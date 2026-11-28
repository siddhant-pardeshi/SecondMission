// PRIVACY GUARD — SecondMission's responsible-design core.
// Detects and redacts operationally sensitive military details BEFORE any AI processing.
// PS 08 explicitly says: "Never request classified or operational details." We enforce it in product.
//
// REPORTING CONTRACT: findings are returned as CATEGORY + COUNT ONLY.
// Raw or truncated sensitive samples are NEVER included — not in UI echoes,
// redaction reports, chat messages, exports, or generated artifacts.

const SENSITIVE_PATTERNS = [
  { cat: "Operation name", re: /\bOperation\s+[A-Z][a-z]+(?:\s[A-Z][a-z]+)?\b/g },
  { cat: "Unit designation", re: /\b(?:unit|battalion|regiment|platoon|squadron|battery|company|brigade|division|corps|wing|fleet|column)\s*(?:no\.?|number)?\s*\d{1,4}[a-z]?\b/gi },
  { cat: "Deployment date", re: /\b(?:deployed|posted|stationed|inducted)\b[^.\n]{0,25}\b(?:19|20)\d{2}\b/gi },
  { cat: "Grid coordinate", re: /\b\d{1,2}\s?[°º]\s?\d{1,2}(?:\.\d+)?['′]?\s?[NSEW]\b/g },
  { cat: "Grid reference (MGRS)", re: /\b\d{1,2}\s?[C-HJ-NP-X]\s?[A-Z]{2}\s?\d{2,6}\b/g },
  { cat: "Equipment serial", re: /\b(?:serial|ser|sl)\s*(?:no\.?|number|#)?\s*[:=-]?\s*[A-Z0-9]{6,}\b/gi },
  { cat: "Movement detail", re: /\b(?:movement|patrol|convoy|route|patrolling)\s+(?:order|plan|schedule|timing|chart|detail)\b/gi },
];

// Returns { sanitized, findings, safe }
//  - sanitized: text with sensitive spans replaced by █ blocks
//  - findings:  [{ cat, count }] — categories and counts ONLY, never samples
//  - safe:      true when nothing was redacted
export function screenText(text) {
  const counts = new Map();
  let sanitized = String(text || "");
  for (const { cat, re } of SENSITIVE_PATTERNS) {
    sanitized = sanitized.replace(re, (m) => {
      counts.set(cat, (counts.get(cat) || 0) + 1);
      return "█".repeat(Math.min(8, Math.max(3, m.length)));
    });
  }
  const findings = [...counts.entries()].map(([cat, count]) => ({ cat, count }));
  return { sanitized, findings, safe: findings.length === 0 };
}

// Aggregate helper for merging findings from multiple screening passes.
export function mergeFindings(lists) {
  const counts = new Map();
  for (const list of lists || []) {
    for (const f of list || []) counts.set(f.cat, (counts.get(f.cat) || 0) + (f.count || 0));
  }
  return [...counts.entries()].map(([cat, count]) => ({ cat, count }));
}
