# System Builder — Game Specification

## Concept

System Builder is an educational simulation game where the player designs software infrastructure by placing and connecting components on a canvas. A simulated user base sends traffic through the system, exposing bottlenecks based on the specs and arrangement of the player's components. The player iterates on their design — as an engineer would in the real world — to scale the system to meet growing demand.

The primary goal is to teach system design concepts hands-on, through experimentation and failure rather than passive reading. Competitors are abstracted away. There is no adversarial element — only a metaphorical user base waiting to use the player's product.

---

## Core Game Loop

**Build → Simulate → Bottleneck → Improve → Scale**

1. The player is given a **use case** with a description, a budget, and a set of traffic tiers to clear
2. They place components on a canvas and wire them together, starting from a fixed **Internet** entry node
3. They hit **Run Simulation** — traffic propagates through the graph and metrics are computed
4. Bottlenecks surface visually: nodes glow red/yellow, error rates climb, latency spikes
5. The player reconfigures or replaces components and reruns
6. Once all SLAs are met within budget, the tier is cleared and the next unlocks

---

## Component Library

Each component has a base cost, base latency, and base throughput ceiling. Replicas and tier upgrades multiply these values.

| Component | Category | Role |
|---|---|---|
| Load Balancer | Networking | Distributes traffic across multiple servers |
| App Server | Compute | Processes business logic |
| Cache | Data | In-memory fast reads (e.g. Redis) |
| Database | Data | Persistent relational storage (e.g. Postgres) |
| CDN | Networking | Serves static assets from edge locations |
| Message Queue | Async | Decouples producers from consumers *(Phase 3+)* |
| Worker | Async | Consumes jobs from a queue *(Phase 3+)* |
| Object Storage | Data | Blob/file storage (e.g. S3) *(Phase 3+)* |

### Configuration knobs (per component)
- **Replicas / Read Replicas** — linearly scales throughput and cost
- **Tier** — Small (0.5×), Medium (1×), Large (2×) — scales throughput, cost, and improves latency
- Component-specific options: Cache TTL, Cache memory size, LB algorithm, CDN cache-hit ratio

### Pricing philosophy
Component costs are tuned so that brute-forcing a tier with raw compute is always over budget. The intended architectural solution must always be the most cost-efficient path. Prices will be updated to reflect realistic AWS/GCP pricing in a later phase.

---

## Simulation Engine

The engine is **turn-based**: the player hits Run and sees a computed result. The engine is a pure function — it takes the graph as input and returns a metrics report as output, decoupled from rendering.

### Algorithm (3-pass)

**Pass 1 — Topological sort.** Kahn's algorithm traverses the graph from the Internet node in dependency order.

**Pass 2 — Load propagation.** RPS from the Internet node flows through the graph in topological order. Each node serves up to its throughput cap; overflow becomes errors. Served load is split evenly across outgoing edges.

**Pass 3 — Metrics calculation.** Once all load values are final, per-node metrics are computed: latency (with a nonlinear spike curve above 70% utilisation), error rate, and status (idle / ok / warning / critical).

### Graph rules
- The **Internet node** is always present, cannot be deleted, and can have exactly one outgoing edge
- The Internet node cannot receive incoming edges
- Cycle detection (BFS) blocks any connection that would create a loop
- Nodes not reachable from the Internet node receive zero traffic

---

## User Base Model

Traffic is segmented. Each segment has its own latency tolerance and churn rate. When end-to-end latency or error rate exceeds a segment's SLA, that segment's users churn — reducing the reputation score.

| Segment | Latency SLA | Churn Rate |
|---|---|---|
| Power Users | < 150ms | 90% |
| Casual Users | < 800ms | 40% |

**Reputation** is the win/lose axis. It starts at 100 and degrades when SLAs are violated. A tier is passed when reputation stays above a threshold at the required traffic level.

---

## Budget System

Each use case has a fixed monthly budget. Every component placed on the canvas contributes to a live cost meter. The budget is tuned per level so that:

- Lower tiers can be solved by simple, cheap architectures
- Higher tiers require specific architectural insights (e.g. adding a cache) because the naive brute-force approach exceeds the budget
- A secondary score rewards players who pass a tier under 50% of budget

---

## Use Cases (Levels)

