// DEMO MODE — the app's insurance policy. No API key, provider outage, bad venue Wi-Fi?
// A deterministic dictionary translator still produces a full, structured profile.
// The live demo NEVER dies. (This IS the honest answer to "what if the API goes down?")

const DICT = [
  { kw: ["manage", "supervis", "command", "led", "lead", "team", "टीम", "नेतृत्व"], name: "Leadership & Team Management", cat: "Leadership", base: 4, civilian: "Team supervision and workforce coordination" },
  { kw: ["logistic", "supply", "transport", "convoy", "store", "inventory", "warehouse", "depot", "गोदाम", "आपूर्ति", "परिवहन"], name: "Supply Chain & Logistics", cat: "Operations", base: 4, civilian: "Inventory, warehousing and fleet operations" },
  { kw: ["radio", "signal", "network", "radar", "communication", "computer", "संचार", "रेडियो"], name: "Communications & IT Systems", cat: "Communication", base: 3, civilian: "Radio, networking and IT support" },
  { kw: ["repair", "maintain", "engine", "vehicle", "electr", "mechanic", "मरम्मत", "रखरखाव"], name: "Equipment Maintenance & Repair", cat: "Technical", base: 4, civilian: "Preventive maintenance and troubleshooting" },
  { kw: ["safe", "drill", "security", "guard", "emergency", "fire", "सुरक्षा", "आपातकाल"], name: "Safety & Emergency Response", cat: "Safety", base: 4, civilian: "Safety compliance and emergency handling" },
  { kw: ["weapon", "armour", "firing", "शस्त्र"], name: "Security Operations", cat: "Safety", base: 3, civilian: "Asset protection and access control" },
  { kw: ["record", "report", "admin", "document", "roster", "रिकॉर्ड", "रिपोर्ट"], name: "Administration & Documentation", cat: "Administration", base: 3, civilian: "Records, reporting and documentation" },
  { kw: ["medical", "aid", "nurs", "casualty", "चिकित्सा", "इलाज"], name: "Medical & Paramedical Support", cat: "Safety", base: 3, civilian: "First-response care and health support" },
  { kw: ["map", "navigat", "survey", "नक्शा"], name: "Navigation & Field Operations", cat: "Operations", base: 3, civilian: "Field coordination and route planning" },
  { kw: ["train", "instruct", "प्रशिक्ष"], name: "Training & Instruction", cat: "Leadership", base: 3, civilian: "Onboarding and skills coaching" },
];

const RANKS = [
  [/subedar|सूबेदार/i, "Subedar (Senior NCO)"],
  [/havildar|हवलदार/i, "Havildar (Sergeant)"],
  [/naik|नायक/i, "Naik (Corporal)"],
  [/sepoy|सिपाही/i, "Sepoy (Soldier)"],
  [/petty officer|पेटी ऑफिसर/i, "Petty Officer"],
  [/sergeant/i, "Sergeant"],
  [/corporal/i, "Corporal"],
  [/major|मेजर/i, "Major"],
  [/captain|कैप्टन/i, "Captain"],
  [/officer|अधिकारी/i, "Commissioned Officer"],
];

const TITLES = {
  Operations: "Operations & Logistics Supervisor",
  Technical: "Technical Maintenance Lead",
  Safety: "Safety & Security Officer",
  Leadership: "Team Supervisor / Operations Lead",
  Administration: "Administrative Coordinator",
  Communication: "Technical Support & Communications Associate",
};

const ROLE_BANK = {
  Operations: [
    { title: "Operations Supervisor / Fleet Coordinator", fit: 88, why: "Direct civilian equivalent of logistics, convoy and depot command experience" },
    { title: "Warehouse / Hub Operations Lead", fit: 84, why: "Inventory custody and dispatch discipline maps 1:1" },
    { title: "Transport & Distribution Coordinator", fit: 80, why: "Route planning and fleet supervision experience" },
  ],
  Technical: [
    { title: "Maintenance Technician Lead", fit: 85, why: "Preventive-maintenance regimes and fault diagnosis under time pressure" },
    { title: "Workshop / Plant Supervisor", fit: 79, why: "Equipment readiness accountability and team oversight" },
    { title: "Field Service Engineer (support roles)", fit: 74, why: "Hands-on equipment repair background" },
  ],
  Safety: [
    { title: "Safety & Compliance Officer", fit: 86, why: "Safety drills, incident response and compliance discipline" },
    { title: "Security Operations Lead", fit: 82, why: "Guarding, access control and asset protection experience" },
    { title: "Emergency Response Coordinator", fit: 76, why: "Trained first-response and evacuation experience" },
  ],
  Leadership: [
    { title: "Team Supervisor / Frontline Manager", fit: 83, why: "Proven people leadership under demanding conditions" },
    { title: "Training & Development Executive", fit: 75, why: "Formal instruction and onboarding experience" },
  ],
  Administration: [
    { title: "Administrative Executive", fit: 77, why: "Records, reporting and process documentation experience" },
  ],
  Communication: [
    { title: "IT / Communications Support Associate", fit: 74, why: "Radio, network and equipment-support background" },
  ],
};

