import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseMetadata } from '../../scripts/content/validate-tanzil-metadata.mjs';
import { verifyBytes } from '../../scripts/content/acquire-tanzil.mjs';
import { SOURCES } from '../../scripts/content/check-phase2-snapshot.mjs';

test('rejects metadata XML with missing root header or unsafe XML declarations', () => {
  assert.throws(() => parseMetadata('<suras></suras>'), /Unexpected official metadata edition or unsafe XML/);
  const xml = readFileSync(resolve('data/quran/sources/tanzil/quran-data.xml'), 'utf8');
  assert.throws(() => parseMetadata(`<!DOCTYPE quran>${xml}`), /unsafe XML/);
});

test('rejects metadata XML with wrong license or copyright', () => {
  const bad =
    '<quran type="metadata" version="1.0" copyright="Unknown" license="proprietary"><suras></suras></quran>';
  assert.throws(() => parseMetadata(bad), /Unexpected official metadata edition/);
});

test('rejects metadata XML with tampered surah ayah count', () => {
  const xml = readFileSync(resolve('data/quran/sources/tanzil/quran-data.xml'), 'utf8');
  const tampered = xml.replace('index="1" ayas="7"', 'index="1" ayas="8"');
  assert.throws(() => parseMetadata(tampered), /Invalid surah metadata: 1/);
});

test('rejects metadata XML with missing pages section', () => {
  const xml = readFileSync(resolve('data/quran/sources/tanzil/quran-data.xml'), 'utf8');
  const withoutPages = xml.replace(/<pages>[\s\S]*?<\/pages>/u, '');
  assert.throws(() => parseMetadata(withoutPages), /Missing or duplicate section: pages/);
});

test('rejects metadata XML with non-sequential juz boundary', () => {
  const xml = readFileSync(resolve('data/quran/sources/tanzil/quran-data.xml'), 'utf8');
  const brokenJuz = xml.replace(
    '<juz index="2" sura="2" aya="142" />',
    '<juz index="2" sura="1" aya="1" />'
  );
  assert.notEqual(brokenJuz, xml);
  assert.throws(() => parseMetadata(brokenJuz), /Nonsequential boundaries: juzs/);
});

test('rejects metadata SHA-256 tampering and byte length mismatch', () => {
  const bytes = readFileSync(resolve('data/quran/sources/tanzil/quran-data.xml'));
  assert.throws(
    () => verifyBytes(bytes, { ...SOURCES[1], sha256: '0'.repeat(64) }),
    /SHA-256 mismatch/
  );
  assert.throws(
    () => verifyBytes(bytes.subarray(0, 100), SOURCES[1]),
    /Byte count mismatch/
  );
});

test('validates pinned official Tanzil metadata XML against immutable manifest', () => {
  const sourcePath = resolve('data/quran/sources/tanzil/quran-data.xml');
  const manifestPath = resolve('data/quran/manifests/tanzil-metadata-v1.0.manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const bytes = readFileSync(sourcePath);

  verifyBytes(bytes, { ...SOURCES[1], sha256: manifest.sha256, bytes: manifest.byteLength });
  const result = parseMetadata(bytes.toString('utf8'));

  assert.equal(result.surahs.length, 114);
  assert.equal(result.surahs.reduce((sum, s) => sum + s.ayahCount, 0), 6236);
  assert.equal(result.juz.length, 30);
  assert.equal(result.hizbQuarters.length, 240);
  assert.equal(result.manzils.length, 7);
  assert.equal(result.rukus.length, 556);
  assert.equal(result.pages.length, 604);
  assert.equal(result.sajdas.length, 15);
});
