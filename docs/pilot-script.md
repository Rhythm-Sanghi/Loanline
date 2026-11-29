# Loanline 5-Minute Pilot Interview Script

**Target Participant**: A volunteer coordinator or staff member responsible for campus laptop lending or refurbished device distribution.  
**Objective**: Understand real-world bench repair prioritization, observe uncoached trade-off decision-making between competing options (C vs. E), and identify missing physical evidence requirements.  
**Duration**: 5 minutes  
**Disclosure & Ethics**: Factual disclosure of student project status, zero data collection of student names/records, and explicit permission required before sharing any feedback or notes.

---

## 1. Introduction & Ethical Framing (45 Seconds)

> *"Hi [Name], thank you for sharing five minutes with me. I’m Rhythm Sanghi, a student at SVCE Indore. As part of a social-impact hackathon project called Loanline, I built a browser tool to help campus equipment lending desks plan distribution batches and compare bench repair options.*
>
> *We don't collect student names or private records—everything runs locally in the browser with anonymous IDs. I’d love to ask two quick operational questions and show you a simple 60-second scenario on screen to get your candid feedback."*

---

## 2. Question 1: Current Bench Repair Prioritization (60 Seconds)

> *"Before looking at the tool: Imagine you have a lending batch starting this afternoon, several students waiting on the waitlist, and three laptops sitting on the repair bench with minor issues. You have time to finish only one repair.*
>
> **How do you currently decide which device to fix first?**
>
> *(Prompts to listen for: First-come-first-served queue order? Easiest/quickest fix? High-spec device first? Specific urgent student email request?)*"

*Notes / Recorded Feedback (only with explicit permission):*
`[Record participant's response verbatim here]`

---

## 3. Uncoached Decision Exercise: Choosing Between C and E (90 Seconds)

**Operator Action**: Open Loanline at `https://rhythm-sanghi.github.io/Loanline/` with Sample 2: *"Which repair first?"* loaded. Show the *"Repair Comparison"* table.

> *"Here is a modeled four-student batch. Currently, we can only serve 2 students. We have three laptops on the repair bench: C, D, and E.*
>
> *Notice Laptop D gives +0 extra proposals—it doesn't unblock anyone waiting.*
>
> *Both Laptop C and Laptop E give +1 proposal:*
> - *Laptop C is an 8 GB laptop with a verified portable battery, which unblocks student Q3.*
> - *Laptop E is a 32 GB laptop with unverified battery, which unblocks student Q4.*
>
> **Without any coaching from me: If you had time to finish only one before pickup, which one would you choose to repair, and why?**"

*Observe without interrupting or steering:*
- Does the coordinator prioritize the student with battery portability needs (e.g. commuter, student without classroom outlet access)?
- Or do they prioritize the student needing 32 GB RAM for compute/engineering coursework?
- What trade-offs do they express out loud?

*Notes / Recorded Decision:*
`[Record choice (C or E) and rationale verbatim here]`

---

## 4. Question 2: Physical Evidence & Safety Checks (60 Seconds)

> *"In Loanline, before a laptop is marked 'Ready', we require explicit verification for charger compatibility and battery runtime. We also keep repair simulations strictly separate from the printable distribution plan.*
>
> **When a proposal is generated, what physical evidence or hardware checks do you or your team still need to see before handing the device over to a student?**
>
> *(Prompts to listen for: Visual boot test? Asset barcode scan? Power brick model check? Physical condition notes? Student signature on paper?)*"

*Notes / Recorded Hardware Checks:*
`[Record required physical evidence here]`

---

## 5. Closing & Feedback Consent (15 Seconds)

> *"Thank you so much for your time and operational insights. May I have your permission to share your anonymous feedback in our project documentation? If there are any specific details you would prefer kept private, I will exclude them entirely."*

- **Permission Granted**: Yes [ ] / No [ ]
- **Participant Role/Institution**: `[e.g., Equipment Coordinator, Campus IT Lending Desk]`
- **Date Conducted**: `[Date]`

---

## Attribution & Project Credits

- **Author & Developer**: Rhythm Sanghi (SVCE Indore · GitHub: [@Rhythm-Sanghi](https://github.com/Rhythm-Sanghi))
- **AI Assistance**: Google Antigravity (powered by Gemini models) assisted with project scaffolding, formulating TypeScript graph matching logic, generating Vitest & Playwright test suites, and drafting documentation templates. All domain models, design choices, verification reviews, and human interview records remain the author's responsibility.