const SUMMARY = {
  en: (rank, years, top3, title) =>
    `${rank} with ${years} years of disciplined service. Specialised in ${top3}. That experience translates directly to ${title} roles — dependable, process-driven and team-first.`,
  hi: (rank, years, top3, title) =>
    `${rank} — ${years} वर्षों की अनुशासित सेवा। विशेषज्ञता: ${top3}। यही अनुभव ${title} जैसी नागरिक भूमिकाओं में सीधे उपयोगी है — भरोसेमंद, प्रक्रिया-केंद्रित और टीम-प्रथम।`,
  mr: (rank, years, top3, title) =>
    `${rank} — ${years} वर्षांची शिस्तबद्ध सेवा. विशेष कौशल्य: ${top3}. हाच अनुभव ${title} सारख्या नागरी भूमिकांमध्ये प्रत्यक्ष उपयुक्त — विश्वासार्ह, प्रक्रियाआधारित आणि टीमप्रथम.`,
};

const VERDICTS = {
  en: "Your service experience maps strongly to civilian roles — employers value exactly this discipline.",
  hi: "आपका सेवा अनुभव नागरिक भूमिकाओं से मजबूती से मेल खाता है — नियोक्ताओं को यही अनुशासन चाहिए।",
  mr: "तुमचा सेवा अनुभव नागरी भूमिकांशी मजबूतपणे जुळतो — नियोक्त्यांना हेच शिस्त हवी असते.",
};

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const r1 = (n) => Math.round(n * 10) / 10;

export function localTranslate(text, lang = "en") {
  const t = String(text || "");
  const lower = t.toLowerCase();
  const yearsMatch = t.match(/(\d{1,2})\s*(?:years|yrs|year|saal|साल|वर्ष)/i);
  const years = yearsMatch ? clamp(parseInt(yearsMatch[1], 10), 1, 35) : 5;
  const rankEntry = RANKS.find(([re]) => re.test(t));
  const rank = rankEntry ? rankEntry[1] : lang === "en" ? "Service member" : lang === "hi" ? "सेवा सदस्य" : "सैन्य सेवक";

  const matched = DICT.filter((d) => d.kw.some((k) => lower.includes(k)));
  const competencies = (matched.length ? matched : DICT.slice(0, 3)).slice(0, 6).map((d) => ({
    name: d.name,
    civilian_equivalent: d.civilian,
    category: d.cat,
    level: clamp(d.base + (years >= 10 ? 1 : 0), 1, 5),
    evidence: lang === "en" ? "Demonstrated across the service record" : lang === "hi" ? "सेवा विवरण में प्रमाणित" : "सेवा विवरात प्रमाणित",
  }));

  const cats = [...new Set(competencies.map((c) => c.category))];
  const order = ["Operations", "Technical", "Safety", "Leadership", "Administration", "Communication"];
  const topCat = order.find((c) => cats.includes(c)) || "Operations";
  const title = TITLES[topCat];
  const top3 = competencies.slice(0, 3).map((c) => c.name).join(", ");

  const roleMatches = [];
  for (const c of order) {
    if (cats.includes(c) && ROLE_BANK[c]) roleMatches.push(...ROLE_BANK[c]);
    if (roleMatches.length >= 4) break;
  }

  const bullets = [
    lang === "en" ? `Led daily operations and team coordination across ${years} years of service` : lang === "hi" ? `${years} वर्षों की सेवा में दैनिक संचालन और टीम समन्वय का नेतृत्व किया` : `${years} वर्षांच्या सेवेत रोजचे संचालन व टीम समन्वय सांभाळला`,
    lang === "en" ? `Maintained operational readiness, safety and reporting discipline with zero-compromise standards` : lang === "hi" ? `शून्य-समझौता मानकों के साथ तैयारी, सुरक्षा और रिपोर्टिंग अनुशासन बनाए रखा` : `शून्य-तडजोड मानकांसह तयारी, सुरक्षा व अहवाल शिस्त राखली`,
    lang === "en" ? `Trained and mentored junior personnel, sustaining high performance under pressure` : lang === "hi" ? `जूनियर कर्मियों को प्रशिक्षित किया, दबाव में उच्च प्रदर्शन बनाए रखा` : `जुनियर कर्मचाऱ्यांना प्रशिक्षित केले, दबावात उत्तम कामगिरी टिकवली`,
    lang === "en"
      ? `Managed ${competencies[0].name.toLowerCase()} responsibilities end-to-end`
      : lang === "hi"
      ? `${competencies[0].name} की जिम्मेदारियाँ पूरी तरह संभालीं`
      : `${competencies[0].name} च्या जबाबदाऱ्या संपूर्णपणे सांभाळल्या`,
  ];

  return {
    mode: "demo",
    civilian_title: title,
    civilian_summary: SUMMARY[lang](rank, years, top3, title),
    verdict: VERDICTS[lang],
    competencies,
    resume_bullets: bullets.slice(0, 4),
    role_matches: roleMatches.slice(0, 4),
    language: lang,
  };
}

export const RADAR_CATS = ["Leadership", "Operations", "Technical", "Safety", "Communication", "Administration"];
