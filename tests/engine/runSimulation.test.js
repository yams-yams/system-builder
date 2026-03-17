import { describe, expect, it } from "vitest";
import { runSimulation, wouldCreateCycle, getThroughput, getLatency, getCost } from "@/engine/runSimulation.js";
import { COMPONENT_DEFS } from "@/gameData/components.js";
import { getScenario, INTERNET_ID, INTERNET_NODE } from "@/gameData/scenarios.js";

describe("simulation helpers", () => {
  it("scales throughput by replicas and tier", () => {
    const throughput = getThroughput(COMPONENT_DEFS.app_server, {
      replicas: 3,
      tier: "Large (2x)"
    });

    expect(throughput).toBe(3000);
  });

  it("keeps latency flat below 70% utilization and spikes above saturation", () => {
    const underLoad = getLatency(
      COMPONENT_DEFS.app_server,
      { replicas: 1, tier: "Medium (1x)" },
      300
    );
    const overloaded = getLatency(
      COMPONENT_DEFS.app_server,
      { replicas: 1, tier: "Medium (1x)" },
      1000
    );

    expect(underLoad).toBe(20);
    expect(overloaded).toBe(280);
  });

  it("accounts for replicas, tier, and cache size in cost", () => {
    const cost = getCost(COMPONENT_DEFS.cache, {
      size: "4GB",
      replicas: 2,
      tier: "Large (2x)"
    });

    expect(cost).toBe(240);
  });

  it("detects when a new edge would introduce a cycle", () => {
    const edges = [
      { from: "a", to: "b" },
      { from: "b", to: "c" }
    ];

    expect(wouldCreateCycle(edges, "c", "a")).toBe(true);
    expect(wouldCreateCycle(edges, "a", "c")).toBe(false);
  });
});

describe("runSimulation", () => {
  const scenario = getScenario("url_shortener");

  it("returns a warning when the internet node is disconnected", () => {
    const result = runSimulation(
      [
        { ...INTERNET_NODE },
        {
          id: "app-1",
          type: "app_server",
          x: 100,
          y: 100,
          config: { replicas: 1, tier: "Medium (1x)" }
        }
      ],
      [],
      0,
      scenario
    );

    expect(result.warning).toMatch(/Connect the Internet node/);
    expect(result.totalCost).toBe(0);
    expect(result.endToEndLatency).toBe(0);
  });

  it("computes stable metrics for a healthy low-tier path", () => {
    const nodes = [
      { ...INTERNET_NODE },
      {
        id: "app-1",
        type: "app_server",
        x: 180,
        y: 100,
        config: { replicas: 1, tier: "Medium (1x)" }
      },
      {
        id: "db-1",
        type: "database",
        x: 360,
        y: 100,
        config: { replicas: 1, tier: "Medium (1x)" }
      }
    ];
    const edges = [
      { id: "e1", from: INTERNET_ID, to: "app-1" },
      { id: "e2", from: "app-1", to: "db-1" }
    ];

    const result = runSimulation(nodes, edges, 0, scenario);

    expect(result.warning).toBeUndefined();
    expect(result.totalCost).toBe(65);
    expect(result.endToEndLatency).toBe(35);
    expect(result.errorRate).toBe(0);
    expect(result.reputation).toBe(100);
    expect(result.nodeResults["app-1"]).toMatchObject({
      load: 10,
      latency: 20,
      errorRate: 0,
      status: "ok"
    });
    expect(result.nodeResults["db-1"]).toMatchObject({
      load: 10,
      latency: 15,
      errorRate: 0,
      status: "ok"
    });
  });

  it("surfaces overload with higher latency, errors, and reduced reputation", () => {
    const nodes = [
      { ...INTERNET_NODE },
      {
        id: "app-1",
        type: "app_server",
        x: 180,
        y: 100,
        config: { replicas: 1, tier: "Medium (1x)" }
      },
      {
        id: "db-1",
        type: "database",
        x: 360,
        y: 100,
        config: { replicas: 1, tier: "Medium (1x)" }
      }
    ];
    const edges = [
      { id: "e1", from: INTERNET_ID, to: "app-1" },
      { id: "e2", from: "app-1", to: "db-1" }
    ];

    const result = runSimulation(nodes, edges, 2, scenario);

    expect(result.endToEndLatency).toBeGreaterThan(400);
    expect(result.errorRate).toBe(45);
    expect(result.reputation).toBe(60);
    expect(result.nodeResults["app-1"].status).toBe("critical");
    expect(result.nodeResults["db-1"].status).toBe("critical");
  });
});
