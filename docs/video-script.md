# Loanline 90-Second Demonstration Video Script

**Target Duration**: 85–90 seconds  
**Tone**: Direct, operational, and focused on coordinator decision-making.  
**Audience**: Hackathon judges & campus equipment coordinators.  
*Note: All results shown are proposals computed on fictional benchmark fixtures.*

---

## Storyboard & Narration

### [0:00 – 0:25] The Matching Problem on Arrival Order
- **Visual**: Open Loanline at `https://rhythm-sanghi.github.io/Loanline/`. Select Scenario 2: *"Which repair first?"*.
- **Screen Action**: Point to the two policy cards:
  - Baseline Heuristic: **1 of 4** served.
  - Recommended Matching: **2 of 4** served (+1 more on same stock).
- **Spoken Narration**:
  > *"Every semester, campus laptop lending desks distribute refurbished devices to students with specific academic needs. But when laptops are assigned in arrival order, flexible borrowers often take the few versatile machines, leaving later students stranded.*
  >
  > *In this four-request batch, student Q1 arrives first and can use either desk. Taking laptops in arrival order gives North laptop A to Q1, stranding student Q2 who can only pick up at North.*
  >
  > *Loanline’s augmenting-path matcher reassigns Q1 to South laptop B, preserving laptop A for Q2. That unlocks two compatible proposals instead of one on the exact same stock."*

---

### [0:25 – 0:55] The Pre-Distribution Repair Puzzle (C vs. D vs. E)
- **Visual**: Scroll to the *"Repair Comparison · Which repair first?"* panel.
- **Screen Action**: Highlight the three repair candidates:
  - Candidate `C`: South, 8 GB, verified battery. Rank 1 (Tie), `2 → 3` (+1 proposal, newly matched: Q3).
  - Candidate `E`: South, 32 GB, unverified battery. Rank 1 (Tie), `2 → 3` (+1 proposal, newly matched: Q4).
  - Candidate `D`: South, 8 GB, unverified battery. Rank 3, `2 → 2` (+0 proposals).
- **Spoken Narration**:
  > *"Now imagine you are the desk coordinator with one hour before pickup starts. You have three laptops on the repair bench—C, D, and E—and time to finish exactly one. Which one makes a difference, and for whom?*
  >
  > *Loanline simulates each repair independently without mutating your saved records:*
  >
  > *Look at Laptop D: even if you repair it, it produces zero additional proposals because our waiting students need verified battery or 32 GB RAM.*
  >
  > *Now look at C and E: finishing C unlocks student Q3 who needs a verified battery. Finishing E unlocks student Q4 who needs 32 GB RAM."*

---

### [0:55 – 1:15] The Tie & Who Benefits
- **Visual**: Click `Simulate` on Candidate `C`. Show the amber banner and click row `Q3` in the Evidence Inspector.
- **Screen Action**: Close preview `C`, then click `Simulate` on Candidate `E`. Show row `Q4` in the Evidence Inspector.
- **Spoken Narration**:
  > *"Notice that both C and E yield the exact same numerical gain: +1 proposal. But they benefit completely different students. Laptop C helps the commuter student who cannot attend class without battery mobility. Laptop E helps the computer science student who needs virtualization capacity.*
  >
  > *An algorithm shouldn’t make this choice in the dark. Loanline presents the evidence side-by-side so coordinators see who benefits before touching a screwdriver."*

---

### [1:15 – 1:30] Safe Verification & Print Handoff
- **Visual**: Press `Print plan` or trigger print preview. Show that the printed sheet reflects only the adopted plan (2 of 4) and suppresses the exploratory simulation.
- **Spoken Narration**:
  > *"When the coordinator chooses, closing the simulation restores the active plan instantly. Clicking 'Print plan' generates an official verification sheet for desk volunteers—keeping what-if experiments strictly isolated from the physical handoff.*
  >
  > *Transparent batch allocation, independent repair comparisons, and zero data tracking. That’s Loanline."*

---

## Technical Recording Checklist for Entrant
- [ ] Record at 1920 × 1080 (1080p) or 1440 × 900.
- [ ] Show browser address bar at `https://rhythm-sanghi.github.io/Loanline/` or clean desktop view.
- [ ] Mouse cursor visible with clear clicks on Scenario dropdown, Simulate buttons, and Print plan.
- [ ] Audio clearly enunciated; no background music that obscures speech.
- [ ] Video duration strictly under 90 seconds.
