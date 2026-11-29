# Loanline Desk Operator Guide

**A practical guide for volunteer coordinators and lending desk staff conducting pre-distribution laptop batch planning.**

---

## 1. Physical Verification Before Allocation

Loanline operates on recorded device snapshots. Because refurbished laptops often possess undocumented hardware quirks, **physical readiness must be verified before marking an asset as "Ready"**:

1. **Physical Status vs. Verification Flags**:
   - **Status (`Ready`, `Repair`, `Held`)**: Indicates whether the device is mechanically and electronically functional.
   - **Charger Verified (`yes` / `no`)**: Indicates whether an OEM-compliant, tested power adapter is physically paired with the asset. If unverified, Loanline **strictly blocks assignment**, regardless of device status.
   - **Battery Verified (`yes` / `no`)**: Indicates whether the battery holds at least 3 hours of operational runtime under load. If unverified, the asset can only be assigned to requests marked with `batteryRequired: false`.
2. **Handling Defective Hardware**:
   - If an asset on the bench has a broken hinge, damaged screen, or failing drive, mark its status as **`Repair`**.
   - If an asset is reserved for administrative or emergency backup, mark its status as **`Held`**.

---

## 2. Spreadsheet Intake (CSV Import & Templates)

When bringing in real-world lending batches from campus spreadsheets:

1. **Download Official CSV Templates**:
   - Click **"Intake CSV"** in the top navigation bar.
   - Download the **Requests Template** or **Inventory Template** with pre-formatted column headers and fictional example rows.
2. **Required Columns**:
   - **Requests**: `id,queueTimestamp,allowedDesks,minRamGb,batteryRequired`
   - **Inventory**: `id,pickupDesk,ramGb,chargerVerified,batteryVerified,status`
3. **Atomic Group Rejection & Row Errors**:
   - Loanline strictly validates all fields (supported RAM: 4/8/16/32 GB, desk locations: North/South, ISO timestamps, boolean flags, duplicate IDs).
   - If **any** row has an error, the import is rejected as a whole with actionable, row-specific messages. The active workspace remains completely untouched until all errors are fixed.
4. **Replace vs. Append Modes**:
   - Choose **"Replace active batch"** for a new term dispatch.
   - Choose **"Append to batch"** to add supplemental requests or walk-in donations.

---

## 3. Diagnosing Waiting Requests in the Inspector

When a request cannot be served, Loanline generates structured, deterministic diagnosis reason codes in the Evidence Inspector:

- **`WAITING_NO_COMPATIBLE`**: No device in active stock meets the student's constraints (e.g. insufficient RAM, unverified battery, or desk location mismatch).
- **`WAITING_COMPETITION`**: Compatible devices exist in stock, but all of them are actively assigned to earlier or higher-priority requests in the current batch.
- **`WAITING_MULTI_CONSTRAINT`**: Multiple simultaneous blockers prevent matching (e.g. wrong pickup campus AND missing charger verification).

**Operator Action**: Check whether the student can pick up at the other desk campus, or whether a pending bench repair matches their specific requirement.

---

## 4. Preserving Commitments & Resolving Conflicts

As students confirm arrangements or inventory changes on the physical bench:

1. **Confirming a Pairing**:
   - An algorithmic proposal is non-binding. When a student confirms pickup, click **"Confirm"** on their row.
   - The row badge turns green (**`Confirmed`**), and the pairing is locked as a reserved commitment.
   - The allocator automatically removes both the request and laptop from the pool and optimizes the remaining requests around your locked commitments.
2. **Detecting Inventory Conflicts (`Needs review`)**:
   - If a confirmed laptop is moved to `Repair`, its charger becomes missing, or its battery degrades, Loanline **never silently reassigns** the student or reuses the broken device.
   - The pairing immediately transitions to **`Needs review`** with a specific human-readable reason (e.g. *"Inventory constraint changed: Device in Repair"*).
3. **Resolving a Conflict**:
   - Click **"Resolve"** on the conflicted row to release the commitment back to the unassigned queue for fresh algorithmic rematching.
4. **Recording Physical Pickup**:
   - When the student physically presents ID and collects the device at the desk, click **"Pickup"**.
   - Completed pickups are tracked separately from tentative proposals and active commitments.

---

## 5. Repair Comparison: "Which Repair First?"

When bench time is limited before distribution (e.g. one hour before pickup), Loanline answers: **"I can finish one repair before pickup. Which laptop would make a difference, and for whom?"**

1. **Review the Repair Options Panel**:
   - Evaluates finishing **only that single repair** against the Recommended policy, keeping existing commitments reserved.
   - **Never Sum Scenario Gains**: Each row is an independent "what-if" branch assuming single-device completion.
2. **Understanding Competing Ties**:
   - Two repairs may yield equal numerical increases (+1 proposal), but benefit **completely different students** (e.g. commuter battery need vs. 32 GB virtualization need).
   - **Human Discretion**: The algorithm presents the factual trade-off so desk coordinators make the human policy decision.
3. **Devices with No Gain**:
   - If finishing a repair produces `+0 (No gain)`, the device creates no additional proposal for waiting students. Do not prioritize it under time pressure.

---

## 6. Pickup Handoff & Desk Export

1. **Desk-Ready CSV Handoff**:
   - Click **"Pickup CSV"** in the top navigation bar.
   - **Confirmed Handoff Only** (Recommended for physical desk): Strictly includes only confirmed commitments and recorded pickups. Excludes provisional proposals and conflicted rows so volunteers never dispense unverified equipment.
   - **Full Allocation Plan**: Generates a complete roster of all batch states for administrative review.
2. **Spreadsheet Formula Injection Defense**:
   - All exported CSV cells escape formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`) with a single quote (`'`), ensuring safety in Excel and Google Sheets.
3. **Printable Roster (`Ctrl + P` / `Cmd + P`)**:
   - Click **"Print plan"** for clean paper distribution sheets. Print CSS hides simulation banners, interactive controls, and inspector cards.

---

## 7. Audit History & Traceability

- Click **"History"** in the top header to inspect the chronological audit log.
- Displays every coordinator action: `CONFIRM_PAIRING`, `RELEASE_COMMITMENT`, `RESOLVE_CONFLICT`, `RECORD_PICKUP`, and `CSV_IMPORT`.
- Uses opaque request and asset identifiers with exact timestamps for internal accountability.

---

## 8. Storage, Backup & Privacy Model

- **Local-First Browser Storage**:
   - Stored in browser `localStorage` (`loanline_workspace_v2`). No servers, cloud databases, or third-party tracking.
- **Portable JSON Backup & Restore**:
   - **Export JSON**: Downloads a versioned JSON backup (`loanline-backup-YYYY-MM-DD.json`).
   - **Import JSON**: Validates file structure, schema version, duplicate IDs, and capacity limits before showing a confirmation modal with exact counts.
- **Strict Zero-PII Policy**:
   - Student names, student IDs, contact details, and case notes are strictly excluded from the data model. Use opaque codes only.
