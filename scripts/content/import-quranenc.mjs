// AYATI Phase 2B: Reproducible QuranEnc translation & surah-name importer
// Uses QuranEnc's official versioned bulk CSV downloads (recommended over thousands of per-ayah requests)
// with bounded retries, polite request spacing, strict response validation, and verbatim preservation.
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inspectQuranEncCsv } from './validate-quranenc.mjs';

const LIST_API_URL = 'https://quranenc.com/api/v1/translations/list';
const SOWAR_NAMES_URL = (iso) =>
  `https://quranenc.com/api/v1/translations/sowar_names?iso_code=${encodeURIComponent(iso)}`;
const SURA_API_URL = (key, sura) =>
  `https://quranenc.com/api/v1/translation/sura/${encodeURIComponent(key)}/${sura}`;

const REQUEST_DELAY_MS = 350;
const MAX_RETRIES = 3;
const TIMEOUT_MS = 30_000;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchWithRetry(url, expectJson = false) {
  let lastError = null;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: expectJson ? 'application/json' : 'text/csv, text/plain, */*',
          'User-Agent': 'AYATI-Content-Pipeline/0.2 (+https://github.com/limamjawher-star/Scroll-the-Quran)',
        },
      });
      clearTimeout(timer);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText} for ${url}`);
      }

      const arrayBuf = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      if (buffer.length === 0) {
        throw new Error(`Empty response body for ${url}`);
      }
      if (expectJson) {
        return { buffer, json: JSON.parse(buffer.toString('utf8')) };
      }
      return { buffer };
    } catch (error) {
      clearTimeout(timer);
      lastError = error;
      if (attempt < MAX_RETRIES) {
        await sleep(REQUEST_DELAY_MS * attempt * 2);
      }
    }
  }
  throw new Error(
    `Failed fetching ${url} after ${MAX_RETRIES} attempts: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`
  );
}

export async function importQuranEncEditions(editionKeys = ['english_rwwad', 'french_rashid']) {
  const sourceDir = resolve('data/quran/sources/quranenc');
  const manifestDir = resolve('data/quran/manifests');
  mkdirSync(sourceDir, { recursive: true });
  mkdirSync(manifestDir, { recursive: true });

  // 1. Fetch official translations metadata list
  const { json: listPayload } = await fetchWithRetry(LIST_API_URL, true);
  const translations = Array.isArray(listPayload?.translations) ? listPayload.translations : [];
  if (translations.length === 0) {
    throw new Error('QuranEnc translations list API returned no translations');
  }

  const results = [];

  for (const key of editionKeys) {
    const meta = translations.find((item) => item && item.key === key);
    if (!meta) {
      throw new Error(`Edition "${key}" not found in QuranEnc /api/v1/translations/list`);
    }
    if (!meta.csv_url || typeof meta.csv_url !== 'string') {
      throw new Error(`Edition "${key}" does not publish an official csv_url`);
    }

    await sleep(REQUEST_DELAY_MS);
    const { buffer: csvBytes } = await fetchWithRetry(meta.csv_url, false);

    if (typeof meta.csv_size === 'number' && csvBytes.length !== meta.csv_size) {
      console.warn(
        `Notice: ${key} downloaded ${csvBytes.length} bytes (list metadata reported ${meta.csv_size})`
      );
    }

    const sha256 = createHash('sha256').update(csvBytes).digest('hex');

    // Cross-check Surah 1 & Surah 114 against live JSON API for parity
    await sleep(REQUEST_DELAY_MS);
    const { json: sura1Api } = await fetchWithRetry(SURA_API_URL(key, 1), true);
    await sleep(REQUEST_DELAY_MS);
    const { json: sura114Api } = await fetchWithRetry(SURA_API_URL(key, 114), true);

    const validated = inspectQuranEncCsv(csvBytes, sha256, {
      expectedKey: key,
      listMetadata: {
        key: meta.key,
        languageIsoCode: meta.language_iso_code,
        direction: meta.direction,
        version: meta.version,
        lastUpdateUnix: meta.last_update,
        title: meta.title,
        description: meta.description,
        csvUrl: meta.csv_url,
        browseUrl: `https://quranenc.com/en/browse/${meta.key}`,
        apiListUrl: LIST_API_URL,
      },
    });

    // Verify CSV records match live QuranEnc JSON API on sample Surahs 1 and 114
    const verifySampleSura = (suraNumber, apiPayload) => {
      const apiRows = Array.isArray(apiPayload?.result) ? apiPayload.result : [];
      const csvRows = validated.records.filter((r) => r.surahNumber === suraNumber);
      if (apiRows.length !== csvRows.length) {
        throw new Error(
          `${key} Surah ${suraNumber} API count (${apiRows.length}) differs from CSV (${csvRows.length})`
        );
      }
      for (let i = 0; i < csvRows.length; i += 1) {
        const apiText = String(apiRows[i].translation ?? '').trim();
        const csvText = csvRows[i].translation.trim();
        if (apiText !== csvText) {
          throw new Error(
            `${key} ${suraNumber}:${i + 1} API translation differs from CSV bulk download`
          );
        }
      }
    };

    verifySampleSura(1, sura1Api);
    verifySampleSura(114, sura114Api);

    const rawOutputPath = resolve(sourceDir, `${key}.csv`);
    writeFileSync(rawOutputPath, csvBytes);

    const manifestOutputPath = resolve(manifestDir, `quranenc-${key}.manifest.json`);
    const manifestPayload = {
      ...validated.manifest,
      apiCrossCheck: {
        verifiedSurahs: [1, 114],
        mismatches: 0,
      },
    };
    writeFileSync(manifestOutputPath, JSON.stringify(manifestPayload, null, 2) + '\n');

    results.push({
      key,
      version: meta.version,
      sha256,
      byteLength: csvBytes.length,
      ayahCount: validated.manifest.ayahCount,
      footnoteCount: validated.manifest.nonEmptyFootnotesCount,
      rawOutputPath,
      manifestOutputPath,
    });
  }

  // 2. Fetch official localized surah names for English and French
  for (const iso of ['en', 'fr']) {
    await sleep(REQUEST_DELAY_MS);
    const { buffer, json } = await fetchWithRetry(SOWAR_NAMES_URL(iso), true);
    const keys = Object.keys(json);
    if (keys.length !== 114) {
      throw new Error(`Expected 114 localized surah names for "${iso}", received ${keys.length}`);
    }
    for (let s = 1; s <= 114; s += 1) {
      if (typeof json[String(s)] !== 'string' || !json[String(s)].trim()) {
        throw new Error(`Missing localized surah name #${s} for "${iso}"`);
      }
    }
    const targetPath = resolve(sourceDir, `sowar-names-${iso}.json`);
    const wrapped = {
      source: SOWAR_NAMES_URL(iso),
      isoCode: iso,
      sha256OfRawResponse: createHash('sha256').update(buffer).digest('hex'),
      surahCount: 114,
      names: json,
    };
    writeFileSync(targetPath, JSON.stringify(wrapped, null, 2) + '\n');
  }

  // 3. Re-verify Arabic Tanzil source was NOT modified
  const tanzilManifestPath = resolve(manifestDir, 'tanzil-uthmani-v1.1.manifest.json');
  const tanzilSourcePath = resolve('data/quran/sources/tanzil/quran-uthmani.txt');
  if (existsSync(tanzilManifestPath) && existsSync(tanzilSourcePath)) {
    const tanzilManifest = JSON.parse(readFileSync(tanzilManifestPath, 'utf8'));
    const actualHash = createHash('sha256').update(readFileSync(tanzilSourcePath)).digest('hex');
    if (actualHash !== tanzilManifest.sha256) {
      throw new Error('CRITICAL: Arabic Tanzil source checksum changed unexpectedly!');
    }
  }

  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const requested = process.argv.slice(2);
  const editions = requested.length > 0 ? requested : ['english_rwwad', 'french_rashid'];
  importQuranEncEditions(editions)
    .then((results) => {
      for (const r of results) {
        console.log(
          `Imported ${r.key} v${r.version}: ${r.ayahCount} ayahs, ${r.footnoteCount} footnotes, ${r.byteLength} bytes, SHA-256 ${r.sha256}`
        );
      }
    })
    .catch((err) => {
      console.error(err instanceof Error ? err.message : String(err));
      process.exitCode = 1;
    });
}
