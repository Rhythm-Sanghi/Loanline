# Pilot Invitation: Campus Laptop Lending Batch Planning

**To:** Lending Desk Supervisors & Campus Device Support Coordinators  
**From:** Rhythm Sanghi, Loanline Maintainer (`cs24.rhythmsanghi@svceindore.ac.in`)  
**Subject:** Invitation: 20-minute uncoached pilot of Loanline Desk (Laptop Batch Planning)  
**Status:** Confidential Review Draft · Do Not Send  

---

Dear Lending Desk Coordinator,

Before the start of each academic term, campus device lending programs face a familiar, time-sensitive bottleneck: dozens of students arrive with differing software requirements (virtualization, data science, field work), while refurbished inventory arrives in mixed states of repair across multiple campus desks. Coordinators must decide which laptops to assign, which repairs to finish first, and what promises to record before physical handoff begins.

We would like to invite you to participate in a brief, **20-minute, single-coordinator evaluation session** of **Loanline Desk**, an open-source, local-first web application designed specifically for pre-distribution batch allocation and repair triage.

### What the Session Involves
1. **Duration**: 20 minutes total (uncoached walkthrough followed by 5 minutes of structured feedback).
2. **Format**: Conducted locally in your web browser (no account creation, no sign-in, zero cloud storage).
3. **Core Tasks**:
   - Loading an anonymized batch from spreadsheet CSV.
   - Comparing repair candidates to determine which single repair unlocks the greatest gain.
   - Locking in approved assignments as reserved commitments.
   - Experiencing dynamic conflict alerts when equipment readiness changes on the bench.
   - Generating a desk-ready, paper/CSV pickup handoff roster.

### What We Need from You: An Anonymized Batch
To make the pilot as representative as possible, we invite you to test using an anonymized historical batch from a recent term (approximately **15–25 requests** and **12–20 laptops**):

- **Strict Zero-PII Protocol**:
  - **No Student Data**: Please replace student names, university roll numbers, email addresses, phone numbers, and case notes with opaque request identifiers (e.g. `REQ-001`, `REQ-002`).
  - **Hardware Tags**: Use generic asset tags or internal hardware identifiers (e.g. `LT-101`, `LT-102`).
  - **Downloadable Templates**: Two standard CSV templates (`requests` and `inventory`) will be provided in advance.

If historical records cannot be shared, we provide a realistic, pre-populated fictional scenario modeled on multi-campus distribution constraints.

### Privacy & Institutional Data Safeguards
- **100% Local-First Architecture**: Loanline runs entirely in your local browser sandbox. Neither student requirements nor inventory records are ever transmitted over the network or stored in external databases.
- **Formula Injection Defense**: All exported handoff CSV files strictly escape spreadsheet control characters (`=`, `+`, `-`, `@`, `\t`, `\r`) to ensure safe opening in Excel and Google Sheets.
- **Audit Logging**: Every action (commitment, resolution, handoff) is timestamped with opaque IDs for internal review and never tied to personal identity.

### Scheduling
We are coordinating 20-minute pilot slots during the upcoming distribution planning window. If you or a member of your lending staff would be interested in running this trial, please reply with your preferred day and time.

Thank you for your dedication to ensuring equitable hardware access for students.

Warm regards,

**Rhythm Sanghi**  
Loanline Maintainer · SVCE Indore  
*cs24.rhythmsanghi@svceindore.ac.in*
