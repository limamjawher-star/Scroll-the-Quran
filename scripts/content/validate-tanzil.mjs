// AYATI Phase 2A: validate an official, numbered Tanzil Uthmani v1.1 text file.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { TextDecoder } from 'node:util';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const AYAH_COUNTS = Object.freeze([7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]);
export function validateNumberedText(input, counts) {
  const records=[];
  let surah=1, ayah=1;
  const comments=[];
  for (const line of input.split(/\r?\n/)) {
    if (line.startsWith('#')) {comments.push(line);continue;}
    if (line === '') continue;
    const match=/^([1-9]\d*)\|([1-9]\d*)\|([^|\r\n]+)$/u.exec(line);
    if (!match) throw new Error('Malformed numbered text at record '+(records.length+1));
    if (surah>counts.length || Number(match[1])!==surah || Number(match[2])!==ayah) throw new Error('Unexpected canonical reference '+match[1]+':'+match[2]);
    const text=match[3];
    if (!/\p{Script=Arabic}/u.test(text) || /[\u0000-\u001f\u007f\ufffd]/u.test(text)) throw new Error('Invalid Arabic text at '+surah+':'+ayah);
    records.push({id:surah+':'+ayah,arabicText:text});
    if (ayah===counts[surah-1]) {surah++;ayah=1;} else ayah++;
  }
  if (surah!==counts.length+1 || ayah!==1) throw new Error('Incomplete Quran text');
  return {records,comments};
}

export function inspectSource(bytes, expectedSha256) {
  if (!/^[a-f0-9]{64}$/.test(expectedSha256)) throw new Error('Supply a pinned SHA-256 from the reviewed source artifact');
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  if (sha256 !== expectedSha256) throw new Error('Source checksum mismatch');
  const input = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes);
  const { records, comments } = validateNumberedText(input, AYAH_COUNTS);
  const notice = comments.join('\n');
  if (!/Tanzil/i.test(notice) || !/Copyright/i.test(notice) || !/Creative Commons Attribution/i.test(notice) || !/Uthmani/i.test(notice) || !/Version\s*1\.1\b/i.test(notice)) {
    throw new Error('Expected Tanzil Uthmani v1.1 copyright/edition notice missing; inspect official download');
  }
  return {
    schemaVersion: 1, source: 'https://tanzil.net/download/',
    edition: 'Tanzil Uthmani v1.1, numbered text',
    license: 'https://tanzil.net/docs/Text_License',
    sha256, byteLength: bytes.length, surahCount: AYAH_COUNTS.length,
    ayahCount: records.length, firstReference: records[0].id,
    lastReference: records.at(-1).id, copyrightNotice: notice,
    integrityScope: 'Local pinned hash and structural checks only; not independent authentication or scholarly review',
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [file, hash, output] = process.argv.slice(2);
    if (!file || !hash || !output || process.argv.length !== 5) throw new Error('Usage: node scripts/content/validate-tanzil.mjs <official-numbered-file> <reviewed-sha256> <new-manifest.json>');
    if (resolve(file) === resolve(output)) throw new Error('Output must differ from source');
    const manifest = inspectSource(readFileSync(file), hash);
    writeFileSync(output, JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
    console.log('Validated ' + manifest.ayahCount + ' numbered records; manifest written. Source bytes unchanged.');
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
