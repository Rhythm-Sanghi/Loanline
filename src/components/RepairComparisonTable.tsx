import React from 'react';
import { RepairSimulationRow, PolicyId } from '../types/domain';

interface RepairComparisonTableProps {
  candidates: RepairSimulationRow[];
  activePreviewAssetId: string | null;
  onSelectCandidate: (assetId: string) => void;
  onClosePreview: () => void;
  selectedPolicy: PolicyId;
}

export const RepairComparisonTable: React.FC<RepairComparisonTableProps> = ({
  candidates,
  activePreviewAssetId,
  onSelectCandidate,
  onClosePreview,
  selectedPolicy,
}) => {
  if (candidates.length === 0) {
    return (
      <section className="panel" aria-label="Repair Options Comparison">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              Repair Comparison · Which repair first?
            </h2>
            <p className="panel-subtitle">
              Evaluate finishing one repair before pickup. Independent options — never summed.
            </p>
          </div>
        </div>
        <div style={{ padding: '20px 24px', color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
          No laptops are currently in <strong>Repair</strong> status. All inventory is either Ready or Held. To compare repair scenarios, mark one or more devices as Repair in the Inventory tab.
        </div>
      </section>
    );
  }

  return (
    <section className="panel" aria-label="Repair Options Comparison">
      <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 className="panel-title">
              Repair Comparison · Which repair first?
            </h2>
            <span className="badge badge-mono">
              {candidates.length} Repair Candidate{candidates.length === 1 ? '' : 's'}
            </span>
            {activePreviewAssetId && (
              <span className="badge badge-repair" style={{ fontWeight: 600 }}>
                Simulating {activePreviewAssetId}
              </span>
            )}
          </div>
          <p className="panel-subtitle">
            Evaluate finishing <strong>one repair</strong> before pickup. Each row simulates that single repair under the Recommended policy. Independent options — <strong>never summed</strong>.
          </p>
        </div>

        {activePreviewAssetId && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={onClosePreview}
            title="Close active preview and return to current adopted plan"
          >
            ✕ Close active simulation
          </button>
        )}
      </div>

      {selectedPolicy === 'baseline' && (
        <div style={{ padding: '8px 24px', background: 'var(--color-surface-sunken)', borderBottom: '1px solid var(--color-border)', fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
          Active plan view: <strong>Baseline Heuristic</strong>. Previews evaluate independent repair gain against the <strong>Recommended matching</strong>.
        </div>
      )}

      <div className="table-container">
        <table className="data-table table-repairs table-repair-candidates" role="grid" aria-label="Repair Candidates Comparison">
          <thead>
            <tr>
              <th scope="col" style={{ width: '80px' }}>Rank</th>
              <th scope="col">Repair Asset</th>
              <th scope="col">Pickup Desk</th>
              <th scope="col">Hardware Specs</th>
              <th scope="col">Proposals</th>
              <th scope="col">Net Gain</th>
              <th scope="col">Beneficiary / Newly Served</th>
              <th scope="col">Remaining Evidence &amp; Blockers</th>
              <th scope="col" style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((row) => {
              const isSelected = row.targetAssetId === activePreviewAssetId;
              const hasGain = row.gain > 0;

              return (
                <tr
                  key={row.targetAssetId}
                  onClick={() => onSelectCandidate(row.targetAssetId)}
                  className={`${isSelected ? 'selected' : ''}`}
                  role="row"
                  aria-selected={isSelected}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) {
                      // Child button (e.g. Simulate, Close) is focused; let native activation handle Enter/Space.
                      return;
                    }
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCandidate(row.targetAssetId);
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <td>
                    <span className={`badge ${row.isTie ? 'badge-waiting' : 'badge-mono'}`} style={{ fontWeight: 600 }}>
                      Rank {row.rank} {row.isTie ? '(Tie)' : ''}
                    </span>
                  </td>
                  <td>
                    <span className="mono-val" style={{ fontWeight: 700, fontSize: '0.9375rem' }}>
                      {row.targetAssetId}
                    </span>
                  </td>
                  <td>
                    <span className="badge">{row.pickupDesk} Desk</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      <span className="badge badge-mono">{row.ramGb} GB RAM</span>
                      <span className={`badge ${row.batteryVerified === 'yes' ? 'badge-ready' : 'badge-waiting'}`}>
                        {row.batteryVerified === 'yes' ? 'Battery verified' : 'Battery unverified'}
                      </span>
                      {row.chargerVerified !== 'yes' && (
                        <span className="badge badge-error">Charger unverified</span>
                      )}
                    </div>
                  </td>
                  <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                    <strong>{row.currentServedCount}</strong> → <strong style={{ color: hasGain ? 'var(--status-ready-text)' : 'inherit' }}>{row.simulatedServedCount}</strong>
                  </td>
                  <td>
                    {hasGain ? (
                      <span className="badge badge-ready" style={{ fontWeight: 700 }}>
                        +{row.gain} proposal
                      </span>
                    ) : (
                      <span className="badge badge-waiting" style={{ color: 'var(--color-text-secondary)' }}>
                        +0 (No gain)
                      </span>
                    )}
                  </td>
                  <td>
                    {row.newlyMatchedRequestIds.length > 0 ? (
                      <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.8125rem' }}>Newly matched:</span>
                        {row.newlyMatchedRequestIds.map((id) => (
                          <span key={id} className="badge badge-ready mono-val" style={{ fontWeight: 700 }}>
                            {id}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-tertiary)' }}>
                        None newly served
                      </span>
                    )}
                  </td>
                  <td style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
                    {row.remainingConstraintNote}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {isSelected ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-warning"
                        onClick={(e) => {
                          e.stopPropagation();
                          onClosePreview();
                        }}
                        title="Close active simulation"
                      >
                        ✕ Close
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCandidate(row.targetAssetId);
                        }}
                        title={`Simulate repair of ${row.targetAssetId}`}
                      >
                        Simulate
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ padding: '10px 24px', background: 'var(--color-surface-subtle)', borderTop: '1px solid var(--color-border)', fontSize: '0.75rem', color: 'var(--color-text-secondary)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <span>
          * <strong>Independent Evaluation:</strong> Simulations assume only the selected repair is finished. Equal gains are ranked as ties with stable ID ordering.
        </span>
        <span>
          Printing exports active adopted plan only; repair simulations are excluded.
        </span>
      </div>
    </section>
  );
};
