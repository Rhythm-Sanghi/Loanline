import React, { useState } from 'react';
import { LoanRequest, LaptopAsset } from '../types/domain';
import {
  generateRequestsTemplateCsv,
  generateInventoryTemplateCsv,
  parseRequestsCsv,
  parseInventoryCsv,
} from '../domain/csv';
import { useModalFocusTrap } from '../hooks/useModalFocusTrap';

interface CsvIntakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportRequests: (requests: LoanRequest[], replace: boolean) => void;
  onImportInventory: (laptops: LaptopAsset[], replace: boolean) => void;
  confirmedCount?: number;
  pickedUpCount?: number;
  needsReviewCount?: number;
}

export const CsvIntakeModal: React.FC<CsvIntakeModalProps> = ({
  isOpen,
  onClose,
  onImportRequests,
  onImportInventory,
  confirmedCount = 0,
  pickedUpCount = 0,
  needsReviewCount = 0,
}) => {
  const [targetType, setTargetType] = useState<'requests' | 'inventory'>('requests');
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [fileName, setFileName] = useState<string>('');
  const [parsedRequests, setParsedRequests] = useState<LoanRequest[]>([]);
  const [parsedLaptops, setParsedLaptops] = useState<LaptopAsset[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [totalRows, setTotalRows] = useState<number>(0);

  const { dialogRef } = useModalFocusTrap({
    isOpen,
    onClose,
  });

  if (!isOpen) return null;

  const downloadFile = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadRequestsTemplate = () => {
    downloadFile(generateRequestsTemplateCsv(), 'loanline-requests-template.csv');
  };

  const handleDownloadInventoryTemplate = () => {
    downloadFile(generateInventoryTemplateCsv(), 'loanline-inventory-template.csv');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const text = await file.text();

    if (targetType === 'requests') {
      const res = parseRequestsCsv(text);
      setParsedRequests(res.data);
      setParsedLaptops([]);
      setErrors(res.errors);
      setTotalRows(res.totalRows);
    } else {
      const res = parseInventoryCsv(text);
      setParsedLaptops(res.data);
      setParsedRequests([]);
      setErrors(res.errors);
      setTotalRows(res.totalRows);
    }
  };

  const handleTargetTypeChange = (newType: 'requests' | 'inventory') => {
    setTargetType(newType);
    setErrors([]);
    setTotalRows(0);
    setParsedRequests([]);
    setParsedLaptops([]);
    setFileName('');
  };

  const handleApplyImport = () => {
    if (errors.length > 0) return;
    const isReplace = importMode === 'replace';

    if (targetType === 'requests' && parsedRequests.length > 0) {
      onImportRequests(parsedRequests, isReplace);
      onClose();
    } else if (targetType === 'inventory' && parsedLaptops.length > 0) {
      onImportInventory(parsedLaptops, isReplace);
      onClose();
    }
  };

  const isValidToApply = errors.length === 0 && (parsedRequests.length > 0 || parsedLaptops.length > 0);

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
        aria-labelledby="csv-intake-title"
        tabIndex={-1}
        style={{ maxWidth: '640px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 id="csv-intake-title" style={{ margin: 0, fontSize: '1.125rem', fontWeight: 600 }}>
            Spreadsheet Intake · CSV Import
          </h2>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {/* Downloadable templates */}
        <div style={{ background: '#ECEAE2', padding: '10px 14px', borderRadius: '4px', marginBottom: '16px' }}>
          <div style={{ fontSize: '0.8125rem', fontWeight: 600, marginBottom: '6px' }}>
            Download CSV Templates:
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleDownloadRequestsTemplate}
              title="Download requests template with required columns and fictional example"
            >
              ↓ Requests Template (CSV)
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleDownloadInventoryTemplate}
              title="Download inventory template with required columns and fictional example"
            >
              ↓ Inventory Template (CSV)
            </button>
          </div>
        </div>

        {/* Target and Mode selectors */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '4px' }}>
              Import Target:
            </label>
            <div style={{ display: 'flex', gap: '12px', fontSize: '0.8125rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="targetType"
                  value="requests"
                  checked={targetType === 'requests'}
                  onChange={() => handleTargetTypeChange('requests')}
                />
                Requests
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="targetType"
                  value="inventory"
                  checked={targetType === 'inventory'}
                  onChange={() => handleTargetTypeChange('inventory')}
                />
                Inventory Laptops
              </label>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '4px' }}>
              Batch Action:
            </label>
            <div style={{ display: 'flex', gap: '12px', fontSize: '0.8125rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="importMode"
                  value="replace"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                />
                Replace active batch
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="importMode"
                  value="append"
                  checked={importMode === 'append'}
                  onChange={() => setImportMode('append')}
                />
                Append to batch
              </label>
            </div>
          </div>
        </div>

        {/* Consequence warning when replacing batch with recorded commitments or pickups */}
        {importMode === 'replace' && (confirmedCount > 0 || pickedUpCount > 0 || needsReviewCount > 0) && (
          <div
            style={{
              background: '#FFFBEB',
              border: '1px solid #D97706',
              padding: '10px 14px',
              borderRadius: '4px',
              marginBottom: '16px',
            }}
          >
            <strong style={{ fontSize: '0.8125rem', color: '#92400E' }}>
              ⚠️ Consequence Warning: Replacing Active Batch
            </strong>
            <div style={{ fontSize: '0.75rem', color: '#78350F', marginTop: '4px', lineHeight: 1.4 }}>
              Your workspace currently has {confirmedCount} confirmed commitment(s), {pickedUpCount} completed pickup(s), and {needsReviewCount} review item(s).
              Replacing the {targetType === 'requests' ? 'requests' : 'inventory'} batch will discard existing commitments and pickup records.
              To preserve existing assignments, select <strong>"Append to batch"</strong> instead.
            </div>
          </div>
        )}

        {/* File upload input */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '4px' }}>
            Select CSV File:
          </label>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            style={{ fontSize: '0.8125rem' }}
          />
        </div>

        {/* Errors list if any */}
        {errors.length > 0 && (
          <div
            style={{
              background: '#FDF2F2',
              border: '1px solid #E05252',
              padding: '10px 14px',
              borderRadius: '4px',
              marginBottom: '16px',
              maxHeight: '140px',
              overflowY: 'auto',
            }}
          >
            <strong style={{ fontSize: '0.8125rem', color: '#991B1B' }}>
              Import Rejected ({errors.length} error{errors.length > 1 ? 's' : ''} in {totalRows} rows):
            </strong>
            <ul style={{ margin: '6px 0 0 16px', padding: 0, fontSize: '0.75rem', color: '#7F1D1D' }}>
              {errors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Preview summary */}
        {isValidToApply && (
          <div style={{ background: '#F0F5F0', border: '1px solid #455D45', padding: '10px 14px', borderRadius: '4px', marginBottom: '16px' }}>
            <strong style={{ fontSize: '0.8125rem', color: '#273827' }}>
              ✓ Validated {targetType === 'requests' ? parsedRequests.length : parsedLaptops.length} rows from {fileName}.
            </strong>
            <div style={{ fontSize: '0.75rem', color: '#455D45', marginTop: '4px' }}>
              Will {importMode === 'replace' ? 'replace active' : 'append to existing'}{' '}
              {targetType === 'requests' ? 'requests' : 'inventory'}. All rows adhere to schema constraints.
            </div>
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!isValidToApply}
            onClick={handleApplyImport}
          >
            {importMode === 'replace' ? 'Replace' : 'Append'}{' '}
            {targetType === 'requests' ? `${parsedRequests.length} Requests` : `${parsedLaptops.length} Laptops`}
          </button>
        </div>
      </div>
    </div>
  );
};
