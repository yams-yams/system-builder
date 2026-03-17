/**
 * Pure simulation engine: topology, load propagation, metrics.
 * Takes nodes, edges, tier index, and scenario; returns metrics report.
 */

import { COMPONENT_DEFS, TIER_MULTIPLIERS } from "@/gameData/components.js";
import { INTERNET_ID } from "@/gameData/scenarios.js";

export function wouldCreateCycle(edges, fromId, toId) {
  const adj = {};
  edges.forEach((e) => {
    if (!adj[e.from]) adj[e.from] = [];
    adj[e.from].push(e.to);
  });
  const visited = new Set();
  const queue = [toId];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur === fromId) return true;
    if (visited.has(cur)) continue;
    visited.add(cur);
    (adj[cur] || []).forEach((n) => queue.push(n));
  }
  return false;
}

export function getThroughput(def, config) {
  const replicas = parseInt(config.replicas, 10) || 1;
  const tierMult = TIER_MULTIPLIERS[config.tier] ?? 1;
  return def.baseThroughput * replicas * tierMult;
}

export function getLatency(def, config, load) {
  const cap = getThroughput(def, config);
  const utilization = Math.min(load / cap, 2);
  const tierMult = TIER_MULTIPLIERS[config.tier] ?? 1;
  const base = def.baseLatency / tierMult;
  if (utilization < 0.7) return base;
  if (utilization < 1.0) return base * (1 + (utilization - 0.7) * 3);
  return base * (1 + (utilization - 0.7) * 10);
}

export function getCost(def, config) {
  const replicas = parseInt(config.replicas, 10) || 1;
  const tierMult = TIER_MULTIPLIERS[config.tier] ?? 1;
  const sizeMult = { "256MB": 1, "1GB": 2, "4GB": 4 }[config.size] ?? 1;
  return def.baseCost * replicas * tierMult * sizeMult;
}

/**
 * Run the 3-pass simulation.
 * @param {Array} nodes - Canvas nodes (id, type, x, y, config)
 * @param {Array} edges - Canvas edges (id, from, to)
 * @param {number} tierIdx - Index into scenario.tiers
 * @param {Object} scenario - Scenario from gameData/scenarios (tiers, segments)
 * @returns Simulation result: nodeResults, endToEndLatency, errorRate, reputation, totalCost, warning?
 */
export function runSimulation(nodes, edges, tierIdx, scenario) {
  const tier = scenario.tiers[tierIdx];
  const rps = tier.rps;

  const componentNodes = nodes.filter((n) => n.id !== INTERNET_ID);
  const nodeMap = {};
  componentNodes.forEach((n) => (nodeMap[n.id] = n));

  const adj = {};
  componentNodes.forEach((n) => (adj[n.id] = []));
  edges.filter((e) => e.from !== INTERNET_ID).forEach((e) => {
    if (adj[e.from] !== undefined) adj[e.from].push(e.to);
  });

  const internetTargets = edges
    .filter((e) => e.from === INTERNET_ID)
    .map((e) => e.to)
    .filter((id) => nodeMap[id]);

  if (internetTargets.length === 0) {
    const results = {};
    componentNodes.forEach(
      (n) => (results[n.id] = { load: 0, latency: 0, errorRate: 0, status: "idle" })
    );
    return {
      nodeResults: results,
      endToEndLatency: 0,
      errorRate: 0,
      reputation: 0,
      totalCost: 0,
      warning: "Connect the Internet node to your system to run a simulation.",
    };
  }

  const inDegree = {};
  componentNodes.forEach((n) => (inDegree[n.id] = 0));
  edges.filter((e) => e.from !== INTERNET_ID).forEach((e) => {
    if (inDegree[e.to] !== undefined) inDegree[e.to]++;
  });

  const loadMap = {};
  componentNodes.forEach((n) => (loadMap[n.id] = 0));
  internetTargets.forEach((id) => {
    loadMap[id] += rps / internetTargets.length;
  });

  const topoOrder = [];
  const queue = componentNodes.filter((n) => inDegree[n.id] === 0).map((n) => n.id);
  const inDeg2 = { ...inDegree };
  const visited = new Set();
  while (queue.length > 0) {
    const cur = queue.shift();
    if (visited.has(cur)) continue;
    visited.add(cur);
    topoOrder.push(cur);
    (adj[cur] || []).forEach((nid) => {
      inDeg2[nid]--;
      if (inDeg2[nid] === 0) queue.push(nid);
    });
  }

  topoOrder.forEach((id) => {
    const node = nodeMap[id];
    if (!node) return;
    const def = COMPONENT_DEFS[node.type];
    if (!def) return;
    const cap = getThroughput(def, node.config);
    const incoming = loadMap[id] || 0;
    const served = Math.min(incoming, cap);
    const neighbors = adj[id] || [];
    if (neighbors.length > 0) {
      const perNeighbor = served / neighbors.length;
      neighbors.forEach((nid) => {
        loadMap[nid] = (loadMap[nid] || 0) + perNeighbor;
      });
    }
  });

  const results = {};
  componentNodes.forEach(
    (n) => (results[n.id] = { load: 0, latency: 0, errorRate: 0, status: "idle" })
  );

  topoOrder.forEach((id) => {
    const node = nodeMap[id];
    if (!node) return;
    const def = COMPONENT_DEFS[node.type];
    if (!def) return;
    const load = loadMap[id] || 0;
    const cap = getThroughput(def, node.config);
    const overflow = Math.max(0, load - cap);
    const errorRate = load > 0 ? overflow / load : 0;
    const latency = load > 0 ? getLatency(def, node.config, load) : 0;
    const status =
      load === 0
        ? "idle"
        : errorRate > 0.3
          ? "critical"
          : errorRate > 0.05
            ? "warning"
            : "ok";
    results[id] = {
      load: parseFloat(load.toFixed(5)),
      latency: parseFloat(latency.toFixed(5)),
      errorRate: parseFloat(errorRate.toFixed(5)),
      status,
    };
  });

  const activeResults = Object.values(results).filter((r) => r.load > 0);
  const totalLatency = parseFloat(
    activeResults.reduce((s, r) => s + r.latency, 0).toFixed(5)
  );
  const avgErrorRate =
    activeResults.length > 0
      ? parseFloat(
          (activeResults.reduce((s, r) => s + r.errorRate, 0) / activeResults.length).toFixed(5)
        )
      : 0;

  let reputation = 100;
  scenario.segments.forEach((seg) => {
    if (totalLatency > seg.maxLatency) {
      reputation -=
        seg.churnRate *
        seg.share *
        100 *
        Math.min(totalLatency / seg.maxLatency - 1, 1);
    }
    reputation -= avgErrorRate * seg.share * 100 * seg.churnRate;
  });
  reputation = Math.max(0, Math.round(reputation));

  const totalCost = componentNodes.reduce(
    (s, n) => s + getCost(COMPONENT_DEFS[n.type], n.config),
    0
  );

  return {
    nodeResults: results,
    endToEndLatency: totalLatency,
    errorRate: parseFloat((avgErrorRate * 100).toFixed(5)),
    reputation,
    totalCost: Math.round(totalCost),
  };
}
