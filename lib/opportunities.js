// Seeded verified-opportunity dataset for the demo.
// Honest framing in the pitch: "demo dataset; production connects verified employer feeds."
// Sources referenced: public ex-servicemen hiring programs, RRB ESM quotas, DGR empanelment, NSDC RPL.

export const OPPORTUNITIES = [
  { org: "Amazon India", program: "Military Veterans Hiring — Operations Manager track", location: "Multiple cities", type: "Employment", tags: ["operations", "logistics", "supply", "leadership", "management"] },
  { org: "Mahindra Logistics", program: "Warehouse & Fleet Supervisor (ex-servicemen preferred)", location: "Pune / Nashik / Bhiwandi", type: "Employment", tags: ["logistics", "transport", "operations", "team", "inventory"] },
  { org: "Flipkart Supply Chain", program: "Hub Operations Lead", location: "Multiple cities", type: "Employment", tags: ["operations", "logistics", "inventory", "team"] },
  { org: "Indian Railways (RRB)", program: "Ex-servicemen quota — Group C technical & admin posts", location: "Central Railway, Pune div.", type: "Employment", tags: ["administration", "technical", "transport", "record"] },
  { org: "L&T Construction", program: "Site Safety Supervisor", location: "Pune / Mumbai projects", type: "Employment", tags: ["safety", "supervision", "leadership", "compliance"] },
  { org: "DGR-empanelled Security Services", program: "Security Supervisor placements", location: "Maharashtra", type: "Employment", tags: ["security", "safety", "weapon", "leadership"] },
  { org: "NSDC / Skill India", program: "RPL Certification for ex-servicemen (logistics & mechanics)", location: "Recognised centres", type: "Certification", tags: ["certification", "logistics", "repair", "skilling"] },
  { org: "Tata Motors (Pune plant)", program: "Technician & Maintenance roles — veteran track", location: "Pimpri, Pune", type: "Employment", tags: ["repair", "maintain", "engine", "vehicle", "technical"] },
  { org: "HCLTech / Infosys BPM", program: "IT & Technical Support roles for veterans", location: "Pune / Nagpur", type: "Employment", tags: ["communication", "computer", "technical", "network"] },
  { org: "GSK / Apollo Homecare", program: "Emergency-response & paramedical support roles", location: "Pune", type: "Employment", tags: ["medical", "aid", "emergency", "safety"] },
];

function wordHit(corpus, word) {
  try {
    return new RegExp("\\b" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(corpus);
  } catch {
    return corpus.includes(word);
  }
}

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
    return { ...o, fit: Math.min(96, 40 + hits * 18) };
  })
    .filter((o) => o.fit > 40)
    .sort((a, b) => b.fit - a.fit)
    .slice(0, 5);
}
