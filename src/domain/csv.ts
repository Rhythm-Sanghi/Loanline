import {
  LoanRequest,
  LaptopAsset,
  CombinedAssignmentOutcome,
  RamGb,
  YesNo,
  LaptopStatus,
} from '../types/domain';
import { MAX_SUPPORTED_REQUESTS, MAX_SUPPORTED_LAPTOPS } from '../storage/storage';

/**
 * Escapes and protects cell values against spreadsheet formula injection (=, +, -, @, \t, \r).
 */
export function sanitizeCsvCell(val: any): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  const formulaPrefixes = ['=', '+', '-', '@', '\t', '\r'];
  let safeStr = str;
  if (formulaPrefixes.some((p) => str.startsWith(p))) {
    safeStr = `'${str}`;
  }
  if (safeStr.includes(',') || safeStr.includes('"') || safeStr.includes('\n') || safeStr.includes('\r')) {
    return `"${safeStr.replace(/"/g, '""')}"`;
  }
  return safeStr;
}

/**
 * Generates downloadable CSV template for requests.
 */
export function generateRequestsTemplateCsv(): string {
  return [
    'id,queueTimestamp,allowedDesks,minRamGb,batteryRequired',
    'Q-01,2026-11-20T09:00:00Z,"North,South",8,false',
    'Q-02,2026-11-20T09:15:00Z,North,16,false',
    'Q-03,2026-11-20T09:30:00Z,South,8,true',
  ].join('\r\n');
}

/**
 * Generates downloadable CSV template for inventory.
 */
export function generateInventoryTemplateCsv(): string {
  return [
    'id,pickupDesk,ramGb,chargerVerified,batteryVerified,status',
    'LT-01,North,16,yes,yes,Ready',
    'LT-02,North,8,yes,no,Ready',
    'LT-03,South,8,yes,yes,Ready',
    'LT-04,South,8,yes,yes,Repair',
  ].join('\r\n');
}

/**
 * Robust CSV line tokenizer supporting quotes and commas.
 */
export function parseCsvRows(text: string): string[][] {
  const lines: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let insideQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        currentField += '"';
        i++; // skip escaped quote
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === ',' && !insideQuotes) {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if ((char === '\r' || char === '\n') && !insideQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      currentRow.push(currentField.trim());
      if (currentRow.some((f) => f.length > 0)) {
        lines.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += char;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((f) => f.length > 0)) {
      lines.push(currentRow);
    }
  }

  return lines;
}

export interface CsvParseResult<T> {
  isValid: boolean;
  data: T[];
  errors: string[];
  totalRows: number;
}

const VALID_RAMS = new Set([4, 8, 16, 32]);
const VALID_STATUSES = new Set(['Ready', 'Repair', 'Held']);
const VALID_YES_NO = new Set(['yes', 'no']);

/**
 * Parses and validates a CSV string containing requests.
 * Rejects rows as a group if any row is invalid.
 */
export function parseRequestsCsv(csvString: string): CsvParseResult<LoanRequest> {
  const rows = parseCsvRows(csvString);
  if (rows.length === 0) {
    return { isValid: false, data: [], errors: ['CSV file is empty.'], totalRows: 0 };
  }

  const header = rows[0].map((h) => h.toLowerCase());
  const requiredHeaders = ['id', 'queuetimestamp', 'alloweddesks', 'minramgb', 'batteryrequired'];
  for (const reqH of requiredHeaders) {
    if (!header.includes(reqH)) {
      return {
        isValid: false,
        data: [],
        errors: [`Missing required CSV header column: "${reqH}". Expected columns: ${requiredHeaders.join(', ')}`],
        totalRows: 0,
      };
    }
  }

  const idCol = header.indexOf('id');
  const timeCol = header.indexOf('queuetimestamp');
  const desksCol = header.indexOf('alloweddesks');
  const ramCol = header.indexOf('minramgb');
  const battCol = header.indexOf('batteryrequired');

  const errors: string[] = [];
  const requests: LoanRequest[] = [];
  const seenIds = new Set<string>();

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 1;

    const id = row[idCol]?.trim();
    if (!id) {
      errors.push(`Row ${rowNum}: Request 'id' is required.`);
      continue;
    }
    const normId = id.toLowerCase();
    if (seenIds.has(normId)) {
      errors.push(`Row ${rowNum}: Duplicate request ID "${id}".`);
    }
    seenIds.add(normId);

    const timeStr = row[timeCol]?.trim();
    if (!timeStr || isNaN(Date.parse(timeStr))) {
      errors.push(`Row ${rowNum}: Invalid ISO queueTimestamp "${timeStr}".`);
    }

    const desksRaw = row[desksCol]?.trim() || '';
    const allowedDesks = desksRaw
      .split(/[,;|]/)
      .map((d) => d.trim())
      .filter((d) => d.length > 0);
    if (allowedDesks.length === 0) {
      errors.push(`Row ${rowNum}: At least one allowedDesk is required.`);
    }

    const ramVal = Number(row[ramCol]?.trim());
    if (!VALID_RAMS.has(ramVal)) {
      errors.push(`Row ${rowNum}: minRamGb must be 4, 8, 16, or 32 (received "${row[ramCol]}").`);
    }

    const battRaw = row[battCol]?.trim().toLowerCase();
    let batteryRequired = false;
    if (battRaw === 'true' || battRaw === 'yes' || battRaw === '1') {
      batteryRequired = true;
    } else if (battRaw === 'false' || battRaw === 'no' || battRaw === '0') {
      batteryRequired = false;
    } else {
      errors.push(`Row ${rowNum}: batteryRequired must be true/false or yes/no (received "${row[battCol]}").`);
    }

    if (errors.length === 0) {
      requests.push({
        id,
        queueTimestamp: timeStr,
        allowedDesks,
        minRamGb: ramVal as RamGb,
        batteryRequired,
      });
    }
  }

  if (requests.length > MAX_SUPPORTED_REQUESTS) {
    errors.push(`Batch exceeds maximum supported limit of ${MAX_SUPPORTED_REQUESTS} requests (received ${requests.length}).`);
  }

  return {
    isValid: errors.length === 0,
    data: errors.length === 0 ? requests : [],
    errors,
    totalRows: rows.length - 1,
  };
}

