import React, { useRef } from 'react';
import {
  LoanRequest,
  LaptopAsset,
  AllocationResult,
  PolicyId,
  RepairSimulationRow,
  CombinedAssignmentOutcome,
} from '../types/domain';
import { PolicyComparison } from './PolicyComparison';
import { RepairComparisonTable } from './RepairComparisonTable';

interface PlanViewProps {
  requests: LoanRequest[];
  laptops: LaptopAsset[];
  baselineResult: AllocationResult;
  recommendedResult: AllocationResult;
  selectedPolicy: PolicyId;
  onSelectPolicy: (policy: PolicyId) => void;
  selectedRequestId: string | null;
  onSelectRequest: (requestId: string) => void;
  repairCandidates: RepairSimulationRow[];
  activePreviewAssetId: string | null;
  onSelectRepairCandidate: (assetId: string) => void;
  onClosePreview: () => void;
  combinedOutcomes: CombinedAssignmentOutcome[];
  confirmedCount: number;
  needsReviewCount: number;
  pickedUpCount: number;
  proposedCount: number;
  onConfirmPairing: (requestId: string, assetId: string) => void;
  onReleaseCommitment: (commitmentId: string) => void;
  onResolveConflict: (commitmentId: string, action: 'release' | 'reassign', newAssetId?: string) => void;
  onRecordPickup: (commitmentId: string) => void;
}

