import {
  LoanRequest,
  LaptopAsset,
  Commitment,
  HistoryEntry,
  HistoryActionType,
  CombinedAssignmentOutcome,
  AllocationResult,
  PolicyId,
} from '../types/domain';
import { checkCompatibility } from './compatibility';
import { computeBothAllocations } from './allocator';

/**
 * Generates an opaque, stable history ID.
 */
export function generateHistoryId(): string {
  return `HIST-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
}

/**
 * Creates an audit history entry for coordinator actions.
 */
export function createHistoryEntry(
  actionType: HistoryActionType,
  details: string,
  requestId?: string,
  assetId?: string
): HistoryEntry {
  return {
    id: generateHistoryId(),
    timestamp: new Date().toISOString(),
    actionType,
    requestId,
    assetId,
    details,
  };
}

/**
 * Evaluates an existing commitment against the current batch revision.
 * If the asset or request changed (e.g. status != Ready, charger unverified,
 * desk mismatch, RAM reduced, or battery unverified for portable request),
 * the commitment becomes 'NEEDS_REVIEW' with the specific human-readable reason.
 * 
 * Crucially: The pairing is preserved for review. The student is not silently
 * moved, and the asset is not freed into the general pool.
 */
export function evaluateCommitment(
  commitment: Commitment,
  requests: LoanRequest[],
  laptops: LaptopAsset[]
): Commitment {
  // If already picked up, keep state
  if (commitment.status === 'PICKED_UP') {
    return commitment;
  }

  const req = requests.find((r) => r.id === commitment.requestId);
  const laptop = laptops.find((l) => l.id === commitment.assetId);

  if (!req) {
    return {
      ...commitment,
      status: 'NEEDS_REVIEW',
      conflictReason: `Request ${commitment.requestId} was removed from the active batch.`,
    };
  }

  if (!laptop) {
    return {
      ...commitment,
      status: 'NEEDS_REVIEW',
      conflictReason: `Asset ${commitment.assetId} was removed from inventory.`,
    };
  }

  const comp = checkCompatibility(req, laptop);
  if (!comp.isCompatible) {
    const reasonsStr = comp.reasons.map((r) => r.label).join('; ');
    return {
      ...commitment,
      status: 'NEEDS_REVIEW',
      conflictReason: `Inventory constraint changed: ${reasonsStr}.`,
    };
  }

  // Compatible
  return {
    ...commitment,
    status: 'CONFIRMED',
    conflictReason: undefined,
  };
}

/**
 * Validates and confirms a proposed assignment into an explicit commitment.
 * Recalculates against the current batch revision before applying.
 */
export function validateAndConfirmPairing(
  requestId: string,
  assetId: string,
  requests: LoanRequest[],
  laptops: LaptopAsset[],
  existingCommitments: Commitment[]
): {
  success: boolean;
  error?: string;
  commitment?: Commitment;
  historyEntry?: HistoryEntry;
} {
  // Check if request is already committed or picked up
  const reqCommitted = existingCommitments.find(
    (c) => c.requestId === requestId
  );
  if (reqCommitted) {
    return {
      success: false,
      error: `Request ${requestId} already has an active commitment or completed pickup (${reqCommitted.assetId}).`,
    };
  }

  // Check if asset is already committed or picked up
  const assetCommitted = existingCommitments.find(
    (c) => c.assetId === assetId
  );
  if (assetCommitted) {
    return {
      success: false,
      error: `Asset ${assetId} is already committed or picked up (Request ${assetCommitted.requestId}).`,
    };
  }

  const req = requests.find((r) => r.id === requestId);
  const laptop = laptops.find((l) => l.id === assetId);

  if (!req) return { success: false, error: `Request ${requestId} not found in active batch.` };
  if (!laptop) return { success: false, error: `Asset ${assetId} not found in inventory.` };

  // Compatibility check on current revision
  const comp = checkCompatibility(req, laptop);
  if (!comp.isCompatible) {
    return {
      success: false,
      error: `Cannot confirm pairing: ${comp.reasons.map((r) => r.label).join('; ')}.`,
    };
  }

  const newCommitment: Commitment = {
    id: `COM-${requestId}-${assetId}-${Date.now()}`,
    requestId,
    assetId,
    confirmedAt: new Date().toISOString(),
    status: 'CONFIRMED',
  };

  const historyEntry = createHistoryEntry(
    'CONFIRM_PAIRING',
    `Confirmed pairing ${requestId} → ${assetId} at ${laptop.pickupDesk} desk (${laptop.ramGb} GB RAM).`,
    requestId,
    assetId
  );

  return {
    success: true,
    commitment: newCommitment,
    historyEntry,
  };
}

export interface BatchAllocationWithCommitments {
  combinedOutcomes: CombinedAssignmentOutcome[];
  baseline: AllocationResult;
  recommended: AllocationResult;
  evaluatedCommitments: Commitment[];
  confirmedCount: number;
  needsReviewCount: number;
  pickedUpCount: number;
  proposedCount: number;
  waitingCount: number;
  totalServedOrCommitted: number;
}

/**
 * Computes allocation around existing coordinator commitments.
 * Reserved requests and assets are locked out of the remaining eligible bipartite graph.
 * Uncommitted requests and available laptops are optimized using the existing queue policy.
 */
export function computeAllocationsAroundCommitments(
  requests: LoanRequest[],
  laptops: LaptopAsset[],
  commitments: Commitment[],
  selectedPolicy: PolicyId = 'recommended'
): BatchAllocationWithCommitments {
  // 1. Evaluate all commitments against current inputs
  const evaluatedCommitments = commitments.map((c) => evaluateCommitment(c, requests, laptops));

  // 2. Identify committed requests and assets
  const committedRequestIds = new Set(evaluatedCommitments.map((c) => c.requestId));
  const committedAssetIds = new Set(evaluatedCommitments.map((c) => c.assetId));

  // 3. Separate remaining uncommitted requests and available laptops
  const remainingRequests = requests.filter((r) => !committedRequestIds.has(r.id));
  const availableLaptops = laptops.filter((l) => !committedAssetIds.has(l.id));

  // 4. Compute uncommitted proposals using existing dual-policy allocator
  const { baseline, recommended } = computeBothAllocations(remainingRequests, availableLaptops);
  const activeUncommittedPlan = selectedPolicy === 'baseline' ? baseline : recommended;

  // 5. Build combined outcomes in original queue order of requests
  const outcomes: CombinedAssignmentOutcome[] = requests.map((req) => {
    // Check if committed
    const commitment = evaluatedCommitments.find((c) => c.requestId === req.id);
    if (commitment) {
      return {
        requestId: req.id,
        assetId: commitment.assetId,
        state: commitment.status,
        isMatched: true,
        isChangedFromBaseline: false,
        commitmentId: commitment.id,
        conflictReason: commitment.conflictReason,
      };
    }

    // Uncommitted: check active dynamic proposal
    const proposedAssetId = activeUncommittedPlan.assignments[req.id];
    if (proposedAssetId) {
      return {
        requestId: req.id,
        assetId: proposedAssetId,
        state: 'PROPOSED',
        isMatched: true,
        isChangedFromBaseline: false,
      };
    }

    // Waiting
    return {
      requestId: req.id,
      assetId: null,
      state: 'WAITING',
      isMatched: false,
      isChangedFromBaseline: false,
    };
  });

  const confirmedCount = evaluatedCommitments.filter((c) => c.status === 'CONFIRMED').length;
  const needsReviewCount = evaluatedCommitments.filter((c) => c.status === 'NEEDS_REVIEW').length;
  const pickedUpCount = evaluatedCommitments.filter((c) => c.status === 'PICKED_UP').length;
  const proposedCount = outcomes.filter((o) => o.state === 'PROPOSED').length;
  const waitingCount = outcomes.filter((o) => o.state === 'WAITING').length;
  const totalServedOrCommitted = confirmedCount + needsReviewCount + pickedUpCount + proposedCount;

  return {
    combinedOutcomes: outcomes,
    baseline,
    recommended,
    evaluatedCommitments,
    confirmedCount,
    needsReviewCount,
    pickedUpCount,
    proposedCount,
    waitingCount,
    totalServedOrCommitted,
  };
}
