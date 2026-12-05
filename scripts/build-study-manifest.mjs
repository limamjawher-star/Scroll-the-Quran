import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TextDecoder } from 'node:util';

const root = process.cwd();
const utf8Fatal = new TextDecoder('utf-8', { fatal: true });

export const MAX_TAFSIR_CHAPTER_BYTES = 256 * 1024;
export const MAX_CORPUS_CHAPTER_BYTES = 1280 * 1024;

function sha256Hex(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function gitBlobSha1(buffer) {
  const header = Buffer.from(`blob ${buffer.length}\0`, 'utf8');
  return createHash('sha1').update(header).update(buffer).digest('hex');
}

function readStrictJsonBuffer(buffer, label) {
  let text;
  try {
    text = utf8Fatal.decode(buffer);
  } catch {
    throw new Error(`Invalid UTF-8 in ${label}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Invalid JSON in ${label}`);
  }
}

function assertExactChapterFilenames(dir, label) {
  const entries = readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.'));
  const expected = new Set(Array.from({ length: 114 }, (_, i) => `${i + 1}.json`));
  const actual = new Set();

  for (const entry of entries) {
    if (!entry.isFile()) {
      throw new Error(`Unexpected non-file entry in ${label}: ${entry.name}`);
    }
    if (!expected.has(entry.name) || actual.has(entry.name)) {
      throw new Error(`Unexpected study pack entry in ${label}: ${entry.name}`);
    }
    actual.add(entry.name);
  }
  if (actual.size !== 114) {
    throw new Error(`Missing study pack chapters in ${label}: found ${actual.size} of 114`);
  }
}

function sameJsonValue(a, b) {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== typeof b) return false;
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!sameJsonValue(a[i], b[i])) return false;
    }
    return true;
  }
  if (typeof a === 'object') {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    for (const key of keysA) {
      if (!Object.prototype.hasOwnProperty.call(b, key) || !sameJsonValue(a[key], b[key])) {
        return false;
      }
    }
    return true;
  }
  return false;
}

function verifyAndBuildTafsirEntries(arabicSurahs) {
  const manifest = readStrictJsonBuffer(
    readFileSync(join(root, 'data/quran/manifests/arabic_moyassar.manifest.json')),
    'arabic_moyassar.manifest.json',
  );
  if (
    manifest.key !== 'arabic_moyassar' ||
    manifest.provider !== 'QuranEnc.com' ||
    manifest.edition?.version !== '1.0.1' ||
    manifest.edition?.publisher !== 'King Fahd Complex for Printing the Holy Quran in Madinah' ||
    manifest.coverage !== 6236 ||
    !Array.isArray(manifest.chapters) ||
    manifest.chapters.length !== 114
  ) {
    throw new Error('Invalid Al-Muyassar source manifest');
  }

  const packDir = join(root, 'public/data/study/tafsir/arabic_moyassar');
  assertExactChapterFilenames(packDir, 'tafsir/arabic_moyassar');

  let totalRecords = 0;
  const chapters = [];

  for (let i = 0; i < 114; i++) {
    const surahMeta = arabicSurahs[i];
    const chapterMeta = manifest.chapters[i];
    const surahNumber = surahMeta.number;
    if (chapterMeta?.surah !== surahNumber) {
      throw new Error(`Al-Muyassar manifest surah mismatch at index ${i}`);
    }

    const rawSource = readFileSync(
      join(root, `data/quran/sources/quranenc/arabic_moyassar/${surahNumber}.json`),
    );
    if (
      rawSource.length !== chapterMeta.byteLength ||
      sha256Hex(rawSource) !== chapterMeta.sha256
    ) {
      throw new Error(`Pinned Al-Muyassar source checksum mismatch for surah ${surahNumber}`);
    }

    const sourceJson = readStrictJsonBuffer(rawSource, `source arabic_moyassar/${surahNumber}.json`);
    const rows = sourceJson?.result;
    if (!Array.isArray(rows) || rows.length !== surahMeta.ayahCount) {
      throw new Error(`Pinned Al-Muyassar source ayah count mismatch for surah ${surahNumber}`);
    }

    const expectedRecords = {};
    for (let ayah = 1; ayah <= rows.length; ayah++) {
      const row = rows[ayah - 1];
      if (
        String(row?.sura) !== String(surahNumber) ||
        String(row?.aya) !== String(ayah) ||
        typeof row?.translation !== 'string' ||
        !row.translation.trim() ||
        (row.footnotes !== null && row.footnotes !== undefined && typeof row.footnotes !== 'string')
      ) {
        throw new Error(`Invalid pinned Al-Muyassar record at ${surahNumber}:${ayah}`);
      }
      expectedRecords[`${surahNumber}:${ayah}`] = {
        translation: row.translation,
        footnotes: row.footnotes ?? null,
      };
    }

    const relativePath = `/data/study/tafsir/arabic_moyassar/${surahNumber}.json`;
    const packBuffer = readFileSync(join(root, 'public', relativePath.slice(1)));
    if (packBuffer.length === 0 || packBuffer.length > MAX_TAFSIR_CHAPTER_BYTES) {
      throw new Error(`Unexpected tafsir pack byte size for surah ${surahNumber}: ${packBuffer.length}`);
    }
    const packJson = readStrictJsonBuffer(packBuffer, relativePath);
    if (
      packJson?.surah !== surahNumber ||
      packJson?.source?.key !== manifest.key ||
      packJson?.source?.provider !== manifest.provider ||
      !sameJsonValue(packJson?.source?.edition, manifest.edition) ||
      packJson?.source?.sha256 !== chapterMeta.sha256 ||
      !sameJsonValue(packJson?.records, expectedRecords)
    ) {
      throw new Error(`Packaged Al-Muyassar file does not match pinned source for surah ${surahNumber}`);
    }

    totalRecords += rows.length;
    chapters.push({
      resourceType: 'tafsir',
      surah: surahNumber,
      path: relativePath,
      bytes: packBuffer.length,
      sha256: sha256Hex(packBuffer),
      version: manifest.edition.version,
      sourceId: manifest.key,
      sourceSha256: chapterMeta.sha256,
    });
  }

  if (totalRecords !== 6236) {
    throw new Error(`Unexpected Al-Muyassar record coverage: ${totalRecords}`);
  }

  return {
    resourceType: 'tafsir',
    sourceId: manifest.key,
    version: manifest.edition.version,
    provider: manifest.provider,
    publisher: manifest.edition.publisher,
    coverageVerses: totalRecords,
    chapterCount: chapters.length,
    maxChapterBytes: MAX_TAFSIR_CHAPTER_BYTES,
    chapters,
  };
}

