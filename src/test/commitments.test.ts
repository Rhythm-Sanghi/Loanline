import { describe, it, expect } from 'vitest';
import {
  evaluateCommitment,
  validateAndConfirmPairing,
  computeAllocationsAroundCommitments,
} from '../domain/commitments';
import {
  WHICH_REPAIR_FIRST_REQUESTS,
  WHICH_REPAIR_FIRST_LAPTOPS,
} from '../domain/sampleData';
import { Commitment, LaptopAsset } from '../types/domain';

describe('Commitments, Conflict Detection & Handoff', () => {
  it('validates and creates a commitment for a compatible proposal', () => {
    const res = validateAndConfirmPairing(
      'Q2',
      'A',
      WHICH_REPAIR_FIRST_REQUESTS,
      WHICH_REPAIR_FIRST_LAPTOPS,
      []
    );

    expect(res.success).toBe(true);
    expect(res.commitment).toBeDefined();
    expect(res.commitment?.requestId).toBe('Q2');
    expect(res.commitment?.assetId).toBe('A');
    expect(res.commitment?.status).toBe('CONFIRMED');
    expect(res.historyEntry).toBeDefined();
    expect(res.historyEntry?.actionType).toBe('CONFIRM_PAIRING');
  });

  it('rejects stale or incompatible confirmation attempt', () => {
    // Q4 requires 32 GB RAM, asset A only has 8 GB
    const res = validateAndConfirmPairing(
      'Q4',
      'A',
      WHICH_REPAIR_FIRST_REQUESTS,
      WHICH_REPAIR_FIRST_LAPTOPS,
      []
    );

    expect(res.success).toBe(false);
    expect(res.error).toContain('Cannot confirm pairing');
  });

  it('rejects duplicate commitment on already confirmed request or asset', () => {
    const existingCommitment: Commitment = {
      id: 'COM-1',
      requestId: 'Q2',
      assetId: 'A',
      confirmedAt: '2026-11-20T10:00:00Z',
      status: 'CONFIRMED',
    };

    const res1 = validateAndConfirmPairing(
      'Q2',
      'B',
      WHICH_REPAIR_FIRST_REQUESTS,
      WHICH_REPAIR_FIRST_LAPTOPS,
      [existingCommitment]
    );
    expect(res1.success).toBe(false);
    expect(res1.error).toContain('already has an active commitment');

    const res2 = validateAndConfirmPairing(
      'Q1',
      'A',
      WHICH_REPAIR_FIRST_REQUESTS,
      WHICH_REPAIR_FIRST_LAPTOPS,
      [existingCommitment]
    );
    expect(res2.success).toBe(false);
    expect(res2.error).toContain('already committed or picked up (Request Q2)');
  });

  it('reserves confirmed pair and computes recommendation around it', () => {
    // In WHICH_REPAIR_FIRST: requests are Q1, Q2, Q3, Q4. Laptops: A (8GB North), B (16GB South).
    // Confirm Q2 -> A.
    // Remaining uncommitted request Q1 (flexible, needs 8GB) can now take B (16GB South).
    // Q3 and Q4 remain waiting.
    const commitment: Commitment = {
      id: 'COM-1',
      requestId: 'Q2',
      assetId: 'A',
      confirmedAt: '2026-11-20T10:00:00Z',
      status: 'CONFIRMED',
    };

    const batch = computeAllocationsAroundCommitments(
      WHICH_REPAIR_FIRST_REQUESTS,
      WHICH_REPAIR_FIRST_LAPTOPS,
      [commitment],
      'recommended'
    );

    expect(batch.confirmedCount).toBe(1);
    expect(batch.needsReviewCount).toBe(0);
    expect(batch.proposedCount).toBe(1); // Q1 gets B
    expect(batch.waitingCount).toBe(2); // Q3, Q4 wait
    expect(batch.totalServedOrCommitted).toBe(2);

    const q2Outcome = batch.combinedOutcomes.find((o) => o.requestId === 'Q2');
    expect(q2Outcome?.state).toBe('CONFIRMED');
    expect(q2Outcome?.assetId).toBe('A');

    const q1Outcome = batch.combinedOutcomes.find((o) => o.requestId === 'Q1');
    expect(q1Outcome?.state).toBe('PROPOSED');
    expect(q1Outcome?.assetId).toBe('B');
  });

  it('detects "Needs review" when confirmed asset is marked as Repair', () => {
    const commitment: Commitment = {
      id: 'COM-1',
      requestId: 'Q2',
      assetId: 'A',
      confirmedAt: '2026-11-20T10:00:00Z',
      status: 'CONFIRMED',
    };

    // Mark asset A as Repair
    const modifiedLaptops: LaptopAsset[] = WHICH_REPAIR_FIRST_LAPTOPS.map((l) =>
      l.id === 'A' ? { ...l, status: 'Repair' as const } : l
    );

    const evaluated = evaluateCommitment(commitment, WHICH_REPAIR_FIRST_REQUESTS, modifiedLaptops);
    expect(evaluated.status).toBe('NEEDS_REVIEW');
    expect(evaluated.conflictReason).toContain('Device in Repair');

    // Run batch allocation around this conflicted commitment
    const batch = computeAllocationsAroundCommitments(
      WHICH_REPAIR_FIRST_REQUESTS,
      modifiedLaptops,
      [evaluated],
      'recommended'
    );

    expect(batch.needsReviewCount).toBe(1);
    const q2Outcome = batch.combinedOutcomes.find((o) => o.requestId === 'Q2');
    expect(q2Outcome?.state).toBe('NEEDS_REVIEW');
    expect(q2Outcome?.conflictReason).toContain('Device in Repair');
    // Conflicted asset is not reused by Q1
    expect(q2Outcome?.assetId).toBe('A');
  });

  it('detects "Needs review" when charger becomes unverified', () => {
    const commitment: Commitment = {
      id: 'COM-1',
      requestId: 'Q2',
      assetId: 'A',
      confirmedAt: '2026-11-20T10:00:00Z',
      status: 'CONFIRMED',
    };

    const modifiedLaptops: LaptopAsset[] = WHICH_REPAIR_FIRST_LAPTOPS.map((l) =>
      l.id === 'A' ? { ...l, chargerVerified: 'no' as const } : l
    );

    const evaluated = evaluateCommitment(commitment, WHICH_REPAIR_FIRST_REQUESTS, modifiedLaptops);
    expect(evaluated.status).toBe('NEEDS_REVIEW');
    expect(evaluated.conflictReason).toContain('Charger unverified');
  });

  it('distinguishes proposal and confirmation from completed pickup', () => {
    const commitment: Commitment = {
      id: 'COM-1',
      requestId: 'Q2',
      assetId: 'A',
      confirmedAt: '2026-11-20T10:00:00Z',
      status: 'CONFIRMED',
    };

    const batchConfirmed = computeAllocationsAroundCommitments(
      WHICH_REPAIR_FIRST_REQUESTS,
      WHICH_REPAIR_FIRST_LAPTOPS,
      [commitment],
      'recommended'
    );

    // Confirmation alone must NEVER increment completed pickups
    expect(batchConfirmed.pickedUpCount).toBe(0);

    // Explicitly record physical pickup
    const pickedUpCommitment: Commitment = {
      ...commitment,
      status: 'PICKED_UP',
      pickedUpAt: new Date().toISOString(),
    };

    const batchPickedUp = computeAllocationsAroundCommitments(
      WHICH_REPAIR_FIRST_REQUESTS,
      WHICH_REPAIR_FIRST_LAPTOPS,
      [pickedUpCommitment],
      'recommended'
    );

    expect(batchPickedUp.pickedUpCount).toBe(1);
  });

  it('guarantees that a completed pickup cannot become an available assignment through ordinary edits', () => {
    // 1. Initial completed pickup for Q2 -> A
    const pickedUpCommitment: Commitment = {
      id: 'COM-Q2-A',
      requestId: 'Q2',
      assetId: 'A',
      confirmedAt: '2026-11-20T10:00:00Z',
      status: 'PICKED_UP',
      pickedUpAt: '2026-11-20T11:00:00Z',
    };

    // 2. Ordinary edit to request: Q2 RAM increased to 32 GB, desk changed to South, battery required
    const editedRequests = WHICH_REPAIR_FIRST_REQUESTS.map((r) =>
      r.id === 'Q2'
        ? { ...r, minRamGb: 32 as const, allowedDesks: ['South'], batteryRequired: true }
        : r
    );

    // 3. Ordinary edit to laptop: A status set to Repair, RAM set to 32 GB, charger unverified
    const editedLaptops: LaptopAsset[] = WHICH_REPAIR_FIRST_LAPTOPS.map((l) =>
      l.id === 'A'
        ? { ...l, status: 'Repair' as const, ramGb: 32 as const, chargerVerified: 'no' as const }
        : l
    );

    // Evaluate commitment after ordinary edits
    const evaluated = evaluateCommitment(pickedUpCommitment, editedRequests, editedLaptops);
    // Completed pickup status MUST be preserved
    expect(evaluated.status).toBe('PICKED_UP');
    expect(evaluated.conflictReason).toBeUndefined();

    // Compute batch allocation around this completed pickup
    const batch = computeAllocationsAroundCommitments(
      editedRequests,
      editedLaptops,
      [evaluated],
      'recommended'
    );

    // Asset A MUST NOT be available for assignment to any other request
    expect(batch.pickedUpCount).toBe(1);
    const assignedLaptops = batch.combinedOutcomes.map((o) => o.assetId);
    // Asset A is assigned ONLY to Q2 as completed pickup
    expect(assignedLaptops.filter((id) => id === 'A')).toHaveLength(1);
    const q2Outcome = batch.combinedOutcomes.find((o) => o.requestId === 'Q2');
    expect(q2Outcome?.state).toBe('PICKED_UP');
    expect(q2Outcome?.assetId).toBe('A');

    // Neither Q1, Q3, nor Q4 can receive asset A
    const otherOutcomes = batch.combinedOutcomes.filter((o) => o.requestId !== 'Q2');
    expect(otherOutcomes.some((o) => o.assetId === 'A')).toBe(false);

    // Any attempt to pair asset A or request Q2 with anything else is strictly rejected
    const pairAttempt1 = validateAndConfirmPairing(
      'Q1',
      'A',
      editedRequests,
      editedLaptops,
      [pickedUpCommitment]
    );
    expect(pairAttempt1.success).toBe(false);
    expect(pairAttempt1.error).toContain('already committed or picked up');

    const pairAttempt2 = validateAndConfirmPairing(
      'Q2',
      'B',
      editedRequests,
      editedLaptops,
      [pickedUpCommitment]
    );
    expect(pairAttempt2.success).toBe(false);
    expect(pairAttempt2.error).toContain('already has an active commitment or completed pickup');
  });
});
