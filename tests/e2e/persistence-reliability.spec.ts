import { test, expect } from '@playwright/test';
import { createDefaultSnapshot } from '../../lib/storage/indexeddb';

test('IndexedDB and localStorage commit together across bookmarks, reflections, reading position, preferences, and deletion tombstones', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?autostart=1');

  // 1. Bookmark 1:1 and verify both IndexedDB and localStorage reflect it
  const card = page.locator('article[data-ayah-id="1:1"]');
  await card.getByRole('button', { name: 'Save Ayah 1:1', exact: true }).filter({ visible: true }).click();
  await expect.poll(() =>
    page.evaluate(() => JSON.parse(localStorage.getItem('ayati_local_snapshot_v1') || '{}').bookmarks?.length ?? 0)
  ).toBe(1);

  const idbAfterBookmark = await page.evaluate(() => new Promise<number>((resolve, reject) => {
    const req = indexedDB.open('ayati_local_db', 1);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction('ayati_state', 'readonly');
      const getReq = tx.objectStore('ayati_state').get('snapshot_v1');
      getReq.onsuccess = () => resolve((getReq.result?.bookmarks?.length as number) ?? 0);
      getReq.onerror = () => reject(getReq.error);
    };
    req.onerror = () => reject(req.error);
  }));
  expect(idbAfterBookmark).toBe(1);

  // 2. Edit reflection, then delete it and verify deletion tombstone survives reload and blocks older backup resurrection
  await card.getByRole('button', { name: 'Reflect 1:1', exact: true }).filter({ visible: true }).click();
  await page.getByLabel('Private Reflection', { exact: true }).fill('Initial private reflection');
  await page.getByRole('button', { name: 'Save Reflection', exact: true }).click();
  await expect(page.getByText('Reflection saved locally', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect.poll(() =>
    page.evaluate(() => Boolean(JSON.parse(localStorage.getItem('ayati_local_snapshot_v1') || '{}').deletions?.reflections?.['1:1']))
  ).toBe(true);
  await page.keyboard.press('Escape');

  // 3. Navigate to 2:282 and change theme + translation language
  await page.getByRole('button', { name: 'Select Surah', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Choose a Surah' }).fill('2:282');
  await page.getByRole('button', { name: 'Jump to ayah 2:282', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Select Surah', exact: true })).toContainText('2:282');

  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('tablist', { name: 'Appearance' }).getByRole('tab', { name: 'Midnight', exact: true }).click();
  await page.getByRole('tablist', { name: 'Translation language' }).getByRole('tab', { name: 'Français', exact: true }).click();

  await expect.poll(() =>
    page.evaluate(() => {
      const snap = JSON.parse(localStorage.getItem('ayati_local_snapshot_v1') || '{}');
      return `${snap.progress?.lastAyahId}|${snap.preferences?.theme}|${snap.preferences?.translationLanguage}`;
    })
  ).toBe('2:282|dark|fr');

  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.getByRole('button', { name: 'Select Surah', exact: true })).toContainText('2:282');

  // 4. Older backup merge under default 'local' conflict rule must NOT resurrect deleted reflection 1:1
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const olderBackup = createDefaultSnapshot('2025-01-01T00:00:00.000Z');
  olderBackup.reflections = [{
    id: 'old-ref-1',
    ayahId: '1:1',
    surahNumber: 1,
    ayahNumber: 1,
    body: 'Old deleted note',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  }];
  const restoreRegion = page.getByRole('region', { name: 'Restore or merge a backup', exact: true });
  await restoreRegion.locator('input[type=file]').setInputFiles({
    name: 'older-backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(olderBackup)),
  });
  await restoreRegion.getByRole('button', { name: 'Preview merge', exact: true }).click();
  await expect(restoreRegion.getByTestId('restore-conflict-count')).toContainText('1');
  await restoreRegion.getByRole('checkbox').check();
  await restoreRegion.getByRole('button', { name: 'Apply merge', exact: true }).click();
  await expect(restoreRegion.getByText('Merge applied to the local library.', { exact: true })).toBeVisible();

  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: 'Saved', exact: true }).click();
  await page.getByRole('tab', { name: 'Reflections (0)', exact: true }).click();
  await expect(page.getByText('Old deleted note')).toHaveCount(0);

  // 5. Local data reset clears bookmarks, preferences, progress, and tombstones cleanly across reload
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Reset Local Data', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm Reset', exact: true }).click();
  await expect.poll(() =>
    page.evaluate(() => {
      const snap = JSON.parse(localStorage.getItem('ayati_local_snapshot_v1') || '{}');
      return snap.bookmarks?.length === 0 && !snap.deletions && snap.preferences?.theme === 'light';
    })
  ).toBe(true);
  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await expect(page.getByRole('button', { name: 'Select Surah', exact: true })).toContainText('1:1');
});

test('total storage write failure surfaces honest error instead of fake saved confirmation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?autostart=1');

  // Force both IndexedDB writes and localStorage writes to fail in this session
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    };
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    };
  });

  const card = page.locator('article[data-ayah-id="1:1"]');
  await card.getByRole('button', { name: 'Reflect 1:1', exact: true }).filter({ visible: true }).click();
  await page.getByLabel('Private Reflection', { exact: true }).fill('Must fail honestly');
  await page.getByRole('button', { name: 'Save Reflection', exact: true }).click();

  await expect(page.getByText('Reflection saved locally', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Could not save your reflection locally. Your draft stays in this editor.')).toBeVisible();
  await expect(page.getByText('Local storage could not save your latest change. Export a backup before closing.')).toBeVisible();
});
