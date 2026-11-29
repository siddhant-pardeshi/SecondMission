// PRIVACY GUARD — SecondMission's responsible-design core.
// Detects and redacts operationally sensitive details + common PII BEFORE any AI processing.
// PS 08 explicitly says: "Never request classified or operational details." We enforce it in product.
//
// REPORTING CONTRACT: findings are returned as CATEGORY + COUNT ONLY.
// Raw or truncated sensitive samples are NEVER included — not in UI echoes,
// redaction reports, chat messages, exports, or generated artifacts.
//
// HONEST SCOPE: this is a first-pass regex screen, not a complete classifier.
// The UI labels it as such ("first-pass screen", "review before sharing").

const SENSITIVE_PATTERNS = [
  { cat: "Operation name", re: /\bOperation\s+[A-Z][a-z]+(?:\s[A-Z][a-z]+)?\b/g },
  // lowercase / mixed-case variants — all-lowercase op word only, so the
  // capitalised pattern above never double-counts the same span
  { cat: "Operation name", re: /\boperation\s+(?!of\b|is\b|to\b|the\b|and\b|for\b|room\b|theatre\b|status\b|manual\b)[a-z]{3,}\b/g },
  { cat: "Operation name", re: /\bOperation\s+(?!of\b|is\b|to\b|the\b|and\b|for\b|room\b|theatre\b|status\b|manual\b)[a-z]{3,}\b/g },
  { cat: "Unit designation", re: /\b(?:unit|battalion|regiment|platoon|squadron|battery|company|brigade|division|corps|wing|fleet|column)\s*(?:no\.?|number)?\s*\d{1,4}[a-z]?\b/gi },
  { cat: "Deployment date", re: /\b(?:deployed|posted|stationed|inducted)\b[^.\n]{0,25}\b(?:19|20)\d{2}\b/gi },
  { cat: "Grid coordinate", re: /\b\d{1,2}\s?[°º]\s?\d{1,2}(?:\.\d+)?['′]?\s?[NSEW]\b/g },
  { cat: "Grid reference (MGRS)", re: /\b\d{1,2}\s?[C-HJ-NP-X]\s?[A-Z]{2}\s?\d{2,6}\b/g },
  { cat: "Equipment serial", re: /\b(?:serial|ser|sl)\s*(?:no\.?|number|#)?\s*[:=-]?\s*[A-Z0-9]{6,}\b/gi },
  { cat: "Movement detail", re: /\b(?:movement|patrol|convoy|route|patrolling)\s+(?:order|plan|schedule|timing|chart|detail)\b/gi },
  // PII coverage (first-pass)
  { cat: "Contact (email)", re: /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/gi },
  { cat: "Contact (phone)", re: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g },
  { cat: "Service identifier", re: /\b(?:service|army|soldier|regt(?:imental)?)\s*(?:no|number|id)\s*[:.#=-]?\s*[a-z0-9]{5,12}\b/gi },
  { cat: "Address detail", re: /\b\d{1,4}[,\s]+(?:[a-z]+\s){1,3}(?:road|street|nagar|colony|marg|lane)\b/gi },
];

function dedupeFindings(list) {
  const counts = new Map();
  for (const f of list || []) counts.set(f.cat, (counts.get(f.cat) || 0) + (f.count || 0));
  return [...counts.entries()].map(([cat, count]) => ({ cat, count }));
}

// Returns { sanitized, findings, safe }
//  - sanitized: text with sensitive spans replaced by █ blocks
//  - findings:  [{ cat, count }] — categories and counts ONLY, never samples
//  - safe:      true when nothing was redacted
export function screenText(text) {
  const findings = [];
  let sanitized = String(text || "");
  for (const { cat, re } of SENSITIVE_PATTERNS) {
    sanitized = sanitized.replace(re, (m) => {
      findings.push({ cat, count: 1 });
      return "█".repeat(Math.min(8, Math.max(3, m.length)));
    });
  }
  const merged = dedupeFindings(findings);
  return { sanitized, findings: merged, safe: merged.length === 0 };
}

// Aggregate helper for merging findings from multiple screening passes.
export function mergeFindings(lists) {
  return dedupeFindings((lists || []).flat());
}

// Deep-screen ANY incoming structure server-side: every string is capped and
// screened; nested objects/arrays are walked with depth and size limits.
// Canonical boundary defense — browser-side redaction is never trusted alone.
export function deepScreen(value, opts = {}) {
  const { maxStr = 1200, maxItems = 40, maxDepth = 4 } = opts;
  const findings = [];
  let truncated = 0;

  function walk(v, depth) {
    if (v === null || v === undefined) return v;
    if (typeof v === "string") {
      let capped = v;
      if (capped.length > maxStr) {
        capped = capped.slice(0, maxStr);
        truncated++;
      }
      const r = screenText(capped);
      findings.push(...r.findings);
      return r.sanitized;
    }
    if (typeof v === "number" || typeof v === "boolean") return v;
    if (depth >= maxDepth) {
      truncated++;
      return "[removed]";
    }
    if (Array.isArray(v)) {
      if (v.length > maxItems) truncated++;
      return v.slice(0, maxItems).map((x) => walk(x, depth + 1));
    }
    if (typeof v === "object") {
      const out = {};
      let n = 0;
      for (const [k, val] of Object.entries(v)) {
        if (++n > maxItems) {
          truncated++;
          break;
        }
        out[String(k).slice(0, 60)] = walk(val, depth + 1);
      }
      return out;
    }
    truncated++;
    return "[removed]";
  }

  return { sanitized: walk(value, 0), findings: dedupeFindings(findings), truncated };
}
