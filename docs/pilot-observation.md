# Loanline Desk Pilot Observation Protocol & Scoring Sheet

**Evaluation Type**: Single-Coordinator Uncoached Usability & Workflow Assessment  
**Session Length**: 20 minutes (15 min active scenario + 5 min debrief)  
**Participant**: Lending Desk Coordinator / Volunteer Dispatcher  
**Observer**: Study Facilitator  
**Software Target**: Loanline Desk v2.0.0  

---

## 1. Protocol Instructions for Observer

1. **Silence During Active Execution**: Do not explain features or guide navigation unless the participant is completely blocked for > 60 seconds (record as "Assisted").
2. **Timing**: Start the timer when the coordinator begins reading each task prompt. Stop when the task outcome is achieved or abandoned.
3. **Observation Focus**: Note mouse hesitations, navigation missteps, confusion with terminology, and verbalized "think-aloud" reactions.
4. **Data Logging**: Record numerical task completion time, pass/fail state, and qualitative observations.

---

## 2. Timed Assessment Tasks

### Task 1: Spreadsheet Intake (CSV Import)
- **Prompt**: *"Download the requests template, review its columns, and import the sample 10-request CSV file into Loanline as a new batch."*
- **Expected Time**: 2 minutes 30 seconds (Benchmark: < 3:00)
- **Success Criteria**:
  1. Participant successfully opens the **"Intake CSV"** modal.
  2. Participant locates and downloads the CSV template.
  3. Participant selects target **"Requests"** and mode **"Replace active batch"**.
  4. File is uploaded, parsed without blocking errors, and applied to the workspace.
- **Observed Time**: `____ min ____ sec`
- **Result**: [ ] Unassisted Pass &nbsp;&nbsp; [ ] Assisted Pass &nbsp;&nbsp; [ ] Incomplete
- **Notes & Friction Points**:

---

### Task 2: Compare Repair Candidates ("Which Repair First?")
- **Prompt**: *"Review the pending bench repairs. Identify which laptop would unlock the greatest number of served students, and inspect who would benefit from it."*
- **Expected Time**: 2 minutes (Benchmark: < 2:30)
- **Success Criteria**:
  1. Participant locates the **"Repair Comparison"** table below the allocation plan.
  2. Participant correctly identifies candidate ranking (recognizes ties and zero-gain repairs).
  3. Participant clicks **"Simulate"** on a top-ranked candidate.
  4. Participant identifies which student is newly served in the preview banner and inspector without mistaking it for a finalized plan change.
  5. Participant explicitly closes the repair preview.
- **Observed Time**: `____ min ____ sec`
- **Result**: [ ] Unassisted Pass &nbsp;&nbsp; [ ] Assisted Pass &nbsp;&nbsp; [ ] Incomplete
- **Notes & Friction Points**:

---

### Task 3: Confirm One Commitment
- **Prompt**: *"A student has verbally agreed to pickup terms. Lock in the assignment for request Q2 so that the algorithm will not reassign this laptop during future adjustments."*
- **Expected Time**: 1 minute (Benchmark: < 1:30)
- **Success Criteria**:
  1. Participant locates row `Q2` in the Allocation Table.
  2. Participant clicks **"Confirm"** on the pairing action.
  3. Participant verifies that the badge updates to **"Confirmed"** and table header displays `1 Confirmed`.
  4. Participant notes that the device is now reserved and will remain locked across graph recalculations.
- **Observed Time**: `____ min ____ sec`
- **Result**: [ ] Unassisted Pass &nbsp;&nbsp; [ ] Assisted Pass &nbsp;&nbsp; [ ] Incomplete
- **Notes & Friction Points**:

---

### Task 4: Handle an Unexpected Stock Change
- **Prompt**: *"The technician discovers that confirmed asset A has a swollen battery on the bench and must enter repair. Mark asset A as Repair in Inventory, return to the plan, and observe how Loanline alerts you."*
- **Expected Time**: 2 minutes (Benchmark: < 2:30)
- **Success Criteria**:
  1. Participant switches to the **"Inventory"** tab.
  2. Participant edits asset `A` and sets status to **`Repair`**.
  3. Participant saves edits and navigates back to **"Plan & Allocation"**.
  4. Participant immediately notices the red **"Needs review"** badge and header conflict alert.
  5. Participant reads the explicit conflict explanation: *"Inventory constraint changed: Device in Repair"*.
  6. Participant uses the **"Resolve"** button to release the broken promise rather than ignoring the alert.
- **Observed Time**: `____ min ____ sec`
- **Result**: [ ] Unassisted Pass &nbsp;&nbsp; [ ] Assisted Pass &nbsp;&nbsp; [ ] Incomplete
- **Notes & Friction Points**:

---

### Task 5: Export Desk-Ready Pickup Handoff
- **Prompt**: *"Generate a clean CSV handoff sheet for student pickup volunteers that contains only verified, active equipment."*
- **Expected Time**: 1 minute 30 seconds (Benchmark: < 2:00)
- **Success Criteria**:
  1. Participant clicks **"Pickup CSV"** in the header.
  2. Participant confirms that **"Confirmed Handoff Only"** is selected.
  3. Participant inspects the breakdown summary by desk (North vs. South).
  4. Participant downloads the CSV file and confirms simulated repairs and unassigned rows are excluded.
- **Observed Time**: `____ min ____ sec`
- **Result**: [ ] Unassisted Pass &nbsp;&nbsp; [ ] Assisted Pass &nbsp;&nbsp; [ ] Incomplete
- **Notes & Friction Points**:

---

## 3. Post-Task Usability Debrief (5 Minutes)

Rate each statement from **1 (Strongly Disagree)** to **5 (Strongly Agree)**:

1. *"It was immediately clear which assignments were tentative proposals versus locked commitments."*  
   Score: `[ 1 | 2 | 3 | 4 | 5 ]` — Notes:
2. *"When inventory broke on the bench, I trusted that Loanline would prevent double-assigning or silently dropping the student."*  
   Score: `[ 1 | 2 | 3 | 4 | 5 ]` — Notes:
3. *"The repair comparison made it simple to justify which laptop to fix first before pickup begins."*  
   Score: `[ 1 | 2 | 3 | 4 | 5 ]` — Notes:
4. *"The downloadable CSV templates and row-level intake errors gave me confidence that bad data would not corrupt my batch."*  
   Score: `[ 1 | 2 | 3 | 4 | 5 ]` — Notes:
5. *"The pickup export format is directly usable by student volunteers working at physical distribution tables."*  
   Score: `[ 1 | 2 | 3 | 4 | 5 ]` — Notes:

### Open Feedback Questions
- *Which part of the workflow felt most uncertain or required double-checking?*
- *What information do desk volunteers ask for during pickup that was missing from the handoff CSV?*
- *How does this compare to your current spreadsheet or whiteboard workflow during dispatch?*
