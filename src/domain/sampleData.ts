import { LoanRequest, LaptopAsset, WorkspaceData } from '../types/domain';

export const SAMPLE_REQUESTS: LoanRequest[] = [
  {
    id: 'Q-01',
    queueTimestamp: '2026-11-20T09:00:00Z',
    allowedDesks: ['North'],
    minRamGb: 8,
    batteryRequired: false,
  },
  {
    id: 'Q-02',
    queueTimestamp: '2026-11-20T09:15:00Z',
    allowedDesks: ['North'],
    minRamGb: 16,
    batteryRequired: false,
  },
  {
    id: 'Q-03',
    queueTimestamp: '2026-11-20T09:30:00Z',
    allowedDesks: ['South'],
    minRamGb: 8,
    batteryRequired: false,
  },
  {
    id: 'Q-04',
    queueTimestamp: '2026-11-20T09:45:00Z',
    allowedDesks: ['South'],
    minRamGb: 8,
    batteryRequired: true,
  },
];

export const SAMPLE_LAPTOPS: LaptopAsset[] = [
  {
    id: 'LT-01',
    pickupDesk: 'North',
    ramGb: 16,
    chargerVerified: 'yes',
    batteryVerified: 'yes',
    status: 'Ready',
  },
  {
    id: 'LT-02',
    pickupDesk: 'North',
    ramGb: 8,
    chargerVerified: 'yes',
    batteryVerified: 'no',
    status: 'Ready',
  },
  {
    id: 'LT-03',
    pickupDesk: 'South',
    ramGb: 8,
    chargerVerified: 'yes',
    batteryVerified: 'no',
    status: 'Ready',
  },
  {
    id: 'LT-04',
    pickupDesk: 'South',
    ramGb: 8,
    chargerVerified: 'yes',
    batteryVerified: 'yes',
    status: 'Repair',
  },
];

export const INITIAL_WORKSPACE: WorkspaceData = {
  version: 2,
  requests: SAMPLE_REQUESTS,
  laptops: SAMPLE_LAPTOPS,
  commitments: [],
  history: [],
  updatedAt: '2026-11-20T10:00:00Z',
};

export const WHICH_REPAIR_FIRST_REQUESTS: LoanRequest[] = [
  {
    id: 'Q1',
    queueTimestamp: '2026-11-20T09:00:00Z',
    allowedDesks: ['North', 'South'],
    minRamGb: 8,
    batteryRequired: false,
  },
  {
    id: 'Q2',
    queueTimestamp: '2026-11-20T09:15:00Z',
    allowedDesks: ['North'],
    minRamGb: 8,
    batteryRequired: false,
  },
  {
    id: 'Q3',
    queueTimestamp: '2026-11-20T09:30:00Z',
    allowedDesks: ['South'],
    minRamGb: 8,
    batteryRequired: true,
  },
  {
    id: 'Q4',
    queueTimestamp: '2026-11-20T09:45:00Z',
    allowedDesks: ['South'],
    minRamGb: 32,
    batteryRequired: false,
  },
];

export const WHICH_REPAIR_FIRST_LAPTOPS: LaptopAsset[] = [
  {
    id: 'A',
    pickupDesk: 'North',
    ramGb: 8,
    chargerVerified: 'yes',
    batteryVerified: 'no',
    status: 'Ready',
  },
  {
    id: 'B',
    pickupDesk: 'South',
    ramGb: 16,
    chargerVerified: 'yes',
    batteryVerified: 'no',
    status: 'Ready',
  },
  {
    id: 'C',
    pickupDesk: 'South',
    ramGb: 8,
    chargerVerified: 'yes',
    batteryVerified: 'yes',
    status: 'Repair',
  },
  {
    id: 'D',
    pickupDesk: 'South',
    ramGb: 8,
    chargerVerified: 'yes',
    batteryVerified: 'no',
    status: 'Repair',
  },
  {
    id: 'E',
    pickupDesk: 'South',
    ramGb: 32,
    chargerVerified: 'yes',
    batteryVerified: 'no',
    status: 'Repair',
  },
];

export const SCENARIO_WHICH_REPAIR_FIRST: WorkspaceData = {
  version: 2,
  requests: WHICH_REPAIR_FIRST_REQUESTS,
  laptops: WHICH_REPAIR_FIRST_LAPTOPS,
  commitments: [],
  history: [],
  updatedAt: '2026-11-20T10:00:00Z',
};

export const EMPTY_WORKSPACE: WorkspaceData = {
  version: 2,
  requests: [],
  laptops: [],
  commitments: [],
  history: [],
  updatedAt: '2026-11-20T10:00:00Z',
};

export interface ScenarioDefinition {
  id: string;
  name: string;
  badge: string;
  description: string;
  workspace: WorkspaceData;
  defaultRequestId: string | null;
}

export const PRESET_SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'the-reveal',
    name: 'The Reveal · 16 GB Scarcity',
    badge: 'Sample 1',
    description: 'The oldest flexible request Q-01 takes LT-01 (16 GB) in arrival order, leaving Q-02 waiting. Loanline reassigns Q-01 to LT-02 (8 GB) so both are served (2 → 3 of 4).',
    workspace: INITIAL_WORKSPACE,
    defaultRequestId: 'Q-02',
  },
  {
    id: 'which-repair-first',
    name: 'Which repair first? · Competing Repairs',
    badge: 'Sample 2',
    description: 'Both greedy heuristics propose 1 of 4. Loanline proposes 2 of 4. Competing repairs C (battery) and E (32 GB) tie on count (+1 proposal) but serve different students.',
    workspace: SCENARIO_WHICH_REPAIR_FIRST,
    defaultRequestId: 'Q1',
  },
  {
    id: 'empty',
    name: 'Empty Workspace · Fresh Batch',
    badge: 'Empty',
    description: 'Clean slate with 0 requests and 0 laptops. Allows coordinators to enter a real campus distribution batch from scratch or restore from JSON backup.',
    workspace: EMPTY_WORKSPACE,
    defaultRequestId: null,
  },
];
