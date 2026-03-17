"use client";
import { useState, useCallback, useRef } from "react";
import { COMPONENT_DEFS, getDefaultConfigs } from "@/gameData/components.js";
import { getScenario, INTERNET_ID, INTERNET_NODE } from "@/gameData/scenarios.js";
import {
  runSimulation,
  wouldCreateCycle,
  getThroughput,
  getCost,
} from "@/engine/runSimulation.js";
import { uid, resetIdCounter } from "@/lib/ids.js";
import { saveBuild, loadBuild, hasSavedBuild } from "@/lib/buildStorage.js";
import { CANONICAL_BUILDS } from "@/gameData/canonicalBuilds.js";

const isDev =
  typeof process !== "undefined" && process.env.NODE_ENV === "development";

const DEFAULT_CONFIGS = getDefaultConfigs();

// ─── STYLES ──────────────────────────────────────────────────────────────────
const S = {
  root: {
    fontFamily: "'IBM Plex Mono','Courier New',monospace",
    background: "#0d0d1a",
    color: "#e2e8f0",
    height: "100vh",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    userSelect: "none",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "0 20px",
    height: 50,
    borderBottom: "1px solid #1e1e2e",
    background: "#0a0a18",
    flexShrink: 0,
  },
  headerLeft: { display: "flex", alignItems: "center", gap: 14 },
  headerRight: { display: "flex", alignItems: "center" },
  logo: { fontSize: 12, fontWeight: 700, letterSpacing: "0.15em", color: "#60a5fa" },
  scenarioBadge: {
    fontSize: 10,
    background: "#1e2a3a",
    color: "#93c5fd",
    padding: "3px 10px",
    borderRadius: 4,
    border: "1px solid #2a3a5a",
  },
  budgetPill: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    padding: "4px 12px",
    borderRadius: 6,
    border: "1px solid",
    gap: 1,
  },
  body: { display: "flex", flex: 1, overflow: "hidden" },
  sidebar: {
    width: 195,
    background: "#0a0a18",
    borderRight: "1px solid #1e1e2e",
    display: "flex",
    flexDirection: "column",
    overflow: "auto",
    flexShrink: 0,
  },
  sidebarSection: { padding: "13px 11px", borderBottom: "1px solid #1a1a2e" },
  label: {
    fontSize: 9,
    letterSpacing: "0.2em",
    color: "#4b5563",
    marginBottom: 8,
    fontWeight: 700,
  },
  paletteItem: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "7px 9px",
    marginBottom: 4,
    borderRadius: 6,
    border: "1px solid",
    cursor: "grab",
    background: "#111124",
  },
  paletteIcon: {
    width: 26,
    height: 26,
    borderRadius: 5,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 13,
    flexShrink: 0,
  },
  paletteName: { fontSize: 11, color: "#e2e8f0", fontWeight: 600 },
  paletteCost: { fontSize: 9, color: "#4b5563", marginTop: 1 },
  tierItem: {
    display: "flex",
    flexDirection: "column",
    padding: "6px 9px",
    marginBottom: 4,
    borderRadius: 6,
    border: "1px solid",
    cursor: "pointer",
    gap: 2,
  },
  hint: { fontSize: 10, color: "#4b5563", lineHeight: 1.6, fontStyle: "italic" },
  canvasWrapper: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    position: "relative",
  },
  edgeSvg: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    zIndex: 1,
    pointerEvents: "none",
  },
  canvas: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
    backgroundImage: "radial-gradient(circle, #1e1e2e 1px, transparent 1px)",
    backgroundSize: "24px 24px",
  },
  emptyState: {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "none",
  },
  internetNode: {
    position: "absolute",
    width: 104,
    padding: "10px 8px 8px",
    background: "#110f00",
    border: "2px solid #f97316",
    borderRadius: 10,
    zIndex: 2,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    transition: "box-shadow 0.2s",
  },
  node: {
    position: "absolute",
    width: 122,
    padding: "8px 10px",
    background: "#111124",
    border: "1.5px solid",
    borderRadius: 8,
    zIndex: 2,
    transition: "border-color 0.15s, box-shadow 0.2s",
  },
  nodeHeader: { display: "flex", alignItems: "center", gap: 5, marginBottom: 3 },
  nodeIcon: {
    width: 19,
    height: 19,
    borderRadius: 4,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 10,
    flexShrink: 0,
  },
  nodeLabel: { fontSize: 10, fontWeight: 700, flex: 1, color: "#cbd5e1" },
  nodeActions: { display: "flex", gap: 3 },
  nodeBtn: { fontSize: 11, cursor: "pointer", padding: "0 2px" },
  nodeCost: { fontSize: 9, color: "#4b5563" },
  nodeMetrics: { display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 9 },
  controls: {
    height: 50,
    background: "#0a0a18",
    borderTop: "1px solid #1e1e2e",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 16px",
    flexShrink: 0,
  },
  tierInfo: { display: "flex", gap: 18, alignItems: "center" },
  runBtn: {
    background: "#1d4ed8",
    color: "#fff",
    border: "none",
    borderRadius: 6,
    padding: "7px 18px",
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: "0.1em",
    cursor: "pointer",
    fontFamily: "inherit",
  },
  inspector: {
    width: 195,
    background: "#0a0a18",
    borderLeft: "1px solid #1e1e2e",
    padding: 13,
    overflow: "auto",
    flexShrink: 0,
  },
  inspectorTitle: {
    display: "flex",
    alignItems: "center",
    gap: 7,
    fontSize: 12,
    fontWeight: 700,
    color: "#e2e8f0",
    marginBottom: 7,
  },
  inspectorDesc: { fontSize: 10, color: "#4b5563", lineHeight: 1.5, marginBottom: 9 },
  inspectorEmpty: {
    height: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
  },
  divider: { height: 1, background: "#1e1e2e", margin: "11px 0" },
  configRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    gap: 6,
  },
  configLabel: { fontSize: 10, color: "#6b7280", flexShrink: 0 },
  configInput: {
    background: "#111124",
    border: "1px solid #2a2a3a",
    borderRadius: 4,
    color: "#e2e8f0",
    fontSize: 10,
    padding: "3px 6px",
    fontFamily: "inherit",
    width: 88,
    textAlign: "right",
  },
  banner: {
    position: "absolute",
    bottom: 12,
    left: "50%",
    transform: "translateX(-50%)",
    background: "#1e3a5f",
    color: "#60a5fa",
    fontSize: 11,
    padding: "6px 16px",
    borderRadius: 20,
    border: "1px solid #2563eb",
    zIndex: 10,
    pointerEvents: "none",
    whiteSpace: "nowrap",
  },
  devBtn: {
    width: "100%",
    padding: "6px 10px",
    fontSize: 10,
    color: "#6b7280",
    background: "#1e1e2e",
    border: "1px solid #2a2a3a",
    borderRadius: 4,
    cursor: "pointer",
    fontFamily: "inherit",
  },
};