export const PlanView: React.FC<PlanViewProps> = ({
  requests,
  laptops,
  baselineResult,
  recommendedResult,
  selectedPolicy,
  onSelectPolicy,
  selectedRequestId,
  onSelectRequest,
  repairCandidates,
  activePreviewAssetId,
  onSelectRepairCandidate,
  onClosePreview,
  combinedOutcomes,
  confirmedCount,
  needsReviewCount,
  pickedUpCount,
  proposedCount,
  onConfirmPairing,
  onReleaseCommitment,
  onResolveConflict,
  onRecordPickup,
}) => {
  const activeResult =
    selectedPolicy === 'recommended' ? recommendedResult : baselineResult;

  const tableRef = useRef<HTMLTableElement | null>(null);

  // Keyboard navigation up and down rows, strictly scoped to the allocation table
  const handleTableKeyDown = (e: React.KeyboardEvent<HTMLTableElement>) => {
    if (requests.length === 0) return;

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const currentIndex = requests.findIndex((r) => r.id === selectedRequestId);
      let nextIndex = 0;
      if (e.key === 'ArrowDown') {
        nextIndex = currentIndex < requests.length - 1 ? currentIndex + 1 : 0;
      } else {
        nextIndex = currentIndex > 0 ? currentIndex - 1 : requests.length - 1;
      }
      const nextReq = requests[nextIndex];
      onSelectRequest(nextReq.id);

      // Move DOM focus to the newly selected row
      const targetRow = tableRef.current?.querySelector<HTMLTableRowElement>(
        `tr[data-request-id="${nextReq.id}"]`
      );
      targetRow?.focus();
    }
  };

  return (
    <div className="content-work-area">
      {/* Printable Header (Visible only when printed) */}
      <div className="print-header">
        <h1>Campus Laptop Lending Program · Allocation Proposal</h1>
        <p>
          Generated for coordinator review · Modeled with two pickup desks (North, South)
        </p>
        <p>
          <strong>Selected Policy:</strong> {activeResult.policyName} ({activeResult.servedCount} of {activeResult.totalRequests} requests served)
        </p>
        <p style={{ fontSize: '8pt', color: '#555555', marginTop: '2px' }}>
          * Exploratory repair simulations are excluded from printed proposals. Reflects active adopted stock.
        </p>
        <span className="print-disclaimer">
          Proposed assignment for review · Subject to physical asset check
        </span>
      </div>

      {/* Policy Comparison Component */}
      <PolicyComparison
        baselineResult={baselineResult}
        recommendedResult={recommendedResult}
        selectedPolicy={selectedPolicy}
        onSelectPolicy={onSelectPolicy}
      />

      {/* Main Allocation Table Panel */}
      <section className="panel" aria-label="Allocation Table">
        <div className="panel-header">
          <div>
            <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              Batch Requests &amp; Assignments
              <span className="badge badge-mono">
                {proposedCount} / {requests.length} Proposed
              </span>
              {confirmedCount > 0 && (
                <span className="badge" style={{ background: '#276749', color: '#fff' }}>
                  {confirmedCount} Confirmed
                </span>
              )}
              {needsReviewCount > 0 && (
                <span className="badge" style={{ background: '#C53030', color: '#fff' }}>
                  {needsReviewCount} Needs Review
                </span>
              )}
              {pickedUpCount > 0 && (
                <span className="badge" style={{ background: '#2B6CB0', color: '#fff' }}>
                  {pickedUpCount} Picked Up
                </span>
              )}
            </h2>
            <p className="panel-subtitle">
              Selected: <strong className="mono-val">{selectedRequestId || 'None'}</strong> — Recommendation is computed around active coordinator commitments.
            </p>
          </div>
          <a
            href="#evidence-inspector"
            className="btn btn-sm mobile-inspector-jump"
            title="Jump to Evidence Inspector"
          >
            Inspector ↓
          </a>
        </div>

        <div className="table-container">
          <table
            ref={tableRef}
            className="data-table table-requests"
            role="grid"
            aria-label="Lending desk batch allocation"
            onKeyDown={handleTableKeyDown}
          >
            <thead>
              <tr>
                <th scope="col">Status</th>
                <th scope="col">Request ID</th>
                <th scope="col">Queue UTC</th>
                <th scope="col">Allowed Desks</th>
                <th scope="col">Min RAM</th>
                <th scope="col">Battery Req</th>
                <th scope="col">Assigned Device</th>
                <th scope="col">Device Specs</th>
                <th scope="col">Policy Change / Notes</th>
                <th scope="col" style={{ width: '130px' }}>Commitment Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: '24px', color: 'var(--color-text-secondary)' }}>
                    No requests recorded in the current batch. Add requests or import via CSV.
                  </td>
                </tr>
              ) : (
                requests.map((req, idx) => {
                  const outcome = combinedOutcomes.find((o) => o.requestId === req.id);
                  const assignedAssetId = outcome?.assetId || null;
                  const isSelected = req.id === selectedRequestId;
                  const baselineAssetId = baselineResult.assignments[req.id] || null;
                  const isChanged =
                    selectedPolicy === 'recommended' &&
                    assignedAssetId !== baselineAssetId;

                  const assignedLaptop = assignedAssetId
                    ? laptops.find((l) => l.id === assignedAssetId)
                    : null;

                  return (
                    <tr
                      key={req.id}
                      data-request-id={req.id}
                      onClick={() => onSelectRequest(req.id)}
                      className={`${isSelected ? 'selected' : ''} ${isChanged ? 'table-row-changed' : ''}`}
                      role="row"
                      aria-selected={isSelected}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.target !== e.currentTarget) {
                          // Child button (e.g. Confirm, Pickup, Release) is focused; let native activation handle Enter/Space.
                          return;
                        }
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectRequest(req.id);
                        }
                      }}
                    >
                      <td>
                        {outcome?.state === 'CONFIRMED' && (
                          <span className="badge" style={{ background: '#276749', color: '#fff' }}>Confirmed</span>
                        )}
                        {outcome?.state === 'NEEDS_REVIEW' && (
                          <span className="badge" style={{ background: '#C53030', color: '#fff' }}>Needs review</span>
                        )}
                        {outcome?.state === 'PICKED_UP' && (
                          <span className="badge" style={{ background: '#2B6CB0', color: '#fff' }}>Picked up</span>
                        )}
                        {outcome?.state === 'PROPOSED' && (
                          <span className="badge badge-matched">Proposed</span>
                        )}
                        {(!outcome || outcome.state === 'WAITING') && (
                          <span className="badge badge-waiting">Waiting</span>
                        )}
                      </td>
                      <td className="mono-val" style={{ fontWeight: 600 }}>
                        {req.id}
                      </td>
                      <td style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                        #{idx + 1} ({req.queueTimestamp.replace('T', ' ').replace('Z', ' UTC')})
                      </td>
                      <td>{req.allowedDesks.join(', ')}</td>
                      <td>{req.minRamGb} GB</td>
                      <td>{req.batteryRequired ? 'Yes (Verified)' : 'No'}</td>
                      <td className="mono-val" style={{ fontWeight: 600 }}>
                        {assignedAssetId || '—'}
                      </td>
                      <td style={{ fontSize: '0.75rem' }}>
                        {assignedLaptop
                          ? `${assignedLaptop.ramGb} GB · ${assignedLaptop.pickupDesk}`
                          : '—'}
                      </td>
                      <td>
                        {outcome?.state === 'NEEDS_REVIEW' ? (
                          <span style={{ color: '#C53030', fontWeight: 600, fontSize: '0.75rem' }}>
                            {outcome.conflictReason}
                          </span>
                        ) : outcome?.state === 'CONFIRMED' ? (
                          <span style={{ color: '#276749', fontWeight: 600, fontSize: '0.75rem' }}>
                            Reserved commitment
                          </span>
                        ) : outcome?.state === 'PICKED_UP' ? (
                          <span style={{ color: '#2B6CB0', fontWeight: 600, fontSize: '0.75rem' }}>
                            Physical loan completed
                          </span>
                        ) : isChanged ? (
                          <span className="badge badge-changed">
                            {baselineAssetId === null ? 'Newly served' : `Reassigned (${baselineAssetId})`}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--color-text-tertiary)', fontSize: '0.75rem' }}>
                            Unchanged
                          </span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          {outcome?.state === 'PROPOSED' && outcome.assetId && (
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                onConfirmPairing(req.id, outcome.assetId!);
                              }}
                              title="Confirm this proposed assignment"
                            >
                              Confirm
                            </button>
                          )}
                          {outcome?.state === 'CONFIRMED' && outcome.commitmentId && (
                            <>
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRecordPickup(outcome.commitmentId!);
                                }}
                                title="Record physical pickup handoff"
                              >
                                Pickup
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onReleaseCommitment(outcome.commitmentId!);
                                }}
                                title="Release commitment back to dynamic unassigned pool"
                              >
                                Release
                              </button>
                            </>
                          )}
                          {outcome?.state === 'NEEDS_REVIEW' && outcome.commitmentId && (
                            <button
                              type="button"
                              className="btn btn-sm btn-warning"
                              onClick={(e) => {
                                e.stopPropagation();
                                onResolveConflict(outcome.commitmentId!, 'release');
                              }}
                              title="Resolve conflict by releasing commitment for rematching"
                            >
                              Resolve
                            </button>
                          )}
                          {outcome?.state === 'PICKED_UP' && (
                            <span style={{ fontSize: '0.75rem', color: '#2B6CB0', fontWeight: 600 }}>
                              ✓ Complete
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Repair Options Comparison Panel */}
      <RepairComparisonTable
        candidates={repairCandidates}
        activePreviewAssetId={activePreviewAssetId}
        onSelectCandidate={onSelectRepairCandidate}
        onClosePreview={onClosePreview}
        selectedPolicy={selectedPolicy}
      />
    </div>
  );
};