Use cases are staged by difficulty. Each tier within a level introduces progressively more traffic. Each level introduces a new architectural concept.

### Tier 1 — Fundamentals
- **URL Shortener** *(MVP)* — introduces DB reads/writes and caching. The key insight: reads vastly outnumber writes, so a cache in front of the DB is the only affordable path to Tier 3.
- **Image Upload Service** — introduces object storage and async processing

### Tier 2 — Scale
- **Social Feed** — fan-out problem, caching strategies
- **E-Commerce Product Page** — read-heavy workload, CDN, DB replicas

### Tier 3 — Complexity
- **Ride Sharing Dispatch** — real-time, geospatial, message queues
- **Payments Processing** — consistency requirements, idempotency, queues

---

## Metrics & Feedback

Four key metrics are surfaced after each simulation run:

- **Latency** (per-node and end-to-end, shown to 5 decimal places)
- **Error Rate** (per-node and aggregate)
- **Reputation Score** (0–100, the win/lose axis)
- **Monthly Cost** (live, updates as components are placed/configured)

Visual feedback:
- Nodes glow green / yellow / red based on status post-run
- Edges colour-code to match the downstream node's status
- Inspector panel shows full per-node breakdown when a node is selected
- Segment results panel shows which user segments are churning

---

## Canvas UX

- Drag components from the left palette onto the canvas
- Move any node by dragging it
- Click the `→` button on a node to begin drawing a connection, then click the target node
- Click the `✕` on an edge midpoint to delete that connection
- Click a node to open the inspector panel on the right
- Straight-line edges with arrowheads that land exactly on the destination node border (computed via line-rectangle intersection, not a fixed offset)

---

## Future Features (Post-MVP)

- **Traffic replay animation** — after Run, visualise requests flowing through the graph as an animated replay, queuing up at bottlenecks in real time
- **AI interview wrapper** — wrap the simulator in a conversational AI that simulates a system design interview, asking the player to talk through their design choices and giving feedback
- **Additional component types** — Message Queue, Worker, Object Storage, DNS, API Gateway
- **Realistic pricing** — update component costs to match real AWS/GCP/Azure pricing tiers
- **Level progression** — unlock new component types as new use cases are introduced
- **Secondary scoring** — grade players on cost efficiency, not just whether they passed the tier
- **Observability components** — Metrics Collector, Log Aggregator that affect score passively

---

## Tech Stack

- **Framework:** React (web app)
- **State management:** Zustand (planned; currently useState)
- **Canvas:** Custom drag-and-drop with SVG edge layer
- **Simulation engine:** Pure JS function, fully decoupled from rendering
- **Styling:** Inline styles with IBM Plex Mono font, dark theme

---

## Build Phases

### Phase 1 — Canvas Foundation ✅ (complete)
- Drag-and-drop component palette
- Moveable nodes with connect / delete actions
- SVG edge layer with directional arrows (line-rectangle intersection)
- Internet entry node (permanent, single outgoing edge)
- Node inspector with configuration panel
- Cycle detection
- Budget meter

### Phase 2 — Simulation Engine ✅ (complete)
- 3-pass propagation model (topo sort → load propagation → metrics)
- Throughput ceilings, latency spike curves, error rate calculation
- Post-run node status (idle / ok / warning / critical) with visual glow
- Edge colour-coding by downstream node status
- Reputation score from segment SLA evaluation
- Traffic tier selection (Tier 1 / 2 / 3)
- Segment results panel

### Phase 3 — Game Loop
- URL Shortener scenario fully framed with narrative and win/lose condition
- Tier unlocking: Tier 2 unlocks only after Tier 1 is passed, etc.
- Pass/fail state with clear UI feedback
- Cost efficiency secondary score
- Reset / restart flow

### Phase 4 — Content & Polish
- Additional use cases (Image Upload, Social Feed, E-Commerce)
- Additional component types (Message Queue, Worker, Object Storage)
- Realistic component pricing based on AWS/GCP
- Traffic replay animation (animated flow over the pre-computed result)
- Onboarding / tutorial for the first level

### Phase 5 — AI Interview Wrapper
- Conversational AI layer that frames each level as a system design interview
- Player talks through their design; AI asks probing questions
- Post-simulation debrief: AI evaluates the player's architecture and explains tradeoffs
- Optional: AI hints system that nudges without giving away the answer