export default function SystemBuilder() {
  const scenario = getScenario("url_shortener");
  const [nodes, setNodes] = useState([{ ...INTERNET_NODE }]);
  const [edges, setEdges] = useState([]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [draggingType, setDraggingType] = useState(null);
  const [connectingFrom, setConnectingFrom] = useState(null);
  const [simResults, setSimResults] = useState(null);
  const [activeTier, setActiveTier] = useState(0);
  const [hasRun, setHasRun] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [movingNode, setMovingNode] = useState(null);
  const [warningMsg, setWarningMsg] = useState(null);
  const [maxPassedTier, setMaxPassedTier] = useState(-1);
  const [lastPassFail, setLastPassFail] = useState(null);
  const [debugOpen, setDebugOpen] = useState(false);
  const canvasRef = useRef(null);
  const scenarioId = scenario.id || "url_shortener";

  const threshold = scenario.reputationThreshold ?? 70;
  const efficiencyThreshold = scenario.efficiencyBonusThreshold ?? 0.5;
  const maxUnlockedTier = Math.min(maxPassedTier + 1, scenario.tiers.length - 1);

  const componentNodes = nodes.filter((n) => n.id !== INTERNET_ID);
  const totalCost = componentNodes.reduce(
    (s, n) => s + getCost(COMPONENT_DEFS[n.type], n.config),
    0
  );
  const overBudget = totalCost > scenario.budget;

  const showWarning = (msg) => {
    setWarningMsg(msg);
    setTimeout(() => setWarningMsg(null), 2500);
  };

  const handleCanvasDrop = useCallback(
    (e) => {
      e.preventDefault();
      if (!draggingType) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left - 60;
      const y = e.clientY - rect.top - 30;
      setNodes((prev) => [
        ...prev,
        {
          id: uid(),
          type: draggingType,
          x,
          y,
          config: { ...DEFAULT_CONFIGS[draggingType] },
        },
      ]);
      setDraggingType(null);
      setSimResults(null);
    },
    [draggingType]
  );

  const handleNodeMouseDown = useCallback(
    (e, nodeId) => {
      if (e.button !== 0) return;

      if (connectingFrom) {
        e.stopPropagation();
        if (connectingFrom === nodeId) {
          setConnectingFrom(null);
          return;
        }
        if (nodeId === INTERNET_ID) {
          showWarning(
            "The Internet node is the entry point — it cannot receive connections."
          );
          setConnectingFrom(null);
          return;
        }
        if (
          connectingFrom === INTERNET_ID &&
          edges.some((ed) => ed.from === INTERNET_ID)
        ) {
          showWarning(
            "Internet already has a connection. Click '→ rewire' on it first to replace it."
          );
          setConnectingFrom(null);
          return;
        }
        if (wouldCreateCycle(edges, connectingFrom, nodeId)) {
          showWarning("Cannot connect — this would create a cycle in the graph.");
          setConnectingFrom(null);
          return;
        }
        const exists = edges.find(
          (ed) => ed.from === connectingFrom && ed.to === nodeId
        );
        if (!exists) {
          setEdges((prev) => [
            ...prev,
            {
              id: `e_${connectingFrom}_${nodeId}_${Date.now()}`,
              from: connectingFrom,
              to: nodeId,
            },
          ]);
          setSimResults(null);
        }
        setConnectingFrom(null);
        return;
      }

      e.stopPropagation();
      const node = nodes.find((n) => n.id === nodeId);
      const rect = canvasRef.current.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left - node.x,
        y: e.clientY - rect.top - node.y,
      });
      setMovingNode(nodeId);
      setSelectedNode(nodeId);
    },
    [connectingFrom, nodes, edges]
  );

  const handleCanvasMouseMove = useCallback(
    (e) => {
      if (!movingNode) return;
      const rect = canvasRef.current.getBoundingClientRect();
      setNodes((prev) =>
        prev.map((n) =>
          n.id === movingNode
            ? {
                ...n,
                x: e.clientX - rect.left - dragOffset.x,
                y: e.clientY - rect.top - dragOffset.y,
              }
            : n
        )
      );
    },
    [movingNode, dragOffset]
  );

  const handleCanvasMouseUp = useCallback(() => setMovingNode(null), []);

  const handleCanvasClick = useCallback((e) => {
    if (
      e.target === canvasRef.current ||
      e.target.classList.contains("canvas-bg")
    ) {
      setSelectedNode(null);
      setConnectingFrom(null);
    }
  }, []);

  const updateNodeConfig = useCallback((nodeId, key, value) => {
    setNodes((prev) =>
      prev.map((n) =>
        n.id === nodeId ? { ...n, config: { ...n.config, [key]: value } } : n
      )
    );
    setSimResults(null);
  }, []);

  const deleteNode = useCallback((nodeId) => {
    if (nodeId === INTERNET_ID) return;
    setNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setEdges((prev) =>
      prev.filter((e) => e.from !== nodeId && e.to !== nodeId)
    );
    setSelectedNode(null);
    setSimResults(null);
  }, []);

  const deleteEdge = useCallback((edgeId) => {
    setEdges((prev) => prev.filter((e) => e.id !== edgeId));
    setSimResults(null);
  }, []);

  const handleRun = useCallback(() => {
    if (componentNodes.length === 0) return;
    const result = runSimulation(nodes, edges, activeTier, scenario);
    setSimResults(result);
    setHasRun(true);
    if (!result.warning) {
      const passed =
        result.reputation >= threshold && result.totalCost <= scenario.budget;
      const efficient =
        passed && result.totalCost <= scenario.budget * efficiencyThreshold;
      setLastPassFail({
        tierIndex: activeTier,
        passed,
        efficient,
        reputation: result.reputation,
        totalCost: result.totalCost,
      });
      if (passed) {
        setMaxPassedTier((prev) => Math.max(prev, activeTier));
      }
    } else {
      setLastPassFail(null);
    }
  }, [nodes, edges, activeTier, componentNodes.length, scenario, threshold, efficiencyThreshold]);

  const handleReset = useCallback(() => {
    resetIdCounter();
    setNodes([{ ...INTERNET_NODE }]);
    setEdges([]);
    setSelectedNode(null);
    setConnectingFrom(null);
    setSimResults(null);
    setHasRun(false);
    setActiveTier(0);
    setMaxPassedTier(-1);
    setLastPassFail(null);
  }, []);

  const handleSaveBuild = useCallback(() => {
    saveBuild(scenarioId, { nodes, edges, activeTier });
  }, [scenarioId, nodes, edges, activeTier]);

  const handleLoadBuild = useCallback(() => {
    const loaded = loadBuild(scenarioId);
    if (!loaded) return;
    setNodes(loaded.nodes);
    setEdges(loaded.edges);
    setActiveTier(loaded.activeTier);
    setSimResults(null);
    setLastPassFail(null);
  }, [scenarioId]);

  const handleLoadCanonical = useCallback((key) => {
    const build = CANONICAL_BUILDS[key];
    if (!build) return;
    setNodes(build.nodes.map((n) => ({ ...n })));
    setEdges(build.edges.map((e) => ({ ...e })));
    setSimResults(null);
    setLastPassFail(null);
  }, []);

  const getNodeCenter = (nodeId) => {
    const n = nodes.find((n) => n.id === nodeId);
    if (!n) return { x: 0, y: 0 };
    return n.id === INTERNET_ID
      ? { x: n.x + 52, y: n.y + 32 }
      : { x: n.x + 61, y: n.y + 32 };
  };

  const rectIntersection = (x1, y1, x2, y2, rx, ry, rw, rh) => {
    const cx = rx + rw / 2;
    const cy = ry + rh / 2;
    if (x2 - x1 === 0 && y2 - y1 === 0) return { x: cx, y: cy };
    const rectEdges = [
      { x3: rx, y3: ry, x4: rx + rw, y4: ry },
      { x3: rx, y3: ry + rh, x4: rx + rw, y4: ry + rh },
      { x3: rx, y3: ry, x4: rx, y4: ry + rh },
      { x3: rx + rw, y3: ry, x4: rx + rw, y4: ry + rh },
    ];
    let best = null;
    let bestDist = Infinity;
    for (const { x3, y3, x4, y4 } of rectEdges) {
      const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
      if (Math.abs(denom) < 1e-10) continue;
      const t =
        ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
      const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;
      if (t >= 0 && u >= 0 && u <= 1) {
        const ix = x1 + t * (x2 - x1);
        const iy = y1 + t * (y2 - y1);
        const dist = (ix - x1) ** 2 + (iy - y1) ** 2;
        if (dist < bestDist) {
          bestDist = dist;
          best = { x: ix, y: iy };
        }
      }
    }
    return best || { x: cx, y: cy };
  };

  const getNodeRect = (nodeId) => {
    const n = nodes.find((n) => n.id === nodeId);
    if (!n) return { rx: 0, ry: 0, rw: 0, rh: 0 };
    if (n.id === INTERNET_ID)
      return { rx: n.x, ry: n.y, rw: 104, rh: 64 };
    return { rx: n.x, ry: n.y, rw: 122, rh: 64 };
  };

  const selectedNodeData =
    selectedNode && selectedNode !== INTERNET_ID
      ? nodes.find((n) => n.id === selectedNode)
      : null;
  const internetNode = nodes.find((n) => n.id === INTERNET_ID);
  const internetHasEdge = edges.some((e) => e.from === INTERNET_ID);

  return (
    <div style={S.root}>
      <div style={S.header}>
        <div style={S.headerLeft}>
          <span style={S.logo}>⬡ SYSTEM BUILDER</span>
          <span style={S.scenarioBadge}>{scenario.name}</span>
        </div>
        <div style={S.headerRight}>
          <div
            style={{
              ...S.budgetPill,
              background: overBudget ? "#7f1d1d" : "#14532d",
              borderColor: overBudget ? "#ef4444" : "#22c55e",
            }}
          >
            <span
              style={{
                color: overBudget ? "#fca5a5" : "#86efac",
                fontSize: 10,
                fontFamily: "monospace",
              }}
            >
              BUDGET
            </span>
            <span
              style={{
                color: overBudget ? "#ef4444" : "#22c55e",
                fontWeight: 700,
                fontSize: 14,
                fontFamily: "monospace",
              }}
            >
              ${Math.round(totalCost)}
              <span style={{ color: "#6b7280", fontWeight: 400 }}>
                /{scenario.budget}/mo
              </span>
            </span>
          </div>
        </div>
      </div>

      <div style={S.body}>
        <div style={S.sidebar}>
          <div style={S.sidebarSection}>
            <div style={S.label}>COMPONENTS</div>
            {Object.entries(COMPONENT_DEFS).map(([type, def]) => (
              <div
                key={type}
                draggable
                onDragStart={() => setDraggingType(type)}
                onDragEnd={() => setDraggingType(null)}
                style={{
                  ...S.paletteItem,
                  borderColor: draggingType === type ? def.color : "#2a2a3a",
                }}
              >
                <span
                  style={{
                    ...S.paletteIcon,
                    background: def.color,
                    color: def.textColor,
                  }}
                >
                  {def.icon}
                </span>
                <div>
                  <div style={S.paletteName}>{def.label}</div>
                  <div style={S.paletteCost}>${def.baseCost}/mo base</div>
                </div>
              </div>
            ))}
          </div>

          <div style={S.sidebarSection}>
            <div style={S.label}>TRAFFIC TIER</div>
            {scenario.tiers.map((t, i) => {
              const unlocked = i <= maxUnlockedTier;
              return (
                <div
                  key={i}
                  onClick={() => {
                    if (!unlocked) return;
                    setActiveTier(i);
                    setSimResults(null);
                  }}
                  style={{
                    ...S.tierItem,
                    background: activeTier === i ? "#1e3a5f" : "transparent",
                    borderColor:
                      activeTier === i ? "#60a5fa" : unlocked ? "#2a2a3a" : "#1a1a2a",
                    opacity: unlocked ? 1 : 0.5,
                    cursor: unlocked ? "pointer" : "not-allowed",
                  }}
                >
                  <span
                    style={{
                      color: activeTier === i ? "#60a5fa" : "#6b7280",
                      fontWeight: 700,
                      fontSize: 12,
                    }}
                  >
                    {t.label}
                    {i > maxUnlockedTier ? " (locked)" : ""}
                  </span>
                  <span style={{ color: "#9ca3af", fontSize: 11 }}>{t.label2}</span>
                </div>
              );
            })}
          </div>

          <div style={S.sidebarSection}>
            <div style={S.label}>HINT</div>
            <div style={S.hint}>{scenario.hint}</div>
          </div>

          {maxPassedTier === scenario.tiers.length - 1 &&
            scenario.tiers.length > 0 && (
              <div style={S.sidebarSection}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#22c55e",
                    padding: "8px 10px",
                    background: "#14532d",
                    border: "1px solid #22c55e",
                    borderRadius: 6,
                  }}
                >
                  Level complete — all tiers passed
                </div>
              </div>
            )}

          {lastPassFail !== null && (
            <div style={S.sidebarSection}>
              <div style={S.label}>LAST RUN</div>
              <div
                style={{
                  fontSize: 11,
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid",
                  ...(lastPassFail.passed
                    ? {
                        background: "#14532d",
                        borderColor: "#22c55e",
                        color: "#86efac",
                      }
                    : {
                        background: "#450a0a",
                        borderColor: "#ef4444",
                        color: "#fca5a5",
                      }),
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                  {scenario.tiers[lastPassFail.tierIndex].label}{" "}
                  {lastPassFail.passed ? "Passed" : "Failed"}
                </div>
                {lastPassFail.passed ? (
                  <>
                    <div style={{ fontSize: 10 }}>
                      Reputation {lastPassFail.reputation} · $
                      {lastPassFail.totalCost}/mo
                    </div>
                    {lastPassFail.efficient && (
                      <div
                        style={{
                          marginTop: 6,
                          fontSize: 10,
                          fontWeight: 700,
                          color: "#22c55e",
                        }}
                      >
                        Efficient — under 50% budget
                      </div>
                    )}
                  </>
                ) : (
                  <div style={{ fontSize: 10 }}>
                    {lastPassFail.reputation < threshold &&
                      `Reputation ${lastPassFail.reputation} (need ${threshold}+). `}
                    {lastPassFail.totalCost > scenario.budget &&
                      `Over budget ($${lastPassFail.totalCost} > $${scenario.budget}).`}
                  </div>
                )}
              </div>
            </div>
          )}

          <div style={S.sidebarSection}>
            <button
              type="button"
              onClick={handleReset}
              style={{
                width: "100%",
                padding: "8px 12px",
                fontSize: 11,
                fontWeight: 700,
                color: "#9ca3af",
                background: "#1e1e2e",
                border: "1px solid #2a2a3a",
                borderRadius: 6,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              Reset level
            </button>
          </div>

          {isDev && (
            <>
              <div style={S.sidebarSection}>
                <div style={S.label}>DEV — Save / Load</div>
                <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                  <button
                    type="button"
                    onClick={handleSaveBuild}
                    style={S.devBtn}
                  >
                    Save build
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadBuild}
                    disabled={!hasSavedBuild(scenarioId)}
                    style={{ ...S.devBtn, opacity: hasSavedBuild(scenarioId) ? 1 : 0.5 }}
                  >
                    Load build
                  </button>
                </div>
                <div style={S.label}>Canonical builds</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {["naive", "intended", "brute"].map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleLoadCanonical(key)}
                      style={S.devBtn}
                    >
                      Load {key}
                    </button>
                  ))}
                </div>
              </div>
              <div style={S.sidebarSection}>
                <button
                  type="button"
                  onClick={() => setDebugOpen((o) => !o)}
                  style={S.devBtn}
                >
                  {debugOpen ? "Hide" : "Show"} debug panel
                </button>
              </div>
              {debugOpen && simResults && !simResults.warning && (
                <div style={S.sidebarSection}>
                  <div style={S.label}>Balance debug</div>
                  <div
                    style={{
                      fontSize: 9,
                      fontFamily: "monospace",
                      overflow: "auto",
                      maxHeight: 220,
                    }}
                  >
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead>
                        <tr style={{ borderBottom: "1px solid #2a2a3a" }}>
                          <th style={{ textAlign: "left", padding: "2px 4px" }}>Node</th>
                          <th style={{ padding: "2px 4px" }}>Load</th>
                          <th style={{ padding: "2px 4px" }}>Util%</th>
                          <th style={{ padding: "2px 4px" }}>Lat</th>
                          <th style={{ padding: "2px 4px" }}>Err%</th>
                          <th style={{ padding: "2px 4px" }}>$</th>
                        </tr>
                      </thead>
                      <tbody>
                        {componentNodes.map((n) => {
                          const def = COMPONENT_DEFS[n.type];
                          const r = simResults.nodeResults[n.id];
                          if (!def || !r) return null;
                          const cap = getThroughput(def, n.config);
                          const util =
                            cap > 0 ? ((r.load / cap) * 100).toFixed(1) : "—";
                          const cost = Math.round(getCost(def, n.config));
                          return (
                            <tr
                              key={n.id}
                              style={{ borderBottom: "1px solid #1e1e2e" }}
                            >
                              <td style={{ padding: "2px 4px", color: "#9ca3af" }}>
                                {def.label}
                              </td>
                              <td style={{ padding: "2px 4px" }}>{r.load.toFixed(1)}</td>
                              <td
                                style={{
                                  padding: "2px 4px",
                                  color:
                                    Number(util) > 70 ? "#f59e0b" : Number(util) > 100 ? "#ef4444" : "#6b7280",
                                }}
                              >
                                {util}%
                              </td>
                              <td style={{ padding: "2px 4px" }}>{r.latency.toFixed(0)}</td>
                              <td
                                style={{
                                  padding: "2px 4px",
                                  color: r.errorRate > 0.05 ? "#ef4444" : "#6b7280",
                                }}
                              >
                                {(r.errorRate * 100).toFixed(1)}
                              </td>
                              <td style={{ padding: "2px 4px" }}>{cost}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    <div style={{ marginTop: 6, color: "#4b5563" }}>
                      E2E latency: {simResults.endToEndLatency.toFixed(1)} ms
                      <br />
                      Total cost: ${simResults.totalCost}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div style={S.canvasWrapper}>
          <svg style={S.edgeSvg}>
            <defs>
              {[
                ["arrow-idle", "#4b5563"],
                ["arrow-ok", "#22c55e"],
                ["arrow-warning", "#f59e0b"],
                ["arrow-critical", "#ef4444"],
              ].map(([id, fill]) => (
                <marker
                  key={id}
                  id={id}
                  markerWidth="10"
                  markerHeight="10"
                  refX="10"
                  refY="5"
                  orient="auto"
                >
                  <path d="M0,0 L0,10 L10,5 z" fill={fill} />
                </marker>
              ))}
            </defs>
            {edges.map((edge) => {
              const fromCenter = getNodeCenter(edge.from);
              const toCenter = getNodeCenter(edge.to);
              const toRect = getNodeRect(edge.to);
              const fromRect = getNodeRect(edge.from);
              const start = rectIntersection(
                toCenter.x,
                toCenter.y,
                fromCenter.x,
                fromCenter.y,
                fromRect.rx,
                fromRect.ry,
                fromRect.rw,
                fromRect.rh
              );
              const end = rectIntersection(
                fromCenter.x,
                fromCenter.y,
                toCenter.x,
                toCenter.y,
                toRect.rx,
                toRect.ry,
                toRect.rw,
                toRect.rh
              );
              const mx = (start.x + end.x) / 2;
              const my = (start.y + end.y) / 2;
              const status = simResults?.nodeResults?.[edge.to]?.status || "idle";
              const colorMap = {
                idle: "#4b5563",
                ok: "#22c55e",
                warning: "#f59e0b",
                critical: "#ef4444",
              };
              const color = colorMap[status];
              return (
                <g key={edge.id}>
                  <line
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    stroke={color}
                    strokeWidth={2.5}
                    markerEnd={`url(#arrow-${status})`}
                    style={{ pointerEvents: "none" }}
                  />
                  <circle
                    cx={mx}
                    cy={my}
                    r={9}
                    fill="#13131f"
                    stroke={color}
                    strokeWidth={1.5}
                    style={{ cursor: "pointer", pointerEvents: "all" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteEdge(edge.id);
                    }}
                  />
                  <text
                    x={mx}
                    y={my + 4}
                    textAnchor="middle"
                    fontSize={10}
                    fill={color}
                    style={{ pointerEvents: "none" }}
                  >
                    ✕
                  </text>
                </g>
              );
            })}
          </svg>

          <div
            ref={canvasRef}
            className="canvas-bg"
            style={{
              ...S.canvas,
              cursor: connectingFrom ? "crosshair" : "default",
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleCanvasDrop}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onClick={handleCanvasClick}
          >
            {componentNodes.length === 0 && (
              <div style={S.emptyState}>
                <div style={{ fontSize: 40, opacity: 0.07, marginBottom: 10 }}>
                  ⬡
                </div>
                <div style={{ color: "#374151", fontSize: 13, marginBottom: 4 }}>
                  Drop components onto the canvas
                </div>
                <div style={{ color: "#2a2a3a", fontSize: 11 }}>
                  Then connect them from the Internet node
                </div>
              </div>
            )}

            <div
              style={{
                ...S.internetNode,
                left: internetNode.x,
                top: internetNode.y,
                cursor:
                  movingNode === INTERNET_ID
                    ? "grabbing"
                    : connectingFrom
                      ? "crosshair"
                      : "grab",
                boxShadow:
                  connectingFrom === INTERNET_ID
                    ? "0 0 18px #f9731655"
                    : "0 0 10px #f9731622",
              }}
              onMouseDown={(e) => handleNodeMouseDown(e, INTERNET_ID)}
            >
              <div style={{ fontSize: 20, lineHeight: 1 }}>🌐</div>
              <div
                style={{
                  fontSize: 9,
                  fontWeight: 700,
                  letterSpacing: "0.15em",
                  color: "#f97316",
                  marginTop: 3,
                }}
              >
                INTERNET
              </div>
              <div
                style={{
                  fontSize: 8,
                  color: "#78350f",
                  marginTop: 1,
                  textAlign: "center",
                }}
              >
                {scenario.tiers[activeTier].label2}
              </div>
              <div
                style={{
                  fontSize: 9,
                  color: connectingFrom === INTERNET_ID ? "#fb923c" : "#f97316",
                  marginTop: 5,
                  cursor: "pointer",
                  opacity: 0.85,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setConnectingFrom(
                    connectingFrom === INTERNET_ID ? null : INTERNET_ID
                  );
                }}
              >
                {connectingFrom === INTERNET_ID
                  ? "click target…"
                  : internetHasEdge
                    ? "→ rewire"
                    : "→ connect"}
              </div>
            </div>

            {componentNodes.map((node) => {
              const def = COMPONENT_DEFS[node.type];
              const result = simResults?.nodeResults?.[node.id];
              const status = result?.status || "idle";
              const isSelected = selectedNode === node.id;
              const isConnSrc = connectingFrom === node.id;
              const glowColor = {
                critical: "#ef4444",
                warning: "#f59e0b",
                ok: "#22c55e",
              }[status];
              return (
                <div
                  key={node.id}
                  style={{
                    ...S.node,
                    left: node.x,
                    top: node.y,
                    borderColor: isConnSrc
                      ? "#60a5fa"
                      : isSelected
                        ? def.color
                        : status === "critical"
                          ? "#ef4444"
                          : status === "warning"
                            ? "#f59e0b"
                            : "#2a2a3a",
                    boxShadow: glowColor
                      ? `0 0 14px ${glowColor}55`
                      : isSelected
                        ? `0 0 0 2px ${def.color}33`
                        : "none",
                    cursor:
                      movingNode === node.id
                        ? "grabbing"
                        : connectingFrom
                          ? "crosshair"
                          : "grab",
                  }}
                  onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
                >
                  <div style={S.nodeHeader}>
                    <span
                      style={{
                        ...S.nodeIcon,
                        background: def.color,
                        color: def.textColor,
                      }}
                    >
                      {def.icon}
                    </span>
                    <span style={S.nodeLabel}>{def.label}</span>
                    <div style={S.nodeActions}>
                      <span
                        title="Connect"
                        style={{
                          ...S.nodeBtn,
                          color: isConnSrc ? "#60a5fa" : "#6b7280",
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setConnectingFrom(
                            connectingFrom === node.id ? null : node.id
                          );
                        }}
                      >
                        →
                      </span>
                      <span
                        title="Delete"
                        style={{ ...S.nodeBtn, color: "#6b7280" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNode(node.id);
                        }}
                      >
                        ✕
                      </span>
                    </div>
                  </div>
                  <div style={S.nodeCost}>
                    ${Math.round(getCost(def, node.config))}/mo
                  </div>
                  {result && result.load > 0 && (
                    <div style={S.nodeMetrics}>
                      <span
                        style={{
                          color:
                            result.latency > 100 ? "#f59e0b" : "#22c55e",
                        }}
                      >
                        {result.latency.toFixed(2)}ms
                      </span>
                      <span
                        style={{
                          color:
                            result.errorRate > 0.1 ? "#ef4444" : "#6b7280",
                        }}
                      >
                        {(result.errorRate * 100).toFixed(2)}%err
                      </span>
                    </div>
                  )}
                </div>
              );
            })}

            {connectingFrom && !warningMsg && (
              <div style={S.banner}>
                Click a node to connect → or click canvas to cancel
              </div>
            )}
            {warningMsg && (
              <div
                style={{
                  ...S.banner,
                  background: "#450a0a",
                  borderColor: "#ef4444",
                  color: "#fca5a5",
                }}
              >
                {warningMsg}
              </div>
            )}
          </div>

          <div style={S.controls}>
            <div style={S.tierInfo}>
              <span style={{ color: "#6b7280", fontSize: 11 }}>
                {scenario.tiers[activeTier].label2}
              </span>
              {simResults && !simResults.warning && (
                <>
                  <span
                    style={{
                      color:
                        simResults.endToEndLatency > 500
                          ? "#ef4444"
                          : simResults.endToEndLatency > 200
                            ? "#f59e0b"
                            : "#22c55e",
                      fontSize: 11,
                    }}
                  >
                    {simResults.endToEndLatency.toFixed(5)}ms e2e
                  </span>
                  <span
                    style={{
                      color:
                        simResults.errorRate > 10
                          ? "#ef4444"
                          : simResults.errorRate > 2
                            ? "#f59e0b"
                            : "#22c55e",
                      fontSize: 11,
                    }}
                  >
                    {simResults.errorRate.toFixed(5)}% errors
                  </span>
                  <span
                    style={{
                      color:
                        simResults.reputation > 70
                          ? "#22c55e"
                          : simResults.reputation > 40
                            ? "#f59e0b"
                            : "#ef4444",
                      fontSize: 11,
                    }}
                  >
                    ★ {simResults.reputation} rep
                  </span>
                </>
              )}
              {simResults?.warning && (
                <span style={{ color: "#f59e0b", fontSize: 11 }}>
                  ⚠ {simResults.warning}
                </span>
              )}
            </div>
            <button
              style={{
                ...S.runBtn,
                opacity: componentNodes.length === 0 ? 0.4 : 1,
              }}
              onClick={handleRun}
              disabled={componentNodes.length === 0}
            >
              ▶ RUN SIMULATION
            </button>
          </div>
        </div>

        <div style={S.inspector}>
          {selectedNodeData ? (
            <>
              <div style={S.inspectorTitle}>
                <span
                  style={{
                    ...S.nodeIcon,
                    background:
                      COMPONENT_DEFS[selectedNodeData.type].color,
                    color: COMPONENT_DEFS[selectedNodeData.type].textColor,
                  }}
                >
                  {COMPONENT_DEFS[selectedNodeData.type].icon}
                </span>
                {COMPONENT_DEFS[selectedNodeData.type].label}
              </div>
              <div style={S.inspectorDesc}>
                {COMPONENT_DEFS[selectedNodeData.type].description}
              </div>
              <div style={S.divider} />
              <div style={S.label}>CONFIGURATION</div>
              {COMPONENT_DEFS[selectedNodeData.type].configs.map((cfg) => (
                <div key={cfg.key} style={S.configRow}>
                  <label style={S.configLabel}>{cfg.label}</label>
                  {cfg.type === "select" ? (
                    <select
                      style={S.configInput}
                      value={selectedNodeData.config[cfg.key]}
                      onChange={(e) =>
                        updateNodeConfig(
                          selectedNodeData.id,
                          cfg.key,
                          e.target.value
                        )
                      }
                    >
                      {cfg.options.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      style={S.configInput}
                      type="number"
                      min={cfg.min}
                      max={cfg.max}
                      value={selectedNodeData.config[cfg.key]}
                      onChange={(e) =>
                        updateNodeConfig(
                          selectedNodeData.id,
                          cfg.key,
                          e.target.value
                        )
                      }
                    />
                  )}
                </div>
              ))}
              <div style={S.divider} />
              <div style={S.configRow}>
                <span style={S.configLabel}>Monthly cost</span>
                <span
                  style={{
                    color: "#e2e8f0",
                    fontFamily: "monospace",
                  }}
                >
                  $
                  {Math.round(
                    getCost(
                      COMPONENT_DEFS[selectedNodeData.type],
                      selectedNodeData.config
                    )
                  )}
                </span>
              </div>
              <div style={S.configRow}>
                <span style={S.configLabel}>Throughput cap</span>
                <span
                  style={{
                    color: "#e2e8f0",
                    fontFamily: "monospace",
                  }}
                >
                  {Math.round(
                    getThroughput(
                      COMPONENT_DEFS[selectedNodeData.type],
                      selectedNodeData.config
                    )
                  )}{" "}
                  RPS
                </span>
              </div>
              {simResults?.nodeResults?.[selectedNodeData.id]?.load > 0 && (
                <>
                  <div style={S.divider} />
                  <div style={S.label}>LAST RUN</div>
                  {[
                    [
                      "Load",
                      `${simResults.nodeResults[selectedNodeData.id].load.toFixed(5)} RPS`,
                    ],
                    [
                      "Latency",
                      `${simResults.nodeResults[selectedNodeData.id].latency.toFixed(5)}ms`,
                    ],
                    [
                      "Error Rate",
                      `${(simResults.nodeResults[selectedNodeData.id].errorRate * 100).toFixed(5)}%`,
                    ],
                    [
                      "Status",
                      simResults.nodeResults[selectedNodeData.id].status.toUpperCase(),
                    ],
                  ].map(([k, v]) => (
                    <div key={k} style={S.configRow}>
                      <span style={S.configLabel}>{k}</span>
                      <span
                        style={{
                          color:
                            k === "Status"
                              ? v === "OK"
                                ? "#22c55e"
                                : v === "WARNING"
                                  ? "#f59e0b"
                                  : "#ef4444"
                              : "#e2e8f0",
                          fontFamily: "monospace",
                          fontSize: 10,
                        }}
                      >
                        {v}
                      </span>
                    </div>
                  ))}
                </>
              )}
            </>
          ) : (
            <div style={S.inspectorEmpty}>
              <div style={{ fontSize: 26, opacity: 0.2, marginBottom: 8 }}>
                ⬡
              </div>
              <div style={{ color: "#4b5563", fontSize: 11 }}>
                Select a component
                <br />
                to inspect & configure
              </div>
            </div>
          )}

          {hasRun && simResults && !simResults.warning && (
            <>
              <div style={S.divider} />
              <div style={S.label}>SEGMENT RESULTS</div>
              {scenario.segments.map((seg) => {
                const ok =
                  simResults.endToEndLatency <= seg.maxLatency &&
                  simResults.errorRate < 5;
                return (
                  <div
                    key={seg.name}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: 6,
                    }}
                  >
                    <span style={{ color: "#9ca3af", fontSize: 11 }}>
                      {seg.name}
                    </span>
                    <span
                      style={{
                        color: ok ? "#22c55e" : "#ef4444",
                        fontSize: 11,
                      }}
                    >
                      {ok ? "✓ Met" : "✗ Churning"}
                    </span>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
