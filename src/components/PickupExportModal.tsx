import React, { useState } from 'react';
import { LoanRequest, LaptopAsset, CombinedAssignmentOutcome } from '../types/domain';
import { generatePickupExportCsv, isEligibleForPickupExport } from '../domain/csv';
import { useModalFocusTrap } from '../hooks/useModalFocusTrap';

interface PickupExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  requests: LoanRequest[];
  laptops: LaptopAsset[];
  outcomes: CombinedAssignmentOutcome[];
}

export const PickupExportModal: React.FC<PickupExportModalProps> = ({
  isOpen,
  onClose,
  requests,
  laptops,
  outcomes,
}) => {
  const [confirmedOnly, setConfirmedOnly] = useState<boolean>(true);
  const [batchLabel, setBatchLabel] = useState<string>('Loanline Batch Handoff');

  const { dialogRef } = useModalFocusTrap({
    isOpen,
    onClose,
  });

  if (!isOpen) return null;

  // Single shared filter for both modal preview counts and CSV export generation
  const eligibleOutcomes = outcomes.filter((o) => isEligibleForPickupExport(o, confirmedOnly));

  // Breakdown by desk
  const deskCounts: Record<string, number> = {};
  for (const o of eligibleOutcomes) {
    const laptop = o.assetId ? laptops.find((l) => l.id === o.assetId) : null;
    const req = requests.find((r) => r.id === o.requestId);
    const desk = laptop ? laptop.pickupDesk : (req?.allowedDesks[0] || 'Unassigned');
    deskCounts[desk] = (deskCounts[desk] || 0) + 1;
  }

  const handleDownloadCsv = () => {
    const csvContent = generatePickupExportCsv({
      batchLabel,
      confirmedOnly,
      requests,
      laptops,
      outcomes,
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    const modeSlug = confirmedOnly ? 'confirmed-only' : 'full-plan';
    a.href = url;
    a.download = `loanline-pickup-${modeSlug}-${dateStr}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onClose();
  };

  return (
    <div
      className="modal-backdrop no-print"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pickup-export-title"
        tabIndex={-1}
        style={{ maxWidth: '560px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 id="pickup-export-title" style={{ margin: 0, fontSize: '1.125rem', fontWeight: 600 }}>
            Pickup Plan Handoff · CSV Export
          </h2>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '4px' }}>
            Batch Label:
          </label>
          <input
            type="text"
            className="input-text"
            style={{ width: '100%', boxSizing: 'border-box', padding: '6px 8px', fontSize: '0.8125rem' }}
            value={batchLabel}
            onChange={(e) => setBatchLabel(e.target.value)}
            placeholder="e.g. Main Campus Spring Batch"
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '4px' }}>
            Export Scope:
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8125rem' }}>
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer' }}>
              <input
                type="radio"
                name="exportScope"
                checked={confirmedOnly}
                onChange={() => setConfirmedOnly(true)}
              />
              <div>
                <strong>Confirmed Handoff Only (Recommended for physical desk)</strong>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                  Includes only confirmed assignments awaiting pickup. Completed pickups, provisional proposals, and conflicted rows are excluded.
                </div>
              </div>
            </label>

            <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer' }}>
              <input
                type="radio"
                name="exportScope"
                checked={!confirmedOnly}
                onChange={() => setConfirmedOnly(false)}
              />
              <div>
                <strong>Full Allocation Plan</strong>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                  Includes all batch records: confirmed commitments, completed pickups, algorithmic proposals, conflicted pairs, and unassigned waiting requests.
                </div>
              </div>
            </label>
          </div>
        </div>

        {/* Breakdown summary */}
        <div style={{ background: '#ECEAE2', padding: '10px 14px', borderRadius: '4px', marginBottom: '16px' }}>
          <div style={{ fontSize: '0.8125rem', fontWeight: 600, marginBottom: '6px' }}>
            Export Summary ({eligibleOutcomes.length} row{eligibleOutcomes.length === 1 ? '' : 's'}):
          </div>
          <div style={{ fontSize: '0.75rem', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            {Object.keys(deskCounts).length === 0 ? (
              <span>No rows match the selected export scope.</span>
            ) : (
              Object.entries(deskCounts).map(([desk, count]) => (
                <span key={desk}>
                  <strong>{desk} Desk:</strong> {count} row{count > 1 ? 's' : ''}
                </span>
              ))
            )}
          </div>
          <div style={{ fontSize: '0.6875rem', color: 'var(--color-text-secondary)', marginTop: '8px' }}>
            * Exploratory repair simulations are strictly excluded from exported plans. Protected against formula injection.
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDownloadCsv}
            disabled={eligibleOutcomes.length === 0}
          >
            Download CSV ({eligibleOutcomes.length} row{eligibleOutcomes.length === 1 ? '' : 's'})
          </button>
        </div>
      </div>
    </div>
  );
};
