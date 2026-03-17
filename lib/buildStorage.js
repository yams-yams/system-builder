/**
 * Persist and restore canvas state (nodes, edges, activeTier) per scenario.
 * Uses localStorage. Key: system-builder-build-{scenarioId}
 */

const KEY_PREFIX = "system-builder-build-";

export function saveBuild(scenarioId, state) {
  try {
    const key = KEY_PREFIX + scenarioId;
    const payload = {
      nodes: state.nodes,
      edges: state.edges,
      activeTier: state.activeTier,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(key, JSON.stringify(payload));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadBuild(scenarioId) {
  try {
    const key = KEY_PREFIX + scenarioId;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const payload = JSON.parse(raw);
    if (!payload.nodes || !Array.isArray(payload.edges)) return null;
    return {
      nodes: payload.nodes,
      edges: payload.edges,
      activeTier:
        typeof payload.activeTier === "number" ? payload.activeTier : 0,
    };
  } catch (e) {
    return null;
  }
}

export function hasSavedBuild(scenarioId) {
  try {
    return localStorage.getItem(KEY_PREFIX + scenarioId) != null;
  } catch (e) {
    return false;
  }
}
