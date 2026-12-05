import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  generateStudyPackManifest,
  MAX_CORPUS_CHAPTER_BYTES,
  MAX_TAFSIR_CHAPTER_BYTES,
} from '../../scripts/build-study-manifest.mjs';

const manifest = JSON.parse(readFileSync('lib/quran/study-pack-manifest.json', 'utf8'));

test('study pack manifest covers all 114 tafsir and 114 corpus chapters deterministically', () => {
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.resources.tafsir.chapterCount, 114);
  assert.equal(manifest.resources.tafsir.coverageVerses, 6236);
  assert.equal(manifest.resources.tafsir.maxChapterBytes, MAX_TAFSIR_CHAPTER_BYTES);
  assert.equal(manifest.resources.tafsir.chapters.length, 114);

  assert.equal(manifest.resources.corpus.chapterCount, 114);
  assert.equal(manifest.resources.corpus.coverageVerses, 6236);
  assert.equal(manifest.resources.corpus.totalSegments, 128219);
  assert.equal(manifest.resources.corpus.maxChapterBytes, MAX_CORPUS_CHAPTER_BYTES);
  assert.equal(manifest.resources.corpus.chapters.length, 114);

  const check = generateStudyPackManifest({ checkOnly: true });
  assert.equal(check.manifest.resources.tafsir.chapters.length, 114);
  assert.equal(check.manifest.resources.corpus.chapters.length, 114);
});

test('every packaged Al-Muyassar chapter matches disk SHA-256, byte count, and pinned source checksum', () => {
  const sourceManifest = JSON.parse(
    readFileSync('data/quran/manifests/arabic_moyassar.manifest.json', 'utf8'),
  );
  let totalVerses = 0;

  for (let i = 0; i < 114; i++) {
    const surah = i + 1;
    const entry = manifest.resources.tafsir.chapters[i];
    const sourceEntry = sourceManifest.chapters[i];

    assert.equal(entry.resourceType, 'tafsir');
    assert.equal(entry.surah, surah);
    assert.equal(entry.path, `/data/study/tafsir/arabic_moyassar/${surah}.json`);
    assert.equal(entry.sourceSha256, sourceEntry.sha256);

    const bytes = readFileSync(join('public', entry.path.slice(1)));
    assert.equal(entry.bytes, bytes.length);
    assert.ok(bytes.length > 0 && bytes.length <= MAX_TAFSIR_CHAPTER_BYTES);
    assert.equal(entry.sha256, createHash('sha256').update(bytes).digest('hex'));

    const parsed = JSON.parse(bytes.toString('utf8'));
    assert.equal(parsed.surah, surah);
    assert.equal(parsed.source.key, 'arabic_moyassar');
    assert.equal(parsed.source.provider, 'QuranEnc.com');
    assert.equal(parsed.source.edition.version, '1.0.1');
    assert.equal(parsed.source.sha256, sourceEntry.sha256);
    totalVerses += Object.keys(parsed.records).length;
  }

  assert.equal(totalVerses, 6236);
});

test('every packaged Corpus v0.4 chapter matches disk SHA-256, byte count, and pinned source checksum', () => {
  const sourceManifest = JSON.parse(
    readFileSync('data/quran/manifests/corpus-v0.4.manifest.json', 'utf8'),
  );
  let totalVerses = 0;
  let totalSegments = 0;

  for (let i = 0; i < 114; i++) {
    const surah = i + 1;
    const entry = manifest.resources.corpus.chapters[i];

    assert.equal(entry.resourceType, 'corpus');
    assert.equal(entry.surah, surah);
    assert.equal(entry.path, `/data/study/corpus/${surah}.json`);
    assert.equal(entry.sourceSha256, sourceManifest.sha256);

    const bytes = readFileSync(join('public', entry.path.slice(1)));
    assert.equal(entry.bytes, bytes.length);
    assert.ok(bytes.length > 0 && bytes.length <= MAX_CORPUS_CHAPTER_BYTES);
    assert.equal(entry.sha256, createHash('sha256').update(bytes).digest('hex'));

    const parsed = JSON.parse(bytes.toString('utf8'));
    assert.equal(parsed.surah, surah);
    assert.equal(parsed.source.version, '0.4');
    assert.equal(parsed.source.gitBlob, 'b91cec6e95d5e0306550b4aedacc7380dc71152a');
    assert.equal(parsed.source.sha256, sourceManifest.sha256);

    const verseEntries = Object.values(parsed.records);
    totalVerses += verseEntries.length;
    for (const rows of verseEntries) {
      totalSegments += rows.length;
    }
  }

  assert.equal(totalVerses, 6236);
  assert.equal(totalSegments, 128219);
});

test('service worker does not precache multi-megabyte study datasets', () => {
  const sw = readFileSync('public/sw.js', 'utf8');
  assert.equal(sw.includes('/data/study/'), false);
  assert.equal(sw.includes('study/tafsir'), false);
  assert.match(sw, /data\\\/reader\\\//);
});
