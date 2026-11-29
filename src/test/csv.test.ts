import { describe, it, expect } from 'vitest';
import {
  sanitizeCsvCell,
  generateRequestsTemplateCsv,
  generateInventoryTemplateCsv,
  parseRequestsCsv,
  parseInventoryCsv,
  generatePickupExportCsv,
  isEligibleForPickupExport,
} from '../domain/csv';
import {
  WHICH_REPAIR_FIRST_REQUESTS,
  WHICH_REPAIR_FIRST_LAPTOPS,
} from '../domain/sampleData';
import { CombinedAssignmentOutcome } from '../types/domain';

describe('Spreadsheet CSV Intake & Pickup Handoff', () => {
  it('sanitizes formula injection prefixes (=, +, -, @, \\t, \\r)', () => {
    expect(sanitizeCsvCell('=SUM(A1:A10)')).toBe("'=SUM(A1:A10)");
    expect(sanitizeCsvCell('+cmd|/c')).toBe("'+cmd|/c");
    expect(sanitizeCsvCell('-100')).toBe("'-100");
    expect(sanitizeCsvCell('@ATTACK')).toBe("'@ATTACK");
    expect(sanitizeCsvCell('\tTABBED')).toBe("'\tTABBED");
    expect(sanitizeCsvCell('Normal Text')).toBe('Normal Text');
    expect(sanitizeCsvCell('With, Comma')).toBe('"With, Comma"');
  });

  it('generates valid downloadable templates with documented required columns', () => {
    const reqTemplate = generateRequestsTemplateCsv();
    expect(reqTemplate).toContain('id,queueTimestamp,allowedDesks,minRamGb,batteryRequired');
    expect(reqTemplate).toContain('Q-01');

    const invTemplate = generateInventoryTemplateCsv();
    expect(invTemplate).toContain('id,pickupDesk,ramGb,chargerVerified,batteryVerified,status');
    expect(invTemplate).toContain('LT-01');
  });

  it('parses valid requests CSV successfully', () => {
    const csv = [
      'id,queueTimestamp,allowedDesks,minRamGb,batteryRequired',
      'Q-99,2026-11-20T09:00:00Z,"North,South",16,true',
    ].join('\r\n');

    const res = parseRequestsCsv(csv);
    expect(res.isValid).toBe(true);
    expect(res.errors).toHaveLength(0);
    expect(res.data).toHaveLength(1);
    expect(res.data[0].id).toBe('Q-99');
    expect(res.data[0].minRamGb).toBe(16);
    expect(res.data[0].batteryRequired).toBe(true);
    expect(res.data[0].allowedDesks).toEqual(['North', 'South']);
  });

  it('rejects invalid rows as a group and provides actionable row-level errors', () => {
    const badCsv = [
      'id,queueTimestamp,allowedDesks,minRamGb,batteryRequired',
      'Q-01,2026-11-20T09:00:00Z,North,64,false', // 64 GB invalid RAM
      'Q-02,INVALID_DATE,South,8,false', // invalid timestamp
      'Q-01,2026-11-20T09:30:00Z,North,8,false', // duplicate ID
    ].join('\r\n');

    const res = parseRequestsCsv(badCsv);
    expect(res.isValid).toBe(false);
    expect(res.data).toHaveLength(0); // rejected as a group
    expect(res.errors.some((e) => e.includes('minRamGb must be 4, 8, 16, or 32'))).toBe(true);
    expect(res.errors.some((e) => e.includes('Invalid ISO queueTimestamp'))).toBe(true);
    expect(res.errors.some((e) => e.includes('Duplicate request ID "Q-01"'))).toBe(true);
  });

  it('parses valid inventory CSV successfully', () => {
    const csv = [
      'id,pickupDesk,ramGb,chargerVerified,batteryVerified,status',
      'DEV-01,North,32,yes,no,Ready',
    ].join('\r\n');

    const res = parseInventoryCsv(csv);
    expect(res.isValid).toBe(true);
    expect(res.data).toHaveLength(1);
    expect(res.data[0].id).toBe('DEV-01');
    expect(res.data[0].ramGb).toBe(32);
    expect(res.data[0].status).toBe('Ready');
  });

  it('generates confirmed-only pickup export excluding provisional and conflicted rows', () => {
    const outcomes: CombinedAssignmentOutcome[] = [
      { requestId: 'Q1', assetId: 'B', state: 'PROPOSED', isMatched: true, isChangedFromBaseline: false },
      { requestId: 'Q2', assetId: 'A', state: 'CONFIRMED', isMatched: true, isChangedFromBaseline: false, commitmentId: 'COM-1' },
      { requestId: 'Q3', assetId: 'C', state: 'NEEDS_REVIEW', isMatched: true, isChangedFromBaseline: false, conflictReason: 'Asset C in Repair' },
      { requestId: 'Q4', assetId: null, state: 'WAITING', isMatched: false, isChangedFromBaseline: false },
      { requestId: 'Q5', assetId: 'D', state: 'PICKED_UP', isMatched: true, isChangedFromBaseline: false, commitmentId: 'COM-2' },
    ];

    const exportCsv = generatePickupExportCsv({
      batchLabel: 'Test Campus Batch',
      confirmedOnly: true,
      requests: WHICH_REPAIR_FIRST_REQUESTS,
      laptops: WHICH_REPAIR_FIRST_LAPTOPS,
      outcomes,
    });

    expect(exportCsv).toContain('# Export Mode: CONFIRMED HANDOFF ONLY');
    expect(exportCsv).toContain('Q2'); // Confirmed row is present
    expect(exportCsv).toContain('A');
    expect(exportCsv).not.toContain('Q1'); // Proposed row is EXCLUDED
    expect(exportCsv).not.toContain('Q3'); // Conflicted row is EXCLUDED
    expect(exportCsv).not.toContain('Q4'); // Waiting row is EXCLUDED
    expect(exportCsv).not.toContain('Q5'); // Completed pickup row is EXCLUDED from awaiting pickup sheet
  });

  it('shared isEligibleForPickupExport predicate strictly adheres to export mode', () => {
    const confirmedOutcome: CombinedAssignmentOutcome = { requestId: 'Q1', assetId: 'A', state: 'CONFIRMED', isMatched: true, isChangedFromBaseline: false };
    const pickedUpOutcome: CombinedAssignmentOutcome = { requestId: 'Q2', assetId: 'B', state: 'PICKED_UP', isMatched: true, isChangedFromBaseline: false };
    const proposedOutcome: CombinedAssignmentOutcome = { requestId: 'Q3', assetId: 'C', state: 'PROPOSED', isMatched: true, isChangedFromBaseline: false };
    const needsReviewOutcome: CombinedAssignmentOutcome = { requestId: 'Q4', assetId: 'D', state: 'NEEDS_REVIEW', isMatched: true, isChangedFromBaseline: false };

    // Confirmed-only mode (default handoff): strictly CONFIRMED awaiting pickup
    expect(isEligibleForPickupExport(confirmedOutcome, true)).toBe(true);
    expect(isEligibleForPickupExport(pickedUpOutcome, true)).toBe(false);
    expect(isEligibleForPickupExport(proposedOutcome, true)).toBe(false);
    expect(isEligibleForPickupExport(needsReviewOutcome, true)).toBe(false);

    // Full plan mode: all rows included
    expect(isEligibleForPickupExport(confirmedOutcome, false)).toBe(true);
    expect(isEligibleForPickupExport(pickedUpOutcome, false)).toBe(true);
    expect(isEligibleForPickupExport(proposedOutcome, false)).toBe(true);
    expect(isEligibleForPickupExport(needsReviewOutcome, false)).toBe(true);
  });

  it('generates full allocation plan export including all states', () => {
    const outcomes: CombinedAssignmentOutcome[] = [
      { requestId: 'Q1', assetId: 'B', state: 'PROPOSED', isMatched: true, isChangedFromBaseline: false },
      { requestId: 'Q2', assetId: 'A', state: 'CONFIRMED', isMatched: true, isChangedFromBaseline: false },
      { requestId: 'Q5', assetId: 'D', state: 'PICKED_UP', isMatched: true, isChangedFromBaseline: false },
    ];

    const exportCsv = generatePickupExportCsv({
      batchLabel: 'Full Plan Batch',
      confirmedOnly: false,
      requests: WHICH_REPAIR_FIRST_REQUESTS,
      laptops: WHICH_REPAIR_FIRST_LAPTOPS,
      outcomes,
    });

    expect(exportCsv).toContain('# Export Mode: FULL PLAN');
    expect(exportCsv).toContain('Q1');
    expect(exportCsv).toContain('Q2');
    expect(exportCsv).toContain('Q5'); // Picked up is included in Full Plan
  });
});
