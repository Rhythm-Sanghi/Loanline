import React from 'react';
import {
  LoanRequest,
  LaptopAsset,
  AllocationResult,
  RepairPreview,
  Commitment,
} from '../types/domain';
import { explainRequest, isSampleRevealApplicable } from '../domain/inspector';

interface InspectorProps {
  selectedRequest: LoanRequest | null;
  laptops: LaptopAsset[];
  currentResult: AllocationResult;
  baselineResult: AllocationResult;
  onNavigateToInventory?: (assetId: string) => void;
  activePreview?: RepairPreview | null;
  onClosePreview?: () => void;
  commitment?: Commitment | null;
  onConfirmPairing?: (requestId: string, assetId: string) => void;
  onReleaseCommitment?: (commitmentId: string) => void;
  onResolveConflict?: (commitmentId: string, action: 'release' | 'reassign', newAssetId?: string) => void;
  onRecordPickup?: (commitmentId: string) => void;
}

export const Inspector: React.FC<InspectorProps> = ({
  selectedRequest,
  laptops,
  currentResult,
  baselineResult,
  onNavigateToInventory,
  activePreview,
  onClosePreview,
  commitment,
  onConfirmPairing,
  onReleaseCommitment,
  onResolveConflict,
  onRecordPickup,
}) => {
  if (!selectedRequest) {
    return (
      <aside id="evidence-inspector" className="inspector-panel" aria-label="Evidence Inspector">
        <div className="inspector-card">
          <div className="inspector-header">
            <span className="inspector-label">Evidence Inspector</span>
            <h3 className="inspector-headline">No Request Selected</h3>
          </div>
          <p className="inspector-summary-box">
            Select any request row in the plan table to inspect constraints, candidate inventory, and allocation decisions.
          </p>
        </div>
      </aside>
    );
  }

  const explanation = explainRequest(
    selectedRequest,
    laptops,
    currentResult,
    baselineResult
  );

  const effectiveAssignedAssetId = commitment?.assetId || explanation.assignedAssetId;
  const assignedLaptop = effectiveAssignedAssetId
    ? laptops.find((l) => l.id === effectiveAssignedAssetId)
    : null;

  let displayHeadline = explanation.headline;
  let displaySummary = explanation.summary;

  if (commitment) {
    if (commitment.status === 'CONFIRMED') {
      displayHeadline = `Confirmed Commitment (${commitment.assetId})`;
      displaySummary = `Locked coordinator commitment: assigned to ${commitment.assetId} at ${assignedLaptop ? assignedLaptop.pickupDesk : 'pickup'} desk (${assignedLaptop ? `${assignedLaptop.ramGb} GB RAM` : ''}). Reserved and excluded from dynamic algorithmic optimization.`;
    } else if (commitment.status === 'PICKED_UP') {
      displayHeadline = `Completed Loan Handoff (${commitment.assetId})`;
      displaySummary = `Physical loan completed: equipment ${commitment.assetId} was picked up at ${assignedLaptop ? assignedLaptop.pickupDesk : 'the'} desk. This loan is final and cannot be released or reassigned through ordinary edits.`;
    } else if (commitment.status === 'NEEDS_REVIEW') {
      displayHeadline = `Commitment Conflict (${commitment.assetId})`;
      displaySummary = `Action required: ${commitment.conflictReason || 'Hardware or constraint conflict detected'}. This commitment is held for coordinator review and has not been silently reassigned.`;
    }
  }

  const lt01 = laptops.find((l) => l.id === 'LT-01');
  const lt02 = laptops.find((l) => l.id === 'LT-02');

  const showSampleReveal = isSampleRevealApplicable(
    selectedRequest,
    laptops,
    explanation,
    baselineResult,
    currentResult
  );

  return (
    <aside id="evidence-inspector" className="inspector-panel" aria-label={`Evidence Inspector for ${selectedRequest.id}`}>
      <div className="inspector-card">
        {/* Header */}
        <div className="inspector-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="inspector-label">Evidence Inspector</span>
            <span className="mono-val" style={{ fontWeight: 700 }}>
              {selectedRequest.id}
            </span>
          </div>
          <h3 className="inspector-headline">{displayHeadline}</h3>
        </div>

        {/* Status & Change Badges */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
          {commitment?.status === 'CONFIRMED' && (
            <span className="badge" style={{ background: '#276749', color: '#fff' }}>
              Confirmed Commitment: {commitment.assetId}
            </span>
          )}
          {commitment?.status === 'NEEDS_REVIEW' && (
            <span className="badge" style={{ background: '#C53030', color: '#fff' }}>
              Needs Review: {commitment.assetId}
            </span>
          )}
          {commitment?.status === 'PICKED_UP' && (
            <span className="badge" style={{ background: '#2B6CB0', color: '#fff' }}>
              Picked Up: {commitment.assetId}
            </span>
          )}
          {!commitment && explanation.isMatched && (
            <span className="badge badge-matched">
              Proposed: {explanation.assignedAssetId}
            </span>
          )}
          {!commitment && !explanation.isMatched && (
            <span className="badge badge-waiting">Waiting in Queue</span>
          )}

          {explanation.isChangedFromBaseline && (
            <span className="badge badge-changed">
              {explanation.baselineAssetId === null ? 'Newly Served' : 'Reassigned'}
            </span>
          )}
        </div>

        {/* Commitment Action Bar / Conflict Callout */}
        {commitment?.status === 'NEEDS_REVIEW' && (
          <div
            style={{
              backgroundColor: '#FDF2F2',
              border: '1px solid #E05252',
              borderRadius: '4px',
              padding: '8px 10px',
              fontSize: '0.8125rem',
              color: '#991B1B',
              lineHeight: 1.4,
            }}
          >
            <strong>⚠️ Commitment Conflict (Needs Review):</strong> {commitment.conflictReason}
            <div style={{ marginTop: '8px', display: 'flex', gap: '8px' }}>
              {onResolveConflict && (
                <button
                  type="button"
                  className="btn btn-sm btn-warning"
                  onClick={() => onResolveConflict(commitment.id, 'release')}
                >
                  Resolve Conflict (Release)
                </button>
              )}
            </div>
          </div>
        )}

        {commitment?.status === 'CONFIRMED' && (
          <div
            style={{
              backgroundColor: '#F0F5F0',
              border: '1px solid #455D45',
              borderRadius: '4px',
              padding: '8px 10px',
              fontSize: '0.8125rem',
              color: '#273827',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>
              <strong>Confirmed:</strong> Locked to {commitment.assetId}.
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              {onRecordPickup && (
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() => onRecordPickup(commitment.id)}
                  title="Mark loan as physically picked up"
                >
                  Record Pickup
                </button>
              )}
              {onReleaseCommitment && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onReleaseCommitment(commitment.id)}
                  title="Release commitment"
                >
                  Release
                </button>
              )}
            </div>
          </div>
        )}

        {!commitment && explanation.assignedAssetId && onConfirmPairing && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onConfirmPairing(selectedRequest.id, explanation.assignedAssetId!)}
              title={`Confirm assignment of ${explanation.assignedAssetId} to ${selectedRequest.id}`}
            >
              Confirm Pairing ({explanation.assignedAssetId})
            </button>
          </div>
        )}

        {/* First-Screen Callout for Q-02 (Dynamically derived from current state) */}
        {showSampleReveal && lt01 && lt02 && (
          <div
            className="reveal-callout"
            style={{
              backgroundColor: 'var(--color-olive-subtle)',
              border: '1px solid var(--color-olive-border)',
              borderRadius: '4px',
              padding: '8px 10px',
              fontSize: '0.8125rem',
              color: 'var(--color-text-primary)',
              lineHeight: 1.4,
            }}
          >
            <strong>The Reveal:</strong> The oldest request (Q-01) can use either laptop. The next request (Q-02) needs at least {selectedRequest.minRamGb} GB. Taking laptops in arrival order gives LT-01 ({lt01.ramGb} GB) to Q-01 and leaves Q-02 waiting. Loanline reassigns Q-01 to LT-02 ({lt02.ramGb} GB) and gives LT-01 to Q-02: <strong>one more compatible proposal on the same fictional stock</strong>.
          </div>
        )}

        {/* Active Simulation Preview Callout */}
        {activePreview && (
          <div
            className="preview-callout"
            style={{
              backgroundColor: 'var(--status-repair-bg)',
              border: '1px solid var(--status-repair-border)',
              borderRadius: '4px',
              padding: '8px 10px',
              fontSize: '0.8125rem',
              color: 'var(--status-repair-text)',
              lineHeight: 1.4,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <strong>Simulating {activePreview.targetAssetId} (Repair → Ready):</strong>
              {onClosePreview && (
                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--status-repair-text)',
                    cursor: 'pointer',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    textDecoration: 'underline',
                  }}
                  onClick={onClosePreview}
                >
                  ✕ Exit preview
                </button>
              )}
            </div>
            {activePreview.newlyServedRequestIds.includes(selectedRequest.id) && (
              <div>
                Under this option, <strong>{selectedRequest.id} is newly matched</strong> to simulated asset{' '}
                <span className="mono-val" style={{ fontWeight: 700 }}>
                  {activePreview.changedPairings.find((p) => p.requestId === selectedRequest.id)?.toAssetId || activePreview.targetAssetId}
                </span>!
              </div>
            )}
            {!activePreview.newlyServedRequestIds.includes(selectedRequest.id) &&
              activePreview.remainingWaitingRequestIds.includes(selectedRequest.id) && (
                <div>
                  This request <strong>remains waiting</strong> under this repair option because recorded constraints (desk, RAM, or battery) still prevent matching.
                </div>
              )}
            {activePreview.changedPairings.some((p) => p.requestId === selectedRequest.id && p.fromAssetId !== null) && (
              <div>
                Reassigned from{' '}
                <span className="mono-val">
                  {activePreview.changedPairings.find((p) => p.requestId === selectedRequest.id)?.fromAssetId}
                </span>{' '}
                to{' '}
                <span className="mono-val">
                  {activePreview.changedPairings.find((p) => p.requestId === selectedRequest.id)?.toAssetId}
                </span>{' '}
                under this scenario.
              </div>
            )}
          </div>
        )}

        {/* Narrative explanation */}
        <div className="inspector-section">
          <span className="inspector-label">Allocation Rationale</span>
          <div className="inspector-summary-box">
            {displaySummary}
          </div>
        </div>

        {/* Reassignment Comparison if changed */}
        {explanation.isChangedFromBaseline && (
          <div className="inspector-section">
            <span className="inspector-label">Policy Comparison</span>
            <div
              style={{
                fontSize: '0.75rem',
                backgroundColor: 'var(--color-surface-sunken)',
                padding: '8px 10px',
                borderRadius: '4px',
                lineHeight: 1.4,
              }}
            >
              <div>
                <strong>Baseline assignment:</strong>{' '}
                <span className="mono-val">
                  {explanation.baselineAssetId || 'None (waiting)'}
                </span>
              </div>
              <div style={{ marginTop: '4px' }}>
                <strong>Recommended assignment:</strong>{' '}
                <span className="mono-val">
                  {explanation.assignedAssetId || 'None (waiting)'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Request Constraints */}
        <div className="inspector-section">
          <span className="inspector-label">Recorded Constraints</span>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '6px',
              fontSize: '0.75rem',
            }}
          >
            <div style={{ background: 'var(--color-surface-sunken)', padding: '6px 8px', borderRadius: '4px' }}>
              <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.6875rem' }}>PICKUP DESK</div>
              <div style={{ fontWeight: 600 }}>{selectedRequest.allowedDesks.join(', ')}</div>
            </div>
            <div style={{ background: 'var(--color-surface-sunken)', padding: '6px 8px', borderRadius: '4px' }}>
              <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.6875rem' }}>MIN RAM</div>
              <div style={{ fontWeight: 600 }}>{selectedRequest.minRamGb} GB</div>
            </div>
            <div style={{ background: 'var(--color-surface-sunken)', padding: '6px 8px', borderRadius: '4px', gridColumn: 'span 2' }}>
              <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.6875rem' }}>PORTABLE BATTERY</div>
              <div style={{ fontWeight: 600 }}>
                {selectedRequest.batteryRequired ? 'Required (verified yes only)' : 'Not required'}
              </div>
            </div>
          </div>
        </div>

        {/* Matched device specifications if matched */}
        {assignedLaptop && (
          <div className="inspector-section">
            <span className="inspector-label">Assigned Device Specs</span>
            <div
              style={{
                fontSize: '0.75rem',
                border: '1px solid var(--color-olive-border)',
                borderRadius: '4px',
                padding: '8px 10px',
                background: 'var(--color-olive-subtle)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="mono-val" style={{ fontWeight: 700 }}>{assignedLaptop.id}</span>
                <span>{assignedLaptop.pickupDesk} Desk</span>
              </div>
              <div style={{ marginTop: '4px' }}>
                RAM: {assignedLaptop.ramGb} GB · Charger: {assignedLaptop.chargerVerified} · Battery: {assignedLaptop.batteryVerified}
              </div>
            </div>
          </div>
        )}

        {/* Candidate Stock Breakdown */}
        <div className="inspector-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="inspector-label">Inventory Candidate Evaluation</span>
            <span style={{ fontSize: '0.6875rem', color: 'var(--color-text-tertiary)' }}>
              {laptops.length} assets
            </span>
          </div>

          <div className="candidate-list">
            {explanation.candidateEvaluations.map((evalItem) => (
              <div
                key={evalItem.asset.id}
                className={`candidate-item ${evalItem.isCompatible ? 'compatible' : 'incompatible'}`}
              >
                <div className="candidate-row-top">
                  <span className="mono-val" style={{ fontWeight: 600 }}>
                    {evalItem.asset.id} ({evalItem.asset.ramGb}GB, {evalItem.asset.pickupDesk})
                  </span>
                  <span style={{ fontSize: '0.6875rem', fontWeight: 600 }}>
                    {evalItem.isCompatible ? '✓ Compatible' : '✗ Ineligible'}
                  </span>
                </div>

                <div style={{ fontSize: '0.6875rem', color: 'var(--color-text-secondary)' }}>
                  Status: <strong>{evalItem.asset.status}</strong> · Charger: {evalItem.asset.chargerVerified} · Battery: {evalItem.asset.batteryVerified}
                </div>

                {evalItem.assignedToRequestId && (
                  <div style={{ fontSize: '0.6875rem', color: 'var(--color-text-primary)' }}>
                    Current occupant:{' '}
                    <span className="mono-val" style={{ fontWeight: 600 }}>
                      {evalItem.assignedToRequestId}
                    </span>
                  </div>
                )}

                {evalItem.reasons.length > 0 && (
                  <div>
                    {evalItem.reasons.map((r, i) => (
                      <span key={i} className="reason-tag">
                        {r.label}
                      </span>
                    ))}
                  </div>
                )}

                {onNavigateToInventory && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ alignSelf: 'flex-start', marginTop: '4px' }}
                    onClick={() => onNavigateToInventory(evalItem.asset.id)}
                  >
                    View in Inventory
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};
