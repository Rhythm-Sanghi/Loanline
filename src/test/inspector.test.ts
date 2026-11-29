import { describe, it, expect } from 'vitest';
import {
  explainRequest,
  simulateRepairPreview,
  evaluateAllRepairCandidates,
  isSampleRevealApplicable,
} from '../domain/inspector';
import { computeBothAllocations } from '../domain/allocator';
import {
  SAMPLE_REQUESTS,
  SAMPLE_LAPTOPS,
  WHICH_REPAIR_FIRST_REQUESTS,
  WHICH_REPAIR_FIRST_LAPTOPS,
} from '../domain/sampleData';
import { LaptopAsset, LoanRequest, AllocationResult } from '../types/domain';

describe('Inspector and Repair Preview', () => {
  const { baseline, recommended } = computeBothAllocations(
    SAMPLE_REQUESTS,
    SAMPLE_LAPTOPS
  );

  it('generates accurate structured explanation for Q-01 (reassigned)', () => {
    const q1 = SAMPLE_REQUESTS.find((r) => r.id === 'Q-01')!;
    const explanation = explainRequest(q1, SAMPLE_LAPTOPS, recommended, baseline);

    expect(explanation.statusCode).toBe('MATCHED_REASSIGNED');
    expect(explanation.isMatched).toBe(true);
    expect(explanation.isChangedFromBaseline).toBe(true);
    expect(explanation.assignedAssetId).toBe('LT-02');
    expect(explanation.baselineAssetId).toBe('LT-01');
    expect(explanation.summary).toContain('LT-01');
    expect(explanation.summary).toContain('LT-02');
  });

  it('generates accurate structured explanation for Q-02 (newly served)', () => {
    const q2 = SAMPLE_REQUESTS.find((r) => r.id === 'Q-02')!;
    const explanation = explainRequest(q2, SAMPLE_LAPTOPS, recommended, baseline);

    expect(explanation.statusCode).toBe('MATCHED_NEW');
    expect(explanation.isMatched).toBe(true);
    expect(explanation.isChangedFromBaseline).toBe(true);
    expect(explanation.assignedAssetId).toBe('LT-01');
    expect(explanation.baselineAssetId).toBeNull();
  });

  it('generates accurate structured explanation for Q-03 (same assignment)', () => {
    const q3 = SAMPLE_REQUESTS.find((r) => r.id === 'Q-03')!;
    const explanation = explainRequest(q3, SAMPLE_LAPTOPS, recommended, baseline);

    expect(explanation.statusCode).toBe('MATCHED_SAME');
    expect(explanation.isMatched).toBe(true);
    expect(explanation.isChangedFromBaseline).toBe(false);
    expect(explanation.assignedAssetId).toBe('LT-03');
  });

  it('generates accurate structured explanation for Q-04 (waiting, no compatible)', () => {
    const q4 = SAMPLE_REQUESTS.find((r) => r.id === 'Q-04')!;
    const explanation = explainRequest(q4, SAMPLE_LAPTOPS, recommended, baseline);

    expect(explanation.statusCode).toBe('WAITING_NO_COMPATIBLE');
    expect(explanation.isMatched).toBe(false);
    expect(explanation.assignedAssetId).toBeNull();
    expect(explanation.headline).toBe('No compatible laptop');
    expect(explanation.blockingReasons.length).toBeGreaterThan(0);

    // Should note battery requirement and South desk stock
    const combinedBlockers = explanation.blockingReasons.join(' ');
    expect(combinedBlockers).toContain('battery');
  });

  it('simulates repair preview for LT-04 accurately (3 of 4 -> 4 of 4)', () => {
    const preview = simulateRepairPreview('LT-04', SAMPLE_REQUESTS, SAMPLE_LAPTOPS, recommended);
    expect(preview).not.toBeNull();
    if (!preview) return;

    expect(preview.targetAssetId).toBe('LT-04');
    expect(preview.originalStatus).toBe('Repair');
    expect(preview.previewStatus).toBe('Ready');
    expect(preview.beforeServedCount).toBe(3);
    expect(preview.afterServedCount).toBe(4);
    expect(preview.newlyServedRequestIds).toEqual(['Q-04']);
    expect(preview.remainingWaitingRequestIds).toEqual([]);
    expect(preview.changedPairings).toHaveLength(1);
    expect(preview.changedPairings[0]).toEqual({
      requestId: 'Q-04',
      fromAssetId: null,
      toAssetId: 'LT-04',
    });
    expect(preview.remainingBlockers).toHaveLength(0);
  });

  it('proves that simulateRepairPreview does NOT mutate the original inventory', () => {
    const originalLt4 = SAMPLE_LAPTOPS.find((l) => l.id === 'LT-04')!;
    expect(originalLt4.status).toBe('Repair');

    simulateRepairPreview('LT-04', SAMPLE_REQUESTS, SAMPLE_LAPTOPS, recommended);

    // Verify original object is untouched
    expect(originalLt4.status).toBe('Repair');
  });

  it('identifies remaining blockers when repair alone is insufficient (e.g. unverified charger)', () => {
    const laptopsWithUnverifiedCharger: LaptopAsset[] = SAMPLE_LAPTOPS.map((l) =>
      l.id === 'LT-04' ? { ...l, chargerVerified: 'no' } : { ...l }
    );

    const preview = simulateRepairPreview(
      'LT-04',
      SAMPLE_REQUESTS,
      laptopsWithUnverifiedCharger,
      recommended
    );

    expect(preview).not.toBeNull();
    if (!preview) return;

    // Because charger is still unverified, even though status is Ready, it cannot be assigned
    expect(preview.remainingBlockers.length).toBeGreaterThan(0);
    expect(preview.remainingBlockers[0]).toContain('Charger');
    expect(preview.afterServedCount).toBe(3); // Count did not increase
  });

  it('returns null if preview is requested on a laptop not in Repair status', () => {
    const preview = simulateRepairPreview('LT-01', SAMPLE_REQUESTS, SAMPLE_LAPTOPS, recommended);
    expect(preview).toBeNull();
  });

  it('explains reassignment without claiming extra proposals when two flexible requests swap laptops and both serve two', () => {
    const reqA: LoanRequest = {
      id: 'REQ-A',
      queueTimestamp: '2026-11-20T09:00:00Z',
      allowedDesks: ['North'],
      minRamGb: 8,
      batteryRequired: false,
    };
    const reqB: LoanRequest = {
      id: 'REQ-B',
      queueTimestamp: '2026-11-20T09:05:00Z',
      allowedDesks: ['North'],
      minRamGb: 8,
      batteryRequired: false,
    };
    const lapA: LaptopAsset = {
      id: 'LAP-1',
      pickupDesk: 'North',
      ramGb: 8,
      chargerVerified: 'yes',
      batteryVerified: 'yes',
      status: 'Ready',
    };
    const lapB: LaptopAsset = {
      id: 'LAP-2',
      pickupDesk: 'North',
      ramGb: 8,
      chargerVerified: 'yes',
      batteryVerified: 'yes',
      status: 'Ready',
    };

    const baselineResult: AllocationResult = {
      policyId: 'baseline',
      policyName: 'Baseline',
      policyDescription: 'Baseline',
      assignments: { 'REQ-A': 'LAP-1', 'REQ-B': 'LAP-2' },
      reverseAssignments: { 'LAP-1': 'REQ-A', 'LAP-2': 'REQ-B' },
      outcomes: [],
      servedCount: 2,
      totalRequests: 2,
    };

    const recommendedResult: AllocationResult = {
      policyId: 'recommended',
      policyName: 'Recommended',
      policyDescription: 'Recommended',
      assignments: { 'REQ-A': 'LAP-2', 'REQ-B': 'LAP-1' },
      reverseAssignments: { 'LAP-2': 'REQ-A', 'LAP-1': 'REQ-B' },
      outcomes: [],
      servedCount: 2,
      totalRequests: 2,
    };

    const explanationA = explainRequest(reqA, [lapA, lapB], recommendedResult, baselineResult);
    expect(explanationA.statusCode).toBe('MATCHED_REASSIGNED');
    expect(explanationA.isChangedFromBaseline).toBe(true);
    expect(explanationA.assignedAssetId).toBe('LAP-2');
    expect(explanationA.baselineAssetId).toBe('LAP-1');
    expect(explanationA.summary).toContain('alternative compatible assignment');
    expect(explanationA.summary).toContain('both policies propose 2 assignments');
    expect(explanationA.summary).not.toContain('unlock additional proposal');
    expect(explanationA.summary).not.toContain('one more compatible proposal');

    const explanationB = explainRequest(reqB, [lapA, lapB], recommendedResult, baselineResult);
    expect(explanationB.statusCode).toBe('MATCHED_REASSIGNED');
    expect(explanationB.isChangedFromBaseline).toBe(true);
    expect(explanationB.assignedAssetId).toBe('LAP-1');
    expect(explanationB.baselineAssetId).toBe('LAP-2');
    expect(explanationB.summary).toContain('alternative compatible assignment');
    expect(explanationB.summary).toContain('both policies propose 2 assignments');
  });

  describe('isSampleRevealApplicable', () => {
    it('is applicable on baseline default sample data for Q-02', () => {
      const q2 = SAMPLE_REQUESTS.find((r) => r.id === 'Q-02')!;
      const explanation = explainRequest(q2, SAMPLE_LAPTOPS, recommended, baseline);
      expect(isSampleRevealApplicable(q2, SAMPLE_LAPTOPS, explanation, baseline, recommended)).toBe(true);
    });

    it('remains applicable when LT-01 is upgraded from 16 GB to 32 GB', () => {
      const upgradedLaptops: LaptopAsset[] = SAMPLE_LAPTOPS.map((l) =>
        l.id === 'LT-01' ? { ...l, ramGb: 32 } : { ...l }
      );
      const { baseline: newBase, recommended: newRec } = computeBothAllocations(
        SAMPLE_REQUESTS,
        upgradedLaptops
      );
      const q2 = SAMPLE_REQUESTS.find((r) => r.id === 'Q-02')!;
      const explanation = explainRequest(q2, upgradedLaptops, newRec, newBase);

      expect(isSampleRevealApplicable(q2, upgradedLaptops, explanation, newBase, newRec)).toBe(true);
    });

    it('returns false when LT-01 is edited to 8 GB breaking the 16 GB pairing', () => {
      const degradedLaptops: LaptopAsset[] = SAMPLE_LAPTOPS.map((l) =>
        l.id === 'LT-01' ? { ...l, ramGb: 8 } : { ...l }
      );
      const { baseline: newBase, recommended: newRec } = computeBothAllocations(
        SAMPLE_REQUESTS,
        degradedLaptops
      );
      const q2 = SAMPLE_REQUESTS.find((r) => r.id === 'Q-02')!;
      const explanation = explainRequest(q2, degradedLaptops, newRec, newBase);

      expect(isSampleRevealApplicable(q2, degradedLaptops, explanation, newBase, newRec)).toBe(false);
    });

    it('returns false when LT-01 is set to Repair', () => {
      const repairedLaptops: LaptopAsset[] = SAMPLE_LAPTOPS.map((l) =>
        l.id === 'LT-01' ? { ...l, status: 'Repair' as const } : { ...l }
      );
      const { baseline: newBase, recommended: newRec } = computeBothAllocations(
        SAMPLE_REQUESTS,
        repairedLaptops
      );
      const q2 = SAMPLE_REQUESTS.find((r) => r.id === 'Q-02')!;
      const explanation = explainRequest(q2, repairedLaptops, newRec, newBase);

      expect(isSampleRevealApplicable(q2, repairedLaptops, explanation, newBase, newRec)).toBe(false);
    });
  });

  describe('evaluateAllRepairCandidates & Scenario 2 Regressions', () => {
    const { recommended: rec2 } = computeBothAllocations(
      WHICH_REPAIR_FIRST_REQUESTS,
      WHICH_REPAIR_FIRST_LAPTOPS
    );

    it('correctly ranks and evaluates competing repairs C, D, and E in "Which repair first?"', () => {
      const candidates = evaluateAllRepairCandidates(
        WHICH_REPAIR_FIRST_REQUESTS,
        WHICH_REPAIR_FIRST_LAPTOPS,
        rec2
      );

      expect(candidates).toHaveLength(3);

      // Verify sorting: C and E tied at +1, D at +0
      // Stable ID ordering: C before E
      const candidateC = candidates[0];
      const candidateE = candidates[1];
      const candidateD = candidates[2];

      // Candidate C: South, 8GB, verified battery
      expect(candidateC.targetAssetId).toBe('C');
      expect(candidateC.pickupDesk).toBe('South');
      expect(candidateC.ramGb).toBe(8);
      expect(candidateC.batteryVerified).toBe('yes');
      expect(candidateC.currentServedCount).toBe(2);
      expect(candidateC.simulatedServedCount).toBe(3);
      expect(candidateC.gain).toBe(1);
      expect(candidateC.isTie).toBe(true);
      expect(candidateC.rank).toBe(1);
      expect(candidateC.newlyMatchedRequestIds).toEqual(['Q3']);
      expect(candidateC.stillWaitingRequestIds).toEqual(['Q4']);

      // Candidate E: South, 32GB, unverified battery
      expect(candidateE.targetAssetId).toBe('E');
      expect(candidateE.pickupDesk).toBe('South');
      expect(candidateE.ramGb).toBe(32);
      expect(candidateE.batteryVerified).toBe('no');
      expect(candidateE.currentServedCount).toBe(2);
      expect(candidateE.simulatedServedCount).toBe(3);
      expect(candidateE.gain).toBe(1);
      expect(candidateE.isTie).toBe(true);
      expect(candidateE.rank).toBe(1);
      expect(candidateE.newlyMatchedRequestIds).toEqual(['Q4']);
      expect(candidateE.stillWaitingRequestIds).toEqual(['Q3']);

      // Candidate D: South, 8GB, unverified battery
      expect(candidateD.targetAssetId).toBe('D');
      expect(candidateD.pickupDesk).toBe('South');
      expect(candidateD.ramGb).toBe(8);
      expect(candidateD.batteryVerified).toBe('no');
      expect(candidateD.currentServedCount).toBe(2);
      expect(candidateD.simulatedServedCount).toBe(2);
      expect(candidateD.gain).toBe(0);
      expect(candidateD.isTie).toBe(false);
      expect(candidateD.rank).toBe(3);
      expect(candidateD.newlyMatchedRequestIds).toEqual([]);
      expect(candidateD.isCompatibleWithoutGain).toBe(true);
      expect(candidateD.remainingConstraintNote).toContain('creates no extra proposal');
    });

    it('returns empty array when no laptops are in Repair status', () => {
      const allReadyLaptops: LaptopAsset[] = WHICH_REPAIR_FIRST_LAPTOPS.map((l) => ({
        ...l,
        status: 'Ready' as const,
      }));
      const { recommended: readyRec } = computeBothAllocations(
        WHICH_REPAIR_FIRST_REQUESTS,
        allReadyLaptops
      );
      const candidates = evaluateAllRepairCandidates(
        WHICH_REPAIR_FIRST_REQUESTS,
        allReadyLaptops,
        readyRec
      );
      expect(candidates).toEqual([]);
    });

    it('correctly notes unverified charger blocker when repair asset has chargerVerified: no', () => {
      const laptopsWithUnverifiedCharger: LaptopAsset[] = WHICH_REPAIR_FIRST_LAPTOPS.map((l) =>
        l.id === 'C' ? { ...l, chargerVerified: 'no' as const } : { ...l }
      );
      const candidates = evaluateAllRepairCandidates(
        WHICH_REPAIR_FIRST_REQUESTS,
        laptopsWithUnverifiedCharger,
        rec2
      );

      const candidateC = candidates.find((c) => c.targetAssetId === 'C')!;
      expect(candidateC.chargerVerified).toBe('no');
      expect(candidateC.remainingConstraintNote).toContain('Charger is unverified');
    });

    it('proves that repeated previews execute without mutating state or leaking variables', () => {
      const originalRequestsSnapshot = JSON.stringify(WHICH_REPAIR_FIRST_REQUESTS);
      const originalLaptopsSnapshot = JSON.stringify(WHICH_REPAIR_FIRST_LAPTOPS);

      for (let i = 0; i < 50; i++) {
        const previewC = simulateRepairPreview('C', WHICH_REPAIR_FIRST_REQUESTS, WHICH_REPAIR_FIRST_LAPTOPS, rec2);
        expect(previewC?.afterServedCount).toBe(3);
        const previewD = simulateRepairPreview('D', WHICH_REPAIR_FIRST_REQUESTS, WHICH_REPAIR_FIRST_LAPTOPS, rec2);
        expect(previewD?.afterServedCount).toBe(2);
        const previewE = simulateRepairPreview('E', WHICH_REPAIR_FIRST_REQUESTS, WHICH_REPAIR_FIRST_LAPTOPS, rec2);
        expect(previewE?.afterServedCount).toBe(3);
      }

      // Assert zero mutation of source fixtures
      expect(JSON.stringify(WHICH_REPAIR_FIRST_REQUESTS)).toBe(originalRequestsSnapshot);
      expect(JSON.stringify(WHICH_REPAIR_FIRST_LAPTOPS)).toBe(originalLaptopsSnapshot);
    });

    it('verifies that returning from a preview leaves the recommended plan completely unchanged at 2 of 4', () => {
      const previewC = simulateRepairPreview('C', WHICH_REPAIR_FIRST_REQUESTS, WHICH_REPAIR_FIRST_LAPTOPS, rec2);
      expect(previewC?.afterServedCount).toBe(3);

      // Recomputing on the original inventory confirms plan is still 2 of 4
      const { recommended: unmutatedRec } = computeBothAllocations(
        WHICH_REPAIR_FIRST_REQUESTS,
        WHICH_REPAIR_FIRST_LAPTOPS
      );
      expect(unmutatedRec.servedCount).toBe(2);
      expect(unmutatedRec.assignments['Q1']).toBe('B');
      expect(unmutatedRec.assignments['Q2']).toBe('A');
    });
  });
});
