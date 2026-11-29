import React from 'react';
import { PolicyId, LaptopAsset } from '../types/domain';

interface HeaderProps {
  activeTab: 'plan' | 'requests' | 'inventory';
  onSelectTab: (tab: 'plan' | 'requests' | 'inventory') => void;
  isModifiedFromSample: boolean;
  repairLaptops: LaptopAsset[];
  onTriggerPreview: (assetId: string) => void;
  onPrint: () => void;
  onOpenResetConfirm: () => void;
  selectedPolicy: PolicyId;
  currentScenarioId: string;
  onSelectScenario: (scenarioId: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onOpenCsvIntake: () => void;
  onOpenPickupExport: () => void;
  onOpenBatchHistory: () => void;
  historyCount: number;
  conflictCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  isModifiedFromSample,
  repairLaptops,
  onTriggerPreview,
  onPrint,
  onOpenResetConfirm,
  currentScenarioId,
  onSelectScenario,
  onExportBackup,
  onImportBackup,
  onOpenCsvIntake,
  onOpenPickupExport,
  onOpenBatchHistory,
  historyCount,
  conflictCount,
}) => {
  const repairCandidate = repairLaptops.length > 0 ? repairLaptops[0] : null;

  let badgeText = 'Sample workspace';
  if (isModifiedFromSample) {
    badgeText = 'Modified workspace';
  } else if (currentScenarioId === 'which-repair-first') {
    badgeText = 'Sample 2: Which repair first?';
  } else if (currentScenarioId === 'empty') {
    badgeText = 'Empty workspace';
  }

  return (
    <header className="app-header">
      <div className="header-top">
        <div className="brand-section">
          <h1 className="brand-title">LOANLINE</h1>
          <span className="brand-badge" title="Workspace data is stored locally in this browser profile">
            {badgeText}
          </span>
          <span className="brand-tagline">
            Campus Laptop Allocation &amp; Stock Preview
          </span>
        </div>

        <div className="header-actions">
          {/* Scenario Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <label htmlFor="scenario-select" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
              Scenario:
            </label>
            <select
              id="scenario-select"
              className="btn"
              style={{ padding: '4px 8px', fontSize: '0.8125rem', height: '32px', cursor: 'pointer' }}
              value={currentScenarioId}
              onChange={(e) => onSelectScenario(e.target.value)}
              aria-label="Select benchmark scenario or start empty workspace"
            >
              <option value="the-reveal">Sample 1: The Reveal (16 GB Scarcity)</option>
              <option value="which-repair-first">Sample 2: Which repair first? (Competing Repairs)</option>
              <option value="empty">Empty Workspace (Fresh Batch)</option>
              {currentScenarioId === 'custom' && <option value="custom">Custom / Modified Workspace</option>}
            </select>
          </div>

          {/* Spreadsheet Intake & Pickup Handoff */}
          <button
            type="button"
            className="btn"
            onClick={onOpenCsvIntake}
            title="Import batch from spreadsheet CSV with row validation and templates"
          >
            Intake CSV
          </button>

          <button
            type="button"
            className="btn"
            onClick={onOpenPickupExport}
            title="Export desk-ready pickup plan (confirmed handoff only or full plan)"
          >
            Pickup CSV
          </button>

          <button
            type="button"
            className="btn"
            onClick={onOpenBatchHistory}
            title="View batch audit history log of commitments, conflicts, and pickups"
          >
            History ({historyCount})
            {conflictCount > 0 && (
              <span
                style={{
                  background: '#C53030',
                  color: '#fff',
                  borderRadius: '10px',
                  padding: '1px 6px',
                  fontSize: '0.6875rem',
                  marginLeft: '4px',
                  fontWeight: 700,
                }}
                title={`${conflictCount} commitment(s) need review`}
              >
                {conflictCount} review
              </span>
            )}
          </button>

          {/* Backup & Restore */}
          <button
            type="button"
            className="btn"
            onClick={onExportBackup}
            title="Export current requests and inventory to versioned JSON backup"
          >
            Export JSON
          </button>

          <label
            className="btn"
            style={{ cursor: 'pointer', margin: 0, display: 'inline-flex', alignItems: 'center' }}
            title="Restore requests and inventory from valid JSON backup"
          >
            Import JSON
            <input
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportBackup(file);
                  e.target.value = '';
                }
              }}
            />
          </label>

          {repairCandidate && (
            <button
              type="button"
              className="btn btn-warning"
              onClick={() => onTriggerPreview(repairCandidate.id)}
              title={`Simulate repair of ${repairCandidate.id}`}
            >
              What if? Preview {repairCandidate.id}
            </button>
          )}

          <button
            type="button"
            className="btn"
            onClick={onPrint}
            title="Print current proposed allocation plan to paper or PDF"
          >
            Print plan
          </button>

          <button
            type="button"
            className="btn"
            onClick={onOpenResetConfirm}
            title="Restore default sample fixture"
          >
            Reset sample
          </button>
        </div>
      </div>

      <nav className="header-nav" aria-label="Main Navigation">
        <button
          type="button"
          className={`nav-tab ${activeTab === 'plan' ? 'active' : ''}`}
          onClick={() => onSelectTab('plan')}
          aria-current={activeTab === 'plan' ? 'page' : undefined}
        >
          Plan &amp; Allocation
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'requests' ? 'active' : ''}`}
          onClick={() => onSelectTab('requests')}
          aria-current={activeTab === 'requests' ? 'page' : undefined}
        >
          Requests
        </button>
        <button
          type="button"
          className={`nav-tab ${activeTab === 'inventory' ? 'active' : ''}`}
          onClick={() => onSelectTab('inventory')}
          aria-current={activeTab === 'inventory' ? 'page' : undefined}
        >
          Inventory
        </button>
      </nav>
    </header>
  );
};
