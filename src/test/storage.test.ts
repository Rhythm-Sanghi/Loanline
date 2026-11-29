import { describe, it, expect, beforeEach } from 'vitest';
import {
  loadWorkspace,
  saveWorkspace,
  clearSavedWorkspace,
  STORAGE_KEY,
  validateLoanRequest,
  validateLaptopAsset,
  exportWorkspaceJSON,
  parseAndValidateBackupJSON,
} from '../storage/storage';
import {
  INITIAL_WORKSPACE,
  SAMPLE_REQUESTS,
  SCENARIO_WHICH_REPAIR_FIRST,
} from '../domain/sampleData';
import { WorkspaceData } from '../types/domain';

describe('Storage and Serialization', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('loads INITIAL_WORKSPACE when storage is empty', () => {
    const res = loadWorkspace();
    expect(res.status).toBe('DEFAULT');
    expect(res.data.requests).toHaveLength(INITIAL_WORKSPACE.requests.length);
    expect(res.data.laptops).toHaveLength(INITIAL_WORKSPACE.laptops.length);
  });

  it('saves and loads valid workspace data round-trip', () => {
    const customData: WorkspaceData = {
      version: 2,
      requests: [SAMPLE_REQUESTS[0]],
      laptops: [],
      commitments: [],
      history: [],
      updatedAt: '2026-11-20T12:00:00Z',
    };

    const saveRes = saveWorkspace(customData);
    expect(saveRes.success).toBe(true);

    const loadRes = loadWorkspace();
    expect(loadRes.status).toBe('OK');
    expect(loadRes.data.requests).toHaveLength(1);
    expect(loadRes.data.requests[0].id).toBe('Q-01');
  });

  it('handles corrupted unparseable JSON gracefully and preserves raw string', () => {
    localStorage.setItem(STORAGE_KEY, '{"version": 1, "requests": [malformed json...');

    const res = loadWorkspace();
    expect(res.status).toBe('CORRUPTED_JSON');
    expect(res.data).toEqual(INITIAL_WORKSPACE);
    expect(res.rawMalformed).toBeDefined();
    expect(res.errorMessage).toBeDefined();
  });

  it('handles unsupported schema version gracefully', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 99, requests: [], laptops: [] }));

    const res = loadWorkspace();
    expect(res.status).toBe('UNSUPPORTED_VERSION');
    expect(res.errorMessage).toContain('99');
  });

  it('handles invalid schema fields', () => {
    // Missing required field minRamGb
    const badData = {
      version: 1,
      requests: [{ id: 'Q-BAD', queueTimestamp: '2026-11-20T09:00:00Z', allowedDesks: ['North'] }],
      laptops: [],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(badData));

    const res = loadWorkspace();
    expect(res.status).toBe('INVALID_SCHEMA');
    expect(res.errorMessage).toBeDefined();
  });

  it('clears storage explicitly when requested', () => {
    saveWorkspace(INITIAL_WORKSPACE);
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();

    clearSavedWorkspace();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('validates single loan request accurately', () => {
    expect(validateLoanRequest(SAMPLE_REQUESTS[0])).toBe(true);
    expect(validateLoanRequest({ ...SAMPLE_REQUESTS[0], minRamGb: 64 })).toBe(false); // 64 not in [4,8,16,32]
    expect(validateLoanRequest({ ...SAMPLE_REQUESTS[0], allowedDesks: [] })).toBe(false); // empty desks
    expect(validateLoanRequest({ ...SAMPLE_REQUESTS[0], id: '' })).toBe(false); // empty id
  });

  it('validates single laptop asset accurately', () => {
    expect(validateLaptopAsset(INITIAL_WORKSPACE.laptops[0])).toBe(true);
    expect(validateLaptopAsset({ ...INITIAL_WORKSPACE.laptops[0], status: 'Broken' })).toBe(false);
    expect(validateLaptopAsset({ ...INITIAL_WORKSPACE.laptops[0], chargerVerified: 'maybe' })).toBe(false);
  });

  describe('Backup and Restore (JSON Validation)', () => {
    it('serializes and parses valid workspace JSON round-trip', () => {
      const exportedStr = exportWorkspaceJSON(SCENARIO_WHICH_REPAIR_FIRST);
      expect(typeof exportedStr).toBe('string');

      const parsed = parseAndValidateBackupJSON(exportedStr);
      expect(parsed.success).toBe(true);
      expect(parsed.data).toBeDefined();
      expect(parsed.data?.requests).toHaveLength(SCENARIO_WHICH_REPAIR_FIRST.requests.length);
      expect(parsed.data?.laptops).toHaveLength(SCENARIO_WHICH_REPAIR_FIRST.laptops.length);
      expect(parsed.data?.version).toBe(2);
    });

    it('guarantees previews and ephemeral UI properties are excluded from backup JSON', () => {
      const exportedStr = exportWorkspaceJSON(INITIAL_WORKSPACE);
      const parsedObj = JSON.parse(exportedStr);

      expect(parsedObj.activePreview).toBeUndefined();
      expect(parsedObj.selectedPolicy).toBeUndefined();
      expect(parsedObj.selectedRequestId).toBeUndefined();
      expect(parsedObj.highlightedAssetId).toBeUndefined();
    });

    it('rejects malformed syntax with descriptive error and does not throw', () => {
      const malformedJson = '{ "version": 1, "requests": [malformed';
      const result = parseAndValidateBackupJSON(malformedJson);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid JSON');
      expect(result.data).toBeUndefined();
    });

    it('rejects unsupported schema version', () => {
      const invalidVersionJson = JSON.stringify({
        version: 999,
        requests: [],
        laptops: [],
      });
      const result = parseAndValidateBackupJSON(invalidVersionJson);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Unsupported backup version 999');
    });

    it('automatically migrates valid version 1 backups into version 2', () => {
      const v1BackupJson = JSON.stringify({
        version: 1,
        requests: [
          {
            id: 'Q-01',
            queueTimestamp: '2026-11-20T09:00:00Z',
            allowedDesks: ['North'],
            minRamGb: 8,
            batteryRequired: false,
          },
        ],
        laptops: [
          {
            id: 'LT-01',
            pickupDesk: 'North',
            ramGb: 8,
            chargerVerified: 'yes',
            batteryVerified: 'yes',
            status: 'Ready',
          },
        ],
        exportedAt: '2026-11-20T10:00:00Z',
      });

      const res = parseAndValidateBackupJSON(v1BackupJson);
      expect(res.success).toBe(true);
      expect(res.data?.version).toBe(2);
      expect(res.data?.commitments).toEqual([]);
      expect(res.data?.history).toEqual([]);
      expect(res.requestCount).toBe(1);
      expect(res.laptopCount).toBe(1);
    });

    it('migrates version 1 stored in localStorage on load', () => {
      const v1Stored = {
        version: 1,
        requests: [SAMPLE_REQUESTS[0]],
        laptops: [INITIAL_WORKSPACE.laptops[0]],
        updatedAt: '2026-11-20T10:00:00Z',
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(v1Stored));

      const res = loadWorkspace();
      expect(res.status).toBe('OK');
      expect(res.data.version).toBe(2);
      expect(res.data.commitments).toEqual([]);
      expect(res.data.history).toEqual([]);
    });

    it('rejects invalid request entities (e.g. invalid RAM)', () => {
      const badReqJson = JSON.stringify({
        version: 1,
        requests: [
          {
            id: 'Q1',
            queueTimestamp: '2026-11-20T09:00:00Z',
            allowedDesks: ['North'],
            minRamGb: 128, // invalid RAM
            batteryRequired: false,
          },
        ],
        laptops: [],
      });
      const result = parseAndValidateBackupJSON(badReqJson);

      expect(result.success).toBe(false);
      expect(result.error).toContain('malformed or invalid');
    });

    it('rejects invalid laptop entities (e.g. empty pickup desk)', () => {
      const badLaptopJson = JSON.stringify({
        version: 1,
        requests: [],
        laptops: [
          {
            id: 'L1',
            pickupDesk: '', // empty desk
            ramGb: 8,
            chargerVerified: 'yes',
            batteryVerified: 'yes',
            status: 'Ready',
          },
        ],
      });
      const result = parseAndValidateBackupJSON(badLaptopJson);

      expect(result.success).toBe(false);
      expect(result.error).toContain('malformed or invalid');
    });

    it('rejects duplicate request IDs with descriptive error', () => {
      const dupReqJson = JSON.stringify({
        version: 1,
        requests: [
          {
            id: 'Q-01',
            queueTimestamp: '2026-11-20T09:00:00Z',
            allowedDesks: ['North'],
            minRamGb: 8,
            batteryRequired: false,
          },
          {
            id: 'q-01', // duplicate (case-insensitive)
            queueTimestamp: '2026-11-20T09:01:00Z',
            allowedDesks: ['South'],
            minRamGb: 16,
            batteryRequired: true,
          },
        ],
        laptops: [],
      });
      const result = parseAndValidateBackupJSON(dupReqJson);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Duplicate request ID');
      expect(result.data).toBeUndefined();
    });

    it('rejects duplicate laptop asset IDs with descriptive error', () => {
      const dupLaptopJson = JSON.stringify({
        version: 1,
        requests: [],
        laptops: [
          {
            id: 'LT-01',
            pickupDesk: 'North',
            ramGb: 8,
            chargerVerified: 'yes',
            batteryVerified: 'yes',
            status: 'Ready',
          },
          {
            id: 'lt-01', // duplicate (case-insensitive)
            pickupDesk: 'South',
            ramGb: 16,
            chargerVerified: 'yes',
            batteryVerified: 'no',
            status: 'Ready',
          },
        ],
      });
      const result = parseAndValidateBackupJSON(dupLaptopJson);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Duplicate asset ID');
      expect(result.data).toBeUndefined();
    });

    it('rejects batches exceeding maximum supported limit of 100 requests', () => {
      const excessiveRequests = Array.from({ length: 101 }, (_, i) => ({
        id: `REQ-${i + 1}`,
        queueTimestamp: '2026-11-20T09:00:00Z',
        allowedDesks: ['North'],
        minRamGb: 8,
        batteryRequired: false,
      }));

      const excessiveJson = JSON.stringify({
        version: 1,
        requests: excessiveRequests,
        laptops: [],
      });
      const result = parseAndValidateBackupJSON(excessiveJson);

      expect(result.success).toBe(false);
      expect(result.error).toContain('maximum supported limit of 100 requests');
      expect(result.data).toBeUndefined();
    });

    it('rejects batches exceeding maximum supported limit of 100 laptops', () => {
      const excessiveLaptops = Array.from({ length: 101 }, (_, i) => ({
        id: `LAP-${i + 1}`,
        pickupDesk: 'North',
        ramGb: 8,
        chargerVerified: 'yes',
        batteryVerified: 'yes',
        status: 'Ready',
      }));

      const excessiveJson = JSON.stringify({
        version: 1,
        requests: [],
        laptops: excessiveLaptops,
      });
      const result = parseAndValidateBackupJSON(excessiveJson);

      expect(result.success).toBe(false);
      expect(result.error).toContain('maximum supported limit of 100 laptops');
      expect(result.data).toBeUndefined();
    });

    it('returns exact requestCount and laptopCount on successful validation', () => {
      const validStr = exportWorkspaceJSON(INITIAL_WORKSPACE);
      const res = parseAndValidateBackupJSON(validStr);

      expect(res.success).toBe(true);
      expect(res.requestCount).toBe(INITIAL_WORKSPACE.requests.length);
      expect(res.laptopCount).toBe(INITIAL_WORKSPACE.laptops.length);
      expect(res.data?.requests).toHaveLength(INITIAL_WORKSPACE.requests.length);
    });

    it('guarantees that invalid backup attempts never touch or corrupt stored workspace', () => {
      saveWorkspace(INITIAL_WORKSPACE);
      const preStored = localStorage.getItem(STORAGE_KEY);

      // Attempt parsing corrupted and duplicate JSON
      parseAndValidateBackupJSON('{ corrupted json...');
      parseAndValidateBackupJSON(
        JSON.stringify({
          version: 1,
          requests: [
            { id: 'Q1', queueTimestamp: '2026-11-20T09:00:00Z', allowedDesks: ['North'], minRamGb: 8, batteryRequired: false },
            { id: 'Q1', queueTimestamp: '2026-11-20T09:00:00Z', allowedDesks: ['North'], minRamGb: 8, batteryRequired: false },
          ],
          laptops: [],
        })
      );

      // Verified: storage still identical to preStored
      expect(localStorage.getItem(STORAGE_KEY)).toBe(preStored);
    });
  });
});
