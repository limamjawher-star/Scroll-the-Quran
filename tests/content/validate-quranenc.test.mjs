import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  parseCsvRows,
  validateQuranEncCsvText,
  inspectQuranEncCsv,
} from '../../scripts/content/validate-quranenc.mjs';

test('RFC 4180 CSV parser preserves quoted commas, escaped quotes, and multiline footnotes verbatim', () => {
  const sample = [
    'id,sura,aya,translation,footnotes',
    '1,1,1,"In the name of Allah, the ""Most"" Compassionate","Line 1\nLine 2, with comma"',
  ].join('\n');

  const rows = parseCsvRows(sample);
  assert.equal(rows.length, 2);
  assert.equal(rows[1][3], 'In the name of Allah, the "Most" Compassionate');
  assert.equal(rows[1][4], 'Line 1\nLine 2, with comma');
});

test('Official english_rwwad v1.0.21 CSV passes strict count, integrity, and pinned SHA-256 validation', () => {
  const csvPath = resolve('data/quran/sources/quranenc/english_rwwad.csv');
  const manifestPath = resolve('data/quran/manifests/quranenc-english_rwwad.manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const bytes = readFileSync(csvPath);

  const { manifest: checked, records } = inspectQuranEncCsv(bytes, manifest.sha256, {
    expectedKey: 'english_rwwad',
  });

  assert.equal(checked.surahCount, 114);
  assert.equal(checked.ayahCount, 6236);
  assert.equal(records.length, 6236);
  assert.equal(checked.sha256, manifest.sha256);
  assert.equal(checked.nonEmptyFootnotesCount, 2216);
  assert.equal(checked.firstReference, '1:1');
  assert.equal(checked.lastReference, '114:6');
});

test('Official french_rashid v1.0.3 CSV passes strict count, integrity, and pinned SHA-256 validation', () => {
  const csvPath = resolve('data/quran/sources/quranenc/french_rashid.csv');
  const manifestPath = resolve('data/quran/manifests/quranenc-french_rashid.manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const bytes = readFileSync(csvPath);

  const { manifest: checked, records } = inspectQuranEncCsv(bytes, manifest.sha256, {
    expectedKey: 'french_rashid',
  });

  assert.equal(checked.surahCount, 114);
  assert.equal(checked.ayahCount, 6236);
  assert.equal(records.length, 6236);
  assert.equal(checked.sha256, manifest.sha256);
  assert.equal(checked.nonEmptyFootnotesCount, 1330);
  assert.equal(checked.firstReference, '1:1');
  assert.equal(checked.lastReference, '114:6');
});

test('QuranEnc validator rejects missing header notice, empty translations, and mismatched SHA-256', () => {
  const missingHeader = [
    'id,sura,aya,translation,footnotes',
    '1,1,1,"Text 1",',
    '2,1,2,"Text 2",',
  ].join('\n');
  assert.throws(
    () => validateQuranEncCsvText(missingHeader),
    /Translation Info header notice missing/i
  );

  const emptyTranslation = [
    '"# Translation Info:\n# Language: English\n# Translation ID: test_ed\n# Source: QuranEnc.com"',
    'id,sura,aya,translation,footnotes',
    '1,1,1,"",',
  ].join('\n');
  assert.throws(
    () => validateQuranEncCsvText(emptyTranslation),
    /Missing or empty translation text/i
  );

  const csvBytes = readFileSync(resolve('data/quran/sources/quranenc/english_rwwad.csv'));
  assert.throws(
    () => inspectQuranEncCsv(csvBytes, '0'.repeat(64)),
    /Translation checksum mismatch/i
  );
});
