/**
 * Component definitions: base cost, latency, throughput, config schema.
 * Tier multipliers and default configs are derived here.
 */

export const TIER_MULTIPLIERS = {
  "Small (0.5x)": 0.5,
  "Medium (1x)": 1,
  "Large (2x)": 2,
};

export const COMPONENT_DEFS = {
  load_balancer: {
    label: "Load Balancer",
    icon: "⇄",
    category: "networking",
    color: "#6EE7B7",
    textColor: "#064E3B",
    baseCost: 18,
    baseLatency: 2,
    baseThroughput: 5000,
    description: "Distributes incoming traffic across multiple servers.",
    configs: [
      {
        key: "algorithm",
        label: "Algorithm",
        type: "select",
        options: ["Round Robin", "Least Connections", "IP Hash"],
        default: "Round Robin",
      },
    ],
  },
  app_server: {
    label: "App Server",
    icon: "⬡",
    category: "compute",
    color: "#93C5FD",
    textColor: "#1E3A5F",
    baseCost: 40,
    baseLatency: 20,
    baseThroughput: 500,
    description: "Processes business logic and handles requests.",
    configs: [
      { key: "replicas", label: "Replicas", type: "number", min: 1, max: 8, default: 1 },
      {
        key: "tier",
        label: "Tier",
        type: "select",
        options: ["Small (0.5x)", "Medium (1x)", "Large (2x)"],
        default: "Medium (1x)",
      },
    ],
  },
  cache: {
    label: "Cache",
    icon: "◈",
    category: "data",
    color: "#FCD34D",
    textColor: "#78350F",
    baseCost: 15,
    baseLatency: 1,
    baseThroughput: 10000,
    description: "In-memory store for fast repeated reads (e.g. Redis).",
    configs: [
      {
        key: "size",
        label: "Memory",
        type: "select",
        options: ["256MB", "1GB", "4GB"],
        default: "256MB",
      },
      { key: "ttl", label: "TTL (sec)", type: "number", min: 10, max: 3600, default: 300 },
    ],
  },
  database: {
    label: "Database",
    icon: "◫",
    category: "data",
    color: "#F9A8D4",
    textColor: "#831843",
    baseCost: 25,
    baseLatency: 15,
    baseThroughput: 300,
    description: "Persistent relational storage (e.g. Postgres).",
    configs: [
      { key: "replicas", label: "Read Replicas", type: "number", min: 1, max: 4, default: 1 },
      {
        key: "tier",
        label: "Tier",
        type: "select",
        options: ["Small (0.5x)", "Medium (1x)", "Large (2x)"],
        default: "Medium (1x)",
      },
    ],
  },
  cdn: {
    label: "CDN",
    icon: "⊕",
    category: "networking",
    color: "#C4B5FD",
    textColor: "#3B0764",
    baseCost: 8,
    baseLatency: 5,
    baseThroughput: 50000,
    description: "Serves static assets from edge locations globally.",
    configs: [
      { key: "cacheRatio", label: "Cache Hit %", type: "number", min: 10, max: 95, default: 70 },
    ],
  },
};

/** Default config object per component type (for new nodes). */
export function getDefaultConfigs() {
  const out = {};
  Object.entries(COMPONENT_DEFS).forEach(([type, def]) => {
    out[type] = {};
    def.configs.forEach((c) => (out[type][c.key] = c.default));
  });
  return out;
}
