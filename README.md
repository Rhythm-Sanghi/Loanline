# Loanline

**A browser-based planning tool for campus laptop lending desks: answer the operational question — *"I can finish one repair before pickup. Which laptop would make a difference, and for whom?"***

- **Live Demo**: [https://rhythm-sanghi.github.io/Loanline/](https://rhythm-sanghi.github.io/Loanline/)
- **Repository**: [https://github.com/Rhythm-Sanghi/Loanline](https://github.com/Rhythm-Sanghi/Loanline)
- **Primary Contribution**: **Pre-distribution planning across competing repair options**, combining inspectable transversal matroid bipartite matching with independent bench repair simulations.

![Loanline Allocation Workspace](docs/screenshots/q02-selected.png)

---

## Reproducible Benchmarks

Loanline includes two built-in fictional scenarios to demonstrate transparent batch matching and competing repair trade-offs.

### Benchmark 1: "The Reveal" · Dual-Desk Scarcity (2 → 3 of 4)
- **The Problem**: Request `Q-01` (8 GB min, North) arrives first. Request `Q-02` (16 GB min, North) arrives next. Stock has one 16 GB laptop (`LT-01`) and one 8 GB laptop (`LT-02`).
- **Arrival Order Baseline**: `Q-01` greedily takes `LT-01` (16 GB). `Q-02` is left waiting because no other 16 GB laptop exists. **Result: 2 of 4 served.**
- **Loanline Recommended Matching**: Reassigns `Q-01` to `LT-02` (8 GB) and allocates `LT-01` (16 GB) to `Q-02`. **Result: 3 of 4 served — one more compatible proposal on the same stock.**
- **Single Repair Simulation**: Simulating `LT-04` (South, 8 GB, verified battery) unlocks `Q-04` (**4 of 4 proposed**).

### Benchmark 2: "Which repair first?" · Competing Repair Options
- **The Problem**: A lending desk coordinator has one hour before pickup and three laptops on the repair bench: `C`, `D`, and `E`. Which one should they fix first?
- **Recorded Stock**:
  - `A`: North, 8 GB, Ready, unverified battery.
  - `B`: South, 16 GB, Ready, unverified battery.
  - `C`: South, 8 GB, Repair, **verified portable battery**.
  - `D`: South, 8 GB, Repair, unverified battery.
  - `E`: South, 32 GB, Repair, unverified battery.
- **Recorded Requests (in queue order)**:
  - `Q1`: North or South, 8 GB min, no battery required.
  - `Q2`: North only, 8 GB min, no battery required.
  - `Q3`: South only, 8 GB min, **verified portable battery required**.
  - `Q4`: South only, **32 GB min**, no battery required.

| Policy / Repair Option | Proposed Allocations | Proposals Served | Key Operational Outcome |
| :--- | :--- | :---: | :--- |
| **Arrival-Order Baseline** | Q1 $\to$ A (Q2, Q3, Q4 wait) | **1 of 4** | Q1 takes A; North-only Q2 is stranded. |
| **Least-Capable Greedy** | Q1 $\to$ A (Q2, Q3, Q4 wait) | **1 of 4** | Q1 greedily picks lower RAM (A); Q2 is stranded. |
| **Loanline Recommended** | Q1 $\to$ B, Q2 $\to$ A | **2 of 4** | Reallocates Q1 to South machine, unlocking Q2 at North. |
| **Option C: Repair C Alone** | Q1 $\to$ B, Q2 $\to$ A, **Q3 $\to$ C** | **3 of 4** (+1) | **Unlocks Q3** (verified battery commuter). |
| **Option D: Repair D Alone** | Q1 $\to$ B, Q2 $\to$ A (Q3, Q4 wait) | **2 of 4** (+0) | **Creates no extra proposal** (waiting students need battery or 32 GB). |
| **Option E: Repair E Alone** | Q1 $\to$ B, Q2 $\to$ A, **Q4 $\to$ E** | **3 of 4** (+1) | **Unlocks Q4** (32 GB RAM student). |

> **The Coordinator's Decision**: Options `C` and `E` tie numerically (+1 proposal each), but benefit completely different students. Loanline presents the evidence side-by-side so human coordinators make the informed policy choice, rather than an opaque algorithm.

---

## 3-Step Judge Walkthrough

1. **Compare Policies & Scenarios**:
   - In **Sample 1**, click *"Queue order"* to observe 2 of 4 served, then *"Serve most requests"* to observe 3 of 4 served (+1 more proposal on same stock).
   - Use the **Scenario** selector in the header to switch to **Sample 2: Which repair first?** and observe both greedy heuristics produce 1 of 4 while Loanline produces 2 of 4.
2. **Evaluate the Repair Comparison Table**:
   - In Sample 2, view the *"Repair Comparison"* panel.
   - Note that `C` and `E` share **Rank 1 (Tie)** with `+1 proposal`, while `D` is **Rank 3** with `+0 (No gain)`.
3. **Simulate Independent Options & Verify Print Isolation**:
   - Click `Simulate` on Candidate `C`: see `Q3` newly matched.
   - Click `Simulate` on Candidate `E`: see `Q4` newly matched.
   - Open print preview (`Ctrl + P` / `Cmd + P` or *"Print plan"*): confirm the printed proposal reflects **only the adopted 2-of-4 plan** with simulation banners cleanly suppressed.

---

## Key Features

- **Dual-Policy Comparison**: Side-by-side comparison of arrival order first-fit vs. maximum-cardinality augmenting-path matching.
- **Multi-Repair Comparison Table**: Evaluates competing repair bench options independently, displaying proposal gain, newly served beneficiaries, remaining blockers, and tie ranks.
- **Evidence Inspector**: Explains every assignment or waitlist status using tested, structured reason codes (`MATCHED_REASSIGNED`, `WAITING_NO_COMPATIBLE`, `WAITING_COMPETITION`).
- **Scenario Presets & Clean Empty Slate**: Instantly switch between "The Reveal", "Which repair first?", or a completely empty workspace.
- **Versioned JSON Backup & Restore**: Download portable JSON backups and restore existing batches with strict schema validation. Corrupted files fail gracefully without altering current state.
- **Client-Side Privacy**: Zero personally identifiable information. Data is stored locally in the browser profile (`localStorage`) with no cloud sync or third-party trackers.
- **Review-Ready Printing**: CSS print rules (`@media print`) format an official allocation proposal for volunteer desk handoff, clearly marked as *"PROPOSED ASSIGNMENT FOR REVIEW · NON-FINAL"*.
- **Responsive Mobile Layout**: Fully usable at 390 px mobile viewports for floor volunteers with handheld devices.

![Repair Preview Simulation](docs/screenshots/repair-preview.png)

---

## Quick Setup & Verification

### Prerequisites
- Node.js LTS (v20+ or v22+)
- npm (v10+ or v11+)

### Installation & Local Run
```bash
# Clone the repository
git clone https://github.com/Rhythm-Sanghi/Loanline.git
cd Loanline

# Install pinned dependencies
npm ci

# Install Playwright Chromium browser binary
npx playwright install chromium

# Start local development server
npm run dev
```

### Complete Verification Suite
```bash
# 1. TypeScript static typechecking (zero errors)
npm run typecheck

# 2. Run unit tests and brute-force oracle verification (66 tests)
npm test

# 3. Production build
npm run build

# 4. Playwright E2E browser automation (desktop 1440x900 & mobile 390px)
npm run test:e2e
```

---

## Architecture Overview

```
src/
├── types/
│   └── domain.ts            # Core domain contracts (LoanRequest, LaptopAsset, RepairSimulationRow)
├── domain/
│   ├── compatibility.ts     # Pure TypeScript compatibility predicate & reason codes
│   ├── allocator.ts         # Baseline, least-capable greedy, & augmenting-path bipartite matcher
│   ├── inspector.ts         # Rationale generation & multi-repair candidate evaluator
│   └── sampleData.ts        # Presets: Golden Benchmark, Which Repair First, & Empty Workspace
├── storage/
│   └── storage.ts           # LocalStorage persistence, JSON export, and schema validation
├── components/
│   ├── Header.tsx           # Brand, scenario selector, JSON backup/restore, navigation
│   ├── PolicyComparison.tsx # Dual policy comparison cards
│   ├── PlanView.tsx         # Main allocation table & print proposal container
│   ├── RepairComparisonTable.tsx # Multi-repair candidate prioritization table
│   ├── RequestsView.tsx     # Privacy-first request management form & table
│   ├── InventoryView.tsx    # Refurbished stock tracker with verification flags
│   ├── Inspector.tsx        # 340 px evidence and constraint inspector panel
│   ├── RepairPreviewDrawer.tsx # Amber non-mutating repair preview banner
│   └── ConfirmModal.tsx     # Accessible confirmation dialog with focus trap
├── styles/
│   ├── variables.css        # Rhythm Sanghi warm utility design tokens
│   ├── main.css             # Component layout, table rules, and 390px responsiveness
│   └── print.css            # Clean black-and-white print proposal stylesheet
└── test/
    ├── compatibility.test.ts # Edge condition and multi-constraint unit tests
    ├── allocator.test.ts     # Both benchmark fixtures, least-capable heuristic, tie-breaking
    ├── inspector.test.ts     # Multi-repair evaluations, ties, preview non-mutation, charger checks
    ├── storage.test.ts       # Serialization, JSON backup/restore validation, corruption recovery
    └── oracle.test.ts        # Seeded exponential brute-force oracle (15 trials)
```

---

## Documentation Links

- **[docs/operator-guide.md](docs/operator-guide.md)**: Volunteer coordinator operational guide covering inventory verification, waiting requests, repair comparison, and print handoff.
- **[docs/video-script.md](docs/video-script.md)**: 90-second video walkthrough script covering the matching problem, C vs. D vs. E repair trade-off, and print isolation.
- **[docs/pilot-script.md](docs/pilot-script.md)**: 5-minute uncoached interview script for campus lending coordinators with attribution and ethics.
- **[docs/algorithm.md](docs/algorithm.md)**: Formal mathematical specification, transversal matroid proof sketch, worked sample, and guarantees.
- **[docs/devpost.md](docs/devpost.md)**: Complete Devpost hackathon project submission draft mapped to judging criteria.
- **[docs/credits.md](docs/credits.md)**: Contributor attribution, factual record of AI assistance, and design references.

---

## License

MIT License. See [LICENSE](LICENSE).

