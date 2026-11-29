import { test, expect } from '@playwright/test';
import * as path from 'path';

test.describe('Loanline E2E Verification & Judge Route', () => {
  test('executes complete desktop judge workflow, verifies allocator reveal, and captures screenshots', async ({ page }, testInfo) => {
    // Only run full screenshot flow on desktop project
    test.skip(testInfo.project.name !== 'desktop-chrome', 'Desktop only');

    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    // 1. Visit application
    await page.goto('/');

    // 2. Verify Header & Workspace status
    await expect(page.locator('.brand-title')).toHaveText('LOANLINE');
    await expect(page.locator('.brand-badge')).toHaveText(/Sample workspace/i);

    // 3. Verify Policy Comparison cards and counts
    const baselineCard = page.locator('.policy-card', { hasText: 'Queue order · first compatible laptop' });
    const recommendedCard = page.locator('.policy-card', { hasText: 'Serve most requests' });

    await expect(baselineCard).toContainText('2 of 4');
    await expect(recommendedCard).toContainText('3 of 4');
    await expect(recommendedCard).toHaveClass(/active/);
    await expect(recommendedCard).toContainText('+1 more on same stock');

    // 4. Verify Allocation Table assignments
    // Q-01: Assigned to LT-02 (Reassigned)
    const q1Row = page.locator('.table-requests tr', { hasText: 'Q-01' });
    await expect(q1Row).toContainText('LT-02');
    await expect(q1Row).toContainText('Reassigned (LT-01)');

    // Q-02: Assigned to LT-01 (Newly served)
    const q2Row = page.locator('.table-requests tr', { hasText: 'Q-02' });
    await expect(q2Row).toContainText('LT-01');
    await expect(q2Row).toContainText('Newly served');

    // Q-03: Assigned to LT-03
    const q3Row = page.locator('.table-requests tr', { hasText: 'Q-03' });
    await expect(q3Row).toContainText('LT-03');

    // Q-04: Waiting
    const q4Row = page.locator('.table-requests tr', { hasText: 'Q-04' });
    await expect(q4Row).toContainText('Waiting');

    // 5. Verify Inspector for default selection (Q-02) - immediately visible on first screen
    const inspector = page.locator('.inspector-panel');
    await expect(inspector).toContainText('Q-02');
    await expect(inspector).toContainText('Assigned under recommended policy');
    await expect(inspector).toContainText('The Reveal: The oldest request (Q-01) can use either laptop');
    await expect(inspector).toContainText('one more compatible proposal on the same fictional stock');
    await expect(page.locator('.panel', { hasText: 'Batch Requests' }).locator('.panel-subtitle')).toContainText('Selected: Q-02');

    // Capture screenshot: recommendation with Q-02 selected
    const q02ScreenshotPath = path.resolve(process.cwd(), 'docs/screenshots/q02-selected.png');
    await page.screenshot({ path: q02ScreenshotPath, fullPage: true });

    // 6. Select Q-04 and verify structured incompatibility explanation
    await q4Row.click();
    await expect(inspector).toContainText('Q-04');
    await expect(inspector).toContainText('No compatible laptop');
    await expect(inspector).toContainText('battery');

    // 7. Trigger "What if? Preview LT-04"
    const previewBtn = page.getByRole('button', { name: /What if\? Preview LT-04/i });
    await expect(previewBtn).toBeVisible();
    await previewBtn.click();

    // Verify preview banner
    const previewBanner = page.locator('.banner-preview');
    await expect(previewBanner).toBeVisible();
    await expect(previewBanner).toContainText('PREVIEW ONLY');
    await expect(previewBanner).toContainText('Simulating LT-04 (Repair → Ready) under Recommended Policy ("Serve most requests")');
    await expect(previewBanner).toContainText('Conditional gain if repaired:');
    await expect(previewBanner).toContainText('3 proposed → 4 proposed');
    await expect(previewBanner).toContainText('(+1 conditional proposal)');
    await expect(previewBanner).toContainText('Newly served: Q-04');

    // Verify print media behavior:
    // Preview banner is hidden (no-print) while print header is visible reflecting current 3-of-4 plan
    await page.emulateMedia({ media: 'print' });
    await expect(previewBanner).not.toBeVisible();
    const printHeader = page.locator('.print-header');
    await expect(printHeader).toBeVisible();
    await expect(printHeader).toContainText('3 of 4 requests served');
    await expect(printHeader).toContainText('Exploratory repair simulations are excluded');
    await expect(page.locator('.table-requests tbody tr', { hasText: 'Q-01' })).toContainText('LT-02');
    await expect(page.locator('.table-requests tbody tr', { hasText: 'Q-02' })).toContainText('LT-01');
    await expect(page.locator('.table-requests tbody tr', { hasText: 'Q-03' })).toContainText('LT-03');
    await expect(page.locator('.table-requests tbody tr', { hasText: 'Q-04' })).toContainText('Waiting');
    await page.emulateMedia({ media: 'screen' });
    await expect(previewBanner).toBeVisible();

    // Capture screenshot: LT-04 repair preview
    const previewScreenshotPath = path.resolve(process.cwd(), 'docs/screenshots/repair-preview.png');
    await page.screenshot({ path: previewScreenshotPath, fullPage: true });

    // Close preview
    const closePreviewBtn = page.getByRole('button', { name: /Close.*preview/i });
    await closePreviewBtn.click();
    await expect(previewBanner).not.toBeVisible();

    // Verify view returns to 3 of 4
    await expect(page.locator('.policy-card', { hasText: 'Serve most requests' })).toContainText('3 of 4');
    await expect(page.locator('.badge-mono', { hasText: 'Proposed' })).toContainText('3 / 4 Proposed');

    // 8. Tab Navigation: Requests & Inventory
    const requestsTab = page.locator('.nav-tab', { hasText: 'Requests' });
    await requestsTab.click();
    await expect(page.locator('.panel-title')).toContainText('Fictional Loan Requests');
    await expect(page.locator('tbody tr')).toHaveCount(4);

    const inventoryTab = page.locator('.nav-tab', { hasText: 'Inventory' });
    await inventoryTab.click();
    await expect(page.locator('.panel-title')).toContainText('Refurbished Laptop Inventory');
    await expect(page.locator('tbody tr')).toHaveCount(4);

    // Switch back to Plan
    const planTab = page.locator('.nav-tab', { hasText: 'Plan & Allocation' });
    await planTab.click();

    // 9. Keyboard traversal test
    await q1Row.click();
    await expect(inspector).toContainText('Q-01');
    await page.keyboard.press('ArrowDown');
    await expect(inspector).toContainText('Q-02');
    await page.keyboard.press('ArrowDown');
    await expect(inspector).toContainText('Q-03');

    // 10. Switch policy to baseline and verify UI updates
    await baselineCard.click();
    await expect(baselineCard).toHaveClass(/active/);
    await expect(page.locator('.badge-mono', { hasText: 'Proposed' })).toContainText('2 / 4 Proposed');

    // In baseline, trigger repair preview on Q-04 to verify contextual note and print isolation
    await q4Row.click();
    await previewBtn.click();
    await expect(previewBanner).toBeVisible();
    await expect(previewBanner).toContainText('Active plan view: Baseline heuristic');
    await expect(previewBanner).toContainText('Preview reflects recommended matching with repair applied.');

    // Verify print media reflects the active baseline plan (2 of 4) while preview is active
    await page.emulateMedia({ media: 'print' });
    await expect(previewBanner).not.toBeVisible();
    await expect(printHeader).toContainText('2 of 4 requests served');
    await page.emulateMedia({ media: 'screen' });

    // Close preview and switch back to recommended
    await closePreviewBtn.click();
    await expect(previewBanner).not.toBeVisible();
    await recommendedCard.click();

    // Ensure zero uncaught errors
    expect(consoleErrors).toEqual([]);
  });

  test('verifies that The Reveal callout disappears dynamically when Q-02 RAM or LT-01 status is edited', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chrome', 'Desktop only');

    await page.goto('/');

    // 1. Initial golden state: The Reveal is visible for Q-02
    await expect(page.locator('.reveal-callout')).toBeVisible();
    await expect(page.locator('.reveal-callout')).toContainText('The Reveal:');

    // 2. Edit LT-01 to 'Repair' status in Inventory tab
    await page.locator('.nav-tab', { hasText: 'Inventory' }).click();
    const lt01Row = page.locator('tr', { hasText: 'LT-01' });
    await lt01Row.getByRole('button', { name: 'Edit' }).click();

    // Change status from Ready to Repair
    await page.locator('#lap-status').selectOption('Repair');
    await page.getByRole('button', { name: 'Save edits' }).click();

    // 3. Switch back to Plan tab
    await page.locator('.nav-tab', { hasText: 'Plan & Allocation' }).click();

    // In this modified state, LT-01 is in Repair so Q-02 cannot receive it.
    // Verify that the stale "The Reveal" callout has completely disappeared!
    await expect(page.locator('.reveal-callout')).not.toBeVisible();

    // Q-02 inspector now shows waiting reason instead of stale claims
    const inspector = page.locator('.inspector-panel');
    await expect(inspector).toContainText('Q-02');
    await expect(inspector).toContainText('No compatible laptop');

    // 4. Reset back to sample workspace via modal
    await page.getByRole('button', { name: /Reset sample/i }).click();
    await page.getByRole('button', { name: 'Reset workspace' }).click();

    // 5. Verify The Reveal callout reappears on restored sample
    await expect(page.locator('.reveal-callout')).toBeVisible();

    // 6. Now edit Q-02's RAM requirement to 8 GB in Requests tab
    await page.locator('.nav-tab', { hasText: 'Requests' }).click();
    const q02Row = page.locator('tr', { hasText: 'Q-02' });
    await q02Row.getByRole('button', { name: 'Edit' }).click();

    // Change min RAM to 8 GB
    await page.locator('#req-ram').selectOption('8');
    await page.getByRole('button', { name: 'Save edits' }).click();

    // 7. Switch back to Plan tab
    await page.locator('.nav-tab', { hasText: 'Plan & Allocation' }).click();

    // Verify that The Reveal callout (which claims Q-02 needs 16 GB) is NOT displayed
    await expect(page.locator('.reveal-callout')).not.toBeVisible();
  });

  test('verifies "Which repair first?" scenario, competing repairs C and E, D with no gain, and print media isolation', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chrome', 'Desktop only');

    await page.goto('/');

    // 1. Switch scenario to "Which repair first? (Competing Repairs)"
    const scenarioSelect = page.locator('#scenario-select');
    await expect(scenarioSelect).toBeVisible();
    await scenarioSelect.selectOption('which-repair-first');

    // 2. Verify workspace badge updates
    await expect(page.locator('.brand-badge')).toContainText('Sample 2: Which repair first?');

    // 3. Verify Policy Metrics: Baseline 1 of 4, Recommended 2 of 4 (+1 more on same stock)
    const baselineCard = page.locator('.policy-card', { hasText: 'Queue order · first compatible laptop' });
    const recommendedCard = page.locator('.policy-card', { hasText: 'Serve most requests' });
    await expect(baselineCard).toContainText('1 of 4');
    await expect(recommendedCard).toContainText('2 of 4');
    await expect(recommendedCard).toContainText('+1 more on same stock');

    // 4. Verify Allocation Table assignments for 2-of-4 plan
    // Q1 -> B (16 GB South), Q2 -> A (8 GB North), Q3 and Q4 waiting
    const reqTable = page.locator('.table-requests');
    await expect(reqTable.locator('tr', { hasText: 'Q1' })).toContainText('B');
    await expect(reqTable.locator('tr', { hasText: 'Q2' })).toContainText('A');
    await expect(reqTable.locator('tr', { hasText: 'Q3' })).toContainText('Waiting');
    await expect(reqTable.locator('tr', { hasText: 'Q4' })).toContainText('Waiting');

    // 5. Verify Repair Comparison Table
    const repairTable = page.locator('.table-repair-candidates');
    await expect(repairTable).toBeVisible();
    await expect(repairTable.locator('tbody tr')).toHaveCount(3);

    // Row C: Rank 1 (Tie), +1 proposal, Newly matched: Q3
    const rowC = repairTable.locator('tbody tr').filter({ has: page.locator('.mono-val', { hasText: /^C$/ }) });
    await expect(rowC).toContainText('Rank 1 (Tie)');
    await expect(rowC).toContainText('2 → 3');
    await expect(rowC).toContainText('+1 proposal');
    await expect(rowC).toContainText('Q3');

    // Row E: Rank 1 (Tie), +1 proposal, Newly matched: Q4
    const rowE = repairTable.locator('tbody tr').filter({ has: page.locator('.mono-val', { hasText: /^E$/ }) });
    await expect(rowE).toContainText('Rank 1 (Tie)');
    await expect(rowE).toContainText('2 → 3');
    await expect(rowE).toContainText('+1 proposal');
    await expect(rowE).toContainText('Q4');

    // Row D: Rank 3, +0 (No gain), creates no extra proposal
    const rowD = repairTable.locator('tbody tr').filter({ has: page.locator('.mono-val', { hasText: /^D$/ }) });
    await expect(rowD).toContainText('Rank 3');
    await expect(rowD).toContainText('2 → 2');
    await expect(rowD).toContainText('+0 (No gain)');
    await expect(rowD).toContainText('creates no extra proposal');

    // 6. Simulate Candidate C
    await rowC.getByRole('button', { name: 'Simulate' }).click();
    const previewBanner = page.locator('.banner-preview');
    await expect(previewBanner).toBeVisible();
    await expect(previewBanner).toContainText('Simulating C');
    await expect(previewBanner).toContainText('2 proposed → 3 proposed');
    await expect(previewBanner).toContainText('Newly served: Q3');

    // Verify Inspector reflects Q3 newly served by C
    const inspector = page.locator('.inspector-panel');
    await expect(inspector).toContainText('Q3');
    await expect(inspector).toContainText('newly matched to simulated asset C');

    // Emulate print: preview banner hidden, print proposal shows active adopted 2-of-4 plan
    await page.emulateMedia({ media: 'print' });
    await expect(previewBanner).not.toBeVisible();
    const printHeader = page.locator('.print-header');
    await expect(printHeader).toBeVisible();
    await expect(printHeader).toContainText('2 of 4 requests served');
    await page.emulateMedia({ media: 'screen' });

    // Exit preview C
    await page.getByRole('button', { name: /Close.*preview/i }).click();
    await expect(previewBanner).not.toBeVisible();

    // 7. Simulate Candidate E
    await rowE.getByRole('button', { name: 'Simulate' }).click();
    await expect(previewBanner).toBeVisible();
    await expect(previewBanner).toContainText('Simulating E');
    await expect(previewBanner).toContainText('2 proposed → 3 proposed');
    await expect(previewBanner).toContainText('Newly served: Q4');
    await expect(inspector).toContainText('Q4');
    await expect(inspector).toContainText('newly matched to simulated asset E');

    // Close preview E
    await page.getByRole('button', { name: /Close.*preview/i }).click();
    await expect(previewBanner).not.toBeVisible();

    // 8. Test Empty Workspace option
    await scenarioSelect.selectOption('empty');
    await expect(page.locator('.brand-badge')).toContainText('Empty workspace');
    await expect(page.locator('.panel', { hasText: 'Batch Requests' })).toContainText('No requests recorded in the current batch');

    // 9. Reset back to Sample 1
    await scenarioSelect.selectOption('the-reveal');
    await expect(page.locator('.brand-badge')).toHaveText(/Sample workspace/i);
  });

  test('validates backup JSON before restore, shows confirmation with counts, and preserves batch across reload on cancel or invalid file', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chrome', 'Desktop only');

    await page.goto('/');

    // 1. Initial state: Sample 1 (4 requests)
    const reqTable = page.locator('.table-requests');
    await expect(reqTable.locator('tbody tr')).toHaveCount(4);

    // 2. Test invalid backup (duplicate request IDs):
    const duplicateIdsPayload = {
      version: 1,
      requests: [
        { id: 'Q-01', queueTimestamp: '2026-11-20T09:00:00Z', allowedDesks: ['North'], minRamGb: 8, batteryRequired: false },
        { id: 'Q-01', queueTimestamp: '2026-11-20T09:01:00Z', allowedDesks: ['South'], minRamGb: 8, batteryRequired: false },
      ],
      laptops: [],
    };

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'dup-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(duplicateIdsPayload)),
    });

    // Confirmation modal must NOT appear
    await expect(page.locator('.modal-dialog')).not.toBeVisible();

    // Error banner should notify user that import was rejected
    const noticeBanner = page.locator('.notification-banner');
    await expect(noticeBanner).toBeVisible();
    await expect(noticeBanner).toContainText('Import rejected: Duplicate request ID "Q-01"');
    await expect(noticeBanner).toContainText('Current workspace preserved.');

    // Batch remains intact
    await expect(reqTable.locator('tbody tr')).toHaveCount(4);

    // Reload page: verify current batch is preserved intact in storage
    await page.reload();
    await expect(reqTable.locator('tbody tr')).toHaveCount(4);
    await expect(page.locator('.brand-badge')).toHaveText(/Sample workspace/i);

    // 3. Test valid backup with cancellation:
    const validCustomPayload = {
      version: 1,
      requests: [
        { id: 'CUSTOM-Q1', queueTimestamp: '2026-11-20T09:00:00Z', allowedDesks: ['North'], minRamGb: 8, batteryRequired: false },
      ],
      laptops: [
        { id: 'CUSTOM-L1', pickupDesk: 'North', ramGb: 8, chargerVerified: 'yes', batteryVerified: 'yes', status: 'Ready' },
      ],
      exportedAt: new Date().toISOString(),
    };

    await fileInput.setInputFiles({
      name: 'valid-custom-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(validCustomPayload)),
    });

    // Confirmation modal MUST appear with request and asset counts
    const modal = page.locator('.modal-dialog');
    await expect(modal).toBeVisible();
    await expect(modal).toContainText('Restore Workspace from Backup?');
    await expect(modal).toContainText('This backup contains 1 request(s) and 1 laptop(s).');
    await expect(modal).toContainText('Restoring it will replace your active batch (4 requests, 4 laptops).');

    // Click Cancel
    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expect(modal).not.toBeVisible();

    // Current batch remains intact
    await expect(reqTable.locator('tbody tr')).toHaveCount(4);

    // Reload page: verify batch was NOT replaced
    await page.reload();
    await expect(reqTable.locator('tbody tr')).toHaveCount(4);
    await expect(page.locator('.brand-badge')).toHaveText(/Sample workspace/i);

    // 4. Test valid backup with confirmation:
    await fileInput.setInputFiles({
      name: 'valid-custom-backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(validCustomPayload)),
    });

    await expect(modal).toBeVisible();
    // Click "Restore backup"
    await modal.getByRole('button', { name: 'Restore backup' }).click();
    await expect(modal).not.toBeVisible();

    // Active batch is now replaced!
    await expect(reqTable.locator('tbody tr')).toHaveCount(1);
    await expect(reqTable.locator('tr', { hasText: 'CUSTOM-Q1' })).toBeVisible();
    await expect(reqTable.locator('tr', { hasText: 'CUSTOM-Q1' })).toContainText('CUSTOM-L1');

    // Reload page: verify restored batch survives reload
    await page.reload();
    await expect(reqTable.locator('tbody tr')).toHaveCount(1);
    await expect(reqTable.locator('tr', { hasText: 'CUSTOM-Q1' })).toBeVisible();
  });

  test('verifies mobile responsive layout and inspector readability at 390px', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-chrome', 'Mobile only');

    await page.goto('/');

    // Check title and metrics
    await expect(page.locator('.brand-title')).toBeVisible();
    const recommendedCard = page.locator('.policy-card', { hasText: 'Serve most requests' });
    await expect(recommendedCard).toContainText('3 of 4');

    // Verify inspector is stacked and readable
    const inspector = page.locator('.inspector-panel');
    await expect(inspector).toBeVisible();
    await expect(inspector).toContainText('Q-02');

    // Capture mobile screenshot
    const mobileScreenshotPath = path.resolve(process.cwd(), 'docs/screenshots/mobile-inspector.png');
    await page.screenshot({ path: mobileScreenshotPath, fullPage: true });
  });
});