function parsePinnedCorpusSource(canonicalAyahIds, manifest) {
  const rawBuffer = readFileSync(
    join(root, 'data/quran/sources/corpus/quranic-corpus-morphology-0.4.txt'),
  );
  if (
    rawBuffer.length !== manifest.byteLength ||
    sha256Hex(rawBuffer) !== manifest.sha256 ||
    gitBlobSha1(rawBuffer) !== manifest.gitBlob
  ) {
    throw new Error('Pinned Corpus v0.4 raw source checksum/blob mismatch');
  }

  const text = utf8Fatal.decode(rawBuffer);
  const marker = 'LOCATION\tFORM\tTAG\tFEATURES';
  const idx = text.indexOf(marker);
  if (idx < 0) {
    throw new Error('Corpus header marker missing');
  }
  const header = text.slice(0, idx);
  if (
    !header.includes('version 0.4') ||
    !header.includes('Copyright (C) 2011 Kais Dukes') ||
    !header.includes('GNU General Public License')
  ) {
    throw new Error('Corpus notice missing');
  }

  const body = text.slice(idx + marker.length);
  const perSurah = Array.from({ length: 114 }, () => ({}));
  let prevS = 0;
  let prevA = 0;
  let prevW = 0;
  let prevP = 0;
  let segmentCount = 0;
  let wordCount = 0;
  let verseCount = 0;
  let lastRef = '';

  const lines = body.split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim()) continue;
    const fields = line.split('\t');
    if (fields.length !== 4) {
      throw new Error('Invalid corpus line column count');
    }
    const loc = /^\(([1-9]\d*):([1-9]\d*):([1-9]\d*):([1-9]\d*)\)$/.exec(fields[0]);
    if (!loc) {
      throw new Error(`Invalid corpus location: ${fields[0]}`);
    }
    const s = Number(loc[1]);
    const a = Number(loc[2]);
    const w = Number(loc[3]);
    const p = Number(loc[4]);
    const ref = `${s}:${a}`;
    if (!canonicalAyahIds.has(ref) || !fields[2] || !fields[3]) {
      throw new Error(`Invalid corpus canonical reference or fields at ${fields[0]}`);
    }

    if (s === prevS && a === prevA) {
      if (w === prevW) {
        if (p !== prevP + 1) throw new Error(`Corpus segment gap at ${fields[0]}`);
      } else if (w !== prevW + 1 || p !== 1) {
        throw new Error(`Corpus word gap at ${fields[0]}`);
      }
    } else {
      if (s < prevS || (s === prevS && a <= prevA) || w !== 1 || p !== 1) {
        throw new Error(`Corpus verse ordering error at ${fields[0]}`);
      }
      verseCount++;
    }
    if (p === 1) wordCount++;

    if (ref !== lastRef) {
      perSurah[s - 1][ref] = [];
      lastRef = ref;
    }
    perSurah[s - 1][ref].push({
      word: w,
      segment: p,
      form: fields[1],
      tag: fields[2],
      features: fields[3],
    });
    prevS = s;
    prevA = a;
    prevW = w;
    prevP = p;
    segmentCount++;
  }

  if (
    verseCount !== manifest.verses ||
    segmentCount !== manifest.segments ||
    wordCount !== manifest.wordPositions
  ) {
    throw new Error(
      `Corpus count mismatch: verses=${verseCount}, segments=${segmentCount}, words=${wordCount}`,
    );
  }

  return perSurah;
}

