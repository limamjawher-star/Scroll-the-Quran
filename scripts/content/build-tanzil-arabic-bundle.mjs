import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { TextDecoder } from 'node:util';
import { createHash } from 'node:crypto';
import { SOURCES } from './check-phase2-snapshot.mjs';
import { inspectSource, validateNumberedText, AYAH_COUNTS } from './validate-tanzil.mjs';
import { verifyBytes } from './acquire-tanzil.mjs';
import { parseMetadata } from './validate-tanzil-metadata.mjs';

export function buildArabicBundle(textBytes, metadataBytes) {
  verifyBytes(textBytes, SOURCES[0]);
  verifyBytes(metadataBytes, SOURCES[1]);
  const source = inspectSource(textBytes, SOURCES[0].sha256);
  const decode = bytes => new TextDecoder('utf-8', {fatal:true}).decode(bytes);
  const { records } = validateNumberedText(decode(textBytes), AYAH_COUNTS);
  const metadata = parseMetadata(decode(metadataBytes));
  let juzIndex = 0, pageIndex = 0, quarterIndex = 0;
  const ayahs = records.map((record, ordinal) => {
    while (metadata.juz[juzIndex+1]?.ordinal <= ordinal) juzIndex++;
    while (metadata.pages[pageIndex+1]?.ordinal <= ordinal) pageIndex++;
    while (metadata.hizbQuarters[quarterIndex+1]?.ordinal <= ordinal) quarterIndex++;
    const [surahNumber, ayahNumber] = record.id.split(':').map(Number);
    return {
      id: record.id, ordinal, surahNumber, ayahNumber,
      arabicText: record.arabicText,
      juzNumber: metadata.juz[juzIndex].index,
      pageNumber: metadata.pages[pageIndex].index,
      hizbQuarter: metadata.hizbQuarters[quarterIndex].index,
    };
  });
  const surahs = metadata.surahs.map(s => ({
    ...s, juzStart: ayahs[s.start].juzNumber, pageStart: ayahs[s.start].pageNumber,
  }));
  if (ayahs.length !== 6236 || surahs.length !== 114 || ayahs[0].id !== '1:1' || ayahs.at(-1).id !== '114:6') throw new Error('Canonical coverage failure');
  if (ayahs.some((a,i)=>a.arabicText!==records[i].arabicText || a.id!==records[i].id)) throw new Error('Source text changed during packaging');
  for (const [field, boundaries] of [['juzNumber',metadata.juz],['pageNumber',metadata.pages],['hizbQuarter',metadata.hizbQuarters]]) {
    for (const b of boundaries) if (ayahs[b.ordinal][field]!==b.index || ayahs[b.ordinal].id!==b.surahNumber+':'+b.ayahNumber) throw new Error('Partition mapping mismatch: '+field);
  }
  return {
    schemaVersion: 1,
    source,
    metadataSource: { source: metadata.source, edition:metadata.edition, copyright:metadata.copyright, license:metadata.license, sha256:SOURCES[1].sha256 },
    surahs, ayahs, juz:metadata.juz, pages:metadata.pages, sajdas:metadata.sajdas,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const root=resolve(process.argv[2]||'.');
    const data=buildArabicBundle(...SOURCES.map(s=>readFileSync(resolve(root,s.path))));
    // Staging bundle deliberately does not replace the unsynchronized AI Studio format or live adapter.
    const output=resolve(root,'data/quran/generated/tanzil-arabic-v1.1.json');
    mkdirSync(dirname(output),{recursive:true});
    const serialized=JSON.stringify(data)+'\n';
    writeFileSync(output,serialized);
    console.log(JSON.stringify({ayahs:data.ayahs.length,surahs:data.surahs.length,bundleSha256:createHash('sha256').update(serialized).digest('hex'),bytes:Buffer.byteLength(serialized)},null,2));
  } catch(error) {
    console.error(error.message);
    process.exitCode=1;
  }
}