/**
 * Parses and validates a CSV string containing inventory laptops.
 * Rejects rows as a group if any row is invalid.
 */
export function parseInventoryCsv(csvString: string): CsvParseResult<LaptopAsset> {
  const rows = parseCsvRows(csvString);
  if (rows.length === 0) {
    return { isValid: false, data: [], errors: ['CSV file is empty.'], totalRows: 0 };
  }

  const header = rows[0].map((h) => h.toLowerCase());
  const requiredHeaders = ['id', 'pickupdesk', 'ramgb', 'chargerverified', 'batteryverified', 'status'];
  for (const reqH of requiredHeaders) {
    if (!header.includes(reqH)) {
      return {
        isValid: false,
        data: [],
        errors: [`Missing required CSV header column: "${reqH}". Expected columns: ${requiredHeaders.join(', ')}`],
        totalRows: 0,
      };
    }
  }

  const idCol = header.indexOf('id');
  const deskCol = header.indexOf('pickupdesk');
  const ramCol = header.indexOf('ramgb');
  const chargerCol = header.indexOf('chargerverified');
  const battCol = header.indexOf('batteryverified');
  const statusCol = header.indexOf('status');

  const errors: string[] = [];
  const laptops: LaptopAsset[] = [];
  const seenIds = new Set<string>();

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 1;

    const id = row[idCol]?.trim();
    if (!id) {
      errors.push(`Row ${rowNum}: Laptop asset 'id' is required.`);
      continue;
    }
    const normId = id.toLowerCase();
    if (seenIds.has(normId)) {
      errors.push(`Row ${rowNum}: Duplicate laptop ID "${id}".`);
    }
    seenIds.add(normId);

    const pickupDesk = row[deskCol]?.trim();
    if (!pickupDesk) {
      errors.push(`Row ${rowNum}: pickupDesk is required.`);
    }

    const ramVal = Number(row[ramCol]?.trim());
    if (!VALID_RAMS.has(ramVal)) {
      errors.push(`Row ${rowNum}: ramGb must be 4, 8, 16, or 32 (received "${row[ramCol]}").`);
    }

    const chargerRaw = row[chargerCol]?.trim().toLowerCase();
    if (!VALID_YES_NO.has(chargerRaw)) {
      errors.push(`Row ${rowNum}: chargerVerified must be 'yes' or 'no' (received "${row[chargerCol]}").`);
    }

    const battRaw = row[battCol]?.trim().toLowerCase();
    if (!VALID_YES_NO.has(battRaw)) {
      errors.push(`Row ${rowNum}: batteryVerified must be 'yes' or 'no' (received "${row[battCol]}").`);
    }

    const statusRaw = row[statusCol]?.trim();
    if (!VALID_STATUSES.has(statusRaw)) {
      errors.push(`Row ${rowNum}: status must be 'Ready', 'Repair', or 'Held' (received "${row[statusCol]}").`);
    }

    if (errors.length === 0) {
      laptops.push({
        id,
        pickupDesk,
        ramGb: ramVal as RamGb,
        chargerVerified: chargerRaw as YesNo,
        batteryVerified: battRaw as YesNo,
        status: statusRaw as LaptopStatus,
      });
    }
  }

  if (laptops.length > MAX_SUPPORTED_LAPTOPS) {
    errors.push(`Batch exceeds maximum supported limit of ${MAX_SUPPORTED_LAPTOPS} laptops (received ${laptops.length}).`);
  }

  return {
    isValid: errors.length === 0,
    data: errors.length === 0 ? laptops : [],
    errors,
    totalRows: rows.length - 1,
  };
}

