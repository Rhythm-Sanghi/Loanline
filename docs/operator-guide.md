# Loanline Operator Guide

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

## 2. Diagnosing Waiting Requests in the Inspector

When a request cannot be served, Loanline generates structured, deterministic diagnosis reason codes in the Evidence Inspector:

- **`WAITING_NO_COMPATIBLE`**: No device in the current active stock meets the student's constraints (e.g. insufficient RAM, unverified battery, or desk location mismatch).
- **`WAITING_COMPETITION`**: Compatible devices exist in stock, but all of them are actively assigned to earlier or higher-priority requests in the current batch.
- **`WAITING_MULTI_CONSTRAINT`**: Multiple simultaneous blockers prevent matching (e.g. wrong pickup campus AND missing charger verification).

**Operator Action**: Check whether the student can pick up at the other desk campus, or whether a pending bench repair matches their specific requirement.

---

## 3. Repair Comparison: "Which Repair First?"

When you have limited bench time before distribution begins (e.g. one hour before pickup), Loanline answers: **"I can finish one repair before pickup. Which laptop would make a difference, and for whom?"**

1. **Review the Repair Options Panel**:
   - Each row evaluates finishing **only that single repair** against the Recommended policy.
   - **Never Sum Scenario Gains**: Each row is an independent "what-if" branch assuming single-device completion.
2. **Understanding Competing Ties**:
   - Two competing repairs may yield the exact same numerical increase (+1 proposal), but benefit **completely different students**:
     - *Example*: Finishing Repair `C` unlocks a verified battery machine for commuter request `Q3`.
     - *Example*: Finishing Repair `E` unlocks a 32 GB machine for virtualization student `Q4`.
   - **Human Discretion**: The algorithm does not pick between students; it presents the factual trade-off so desk coordinators can make the human policy decision.
3. **Devices with No Gain**:
   - If finishing a repair produces `+0 (No gain)`, the device may be compatible with an already-served request, but swapping it unlocks no additional proposal for anyone waiting. Do not prioritize this repair when time is constrained.

---

## 4. Handoff & Printing Workflow

1. **Simulations are Non-Mutating**:
   - Triggering a repair preview does not change inventory records, local storage, or official proposals.
2. **Review-Ready Printing (`Ctrl + P` / `Cmd + P`)**:
   - Click **"Print plan"** in the top navigation bar.
   - Print media CSS (`@media print`) automatically suppresses simulation banners, form controls, and inspector panels.
   - Generates an official, paper-ready proposal clearly labeled:
     ```
     PROPOSED ASSIGNMENT FOR REVIEW · NON-FINAL
     * Exploratory repair simulations are excluded from printed proposals.
     ```
   - Desk volunteers use the paper proposal to perform physical barcode scans and equipment handoffs at pickup desks.

---

## 5. Storage, Backup & Privacy Model

- **Single-Browser Local Storage**:
  - All workspace state is stored locally in the browser profile using HTML5 `localStorage` (`loanline_workspace_v1`).
  - No remote databases, backend servers, or third-party cookies are used.
  - Clearing browser cookies/cache will reset the workspace.
- **JSON Backup & Restore**:
  - **Export JSON**: Click **"Export JSON"** to download a portable, versioned backup file (`loanline-backup-YYYY-MM-DD.json`).
  - **Import JSON**: Click **"Import JSON"** to restore a saved batch. The system strictly validates JSON syntax, entity schemas, duplicate IDs, and batch capacity limits before presenting an explicit confirmation dialog with the file's request and asset counts. Cancelling or uploading an invalid file preserves the active batch 100% intact across page reloads. The active batch is replaced only after explicit coordinator confirmation.
- **Privacy Assurance**:
  - Loanline records only anonymous request IDs (`Q-01`, `Q1`) and hardware asset tags. Borrower names, student IDs, contact info, and income data are excluded from the data model.
