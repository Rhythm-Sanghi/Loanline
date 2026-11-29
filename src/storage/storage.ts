import { WorkspaceData, LoanRequest, LaptopAsset, Commitment, HistoryEntry } from '../types/domain';
import { INITIAL_WORKSPACE } from '../domain/sampleData';

export const STORAGE_KEY = 'loanline_workspace_v1';
export const CURRENT_SCHEMA_VERSION = 2;
export const MAX_SUPPORTED_REQUESTS = 100;
export const MAX_SUPPORTED_LAPTOPS = 100;

export type StorageLoadStatus =
  | 'OK'
  | 'DEFAULT'
  | 'CORRUPTED_JSON'
  | 'INVALID_SCHEMA'
  | 'UNSUPPORTED_VERSION'
  | 'STORAGE_UNAVAILABLE';

export interface StorageLoadResult {
  data: WorkspaceData;
  status: StorageLoadStatus;
  errorMessage?: string;
  rawMalformed?: string;
}

const VALID_RAMS: Set<number> = new Set([4, 8, 16, 32]);
const VALID_YES_NO: Set<string> = new Set(['yes', 'no']);
const VALID_STATUSES: Set<string> = new Set(['Ready', 'Repair', 'Held']);
const VALID_COMMITMENT_STATUSES: Set<string> = new Set(['CONFIRMED', 'NEEDS_REVIEW', 'PICKED_UP']);

export function validateLoanRequest(obj: any): obj is LoanRequest {
  if (!obj || typeof obj !== 'object') return false;
  if (typeof obj.id !== 'string' || obj.id.trim() === '') return false;
  if (typeof obj.queueTimestamp !== 'string' || isNaN(Date.parse(obj.queueTimestamp))) return false;
  if (!Array.isArray(obj.allowedDesks) || obj.allowedDesks.length === 0) return false;
  if (typeof obj.minRamGb !== 'number' || !VALID_RAMS.has(obj.minRamGb)) return false;
  if (typeof obj.batteryRequired !== 'boolean') return false;
  return true;
}

export function validateLaptopAsset(obj: any): obj is LaptopAsset {
  if (!obj || typeof obj !== 'object') return false;
  if (typeof obj.id !== 'string' || obj.id.trim() === '') return false;
  if (typeof obj.pickupDesk !== 'string' || obj.pickupDesk.trim() === '') return false;
  if (typeof obj.ramGb !== 'number' || !VALID_RAMS.has(obj.ramGb)) return false;
  if (typeof obj.chargerVerified !== 'string' || !VALID_YES_NO.has(obj.chargerVerified)) return false;
  if (typeof obj.batteryVerified !== 'string' || !VALID_YES_NO.has(obj.batteryVerified)) return false;
  if (typeof obj.status !== 'string' || !VALID_STATUSES.has(obj.status)) return false;
  return true;
}

export function validateCommitment(obj: any): obj is Commitment {
  if (!obj || typeof obj !== 'object') return false;
  if (typeof obj.id !== 'string' || obj.id.trim() === '') return false;
  if (typeof obj.requestId !== 'string' || obj.requestId.trim() === '') return false;
  if (typeof obj.assetId !== 'string' || obj.assetId.trim() === '') return false;
  if (typeof obj.confirmedAt !== 'string' || isNaN(Date.parse(obj.confirmedAt))) return false;
  if (typeof obj.status !== 'string' || !VALID_COMMITMENT_STATUSES.has(obj.status)) return false;
  return true;
}

export function validateHistoryEntry(obj: any): obj is HistoryEntry {
  if (!obj || typeof obj !== 'object') return false;
  if (typeof obj.id !== 'string' || obj.id.trim() === '') return false;
  if (typeof obj.timestamp !== 'string' || isNaN(Date.parse(obj.timestamp))) return false;
  if (typeof obj.actionType !== 'string' || obj.actionType.trim() === '') return false;
  if (typeof obj.details !== 'string') return false;
  return true;
}

/**
 * Migrates a valid workspace from version 1 to version 2 by populating
 * empty commitments and audit history.
 */
