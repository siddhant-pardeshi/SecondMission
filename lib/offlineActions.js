// Offline generators for every AI action + a local chat brain.
// Used when no API key is configured (server) and when all network paths fail (client).
// Honest labeling: outputs are templates, and callers mark them "[offline mode]".

function profileOr(profile) {
  return profile && profile.civilian_title
    ? profile
    : { civilian_title: "Operations & Logistics Supervisor", civilian_summary: "Disciplined service professional with proven leadership and operations experience.", competencies: [], resume_bullets: [] };
}

function topCompetencies(profile, n = 3) {
  return (profile.competencies || []).slice(0, n).map((c) => c.name);
}

export function offlineAction(action, payload = {}, profileIn) {
  const p = profileOr(profileIn);
  const skills = topCompetencies(p);
  const skillLine = skills.length ? skills.join(", ") : "leadership, operations and safety discipline";
  const title = p.civilian_title;

  switch (action) {
    case "coverletter": {
      const company = payload.company || "your organisation";
      return `[offline template]\nDear Hiring Team at ${company},\n\nI am writing to bring ${title} capability to your team. Across my service career I owned ${skillLine} — with accountability for people, equipment and outcomes under real pressure.\n\nThree things I bring:\n• Disciplined execution: processes held to standard, every time.\n• Team leadership: trained, supervised and delivered through teams.\n• Reliability under pressure: calm decision-making when it matters.\n\nMy service experience translates directly into ${title} work, and I would welcome the chance to prove it.\n\nRespectfully,\n[Your name] — ${title}`;
    }
    case "linkedin":
      return `[offline template]\n${title} — built on discipline, delivered through teams.\n\nMy career taught me ${skillLine}. Today I translate that experience into civilian impact: dependable operations, safety-first execution, and people who finish what they start.\n\nI am targeting ${title} roles where reliability is not a nice-to-have. If your team values people who show up, own outcomes and hold the line under pressure — let's talk.`;
    case "pitch":
      return `[offline template]\n"I spent my career leading teams where 'good enough' wasn't — ${skillLine}. Now I bring the same discipline to ${title} work: I plan, I execute, and I take ownership end-to-end. What your team gets with me is simple — things get done, standards hold, and people grow. That's my second mission."`;
    case "gap": {
      const target = payload.target || "the target role";
      return `[offline template]\nSKILL GAP vs ${target}\n\nTransfers directly:\n• ${skills[0] || "Leadership"} → team supervision\n• ${skills[1] || "Operations"} → process execution\n• Safety discipline → compliance culture\n\nGaps to close:\n• Civilian certifications (start with NSDC RPL — free recognition of prior learning)\n• Sector vocabulary (learn the industry's terms for what you already do)\n• Tools exposure ( spreadsheets, scheduling tools, domain software)\n\n30-day plan:\n1. Register on NSDC/Skill India for RPL assessment\n2. Rewrite resume with the ATS keywords from this tool\n3. Apply to 10 DGR-empanelled + veteran-track openings\n4. Complete one free course in your gap area\n5. Practice interviews with this app's Mock Interview action`;
    }
    case "ats": {
      const kws = ["operations", "team leadership", "safety compliance", "inventory management", "process improvement", "reporting", "training", "logistics", "maintenance", "supervision", "incident response", "quality standards"];
      return `[offline template]\nATS HEADLINE: ${title} | ${skills[0] || "Operations"} | Team Leadership | Safety Compliance\n\nKEYWORDS: ${kws.join(", ")}\n\nThis is an indicative keyword checklist, not a score — real ATS systems vary.\nFix 1: mirror the exact job-posting keywords in your bullets.\nFix 2: convert duties into quantified achievements (numbers win ATS + human attention).`;
    }
    case "interview": {
      const target = payload.target || title;
      return `[offline template]\nMOCK INTERVIEW — ${target}\n\n1. Tell me about yourself.\n   Tests: narrative + relevance. Framework: title → years → 2 strengths → why this role.\n2. Describe a time you led under pressure.\n   Tests: leadership evidence. Framework: situation → your call → outcome → lesson.\n3. A failure you owned.\n   Tests: accountability. Framework: what happened → your correction → what changed after.\n4. Why should we hire you over others?\n   Tests: self-positioning. Framework: discipline + ${skills[0] || "operations"} + reliability, with one proof point each.\n5. Where do you see yourself in 2 years?\n   Tests: retention risk. Framework: skill growth inside THEIR ladder.`;
    }
    default:
      return "";
  }
}

// Local chat brain — keyword responses so the chatbot is never dead.
export function offlineChat(message, profileIn) {
  const q = String(message || "").toLowerCase();
  const p = profileOr(profileIn);
  const has = (...ws) => ws.some((w) => q.includes(w));

  if (has("thank", "shukriya", "धन्यवाद"))
    return "Aww — semper fi, friend. 💛 Anything else you want to deploy?";

  if (has("cover letter", "coverletter"))
    return "Tap the 📝 Cover letter action above (or tell me the company name and I'll include it). With an API key configured this is fully AI-written; without one I generate a solid template from your profile.";

  if (has("interview", "mock"))
    return "Hit 🎤 Mock interview above — I'll draft 5 likely questions with what each one really tests and an answer framework from your profile. Practice out loud; that's where the gains are.";

  if (has("privacy", "guard", "redact", "classified"))
    return "The Privacy Guard screens your text BEFORE any AI sees it. Unit numbers, operation names, deployment dates, grid refs, serials and movement details get replaced with █ blocks — and you see exactly what was redacted. Your operational history stays yours.";

  if (has("api key", "apikey", "key", "groq", "openrouter", "openai", "glm"))
    return "Gear icon ⚙ (top of this window) → paste an API key. Free tiers work great: Groq, OpenRouter free models, Z.ai GLM-flash. Paid (OpenAI etc.) works too. The key lives ONLY in your browser and goes directly to your provider — never through our server. No key at all? Offline mode still covers everything.";

  if (has("offline", "demo mode"))
    return "Offline brain online — still got you. Without a key, translations and action templates are generated locally from your profile. Add a free API key anytime for full AI quality.";

  if (has("resume", "ats", "keyword"))
    return "Run 🔍 ATS check above for an indicative keyword checklist, and your resume bullets are already recruiter-ready on the main screen. Want me to tailor them to a specific job posting? Paste the posting text here.";

  if (has("hello", "hi", "hey", "namaste", "नमस्ते"))
    return `Reporting for duty! 🫡 Your current profile reads: ${p.civilian_title}. Ask me about resumes, interviews, skill gaps — or tap a quick action below.`;

  if (has("skill", "gap", "course", "learn"))
    return "🎯 Skill gap is your friend: tap it above, name the target role, and I'll list what transfers, what's missing, and a 30-day plan (free/cheap-first — NSDC RPL, certifications, open courses).";

  return `[offline brain]\nI can help with:\n• 📝 Cover letter · 💼 LinkedIn About · 🚀 Elevator pitch\n• 🎯 Skill gap vs any target role · 🔍 ATS keyword audit\n• 🎤 Mock interview questions + answer frameworks\n• 🛡 How the Privacy Guard protects service details\nTip: configure a free API key (⚙) for fully AI-written answers — I'm running on local templates right now.`;
}