function verifyAndBuildCorpusEntries(canonicalAyahIds) {
  const manifest = readStrictJsonBuffer(
    readFileSync(join(root, 'data/quran/manifests/corpus-v0.4.manifest.json')),
    'corpus-v0.4.manifest.json',
  );
  if (
    manifest.source !== 'Quranic Arabic Corpus' ||
    manifest.version !== '0.4' ||
    manifest.author !== 'Kais Dukes' ||
    manifest.gitBlob !== 'b91cec6e95d5e0306550b4aedacc7380dc71152a' ||
    manifest.verses !== 6236 ||
    manifest.segments !== 128219 ||
    manifest.wordPositions !== 77429
  ) {
    throw new Error('Invalid Corpus v0.4 source manifest');
  }

  const expectedPerSurah = parsePinnedCorpusSource(canonicalAyahIds, manifest);
  const packDir = join(root, 'public/data/study/corpus');
  assertExactChapterFilenames(packDir, 'study/corpus');

  const chapters = [];
  for (let surahNumber = 1; surahNumber <= 114; surahNumber++) {
    const relativePath = `/data/study/corpus/${surahNumber}.json`;
    const packBuffer = readFileSync(join(root, 'public', relativePath.slice(1)));
    if (packBuffer.length === 0 || packBuffer.length > MAX_CORPUS_CHAPTER_BYTES) {
      throw new Error(`Unexpected corpus pack byte size for surah ${surahNumber}: ${packBuffer.length}`);
    }
    const packJson = readStrictJsonBuffer(packBuffer, relativePath);
    if (
      packJson?.surah !== surahNumber ||
      !sameJsonValue(packJson?.source, manifest) ||
      !sameJsonValue(packJson?.records, expectedPerSurah[surahNumber - 1])
    ) {
      throw new Error(`Packaged Corpus file does not match pinned source for surah ${surahNumber}`);
    }

    chapters.push({
      resourceType: 'corpus',
      surah: surahNumber,
      path: relativePath,
      bytes: packBuffer.length,
      sha256: sha256Hex(packBuffer),
      version: manifest.version,
      sourceId: 'quranic-corpus-v0.4',
      sourceSha256: manifest.sha256,
    });
  }

  return {
    resourceType: 'corpus',
    sourceId: 'quranic-corpus-v0.4',
    version: manifest.version,
    provider: manifest.source,
    author: manifest.author,
    gitBlob: manifest.gitBlob,
    sourceSha256: manifest.sha256,
    coverageVerses: manifest.verses,
    totalSegments: manifest.segments,
    chapterCount: chapters.length,
    maxChapterBytes: MAX_CORPUS_CHAPTER_BYTES,
    chapters,
  };
}

export function generateStudyPackManifest({ checkOnly = false } = {}) {
  const arabic = readStrictJsonBuffer(
    readFileSync(join(root, 'data/quran/generated/tanzil-arabic-v1.1.json')),
    'tanzil-arabic-v1.1.json',
  );
  if (!Array.isArray(arabic?.surahs) || arabic.surahs.length !== 114 || !Array.isArray(arabic?.ayahs) || arabic.ayahs.length !== 6236) {
    throw new Error('Invalid canonical Arabic corpus baseline');
  }
  const canonicalAyahIds = new Set(arabic.ayahs.map((a) => a.id));

  const tafsir = verifyAndBuildTafsirEntries(arabic.surahs);
  const corpus = verifyAndBuildCorpusEntries(canonicalAyahIds);

  const manifest = {
    schemaVersion: 1,
    resources: {
      tafsir,
      corpus,
    },
  };
  const serialized = JSON.stringify(manifest, null, 2) + '\n';
  const target = join(root, 'lib/quran/study-pack-manifest.json');

  if (checkOnly) {
    if (!existsSync(target) || readFileSync(target, 'utf8') !== serialized) {
      throw new Error('Trusted study-pack-manifest.json is missing or out of date');
    }
  } else if (!existsSync(target) || readFileSync(target, 'utf8') !== serialized) {
    writeFileSync(target, serialized);
  }

  return { manifest, serialized };
}

const isCli = process.argv[1]?.endsWith('build-study-manifest.mjs');
if (isCli) {
  const checkOnly = process.argv.includes('--check');
  const start = Date.now();
  const { manifest } = generateStudyPackManifest({ checkOnly });
  const totalBytes =
    manifest.resources.tafsir.chapters.reduce((sum, c) => sum + c.bytes, 0) +
    manifest.resources.corpus.chapters.reduce((sum, c) => sum + c.bytes, 0);
  console.log(
    `Study manifest${checkOnly ? ' verified' : ''}: 114 tafsir + 114 corpus packs (${totalBytes} bytes, ${Date.now() - start} ms)`,
  );
}