export function migrateWorkspace(obj: any): { data?: WorkspaceData; migrated: boolean; error?: string } {
  if (!obj || typeof obj !== 'object') {
    return { migrated: false, error: 'Cannot migrate non-object workspace data.' };
  }

  if (obj.version === 1) {
    const migrated: WorkspaceData = {
      version: CURRENT_SCHEMA_VERSION,
      requests: Array.isArray(obj.requests) ? obj.requests : [],
      laptops: Array.isArray(obj.laptops) ? obj.laptops : [],
      commitments: Array.isArray(obj.commitments) ? obj.commitments : [],
      history: Array.isArray(obj.history) ? obj.history : [],
      updatedAt: obj.updatedAt || new Date().toISOString(),
    };
    return { data: migrated, migrated: true };
  }

  if (obj.version === CURRENT_SCHEMA_VERSION) {
    return {
      data: {
        version: CURRENT_SCHEMA_VERSION,
        requests: Array.isArray(obj.requests) ? obj.requests : [],
        laptops: Array.isArray(obj.laptops) ? obj.laptops : [],
        commitments: Array.isArray(obj.commitments) ? obj.commitments : [],
        history: Array.isArray(obj.history) ? obj.history : [],
        updatedAt: obj.updatedAt || new Date().toISOString(),
      },
      migrated: false,
    };
  }

  return {
    migrated: false,
    error: `Unsupported version ${obj.version}. Loanline supports versions 1 and ${CURRENT_SCHEMA_VERSION}.`,
  };
}

export function validateWorkspaceData(obj: any): { isValid: boolean; error?: string } {
  if (!obj || typeof obj !== 'object') {
    return { isValid: false, error: 'Saved state is not an object.' };
  }
  if (typeof obj.version !== 'number') {
    return { isValid: false, error: 'Missing or non-numeric schema version.' };
  }
  if (obj.version !== 1 && obj.version !== CURRENT_SCHEMA_VERSION) {
    return {
      isValid: false,
      error: `Unsupported version ${obj.version}. Expected 1 or ${CURRENT_SCHEMA_VERSION}.`,
    };
  }

  // Validate requests array & limits
  if (!Array.isArray(obj.requests)) {
    return { isValid: false, error: 'Requests list must be an array.' };
  }
  if (obj.requests.length > MAX_SUPPORTED_REQUESTS) {
    return {
      isValid: false,
      error: `Batch exceeds maximum supported limit of ${MAX_SUPPORTED_REQUESTS} requests (received ${obj.requests.length}).`,
    };
  }
  if (!obj.requests.every(validateLoanRequest)) {
    return { isValid: false, error: 'One or more requests are malformed or invalid.' };
  }

  // Check duplicate request IDs (case-insensitive)
  const seenRequestIds = new Set<string>();
  for (const req of obj.requests) {
    const normId = req.id.trim().toLowerCase();
    if (seenRequestIds.has(normId)) {
      return { isValid: false, error: `Duplicate request ID "${req.id}" found in batch.` };
    }
    seenRequestIds.add(normId);
  }

  // Validate laptops array & limits
  if (!Array.isArray(obj.laptops)) {
    return { isValid: false, error: 'Inventory laptops list must be an array.' };
  }
  if (obj.laptops.length > MAX_SUPPORTED_LAPTOPS) {
    return {
      isValid: false,
      error: `Batch exceeds maximum supported limit of ${MAX_SUPPORTED_LAPTOPS} laptops (received ${obj.laptops.length}).`,
    };
  }
  if (!obj.laptops.every(validateLaptopAsset)) {
    return { isValid: false, error: 'One or more inventory laptops are malformed or invalid.' };
  }

  // Check duplicate laptop asset IDs (case-insensitive)
  const seenLaptopIds = new Set<string>();
  for (const laptop of obj.laptops) {
    const normId = laptop.id.trim().toLowerCase();
    if (seenLaptopIds.has(normId)) {
      return { isValid: false, error: `Duplicate asset ID "${laptop.id}" found in batch.` };
    }
    seenLaptopIds.add(normId);
  }

  // Validate commitments if present
  if (obj.commitments !== undefined) {
    if (!Array.isArray(obj.commitments)) {
      return { isValid: false, error: 'Commitments must be an array.' };
    }
    if (!obj.commitments.every(validateCommitment)) {
      return { isValid: false, error: 'One or more commitments are malformed or invalid.' };
    }
  }

  // Validate history if present
  if (obj.history !== undefined) {
    if (!Array.isArray(obj.history)) {
      return { isValid: false, error: 'Audit history must be an array.' };
    }
    if (!obj.history.every(validateHistoryEntry)) {
      return { isValid: false, error: 'One or more history entries are malformed or invalid.' };
    }
  }

  return { isValid: true };
}

/**
 * Loads workspace from localStorage safely.
 */
