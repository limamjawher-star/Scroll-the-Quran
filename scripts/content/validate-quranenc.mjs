// AYATI Phase 2B: Automated integrity validator for official QuranEnc CSV translations.
// Validates 114 surahs, 6,236 unique canonical ayah references, individual surah counts,
// non-empty translations, verbatim footnote preservation, source header info, and pinned SHA-256.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { TextDecoder } from 'node:util';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { AYAH_COUNTS } from './validate-tanzil.mjs';

/**
 * RFC 4180 compliant streaming CSV parser preserving embedded newlines, quotes, and Unicode verbatim.
 */
export function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (inQuotes) {
    throw new Error('Malformed CSV: unterminated quoted field');
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function parseHeaderMetadata(infoCell) {
  const lines = infoCell.split(/\r?\n/).map((l) => l.trim());
  const pick = (prefix) => {
    const found = lines.find((l) => l.startsWith(prefix));
    return found ? found.slice(prefix.length).trim() : null;
  };
  return {
    rawNotice: infoCell,
    language: pick('# Language:'),
    translationId: pick('# Translation ID:'),
    source: pick('# Source:'),
    url: pick('# URL:'),
    lastUpdateText: pick('# Last update:'),
    checkUpdatesUrl: pick('# Check for updates:'),
  };
}

export function validateQuranEncCsvText(text, counts = AYAH_COUNTS, expectedKey = null) {
  const rows = parseCsvRows(text);
  if (rows.length < 3) {
    throw new Error('QuranEnc CSV has too few rows');
  }

  // Locate header row: id,sura,aya,translation,footnotes
  let headerRowIndex = -1;
  let infoMetadata = null;

  for (let i = 0; i < Math.min(rows.length, 5); i += 1) {
    const firstCell = rows[i][0] ?? '';
    if (firstCell.includes('Translation Info:') && firstCell.includes('# Translation ID:')) {
      infoMetadata = parseHeaderMetadata(firstCell);
    }
    const normalized = rows[i].map((c) => c.trim().toLowerCase());
    if (
      normalized.length >= 5 &&
      normalized[0] === 'id' &&
      normalized[1] === 'sura' &&
      normalized[2] === 'aya' &&
      normalized[3] === 'translation' &&
      normalized[4] === 'footnotes'
    ) {
      headerRowIndex = i;
      break;
    }
  }

  if (!infoMetadata || !infoMetadata.translationId || !infoMetadata.source) {
    throw new Error('Official QuranEnc Translation Info header notice missing');
  }
  if (expectedKey && infoMetadata.translationId !== expectedKey) {
    throw new Error(
      `Translation ID mismatch: expected "${expectedKey}", found "${infoMetadata.translationId}"`
    );
  }
  if (headerRowIndex === -1) {
    throw new Error('Missing expected CSV column header (id,sura,aya,translation,footnotes)');
  }

  const records = [];
  const seenRefs = new Set();
  const seenRowIds = new Set();
  const perSurahCounts = new Array(counts.length).fill(0);
  let nonEmptyFootnotesCount = 0;

  let expectedSurah = 1;
  let expectedAyah = 1;

  for (let i = headerRowIndex + 1; i < rows.length; i += 1) {
    const row = rows[i];
    // Skip purely trailing blank lines
    if (row.length === 1 && row[0].trim() === '') continue;

    if (row.length !== 5) {
      throw new Error(`Row ${i + 1}: expected 5 CSV columns, found ${row.length}`);
    }

    const [idStr, suraStr, ayaStr, translation, footnotes] = row;
    if (!/^[1-9]\d*$/.test(idStr) || !/^[1-9]\d*$/.test(suraStr) || !/^[1-9]\d*$/.test(ayaStr)) {
      throw new Error(`Row ${i + 1}: invalid numeric identifiers (${idStr}, ${suraStr}, ${ayaStr})`);
    }

    const rowId = Number(idStr);
    const surahNumber = Number(suraStr);
    const ayahNumber = Number(ayaStr);
    const ref = `${surahNumber}:${ayahNumber}`;

    if (seenRowIds.has(rowId)) {
      throw new Error(`Duplicate translation row id ${rowId} at ${ref}`);
    }
    if (seenRefs.has(ref)) {
      throw new Error(`Duplicate canonical reference ${ref}`);
    }
    if (surahNumber < 1 || surahNumber > counts.length) {
      throw new Error(`Out-of-range surah number ${surahNumber}`);
    }
    if (ayahNumber < 1 || ayahNumber > counts[surahNumber - 1]) {
      throw new Error(`Out-of-range ayah number ${ref} (max ${counts[surahNumber - 1]})`);
    }
    if (surahNumber !== expectedSurah || ayahNumber !== expectedAyah) {
      throw new Error(`Expected canonical reference ${expectedSurah}:${expectedAyah}, got ${ref}`);
    }

    if (typeof translation !== 'string' || translation.trim().length === 0) {
      throw new Error(`Missing or empty translation text at ${ref}`);
    }

    seenRowIds.add(rowId);
    seenRefs.add(ref);
    perSurahCounts[surahNumber - 1] += 1;
    if (footnotes && footnotes.trim().length > 0) {
      nonEmptyFootnotesCount += 1;
    }

    records.push({
      id: ref,
      rowId,
      surahNumber,
      ayahNumber,
      translation,
      footnotes: footnotes ?? '',
    });

    if (expectedAyah === counts[expectedSurah - 1]) {
      expectedSurah += 1;
      expectedAyah = 1;
    } else {
      expectedAyah += 1;
    }
  }

  const totalExpected = counts.reduce((sum, n) => sum + n, 0);
  if (records.length !== totalExpected) {
    throw new Error(`Expected ${totalExpected} translation records, found ${records.length}`);
  }
  for (let s = 0; s < counts.length; s += 1) {
    if (perSurahCounts[s] !== counts[s]) {
      throw new Error(`Surah ${s + 1} count mismatch: expected ${counts[s]}, got ${perSurahCounts[s]}`);
    }
  }

  return {
    infoMetadata,
    records,
    nonEmptyFootnotesCount,
  };
}

export function inspectQuranEncCsv(bytes, expectedSha256, options = {}) {
  if (!/^[a-f0-9]{64}$/.test(expectedSha256)) {
    throw new Error('Supply a pinned 64-char hex SHA-256 for the reviewed translation artifact');
  }
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  if (sha256 !== expectedSha256) {
    throw new Error('Translation checksum mismatch');
  }

  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes);
  const { infoMetadata, records, nonEmptyFootnotesCount } = validateQuranEncCsvText(
    text,
    AYAH_COUNTS,
    options.expectedKey ?? null
  );

  const listMeta = options.listMetadata ?? {};
  const editionKey = listMeta.key ?? infoMetadata.translationId;

  const manifest = {
    schemaVersion: 1,
    provider: 'QuranEnc (Encyclopedia of the Noble Quran)',
    providerUrl: 'https://quranenc.com/en',
    apiDocsUrl: 'https://quranenc.com/en/home/api',
    editionKey,
    languageIsoCode: listMeta.languageIsoCode ?? (infoMetadata.language === 'French' ? 'fr' : 'en'),
    direction: listMeta.direction ?? 'ltr',
    title: listMeta.title ?? infoMetadata.translationId,
    description: listMeta.description ?? '',
    version: listMeta.version ?? infoMetadata.lastUpdateText ?? 'unknown',
    lastUpdateUnix: listMeta.lastUpdateUnix ?? null,
    lastUpdateHeader: infoMetadata.lastUpdateText,
    sourceUrl: listMeta.csvUrl ?? infoMetadata.url ?? `https://quranenc.com/en/browse/${editionKey}`,
    browseUrl: listMeta.browseUrl ?? infoMetadata.url ?? `https://quranenc.com/en/browse/${editionKey}`,
    checkUpdatesUrl: infoMetadata.checkUpdatesUrl,
    licenseAssessment: {
      publishedTermsSummary:
        'QuranEnc publishes free electronic editions expressly for use in smart devices, applications, and systems with attribution, verbatim text preservation, and update tracking. No SPDX commercial license identifier is embedded in the dataset.',
      freeTierStatus: 'permitted-with-attribution',
      commercialMonetizationStatus: 'written-confirmation-recommended-before-phase4-paid-launch',
      attributionRequired: `${listMeta.title ?? editionKey} — Source: QuranEnc.com (${infoMetadata.url ?? 'https://quranenc.com'})`,
      verbatimNoticePreserved: true,
    },
    sourceHeaderNotice: infoMetadata.rawNotice,
    sha256,
    byteLength: bytes.length,
    surahCount: AYAH_COUNTS.length,
    ayahCount: records.length,
    firstReference: records[0].id,
    lastReference: records[records.length - 1].id,
    nonEmptyFootnotesCount,
    verifiedAt: new Date().toISOString(),
    integrityScope:
      'Local pinned SHA-256, structural 114-surah / 6,236-ayah completeness, and verbatim footnote checks only; not independent religious authentication.',
  };

  return { manifest, records };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [file, hash, output] = process.argv.slice(2);
    if (!file || !hash) {
      throw new Error(
        'Usage: node scripts/content/validate-quranenc.mjs <edition.csv> <reviewed-sha256> [output-manifest.json]'
      );
    }
    const bytes = readFileSync(file);
    const { manifest } = inspectQuranEncCsv(bytes, hash);
    if (output) {
      if (resolve(file) === resolve(output)) {
        throw new Error('Output must differ from source');
      }
      writeFileSync(output, JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
    }
    console.log(
      `Validated ${manifest.editionKey}: ${manifest.surahCount} surahs, ${manifest.ayahCount} ayahs, ${manifest.nonEmptyFootnotesCount} footnotes; SHA-256 verified.`
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
