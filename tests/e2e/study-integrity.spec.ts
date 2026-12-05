import { expect, test } from '@playwright/test';

test('rejects corrupted tafsir and corpus responses fail-closed and recovers on retry', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });

  let corruptTafsir = true;
  let corruptCorpus = true;

  await page.route('**/data/study/tafsir/arabic_moyassar/1.json', async (route) => {
    if (!corruptTafsir) {
      await route.continue();
      return;
    }
    const payload = JSON.stringify({
      surah: 1,
      source: {
        key: 'arabic_moyassar',
        provider: 'QuranEnc.com',
        edition: {
          version: '1.0.1',
          publisher: 'King Fahd Complex for Printing the Holy Quran in Madinah',
        },
        sha256: '0'.repeat(64),
      },
      records: {
        '1:1': {
          translation: 'UNVERIFIED TAMPERED TAFSIR TEXT',
          footnotes: null,
        },
      },
    });
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: payload,
    });
  });

  await page.route('**/data/study/corpus/1.json', async (route) => {
    if (!corruptCorpus) {
      await route.continue();
      return;
    }
    const payload = JSON.stringify({
      surah: 1,
      source: {
        version: '0.4',
        gitBlob: 'b91cec6e95d5e0306550b4aedacc7380dc71152a',
        sha256: '0'.repeat(64),
        notice: 'Copyright (C) 2011 Kais Dukes',
      },
      records: {
        '1:1': [
          { word: 1, segment: 1, form: 'TAMPERED_WORD', tag: 'N', features: 'STEM|POS:N' },
        ],
      },
    });
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: payload,
    });
  });

  await page.goto('/?autostart=1');
  const card = page.locator('article[data-ayah-id="1:1"]');
  await expect(card).toBeVisible();

  await card
    .getByRole('button', { name: 'Reflect 1:1', exact: true })
    .filter({ visible: true })
    .click();

  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: 'Tafsir', exact: true }).click();

  await expect(dialog.getByTestId('tafsir-error')).toBeVisible();
  await expect(dialog.getByTestId('embedded-tafsir')).toHaveCount(0);
  await expect(dialog).not.toContainText('UNVERIFIED TAMPERED TAFSIR TEXT');

  // Main Quran reader remains intact and readable
  await expect(card.locator('[lang="ar"]')).toBeVisible();

  // Recover via Retry once authentic study file is served
  corruptTafsir = false;
  await dialog.getByTestId('tafsir-retry').click();
  await expect(dialog.getByTestId('embedded-tafsir')).toBeVisible();
  await expect(dialog.getByTestId('tafsir-error')).toHaveCount(0);

  // Verify Word Study also rejects tampered corpus bytes and recovers cleanly on Retry
  await dialog.getByRole('tab', { name: 'Word Study', exact: true }).click();
  await expect(dialog.getByTestId('corpus-error')).toBeVisible();
  await expect(dialog.getByTestId('corpus-annotations')).toHaveCount(0);
  await expect(dialog).not.toContainText('TAMPERED_WORD');

  corruptCorpus = false;
  await dialog.getByTestId('corpus-retry').click();
  await expect(dialog.getByTestId('corpus-annotations')).toBeVisible();
  await expect(dialog.getByTestId('corpus-error')).toHaveCount(0);
});

test('rapid study verse navigation prevents stale commentary or annotations from flashing', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?autostart=1');

  const card = page.locator('article[data-ayah-id="1:1"]');
  await card
    .getByRole('button', { name: 'Reflect 1:1', exact: true })
    .filter({ visible: true })
    .click();

  const dock = page.getByRole('complementary', { name: 'Deep Study' });
  await dock.getByRole('tab', { name: 'Tafsir', exact: true }).click();
  await expect(dock.getByTestId('embedded-tafsir')).toBeVisible();

  await dock.getByRole('button', { name: 'Next study verse' }).click();
  await dock.getByRole('button', { name: 'Next study verse' }).click();
  await expect(dock.getByRole('link', { name: /Al-Muyassar/ })).toHaveAttribute(
    'href',
    'https://quranenc.com/en/browse/arabic_moyassar/1-3',
  );
  await expect(dock.getByTestId('embedded-tafsir')).toBeVisible();

  await dock.getByRole('tab', { name: 'Word Study', exact: true }).click();
  await expect(dock.getByTestId('corpus-annotations')).toBeVisible();
  await expect(dock.getByRole('link', { name: 'Open full Arabic grammar and word meanings' })).toHaveAttribute(
    'href',
    'https://corpus.quran.com/wordbyword.jsp?chapter=1&verse=3',
  );
});
