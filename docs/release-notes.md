# Loanline Desk Release Notes

All notable changes to the **Loanline** project are documented here.

---

## [2.0.0] - Loanline Desk Upgrade (2026-11-29)

### Overview
Loanline Desk transforms Loanline from a static allocation visualizer into an operational pre-distribution planning desk for campus device lending programs. Coordinators can now ingest batches from spreadsheets, reserve locked commitments, simulate single-repair priorities around existing promises, resolve real-time equipment breaks, and export clean, formula-protected pickup rosters.

### New Features & Enhancements

#### 1. Spreadsheet Intake & Validation Engine (`src/domain/csv.ts`, `src/components/CsvIntakeModal.tsx`)
- **Downloadable CSV Templates**: Provides built-in requests and inventory CSV templates with documented headers and fictional examples.
- **Group Rejection with Row-Level Feedback**: Validates every cell (IDs, ISO timestamps, desk locations, RAM tiers, battery flags, and status values). If any row contains errors, the import is rejected as a whole with specific row numbers and messages, protecting the active workspace.
- **Replace vs. Append Modes**: Supports replacing the active batch or appending new requests/laptops up to supported prototype limits (100 items).
- **Spreadsheet Formula Injection Defense**: All exported cells sanitize control prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`) by prepending a single quote (`'`), preventing malicious formula execution in Excel or Google Sheets.

#### 2. Coordinator Commitments & Conflict Resolution (`src/domain/commitments.ts`, `src/components/PlanView.tsx`)
- **Proposals vs. Confirmed Commitments**: Explicit distinction between an algorithmic proposal and a coordinator-approved commitment.
- **Subgraph Optimization Around Commitments**: Once confirmed, assets and requests are reserved and removed from the active bipartite graph. The augmenting-path maximum matching algorithm computes the optimal plan for remaining uncommitted requests.
- **Dynamic Conflict Alerts (`NEEDS_REVIEW`)**: If a confirmed asset is placed in repair, has its charger or battery unverified, or experiences an incompatible spec edit, Loanline immediately flags the pairing as `Needs review` with a human-readable reason. The coordinator is alerted without silent reassignments or ghost allocations.
- **Explicit Resolution Actions**: Provides one-click `Resolve` (release commitment back to dynamic queue for rematching) and `Pickup` (record physical equipment handoff).

#### 3. Audit History & Event Logging (`src/components/BatchHistoryModal.tsx`)
- **Chronological Event Log**: Tracks coordinator lifecycle events (`CONFIRM_PAIRING`, `RELEASE_COMMITMENT`, `RESOLVE_CONFLICT`, `RECORD_PICKUP`, `CSV_IMPORT`).
- **Opaque Identification**: Logs event timestamps, request codes, and asset tags without storing personal student data.

#### 4. Desk-Ready Pickup Export (`src/components/PickupExportModal.tsx`)
- **Desk-Grouped Roster**: Groups records by physical distribution desk (e.g. North Desk, South Desk).
- **Two Export Scopes**:
  - *Confirmed Handoff Only* (Recommended for physical desk): Strictly excludes algorithmic proposals and conflicted rows.
  - *Full Allocation Plan*: Comprehensive record of all batch states for supervisor audits.
- **Simulation Exclusion**: Exploratory repair "what-if" simulations are strictly excluded from all export files.

#### 5. Storage Schema Migration (`src/storage/storage.ts`)
- **Version 2 Schema**: Automatically migrates v1 workspaces and backups to v2, initializing commitment and history arrays with complete data preservation.
- **Zero-Data-Loss Fallback**: Corrupted or incompatible saves safely surface actionable messages without destroying recoverable batch records.

---

### Known Limitations

1. **Single-Batch Planning Model**:
   - Loanline Desk is engineered for discrete pre-distribution batches (e.g. 15–50 devices for start-of-term dispatch). Continuous inventory streaming across rolling academic quarters requires periodic batch intake.
2. **Single-Coordinator Workflow**:
   - Designed for one active coordinator operating in one browser workspace. Multi-coordinator simultaneous live-editing is not supported.
3. **No Borrower PII**:
   - Loanline intentionally excludes student names, identification numbers, emails, phone numbers, and case notes. All records must use anonymous request codes.
4. **Manual Sync Across Multiple Tabs**:
   - Workspace state is persisted locally via HTML5 `localStorage`. Opening multiple tabs of Loanline simultaneously in the same browser profile does not perform automatic reactive cross-tab synchronization. Work should be conducted in a single active window.

---

## [1.2.0] - Backup Validation & Restore Safety (2026-11-29)

- Schema verification and structural validation before prompting restore confirmation.
- Explicit confirmation modal displaying incoming request and laptop counts.
- Strict duplicate ID rejection and batch boundary enforcement.
- Safe cancellation preserving current batch intact across page reloads.

---

## [1.1.0] - Repair Comparison & Public Demo Hardening (2026-11-22)

- Added second benchmark scenario: *"Which repair first?"* with competing repair candidates.
- Evaluates independent single-device repair gains against recommended allocation.
- Dynamic inspector derivation for Q-02 Reveal, updating or disappearing upon input changes.
- Print media styling (`@media print`) isolating adopted plan and hiding exploratory preview banners.

---

## [1.0.0] - Initial Release (2026-11-22)

- Bipartite matching allocator based on augmenting paths (Ford-Fulkerson style).
- Baseline FIFO heuristic vs. Global Maximum Matching comparison.
- Evidence Inspector explaining compatibility constraints and reallocation trade-offs.
- Fictional 4-request, 4-laptop judging scenario (*The Reveal*).
