# Devpost Submission Draft · Loanline

**Tagline**: Transparent batch laptop allocation and repair-prioritization planning for campus lending desks.

- **Event**: Code for Change (Student Social-Impact Hackathon)
- **Submission Deadline**: December 1, 2026 at 5:00 p.m. PST (December 2, 2026 at 6:30 a.m. IST)
- **Schedule Conflict Notice**: *The hackathon schedule page lists December 5, 2026 for winners announcement, whereas the rules prose references November 21. Entrants should submit well before December 1, 2026 at 5:00 p.m. PST to remain safe.*
- **Repository**: [https://github.com/Rhythm-Sanghi/Loanline](https://github.com/Rhythm-Sanghi/Loanline)
- **Live Demo**: [https://rhythm-sanghi.github.io/Loanline/](https://rhythm-sanghi.github.io/Loanline/)
- **Video Walkthrough**: [Link to 90-second walkthrough video — entrant to attach before submission; script in docs/video-script.md]
- **Documentation**: [Operator Guide](operator-guide.md) · [Pilot Invitation](pilot-invitation.md) · [Observation Sheet](pilot-observation.md) · [Release Notes](release-notes.md) · [Video Script](video-script.md) · [Credits & AI Record](credits.md)
- **Team Members**: Rhythm Sanghi (SVCE Indore · GitHub: [@Rhythm-Sanghi](https://github.com/Rhythm-Sanghi))

---

## Inspiration

Across university campuses and community digital inclusion programs (such as the Digital Inclusion Initiative's Device & Data Bank), lending desks distribute refurbished laptops to students facing technology barriers.

In our modeled campus lending desk scenario, laptops arrive with heterogeneous specifications (varying RAM, battery health, and desk locations), while student coursework demands specific technical baselines (e.g. computer science students needing 16 GB or 32 GB RAM, students needing verified portable batteries, and desk access limited to North or South campuses).

Under a simple arrival-order first-fit policy, flexible students can consume scarce high-spec devices, stranding later students whose requirements can *only* be met by those machines. Even worse, before a loan distribution begins, a technician might only have time to finish one bench repair. Without clear decision support, coordinators cannot tell which pending repair will actually unlock a waiting student, or whether competing repairs produce a tie that requires a human policy decision.

We built **Loanline** to answer one operational question for campus lending coordinators:
> *"I can finish one repair before pickup. Which laptop would make a difference, and for whom?"*

---

## What It Does

1. **Pre-Distribution Repair Prioritization Table**:
   - Evaluates every `Repair` asset independently against the current recommended plan without mutating inventory.
   - Shows current vs. simulated proposal counts, net proposal gain, newly served beneficiaries, and remaining blockers.
   - Accurately identifies ties (e.g. `Rank 1 (Tie)`) and orders candidates by stable asset ID.
   - Never sums independent scenario gains: each preview makes clear that the simulated gain is conditional on finishing *only* that repair.
2. **Dual Policy Batch Allocation & Greediness Benchmark**:
   - Compares the arrival-order baseline (*"Queue order · first compatible laptop"*) and a greedy *"Least-capable compatible first"* heuristic against Loanline's bipartite matching (*"Serve most requests"*).
   - In standard benchmarks, Loanline consistently unlocks **more compatible proposals on the same fictional stock** (e.g. 2 of 4 to 3 of 4 in "The Reveal", and 1 of 4 to 2 of 4 in "Which repair first?").
3. **Coordinator Commitments & Subgraph Reservation**:
   - Distinguishes computed proposals from coordinator-confirmed pairings.
   - Once confirmed, requests and assets are reserved, and the matching engine optimizes the remaining uncommitted subgraph around them.
   - If stock changes (e.g. laptop enters repair or charger becomes missing), pairings immediately flag as `Needs review` with specific recorded reasons, preventing silent reassignments or ghost allocations.
4. **Spreadsheet Intake & Desk-Ready Handoff Export**:
   - Downloadable CSV templates for requests and inventory with atomic group rejection and row-level error reporting.
   - Desk-grouped pickup CSV export with Confirmed-Only vs. Full Plan modes and spreadsheet formula injection defense (`=`, `+`, `-`, `@`, `\t`, `\r` escaped).
5. **Transparent Rationale Inspector & Audit History**:
   - Coordinators can click any request to see recorded constraints, candidate devices, and plain-language explanations.
   - Chronological audit history log tracking all coordinator actions (`CONFIRM_PAIRING`, `RESOLVE_CONFLICT`, `RECORD_PICKUP`, `CSV_IMPORT`) with opaque identifiers.
6. **Preset Scenarios & Safe Workspace Management**:
   - Switch instantly between `"The Reveal"` (the 2 → 3 → 4 → 3 flow), `"Which repair first?"` (competing repair tie), and `"Empty Workspace"`.
   - Complete JSON backup export and import with strict schema validation; automatic v1 to v2 workspace migration.
7. **Printable Official Proposal**:
   - Formats a clean, paper-ready allocation proposal via `@media print` for physical desk handoff, clearly labeled *"PROPOSED ASSIGNMENT FOR REVIEW · NON-FINAL"*.
   - Repair previews and interactive buttons are strictly hidden during printing.

---

## Benchmarks and Operational Reveal

### Scenario 1: "The Reveal" (Stock Reassignment)
- **Baseline (Queue-first)**: Serves 2 of 4. Request Q-01 consumes high-spec 16 GB laptop LT-01, leaving Q-02 (who requires 16 GB) waiting.
- **Loanline (Augmenting Path)**: Serves 3 of 4. Reassigns Q-01 to 8 GB laptop LT-02, unblocking Q-02 while keeping Q-01 compatible.
- **Repair Preview**: Simulating completion of repair on LT-04 conditionally achieves 4 of 4.

### Scenario 2: "Which repair first?" (Competing Repair Prioritization)
- **Inputs**: 4 requests (Q1–Q4) and 5 laptops (A–E, where C, D, and E are in Repair).
- **Baseline**: 1 of 4 served.
- **Least-Capable Compatible First**: 1 of 4 served.
- **Loanline Current Plan**: 2 of 4 served (Q1 gets A, Q2 gets B).
- **Repair Candidates Evaluated**:
  - **Asset C (8 GB, verified battery)**: Unlocks Q3 (commuter needing battery) → **3 of 4 (+1 gain)**.
  - **Asset D (8 GB, unverified battery)**: **2 of 4 (+0 gain)**. Waiting requests require battery or 32 GB RAM; compatible but unlocks no additional proposal.
  - **Asset E (32 GB, unverified battery)**: Unlocks Q4 (compute student needing 32 GB RAM) → **3 of 4 (+1 gain)**.
- **The Operational Decision**: Candidates C and E tie at +1. The tool reveals the trade-off so the coordinator can consciously decide whether to unblock the commuter student (Q3) or the high-compute student (Q4).

---

## How We Built It

- **Language & Framework**: Pure TypeScript (strict mode) with React 19, bundled with Vite 6.
- **Matching Core**: Deterministic augmenting-path bipartite matching based on **transversal matroid theory** (Edmonds & Fulkerson). When requests are sorted by queue priority, the greedy addition of augmenting paths guarantees both maximum matching cardinality and the lexicographically earliest subset of served requests.
- **Design System**: Tailored to Rhythm Sanghi’s quiet utility design language (inspired by *Threadmark* and *Benchlight*):
  - Warm canvas (`#F5F4EE`), near-black text (`#1C211C`), and olive accents (`#455D45`).
  - Strict 4/8-pixel grid, 4–6 px border radii, visible keyboard focus indicators, and tabular numerals.
  - No synthetic card grids, gradients, or animated numbers.
- **Verification Engine**:
  - **Vitest**: 98 unit and oracle tests verifying compatibility rules, golden fixtures, tie-breakers, stability under array shuffling, storage migration and recovery, formula injection protection, commitment reservation and conflict detection, and a seeded exponential brute-force oracle across randomized subgraphs.
  - **Playwright**: End-to-end browser automation validating the judge route, repair comparison table, tie rankings, preview isolation, print media suppression, backup validation, commitment confirmation and conflict resolution lifecycle, CSV intake group rejection, and responsive layouts at 1440 × 900 (desktop) and 390 px (mobile).

---

## Mapping to Judging Criteria

| Judging Criterion | How Loanline Delivers | Exact Demo / Verification Moment |
| :--- | :--- | :--- |
| **Impact** | Answers the urgent operational question of which single repair unlocks a waiting student before pickup, and prevents broken promises when bench stock breaks. | Scenario 2: C and E each unlock a student (+1), while D yields +0; dynamic conflict detection flags stock breaks immediately. |
| **Originality** | Moves beyond single-device checkouts into pre-distribution multi-repair prioritization and commitment preservation around locked promises. | Distinct from inventory trackers (Auxilium, connectivIT); models pre-pickup batch planning with competing repair ties and conflict alerts. |
| **Technical Execution** | Zero-dependency TypeScript allocator, transversal matroid guarantees, subgraph optimization around commitments, formula injection protection, and a seeded exponential brute-force test oracle. | `src/test/oracle.test.ts` (25 randomized trials matching the oracle) and 98 passing unit/oracle tests. |
| **Usability** | Single-screen central work area with 340 px evidence inspector, repair candidate comparison table, CSV intake with row errors, and desk-ready pickup export. | 1440 × 900 desktop and 390 px mobile view tested in Playwright without layout breakage or overflow. |
| **Clarity of Presentation** | Structured reason codes translate graph theory into plain English explanations; clean `@media print` proposal ready for desk volunteers. | Print preview hides non-final simulations and prints only the active adopted plan. |

---

## Challenges

1. **Independent Repair Simulation without State Bleed**: Evaluating multiple repair candidates could easily leak temporary state into local storage or other rows. We implemented a pure, functional projection pipeline that runs simulations against cloned records, guaranteeing that each repair's outcome is evaluated in complete isolation.
2. **Handling Competing Repair Ties**: When two different repairs produce the same marginal gain (e.g. Asset C unblocking a commuter vs. Asset E unblocking a compute student), an automated tool must not arbitrarily hide one or pretend one is superior. We implemented explicit tie detection (`Rank 1 (Tie)`) with deterministic secondary sorting by asset ID.
3. **Accessible Explainability**: Showing *why* an assignment changed without overwhelming the coordinator required deriving structured reason codes directly from the graph snapshot rather than generic text templates.

---

## Accomplishments

- Delivered a complete, judge-ready planning desk answering *"Which repair first?"* with multi-candidate simulation, commitment preservation, and conflict resolution.
- Engineered a 100% client-side tool with zero server tracking, zero external APIs, local browser storage, and robust JSON/CSV intake/export with duplicate ID, formula injection, and capacity limit protection.
- Passed 98 unit/oracle tests and 7 Playwright browser test specs across desktop and mobile viewports with zero console errors.
- Documented full operational procedures in an Operator Guide, Pilot Invitation, Pilot Observation Protocol, Release Notes, a 90-second video walkthrough script, and an uncoached pilot script.

---

## Contributions and AI Assistance Record

- **Entrant Contributions**: Rhythm Sanghi formulated the campus lending desk domain model (pickup desks, separate charger/battery verification, and the multi-repair prioritization workflow), designed the interface layout and visual language inspired by *Threadmark* and *Benchlight*, reviewed and verified the mathematical matching logic and constraints, and conducted verification testing.
- **AI Assistance**: Google Antigravity (Gemini models) assisted with project boilerplate scaffolding, formulating pure TypeScript matching and augmenting-path algorithms, authoring Vitest unit tests, storage recovery tests, the seeded oracle test suite, and configuring Playwright browser tests. Full factual details are maintained in [docs/credits.md](credits.md).

---

## What We Learned

- **Matroid greedy properties in real life**: Proving that transversal matroids guarantee queue-order lexicographical preference provided a solid mathematical foundation for why greedy augmenting-path additions never drop an admitted borrower.
- **Operational reality vs. algorithmic purity**: In a real campus program, algorithms only produce *proposals*. A laptop marked "Ready" might still have an unrecorded sticky key or missing power cord; therefore, verification must be recorded separately from status, and human review is mandatory.

---

## What's Next & Coordinator Questions

Before any future field evaluation with campus lending desks, coordinators would need to address three open operational policy questions:
1. *What defines "Ready"?* Is battery capacity tested under load, or is visual charging sufficient?
2. *How is pickup desk access determined?* Can students travel between campuses, or must devices strictly stay at their home desk?
3. *How should repair ties be broken?* When two repairs unlock different students (e.g. C unblocking commuter Q3 vs E unblocking compute student Q4), which equity criteria should guide the decision?