export function loadWorkspace(): StorageLoadResult {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {
        data: INITIAL_WORKSPACE,
        status: 'STORAGE_UNAVAILABLE',
        errorMessage: 'Local storage is unavailable in this environment.',
      };
    }

    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        data: INITIAL_WORKSPACE,
        status: 'DEFAULT',
      };
    }

    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch (parseErr) {
      return {
        data: INITIAL_WORKSPACE,
        status: 'CORRUPTED_JSON',
        errorMessage: 'Existing saved data contains unparseable JSON.',
        rawMalformed: raw,
      };
    }

    if (parsed.version && parsed.version !== 1 && parsed.version !== CURRENT_SCHEMA_VERSION) {
      return {
        data: INITIAL_WORKSPACE,
        status: 'UNSUPPORTED_VERSION',
        errorMessage: `Found schema version ${parsed.version}, but Loanline requires version ${CURRENT_SCHEMA_VERSION} (or 1 for auto-migration).`,
        rawMalformed: raw,
      };
    }

    const validation = validateWorkspaceData(parsed);
    if (!validation.isValid) {
      return {
        data: INITIAL_WORKSPACE,
        status: 'INVALID_SCHEMA',
        errorMessage: validation.error || 'Stored data failed schema validation.',
        rawMalformed: raw,
      };
    }

    // Perform seamless migration if version 1
    const migration = migrateWorkspace(parsed);
    if (!migration.data) {
      return {
        data: INITIAL_WORKSPACE,
        status: 'INVALID_SCHEMA',
        errorMessage: migration.error || 'Failed to migrate version 1 workspace data.',
        rawMalformed: raw,
      };
    }

    if (migration.migrated) {
      saveWorkspace(migration.data);
    }

    return {
      data: migration.data,
      status: 'OK',
    };
  } catch (err: any) {
    return {
      data: INITIAL_WORKSPACE,
      status: 'STORAGE_UNAVAILABLE',
      errorMessage: err?.message || 'Access to localStorage was blocked or failed.',
    };
  }
}

/**
 * Saves workspace to localStorage safely.
 */
export function saveWorkspace(data: WorkspaceData): { success: boolean; error?: string } {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {
        success: false,
        error: 'localStorage is unavailable. Edits will be lost on reload.',
      };
    }

    const serialized = JSON.stringify(data);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: `Could not save to localStorage: ${err?.message || 'Quota exceeded or storage blocked.'}. Edits will be lost on reload.`,
    };
  }
}

/**
 * Clears workspace data in localStorage.
 */
export function clearSavedWorkspace(): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY);
      return true;
    }
  } catch {
    // Ignore clear error
  }
  return false;
}

export interface BackupFileStructure {
  version: number;
  requests: LoanRequest[];
  laptops: LaptopAsset[];
  commitments?: Commitment[];
  history?: HistoryEntry[];
  exportedAt: string;
}

/**
 * Serializes workspace into a downloadable JSON backup string.
 * Previews, UI states, and sensitive data are strictly excluded.
 */
export function exportWorkspaceJSON(workspace: WorkspaceData): string {
  const backup: BackupFileStructure = {
    version: CURRENT_SCHEMA_VERSION,
    requests: workspace.requests,
    laptops: workspace.laptops,
    commitments: workspace.commitments || [],
    history: workspace.history || [],
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(backup, null, 2);
}

export interface BackupValidationResult {
  success: boolean;
  data?: WorkspaceData;
  error?: string;
  requestCount?: number;
  laptopCount?: number;
}

/**
 * Parses and validates an imported JSON backup file.
 * Automatically migrates version 1 backups into version 2.
 * Returns { success: true, data, requestCount, laptopCount } if valid,
 * or { success: false, error } on any failure (syntax, schema, duplicates, or limits).
 * Ensures malformed or corrupt imports fail gracefully without mutating current state.
 */
export function parseAndValidateBackupJSON(jsonString: string): BackupValidationResult {
  try {
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object') {
      return { success: false, error: 'Backup file does not contain a valid JSON object.' };
    }

    if (typeof parsed.version !== 'number') {
      return { success: false, error: 'Backup file is missing required "version" field.' };
    }

    if (parsed.version !== 1 && parsed.version !== CURRENT_SCHEMA_VERSION) {
      return {
        success: false,
        error: `Unsupported backup version ${parsed.version}. Loanline requires version 1 or ${CURRENT_SCHEMA_VERSION}.`,
      };
    }

    const validation = validateWorkspaceData(parsed);
    if (!validation.isValid) {
      return { success: false, error: validation.error || 'Backup data failed schema validation.' };
    }

    const migration = migrateWorkspace(parsed);
    if (!migration.data) {
      return { success: false, error: migration.error || 'Failed to migrate backup data.' };
    }

    const data: WorkspaceData = {
      ...migration.data,
      updatedAt: parsed.exportedAt || new Date().toISOString(),
    };

    return {
      success: true,
      data,
      requestCount: data.requests.length,
      laptopCount: data.laptops.length,
    };
  } catch (err: any) {
    return { success: false, error: `Invalid JSON syntax: ${err?.message || 'Parse error'}.` };
  }
}
