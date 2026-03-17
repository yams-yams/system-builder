/**
 * Scenario/level definitions: budget, tiers, segments, copy.
 * INTERNET_ID and initial Internet node for the canvas.
 */

export const INTERNET_ID = "__internet__";

export const SCENARIOS = {
  url_shortener: {
    id: "url_shortener",
    name: "URL Shortener",
    description:
      "Build a system that shortens URLs and redirects users. Simple reads vastly outnumber writes.",
    budget: 120,
    /** Reputation must be >= this to pass a tier. */
    reputationThreshold: 70,
    /** Cost under this fraction of budget (e.g. 0.5) gives efficiency bonus. */
    efficiencyBonusThreshold: 0.5,
    tiers: [
      { label: "Tier 1", users: 100, rps: 10, label2: "100 users · 10 RPS" },
      { label: "Tier 2", users: 1000, rps: 100, label2: "1K users · 100 RPS" },
      { label: "Tier 3", users: 10000, rps: 1000, label2: "10K users · 1,000 RPS" },
    ],
    segments: [
      { name: "Power Users", share: 0.2, maxLatency: 150, churnRate: 0.9 },
      { name: "Casual Users", share: 0.8, maxLatency: 800, churnRate: 0.4 },
    ],
    hint:
      "Reads vastly outnumber writes — a cache in front of your DB will be key at higher tiers.",
  },
};

export function getScenario(id) {
  return SCENARIOS[id] || SCENARIOS.url_shortener;
}

/** Initial Internet node for the canvas (fixed entry point). */
export const INTERNET_NODE = {
  id: INTERNET_ID,
  type: "__internet__",
  x: 40,
  y: 180,
  config: {},
};
