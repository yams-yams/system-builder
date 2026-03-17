/**
 * Predefined builds for balance testing (dev/tuning).
 * Used by the dev panel to quickly load "naive", "intended", and "brute-force" architectures.
 */

import { INTERNET_ID, INTERNET_NODE } from "@/gameData/scenarios.js";
import { getDefaultConfigs } from "@/gameData/components.js";

const D = getDefaultConfigs();

function node(id, type, x, y, config = {}) {
  const base = D[type] ? { ...D[type] } : {};
  return { id, type, x, y, config: { ...base, ...config } };
}

function edge(from, to) {
  return { id: `e_${from}_${to}`, from, to };
}

/** Naive: Internet -> App -> DB. No cache; will fail at higher tiers. */
export const CANONICAL_NAIVE = {
  nodes: [
    { ...INTERNET_NODE, x: 40, y: 180 },
    node("n_app_1", "app_server", 220, 120, { replicas: 1, tier: "Medium (1x)" }),
    node("n_db_1", "database", 400, 180, { replicas: 1, tier: "Medium (1x)" }),
  ],
  edges: [
    edge(INTERNET_ID, "n_app_1"),
    edge("n_app_1", "n_db_1"),
  ],
};

/** Intended: Internet -> App -> Cache -> DB. Cache absorbs read load. */
export const CANONICAL_INTENDED = {
  nodes: [
    { ...INTERNET_NODE, x: 40, y: 200 },
    node("n_app_1", "app_server", 200, 100, { replicas: 1, tier: "Medium (1x)" }),
    node("n_cache_1", "cache", 380, 120, { size: "1GB", ttl: 300 }),
    node("n_db_1", "database", 560, 200, { replicas: 1, tier: "Medium (1x)" }),
  ],
  edges: [
    edge(INTERNET_ID, "n_app_1"),
    edge("n_app_1", "n_cache_1"),
    edge("n_cache_1", "n_db_1"),
  ],
};

/** Brute-force: more app replicas + bigger DB, no cache. Often over budget. */
export const CANONICAL_BRUTE = {
  nodes: [
    { ...INTERNET_NODE, x: 40, y: 180 },
    node("n_app_1", "app_server", 220, 100, { replicas: 4, tier: "Medium (1x)" }),
    node("n_db_1", "database", 420, 180, { replicas: 2, tier: "Large (2x)" }),
  ],
  edges: [
    edge(INTERNET_ID, "n_app_1"),
    edge("n_app_1", "n_db_1"),
  ],
};

export const CANONICAL_BUILDS = {
  naive: CANONICAL_NAIVE,
  intended: CANONICAL_INTENDED,
  brute: CANONICAL_BRUTE,
};
