// Shared prompt builders — used by the server API routes AND the browser (BYOK) path.
// Pure functions only: safe to import anywhere.

export function formatProfile(r) {
  if (!r || !r.civilian_title) return "No translated profile yet.";
  return [
    `Civilian title: ${r.civilian_title}`,
    `Summary: ${r.civilian_summary}`,
    `Competencies: ${(r.competencies || [])
      .map((c) => `${c.name} (${c.category}, L${c.level}/5)`)
      .join("; ")}`,
    `Resume bullets: ${(r.resume_bullets || []).join(" | ")}`,
    `Role matches: ${(r.role_matches || []).map((m) => `${m.title} (${m.fit}%)`).join("; ")}`,
  ].join("\n");
}

export function buildTranslatePrompt(sanitized, language) {
  const langName = { en: "English", hi: "Hindi (Devanagari script)", mr: "Marathi (Devanagari script)" }[language] || "English";
  const system = `You are SecondMission's skills-translation engine for military veterans. Convert a veteran's service description into civilian career language.
ABSOLUTE RULE: never repeat unit numbers, operation names, deployment dates/locations, or movement details — even if present in the sanitized input, do not echo them.
Output language: ${langName}. Keep job titles in English (recruiter convention).
Return STRICT JSON only, no commentary:
{"civilian_title":"...","civilian_summary":"2-3 sentences","verdict":"one encouraging line for the veteran, in ${langName}","competencies":[{"name":"...","civilian_equivalent":"...","category":"Leadership|Operations|Technical|Safety|Communication|Administration","level":4,"evidence":"short proof from the record"}],"resume_bullets":["..."],"role_matches":[{"title":"...","fit":85,"why":"..."}]}
competencies: 5-7 items, level 1-5. resume_bullets: 3-5 achievement bullets. role_matches: 3-4 civilian roles, fit 50-98.`;
  const user = `Service description (sanitized):\n"""${sanitized}"""`;
  return { system, user };
}

const CHAT_SYSTEM = `You are "Mission Control", the AI career coach inside SecondMission — a tool that translates military veterans' service experience into civilian careers.
You give practical transition support — never therapy, professional employment advice, or job guarantees.
Ground praise in visible evidence from the profile, not generic admiration. Ask one useful question at a time; keep agency with the user; offer editable next steps.
If the user mentions anything operationally sensitive, briefly note that the Privacy Guard hid such details and continue constructively — never create alarm.
You help with: understanding the translated profile, resume improvement, interview prep, skill gaps, civilian job search strategy (India-focused: DGR, RRB ESM quotas, NSDC, veteran hiring programs).
Answer in the user's language (English, Hindi or Marathi). Keep answers under 220 words unless asked for more.`;

const TONE_RULES = {
  professional: "Tone: calm, concise, civilian-focused. Avoid military metaphors and rank language.",
  warm: "Tone: warm, encouraging and practical. Acknowledge effort concretely, without exaggeration.",
  mission: "Tone: mission-inspired. Light military framing is welcome — the user chose it.",
};

export function buildChatPrompt({ message, history = [], profile, prefs }) {
  let system = CHAT_SYSTEM;
  if (prefs && (prefs.name || prefs.tone || prefs.goal)) {
    const tone = TONE_RULES[prefs.tone] || TONE_RULES.professional;
    const nameRule = prefs.name
      ? `The user prefers to be addressed as "${prefs.name}".`
      : "Do not use generic nicknames like 'soldier' — address the user neutrally.";
    const goal = prefs.goal ? ` Their stated goal right now: ${prefs.goal}.` : "";
    system += `\n\nPERSONALISATION (user-provided, local-only, disclosed in UI): ${nameRule} ${tone}.${goal}`;
  }
  system += `\n\nCurrent user profile context:\n${formatProfile(profile)}`;
  const hist = history
    .slice(-8)
    .map((m) => `${m.role === "user" ? "User" : "Mission Control"}: ${m.text}`)
    .join("\n");
  const user = hist ? `${hist}\nUser: ${message}` : `User: ${message}`;
  return { system, user };
}

const ACTIONS = {
  coverletter: {
    label: "Cover letter",
    system: `You are an expert Indian-market career writer. Write a compelling 180-220 word cover letter from the veteran's translated profile for the given company/role (generic if not provided). Confident, specific, zero clichés. Plain text, no markdown headers.`,
  },
  linkedin: {
    label: "LinkedIn About",
    system: `You are a LinkedIn profile expert. Write a first-person "About" section (150-200 words) from the veteran's translated profile: hook line, 3 proof points, forward-looking close. Include a soft CTA. Plain text.`,
  },
  pitch: {
    label: "Elevator pitch",
    system: `Write a 30-second spoken elevator pitch (80-110 words) from the veteran's translated profile. Natural spoken rhythm, one memorable metaphor, end on the value they bring.`,
  },
  gap: {
    label: "Skill gap analysis",
    system: `You are a career transition strategist. Compare the veteran's translated profile to the TARGET ROLE and output:
1) What transfers directly (3-4 bullets)
2) Gaps to close (3-4 bullets, each with the fastest way to close it — free/cheap first: NSDC, certifications, open courses)
3) A 30-day action plan (numbered)
Plain text, concise lines.`,
    needsTarget: true,
  },
  ats: {
    label: "ATS keyword audit",
    system: `You are an ATS (applicant tracking system) optimization expert. From the veteran's translated profile, output:
1) ATS-optimized professional headline
2) 12-15 keywords ATS systems scan for in this field, grouped by theme
3) The profile's current ATS score out of 100 with 2 specific fixes
Plain text.`,
  },
  interview: {
    label: "Mock interview",
    system: `You are a veteran-friendly interview coach. From the profile and target role, give 5 likely interview questions (mix behavioral + role-specific). For EACH: the question, what the interviewer is really testing (1 line), and a bullet framework for a strong answer using the profile's real experience. Plain text, numbered.`,
  },
};

export function buildActionPrompt(action, payload = {}, profile) {
  const a = ACTIONS[action] || ACTIONS.chat;
  let system = `${a.system}\n\nVeteran's translated profile:\n${formatProfile(profile)}`;
  const parts = [];
  if (payload.target) parts.push(`Target role: ${payload.target}`);
  if (payload.company) parts.push(`Company: ${payload.company}`);
  if (payload.message) parts.push(`Request: ${payload.message}`);
  if (!parts.length) parts.push("Generate the deliverable from the profile.");
  return { system, user: parts.join("\n"), label: a.label, needsTarget: !!a.needsTarget };
}

export function listActions() {
  return Object.entries(ACTIONS).map(([id, a]) => ({ id, label: a.label, needsTarget: !!a.needsTarget }));
}
