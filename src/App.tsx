import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  LoanRequest,
  LaptopAsset,
  PolicyId,
  RepairPreview,
  WorkspaceData,
} from './types/domain';
import {
  INITIAL_WORKSPACE,
  PRESET_SCENARIOS,
} from './domain/sampleData';
import { computeBothAllocations } from './domain/allocator';
import {
  simulateRepairPreview,
  evaluateAllRepairCandidates,
} from './domain/inspector';
import {
  loadWorkspace,
  saveWorkspace,
  exportWorkspaceJSON,
  parseAndValidateBackupJSON,
  StorageLoadStatus,
} from './storage/storage';

import { Header } from './components/Header';
import { PlanView } from './components/PlanView';
import { RequestsView } from './components/RequestsView';
import { InventoryView } from './components/InventoryView';
import { Inspector } from './components/Inspector';
import { RepairPreviewDrawer } from './components/RepairPreviewDrawer';
import { ConfirmModal } from './components/ConfirmModal';
import { StorageNotification } from './components/StorageNotification';

export const App: React.FC = () => {
  // Navigation
  const [activeTab, setActiveTab] = useState<'plan' | 'requests' | 'inventory'>('plan');

  // Policy selection: 'recommended' is selected by default
  const [selectedPolicy, setSelectedPolicy] = useState<PolicyId>('recommended');

  // Workspace Data
  const [workspace, setWorkspace] = useState<WorkspaceData>(INITIAL_WORKSPACE);
  const [storageStatus, setStorageStatus] = useState<StorageLoadStatus>('DEFAULT');
  const [storageErrorMessage, setStorageErrorMessage] = useState<string | undefined>();

  // Active scenario selection
  const [currentScenarioId, setCurrentScenarioId] = useState<string>('the-reveal');
  const [pendingScenarioId, setPendingScenarioId] = useState<string | null>(null);
  const [isScenarioConfirmOpen, setIsScenarioConfirmOpen] = useState(false);

  // Backup restore confirmation state
  const [pendingRestoreData, setPendingRestoreData] = useState<WorkspaceData | null>(null);
  const [isRestoreConfirmOpen, setIsRestoreConfirmOpen] = useState(false);

  // Selected request for inspector (defaults to Q-02 on initial sample)
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>('Q-02');

  // Highlighted inventory asset
  const [highlightedAssetId, setHighlightedAssetId] = useState<string | null>(null);

  // Repair preview state
  const [activePreview, setActivePreview] = useState<RepairPreview | null>(null);

  // Reset modal state
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  // Initialize storage on mount
  useEffect(() => {
    const loaded = loadWorkspace();
    setWorkspace(loaded.data);
    setStorageStatus(loaded.status);
    setStorageErrorMessage(loaded.errorMessage);

    // Detect if loaded workspace matches which-repair-first or empty
    const matchedPreset = PRESET_SCENARIOS.find(
      (p) =>
        JSON.stringify(p.workspace.requests) === JSON.stringify(loaded.data.requests) &&
        JSON.stringify(p.workspace.laptops) === JSON.stringify(loaded.data.laptops)
    );
    if (matchedPreset) {
      setCurrentScenarioId(matchedPreset.id);
      setSelectedRequestId(matchedPreset.defaultRequestId);
    }
  }, []);

  // Compute allocations dynamically based on current requests and laptops
  const { baseline, recommended } = useMemo(() => {
    return computeBothAllocations(workspace.requests, workspace.laptops);
  }, [workspace.requests, workspace.laptops]);

  // Compute multi-repair candidate evaluations
  const repairCandidates = useMemo(() => {
    return evaluateAllRepairCandidates(workspace.requests, workspace.laptops, recommended);
  }, [workspace.requests, workspace.laptops, recommended]);

  // Check if workspace matches active sample preset
  const isModifiedFromSample = useMemo(() => {
    const activePreset = PRESET_SCENARIOS.find((s) => s.id === currentScenarioId);
    if (!activePreset) return true;
    if (workspace.requests.length !== activePreset.workspace.requests.length) return true;
    if (workspace.laptops.length !== activePreset.workspace.laptops.length) return true;
    return (
      JSON.stringify(workspace.requests) !== JSON.stringify(activePreset.workspace.requests) ||
      JSON.stringify(workspace.laptops) !== JSON.stringify(activePreset.workspace.laptops)
    );
  }, [workspace, currentScenarioId]);

  // Keep selected request valid if requests change
  useEffect(() => {
    if (workspace.requests.length > 0) {
      const exists = workspace.requests.some((r) => r.id === selectedRequestId);
      if (!exists) {
        setSelectedRequestId(workspace.requests[0].id);
      }
    } else {
      setSelectedRequestId(null);
    }
  }, [workspace.requests, selectedRequestId]);

  // Save workspace updates to localStorage
  const updateWorkspace = useCallback((updater: (prev: WorkspaceData) => WorkspaceData) => {
    setWorkspace((prev) => {
      const next = updater(prev);
      const saveRes = saveWorkspace(next);
      if (!saveRes.success) {
        setStorageErrorMessage(saveRes.error);
      }
      return next;
    });
    // An input edit clears any active preview
    setActivePreview(null);
  }, []);

  // Repair laptops list for header action
  const repairLaptops = useMemo(() => {
    return workspace.laptops.filter((l) => l.status === 'Repair');
  }, [workspace.laptops]);

  // Trigger repair preview and auto-focus newly served beneficiary in inspector
  const handleTriggerPreview = (assetId: string) => {
    const preview = simulateRepairPreview(
      assetId,
      workspace.requests,
      workspace.laptops,
      recommended
    );
    setActivePreview(preview);
    if (preview && preview.newlyServedRequestIds.length > 0) {
      setSelectedRequestId(preview.newlyServedRequestIds[0]);
    }
  };

  const handleClosePreview = () => {
    setActivePreview(null);
  };

  // Print plan
  const handlePrint = () => {
    window.print();
  };

  // Scenario switching
  const applyScenario = (scenarioId: string) => {
    const preset = PRESET_SCENARIOS.find((s) => s.id === scenarioId);
    if (!preset) return;
    setWorkspace(preset.workspace);
    saveWorkspace(preset.workspace);
    setCurrentScenarioId(scenarioId);
    setSelectedRequestId(preset.defaultRequestId);
    setActivePreview(null);
    setStorageErrorMessage(undefined);
  };

  const handleSelectScenario = (targetId: string) => {
    if (targetId === currentScenarioId) return;
    if (isModifiedFromSample) {
      setPendingScenarioId(targetId);
      setIsScenarioConfirmOpen(true);
    } else {
      applyScenario(targetId);
    }
  };

  const handleConfirmScenarioSwitch = () => {
    if (pendingScenarioId) {
      applyScenario(pendingScenarioId);
      setPendingScenarioId(null);
    }
    setIsScenarioConfirmOpen(false);
  };

  // Reset workspace to current scenario's defaults
  const handleConfirmReset = () => {
    applyScenario(currentScenarioId === 'custom' ? 'the-reveal' : currentScenarioId);
    setIsResetModalOpen(false);
    setStorageStatus('DEFAULT');
    setStorageErrorMessage(undefined);
  };

  // Backup export
  const handleExportBackup = () => {
    const jsonStr = exportWorkspaceJSON(workspace);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `loanline-backup-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Backup import: validates file before prompting with request and asset counts
  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const res = parseAndValidateBackupJSON(text);
      if (!res.success || !res.data) {
        setStorageErrorMessage(
          `Import rejected: ${res.error || 'Invalid backup structure'}. Current workspace preserved.`
        );
        setPendingRestoreData(null);
        setIsRestoreConfirmOpen(false);
        return;
      }
      // Valid file: stage validated data and prompt coordinator for explicit confirmation
      setPendingRestoreData(res.data);
      setIsRestoreConfirmOpen(true);
      setStorageErrorMessage(undefined);
    } catch (err: any) {
      setStorageErrorMessage(
        `Import rejected: ${err?.message || 'File read error'}. Current workspace preserved.`
      );
      setPendingRestoreData(null);
      setIsRestoreConfirmOpen(false);
    }
  };

  // Replaces the active batch only after explicit confirmation
  const handleConfirmRestore = () => {
    if (pendingRestoreData) {
      setWorkspace(pendingRestoreData);
      saveWorkspace(pendingRestoreData);
      setCurrentScenarioId('custom');
      setSelectedRequestId(pendingRestoreData.requests[0]?.id || null);
      setActivePreview(null);
      setStorageErrorMessage(undefined);
      setPendingRestoreData(null);
    }
    setIsRestoreConfirmOpen(false);
  };

  // Explicit cancellation preserves the current batch intact
  const handleCancelRestore = () => {
    setPendingRestoreData(null);
    setIsRestoreConfirmOpen(false);
  };

  // Request actions
  const handleAddRequest = (newReq: LoanRequest): { success: boolean; error?: string } => {
    if (workspace.requests.some((r) => r.id.toLowerCase() === newReq.id.toLowerCase())) {
      return { success: false, error: `Request ID ${newReq.id} already exists.` };
    }
    if (workspace.requests.length >= 100) {
      return { success: false, error: 'Maximum prototype limit of 100 requests reached.' };
    }

    updateWorkspace((prev) => ({
      ...prev,
      requests: [...prev.requests, newReq],
      updatedAt: new Date().toISOString(),
    }));
    return { success: true };
  };

  const handleUpdateRequest = (updatedReq: LoanRequest): { success: boolean; error?: string } => {
    updateWorkspace((prev) => ({
      ...prev,
      requests: prev.requests.map((r) => (r.id === updatedReq.id ? updatedReq : r)),
      updatedAt: new Date().toISOString(),
    }));
    return { success: true };
  };

  const handleDeleteRequest = (id: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      requests: prev.requests.filter((r) => r.id !== id),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Laptop actions
  const handleAddLaptop = (newLaptop: LaptopAsset): { success: boolean; error?: string } => {
    if (workspace.laptops.some((l) => l.id.toLowerCase() === newLaptop.id.toLowerCase())) {
      return { success: false, error: `Asset ID ${newLaptop.id} already exists.` };
    }
    if (workspace.laptops.length >= 100) {
      return { success: false, error: 'Maximum prototype limit of 100 laptops reached.' };
    }

    updateWorkspace((prev) => ({
      ...prev,
      laptops: [...prev.laptops, newLaptop],
      updatedAt: new Date().toISOString(),
    }));
    return { success: true };
  };

  const handleUpdateLaptop = (updatedLaptop: LaptopAsset): { success: boolean; error?: string } => {
    updateWorkspace((prev) => ({
      ...prev,
      laptops: prev.laptops.map((l) => (l.id === updatedLaptop.id ? updatedLaptop : l)),
      updatedAt: new Date().toISOString(),
    }));
    return { success: true };
  };

  const handleDeleteLaptop = (id: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      laptops: prev.laptops.filter((l) => l.id !== id),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Cross-navigation from inspector to inventory
  const handleNavigateToInventory = (assetId: string) => {
    setActiveTab('inventory');
    setHighlightedAssetId(assetId);
    setTimeout(() => setHighlightedAssetId(null), 3000);
  };

  // Active selected request object
  const activeSelectedRequest = workspace.requests.find((r) => r.id === selectedRequestId) || null;

  return (
    <div className="app-container">
      {/* Storage Notification Banner if degraded */}
      <StorageNotification
        status={storageStatus}
        errorMessage={storageErrorMessage}
        onDismiss={() => setStorageErrorMessage(undefined)}
        onReset={handleConfirmReset}
      />

      {/* Repair Preview Drawer / Notification */}
      <RepairPreviewDrawer
        preview={activePreview}
        onClose={handleClosePreview}
        currentPolicy={selectedPolicy}
      />

      {/* Header and Navigation */}
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isModifiedFromSample={isModifiedFromSample}
        repairLaptops={repairLaptops}
        onTriggerPreview={handleTriggerPreview}
        onPrint={handlePrint}
        onOpenResetConfirm={() => setIsResetModalOpen(true)}
        selectedPolicy={selectedPolicy}
        currentScenarioId={currentScenarioId}
        onSelectScenario={handleSelectScenario}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
      />

      {/* Main Workspace Layout */}
      <main className="main-layout">
        {activeTab === 'plan' && (
          <>
            <PlanView
              requests={workspace.requests}
              laptops={workspace.laptops}
              baselineResult={baseline}
              recommendedResult={recommended}
              selectedPolicy={selectedPolicy}
              onSelectPolicy={setSelectedPolicy}
              selectedRequestId={selectedRequestId}
              onSelectRequest={setSelectedRequestId}
              repairCandidates={repairCandidates}
              activePreviewAssetId={activePreview?.targetAssetId || null}
              onSelectRepairCandidate={handleTriggerPreview}
              onClosePreview={handleClosePreview}
            />

            <Inspector
              selectedRequest={activeSelectedRequest}
              laptops={workspace.laptops}
              currentResult={selectedPolicy === 'recommended' ? recommended : baseline}
              baselineResult={baseline}
              onNavigateToInventory={handleNavigateToInventory}
              activePreview={activePreview}
              onClosePreview={handleClosePreview}
            />
          </>
        )}

        {activeTab === 'requests' && (
          <>
            <RequestsView
              requests={workspace.requests}
              onAddRequest={handleAddRequest}
              onUpdateRequest={handleUpdateRequest}
              onDeleteRequest={handleDeleteRequest}
              onSelectRequestForInspector={(id) => {
                setSelectedRequestId(id);
                setActiveTab('plan');
              }}
            />

            <Inspector
              selectedRequest={activeSelectedRequest}
              laptops={workspace.laptops}
              currentResult={selectedPolicy === 'recommended' ? recommended : baseline}
              baselineResult={baseline}
              onNavigateToInventory={handleNavigateToInventory}
              activePreview={activePreview}
              onClosePreview={handleClosePreview}
            />
          </>
        )}

        {activeTab === 'inventory' && (
          <InventoryView
            laptops={workspace.laptops}
            onAddLaptop={handleAddLaptop}
            onUpdateLaptop={handleUpdateLaptop}
            onDeleteLaptop={handleDeleteLaptop}
            onTriggerPreview={handleTriggerPreview}
            highlightedAssetId={highlightedAssetId}
          />
        )}
      </main>

      {/* Reset Confirmation Modal */}
      <ConfirmModal
        isOpen={isResetModalOpen}
        title="Reset Current Workspace?"
        message={`This will reset the current workspace (${PRESET_SCENARIOS.find((s) => s.id === currentScenarioId)?.name || 'Default sample'}) back to its default fixture. Any unsaved edits will be discarded.`}
        confirmLabel="Reset workspace"
        onConfirm={handleConfirmReset}
        onCancel={() => setIsResetModalOpen(false)}
      />

      {/* Scenario Switch Confirmation Modal */}
      <ConfirmModal
        isOpen={isScenarioConfirmOpen}
        title="Switch Workspace Scenario?"
        message={`You have unsaved edits in your current workspace. Switching to "${PRESET_SCENARIOS.find((s) => s.id === pendingScenarioId)?.name || 'the selected scenario'}" will replace your current requests and inventory. Unsaved edits will be discarded.`}
        confirmLabel="Switch scenario"
        onConfirm={handleConfirmScenarioSwitch}
        onCancel={() => {
          setIsScenarioConfirmOpen(false);
          setPendingScenarioId(null);
        }}
      />

      {/* Backup Restore Confirmation Modal */}
      <ConfirmModal
        isOpen={isRestoreConfirmOpen}
        title="Restore Workspace from Backup?"
        message={
          pendingRestoreData
            ? `This backup contains ${pendingRestoreData.requests.length} request(s) and ${pendingRestoreData.laptops.length} laptop(s). Restoring it will replace your active batch (${workspace.requests.length} requests, ${workspace.laptops.length} laptops). This cannot be undone.`
            : 'Restoring this backup will replace your current workspace.'
        }
        confirmLabel="Restore backup"
        onConfirm={handleConfirmRestore}
        onCancel={handleCancelRestore}
      />
    </div>
  );
};

export default App;
