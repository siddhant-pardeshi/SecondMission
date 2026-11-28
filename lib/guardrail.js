// PRIVACY GUARD — SecondMission's responsible-design core.
// Detects and redacts operationally sensitive military details BEFORE any AI processing.
// PS 08 explicitly says: "Never request classified or operational details." We enforce it in product.

const SENSITIVE_PATTERNS = [
  { cat: "Operation name", re: /\bOperation\s+[A-Z][a-z]+(?:\s[A-Z][a-z]+)?\b/g },
  { cat: "Unit designation", re: /\b(?:unit|battalion|regiment|platoon|squadron|battery|company|brigade|division|corps|wing|fleet|column)\s*(?:no\.?|number)?\s*\d{1,4}[a-z]?\b/gi },
  { cat: "Deployment date", re: /\b(?:deployed|posted|stationed|inducted)\b[^.\n]{0,25}\b(?:19|20)\d{2}\b/gi },
  { cat: "Grid coordinate", re: /\b\d{1,2}\s?[°º]\s?\d{1,2}(?:\.\d+)?['′]?\s?[NSEW]\b/g },
  { cat: "Grid reference (MGRS)", re: /\b\d{1,2}\s?[C-HJ-NP-X]\s?[A-Z]{2}\s?\d{2,6}\b/g },
  { cat: "Equipment serial", re: /\b(?:serial|ser|sl)\s*(?:no\.?|number|#)?\s*[:=-]?\s*[A-Z0-9]{6,}\b/gi },
  { cat: "Movement detail", re: /\b(?:movement|patrol|convoy|route|patrolling)\s+(?:order|plan|schedule|timing|chart|detail)\b/gi },
];

function dedupe(findings) {
  const seen = new Set();
  return findings.filter((f) => {
    const key = f.cat + "|" + f.sample;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Returns { sanitized, findings, safe } — sanitized text replaces sensitive spans with blocks.
export function screenText(text) {
  const findings = [];
  let sanitized = String(text || "");
  for (const { cat, re } of SENSITIVE_PATTERNS) {
    sanitized = sanitized.replace(re, (m) => {
      findings.push({ cat, sample: m.length > 22 ? m.slice(0, 22) + "…" : m });
      return "█".repeat(Math.min(8, Math.max(3, m.length)));
    });
  }
  return { sanitized, findings: dedupe(findings), safe: findings.length === 0 };
}
