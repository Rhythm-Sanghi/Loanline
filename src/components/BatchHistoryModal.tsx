import React, { useRef } from 'react';
import { HistoryEntry } from '../types/domain';
import { useModalFocusTrap } from '../hooks/useModalFocusTrap';

interface BatchHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryEntry[];
}

export const BatchHistoryModal: React.FC<BatchHistoryModalProps> = ({
  isOpen,
  onClose,
  history,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const { dialogRef } = useModalFocusTrap({
    isOpen,
    onClose,
    initialFocusRef: closeBtnRef,
  });

  if (!isOpen) return null;

  const sortedHistory = [...history].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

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
        aria-labelledby="batch-history-title"
        tabIndex={-1}
        style={{ maxWidth: '680px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2 id="batch-history-title" style={{ margin: 0, fontSize: '1.125rem', fontWeight: 600 }}>
              Batch Audit History
            </h2>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
              Logged coordinator commitments, conflict resolutions, and desk pickups ({history.length} events)
            </span>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-sm"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {sortedHistory.length === 0 ? (
          <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--color-text-secondary)', fontSize: '0.8125rem' }}>
            No coordinator commitments or pickup events recorded yet in this workspace.
          </div>
        ) : (
          <div style={{ maxHeight: '360px', overflowY: 'auto', border: '1px solid var(--color-border)', borderRadius: '4px' }}>
            <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
              <thead>
                <tr>
                  <th style={{ width: '130px' }}>Timestamp</th>
                  <th style={{ width: '130px' }}>Action</th>
                  <th style={{ width: '100px' }}>Entities</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {sortedHistory.map((entry) => (
                  <tr key={entry.id}>
                    <td className="mono-val" style={{ whiteSpace: 'nowrap' }}>
                      {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td>
                      <span className="badge" style={{ fontSize: '0.6875rem' }}>
                        {entry.actionType.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="mono-val">
                      {entry.requestId ? entry.requestId : ''}
                      {entry.requestId && entry.assetId ? ' → ' : ''}
                      {entry.assetId ? entry.assetId : ''}
                    </td>
                    <td>{entry.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
          <span style={{ fontSize: '0.6875rem', color: 'var(--color-text-secondary)' }}>
            * Stored locally in browser profile. Uses opaque IDs only without personal records.
          </span>
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