export interface PickupExportOptions {
  batchLabel: string;
  confirmedOnly: boolean;
  requests: LoanRequest[];
  laptops: LaptopAsset[];
  outcomes: CombinedAssignmentOutcome[];
}

/**
 * Shared predicate for pickup plan export filtering.
 * - In default handoff mode (confirmedOnly = true): strictly includes ONLY confirmed assignments
 *   awaiting physical pickup (state === 'CONFIRMED'). Excludes completed pickups (PICKED_UP),
 *   provisional algorithmic proposals (PROPOSED), and conflicted rows (NEEDS_REVIEW).
 * - In full plan mode (confirmedOnly = false): includes all states (CONFIRMED, PICKED_UP, PROPOSED, NEEDS_REVIEW, WAITING).
 */
export function isEligibleForPickupExport(
  outcome: CombinedAssignmentOutcome,
  confirmedOnly: boolean
): boolean {
  if (confirmedOnly) {
    return outcome.state === 'CONFIRMED';
  }
  return true;
}

/**
 * Generates a desk-usable pickup handoff CSV.
 * Grouped by pickup desk, includes request code, asset tag, and assignment status.
 * If confirmedOnly is true, strictly includes only confirmed assignments awaiting pickup.
 * Completed pickups are kept in Full Plan.
 * Simulations are strictly excluded.
 * All cell contents are protected against formula injection.
 */
export function generatePickupExportCsv(options: PickupExportOptions): string {
  const { batchLabel, confirmedOnly, requests, laptops, outcomes } = options;
  const timestamp = new Date().toISOString();

  const lines: string[] = [
    `# Loanline Campus Lending Desk Pickup Plan`,
    `# Batch Label: ${sanitizeCsvCell(batchLabel)}`,
    `# Generated At: ${timestamp}`,
    `# Export Mode: ${confirmedOnly ? 'CONFIRMED HANDOFF ONLY (Awaiting pickup; completed pickups and provisional/conflicted rows excluded)' : 'FULL PLAN (Includes Completed Pickups, Confirmed, Proposed, and Waiting)'}`,
    `Desk,Request Code,Asset Tag,RAM GB,Portable Battery Required,Battery Verified,Status,Notes`,
  ];

  // Filter outcomes according to scope using shared predicate
  const filtered = outcomes.filter((o) => isEligibleForPickupExport(o, confirmedOnly));

  // Join with request and laptop details
  const joinedRows = filtered.map((o) => {
    const req = requests.find((r) => r.id === o.requestId);
    const laptop = o.assetId ? laptops.find((l) => l.id === o.assetId) : null;
    const desk = laptop ? laptop.pickupDesk : (req?.allowedDesks[0] || 'Unassigned');
    return {
      desk,
      requestCode: o.requestId,
      assetTag: o.assetId || 'None',
      ramGb: laptop ? laptop.ramGb : (req ? req.minRamGb : ''),
      batteryRequired: req?.batteryRequired ? 'Yes' : 'No',
      batteryVerified: laptop ? (laptop.batteryVerified === 'yes' ? 'Yes' : 'No') : 'N/A',
      status: o.state,
      notes: o.conflictReason || (o.state === 'PICKED_UP' ? 'Handoff completed' : ''),
    };
  });

  // Group by desk ascending, then request code ascending
  joinedRows.sort((a, b) => {
    if (a.desk !== b.desk) return a.desk.localeCompare(b.desk);
    return a.requestCode.localeCompare(b.requestCode);
  });

  for (const r of joinedRows) {
    lines.push(
      [
        sanitizeCsvCell(r.desk),
        sanitizeCsvCell(r.requestCode),
        sanitizeCsvCell(r.assetTag),
        sanitizeCsvCell(r.ramGb),
        sanitizeCsvCell(r.batteryRequired),
        sanitizeCsvCell(r.batteryVerified),
        sanitizeCsvCell(r.status),
        sanitizeCsvCell(r.notes),
      ].join(',')
    );
  }

  return lines.join('\r\n');
}
