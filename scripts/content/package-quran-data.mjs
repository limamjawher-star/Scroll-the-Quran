// AYATI Phase 2B: Fail-closed static runtime packager.
// Verifies all pinned SHA-256 checksums against raw official sources FIRST,
// never alters source text, preserves all copyright/attribution notices,
// and emits compact runtime JSON bundles into public/data/quran/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { AYAH_COUNTS, inspectSource, validateNumberedText } from './validate-tanzil.mjs';
import { inspectMetadataSource, validateMetadataXml } from './validate-tanzil-metadata.mjs';
import { inspectQuranEncCsv } from './validate-quranenc.mjs';

function resolveBoundary(boundaries, sura, aya) {
  let low = 0;
  let high = boundaries.length - 1;
  let resolved = boundaries[0]?.index ?? 1;
  while (low <= high) {
    const mid = (low + high) >>> 1;
    const item = boundaries[mid];
    const cmp = item.sura !== sura ? item.sura - sura : item.aya - aya;
    if (cmp <= 0) {
      resolved = item.index;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return resolved;
}

export function packageVerifiedQuranData() {
  const tanzilTextPath = resolve('data/quran/sources/tanzil/quran-uthmani.txt');
  const tanzilMetaPath = resolve('data/quran/sources/tanzil/quran-data.xml');
  const enCsvPath = resolve('data/quran/sources/quranenc/english_rwwad.csv');
  const frCsvPath = resolve('data/quran/sources/quranenc/french_rashid.csv');
  const enNamesPath = resolve('data/quran/sources/quranenc/sowar-names-en.json');
  const frNamesPath = resolve('data/quran/sources/quranenc/sowar-names-fr.json');

  const tanzilTextManifest = JSON.parse(
    readFileSync(resolve('data/quran/manifests/tanzil-uthmani-v1.1.manifest.json'), 'utf8')
  );
  const tanzilMetaManifest = JSON.parse(
    readFileSync(resolve('data/quran/manifests/tanzil-metadata-v1.0.manifest.json'), 'utf8')
  );
  const enManifest = JSON.parse(
    readFileSync(resolve('data/quran/manifests/quranenc-english_rwwad.manifest.json'), 'utf8')
  );
  const frManifest = JSON.parse(
    readFileSync(resolve('data/quran/manifests/quranenc-french_rashid.manifest.json'), 'utf8')
  );

  // 1. Fail-closed verification of every official source file before packaging
  const tanzilTextBytes = readFileSync(tanzilTextPath);
  const tanzilMetaBytes = readFileSync(tanzilMetaPath);
  const enCsvBytes = readFileSync(enCsvPath);
  const frCsvBytes = readFileSync(frCsvPath);

  const verifiedText = inspectSource(tanzilTextBytes, tanzilTextManifest.sha256);
  const verifiedMeta = inspectMetadataSource(tanzilMetaBytes, tanzilMetaManifest.sha256);
  const verifiedEn = inspectQuranEncCsv(enCsvBytes, enManifest.sha256, {
    expectedKey: 'english_rwwad',
  });
  const verifiedFr = inspectQuranEncCsv(frCsvBytes, frManifest.sha256, {
    expectedKey: 'french_rashid',
  });

  const parsedNumbered = validateNumberedText(tanzilTextBytes.toString('utf8'), AYAH_COUNTS);
  const parsedMeta = validateMetadataXml(tanzilMetaBytes.toString('utf8'));

  const sowarEn = JSON.parse(readFileSync(enNamesPath, 'utf8')).names;
  const sowarFr = JSON.parse(readFileSync(frNamesPath, 'utf8')).names;

  // Build surah list (114 surahs)
  const surahs = parsedMeta.suras.map((s) => ({
    number: s.index,
    arabicName: s.name,
    transliteration: s.tname,
    englishMeaningName: s.ename,
    localizedName: {
      en: sowarEn[String(s.index)] ?? s.tname,
      ar: `سورة ${s.name}`,
      fr: sowarFr[String(s.index)] ?? s.tname,
    },
    revelationPlace: s.type === 'Meccan' ? 'meccan' : 'medinan',
    revelationOrder: s.order,
    totalAyahCount: s.ayas,
    juzStart: resolveBoundary(parsedMeta.juzs, s.index, 1),
    pageStart: resolveBoundary(parsedMeta.pages, s.index, 1),
  }));

  const juzs = parsedMeta.juzs.map((j) => ({
    index: j.index,
    surahNumber: j.sura,
    ayahNumber: j.aya,
    reference: `${j.sura}:${j.aya}`,
  }));

  // Compact tuple arrays for fast client load while preserving 100% verbatim strings:
  // Arabic tuple: [surahNumber, ayahNumber, juzNumber, pageNumber, arabicText]
  const arabicTuples = parsedNumbered.records.map((rec) => {
    const [surah, ayah] = rec.id.split(':').map(Number);
    return [
      surah,
      ayah,
      resolveBoundary(parsedMeta.juzs, surah, ayah),
      resolveBoundary(parsedMeta.pages, surah, ayah),
      rec.arabicText,
    ];
  });

  // Translation tuple: [translation, footnotes] (aligned 1:1 with canonical 0..6235 index)
  const enTuples = verifiedEn.records.map((rec, idx) => {
    const [surah, ayah] = arabicTuples[idx];
    if (rec.surahNumber !== surah || rec.ayahNumber !== ayah) {
      throw new Error(`Alignment mismatch EN at index ${idx}: ${rec.id} vs ${surah}:${ayah}`);
    }
    return [rec.translation, rec.footnotes];
  });

  const frTuples = verifiedFr.records.map((rec, idx) => {
    const [surah, ayah] = arabicTuples[idx];
    if (rec.surahNumber !== surah || rec.ayahNumber !== ayah) {
      throw new Error(`Alignment mismatch FR at index ${idx}: ${rec.id} vs ${surah}:${ayah}`);
    }
    return [rec.translation, rec.footnotes];
  });

  const outDir = resolve('public/data/quran');
  mkdirSync(outDir, { recursive: true });

  const uthmaniPayload = {
    schemaVersion: 1,
    sourceSha256: verifiedText.sha256,
    metadataSha256: verifiedMeta.sha256,
    edition: verifiedText.edition,
    sourceUrl: verifiedText.source,
    licenseUrl: verifiedText.license,
    copyrightNotice: verifiedText.copyrightNotice,
    surahCount: 114,
    ayahCount: arabicTuples.length,
    ayahs: arabicTuples,
  };

  const enPayload = {
    schemaVersion: 1,
    editionKey: enManifest.editionKey,
    languageIsoCode: enManifest.languageIsoCode,
    title: enManifest.title,
    description: enManifest.description,
    version: enManifest.version,
    lastUpdateHeader: enManifest.lastUpdateHeader,
    sourceUrl: enManifest.sourceUrl,
    browseUrl: enManifest.browseUrl,
    checkUpdatesUrl: enManifest.checkUpdatesUrl,
    sourceSha256: enManifest.sha256,
    sourceHeaderNotice: enManifest.sourceHeaderNotice,
    ayahCount: enTuples.length,
    nonEmptyFootnotesCount: enManifest.nonEmptyFootnotesCount,
    entries: enTuples,
  };

  const frPayload = {
    schemaVersion: 1,
    editionKey: frManifest.editionKey,
    languageIsoCode: frManifest.languageIsoCode,
    title: frManifest.title,
    description: frManifest.description,
    version: frManifest.version,
    lastUpdateHeader: frManifest.lastUpdateHeader,
    sourceUrl: frManifest.sourceUrl,
    browseUrl: frManifest.browseUrl,
    checkUpdatesUrl: frManifest.checkUpdatesUrl,
    sourceSha256: frManifest.sha256,
    sourceHeaderNotice: frManifest.sourceHeaderNotice,
    ayahCount: frTuples.length,
    nonEmptyFootnotesCount: frManifest.nonEmptyFootnotesCount,
    entries: frTuples,
  };

  // Small SSR/initial-paint bootstrap bundle (all 114 surahs, 30 juzs, Surah 1 full ayahs + attribution)
  const surah1Count = parsedMeta.suras[0].ayas;
  const bootstrapPayload = {
    schemaVersion: 1,
    manifests: {
      arabic: {
        edition: verifiedText.edition,
        sourceUrl: verifiedText.source,
        licenseUrl: verifiedText.license,
        sha256: verifiedText.sha256,
        copyrightNotice: verifiedText.copyrightNotice,
      },
      metadata: {
        edition: verifiedMeta.edition,
        sourceUrl: verifiedMeta.source,
        sha256: verifiedMeta.sha256,
        copyrightNotice: verifiedMeta.copyrightNotice,
      },
      translations: {
        english_rwwad: {
          editionKey: enManifest.editionKey,
          title: enManifest.title,
          description: enManifest.description,
          version: enManifest.version,
          lastUpdateHeader: enManifest.lastUpdateHeader,
          browseUrl: enManifest.browseUrl,
          checkUpdatesUrl: enManifest.checkUpdatesUrl,
          sha256: enManifest.sha256,
          verifiedAt: enManifest.verifiedAt,
        },
        french_rashid: {
          editionKey: frManifest.editionKey,
          title: frManifest.title,
          description: frManifest.description,
          version: frManifest.version,
          lastUpdateHeader: frManifest.lastUpdateHeader,
          browseUrl: frManifest.browseUrl,
          checkUpdatesUrl: frManifest.checkUpdatesUrl,
          sha256: frManifest.sha256,
          verifiedAt: frManifest.verifiedAt,
        },
      },
    },
    surahs,
    juzs,
    initialSurahAyahs: {
      arabic: arabicTuples.slice(0, surah1Count),
      english_rwwad: enTuples.slice(0, surah1Count),
      french_rashid: frTuples.slice(0, surah1Count),
    },
  };

  const writeJson = (filename, data) => {
    const serialized = JSON.stringify(data);
    const outPath = resolve(outDir, filename);
    writeFileSync(outPath, serialized);
    return {
      filename,
      bytes: Buffer.byteLength(serialized, 'utf8'),
      sha256: createHash('sha256').update(serialized).digest('hex'),
    };
  };

  const outputs = [
    writeJson('bootstrap.json', bootstrapPayload),
    writeJson('uthmani-v1.1.json', uthmaniPayload),
    writeJson('translation-english_rwwad.json', enPayload),
    writeJson('translation-french_rashid.json', frPayload),
  ];

  // Also emit compact TypeScript-importable bootstrap copy under data/quran/generated/bootstrap.json
  // so synchronous client/server initial render has zero loading flash on Surah 1 + 114 Surah list.
  const genDir = resolve('data/quran/generated');
  mkdirSync(genDir, { recursive: true });
  writeFileSync(resolve(genDir, 'bootstrap.json'), JSON.stringify(bootstrapPayload));

  return outputs;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const outputs = packageVerifiedQuranData();
    for (const item of outputs) {
      console.log(`Packaged ${item.filename}: ${item.bytes} bytes (SHA-256 ${item.sha256})`);
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
