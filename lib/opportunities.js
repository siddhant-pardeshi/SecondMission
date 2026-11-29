// EXAMPLE PATHWAYS — seeded, sample-data lanes pointing at REAL public
// program types. Honest framing:
//   - every lane is labelled "Sample data" in the UI
//   - every lane carries an official-source link the user must verify at
//   - this app does not claim employer partnerships or current vacancies
//   - keyword-overlap matching produces SIGNALS, never fit percentages,
//     eligibility decisions, or hiring predictions

export const MATCHING_NOTE =
  "Matching uses a simple keyword-overlap heuristic. These are matching signals only — not eligibility decisions, fit percentages, or hiring predictions.";

// Official homepages only (stable, verifiable domains). The user confirms
// current eligibility/vacancies on the official site before acting.
export const OPPORTUNITIES = [
  {
    org: "DGR (Directorate General of Resettlement)",
    program: "ESM security empanelment — security supervisor placements",
    location: "India-wide (state DGR cells)",
    type: "Employment",
    tags: ["security", "safety", "supervision", "leadership", "compliance"],
    source: "Directorate General of Resettlement, Govt of India",
    url: "https://dgrindia.nic.in",
    note: "Empanelment schemes and current status change — confirm on the official DGR site.",
  },
  {
    org: "Indian Railways (via RRB notifications)",
    program: "Ex-servicemen quota — Group C technical & admin posts",
    location: "Railway recruitment zones",
    type: "Employment",
    tags: ["administration", "technical", "transport", "record", "operations"],
    source: "Ministry of Railways / Railway Recruitment Boards",
    url: "https://indianrailways.gov.in",
    note: "ESM quota posts appear in zonal RRB notifications — verify the live notification.",
  },
  {
    org: "NSDC / Skill India",
    program: "RPL certification for ex-servicemen (logistics & mechanics)",
    location: "Recognised training centres",
    type: "Certification",
    tags: ["certification", "logistics", "repair", "skilling", "maintenance"],
    source: "National Skill Development Corporation",
    url: "https://nsdcindia.org",
    note: "Recognition of Prior Learning (RPL) formats and centres vary — confirm on NSDC.",
  },
];

function wordHit(corpus, word) {
  try {
    return new RegExp("\\b" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(corpus);
  } catch {
    return corpus.includes(word);
  }
}

// Returns matching SIGNALS (not percentages): the count of overlapping
// keywords plus a qualitative strength band. Sorted strongest first.
export function matchOpportunities(result) {
  const corpus = [
    result?.civilian_title || "",
    ...(result?.competencies || []).map((c) => `${c.name} ${c.civilian_equivalent}`),
    ...(result?.role_matches || []).map((r) => r.title),
  ]
    .join(" ")
    .toLowerCase();

  return OPPORTUNITIES.map((o) => {
    const hits = o.tags.filter((tag) => wordHit(corpus, tag)).length;
    const strength = hits >= 3 ? "Strong signals" : hits >= 2 ? "Some signals" : "Worth exploring";
    return { ...o, hits, strength };
  })
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 5);
}
