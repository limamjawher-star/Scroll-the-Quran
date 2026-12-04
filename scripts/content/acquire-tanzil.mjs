// Acquire the exact official artifacts reported by Phase 2A; never accept a changed hash automatically.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { SOURCES } from './check-phase2-snapshot.mjs';
import { inspectSource } from './validate-tanzil.mjs';

export const URLS = Object.freeze([
  'https://tanzil.net/pub/download/index.php?marks=true&sajdah=true&tatweel=true&quranType=uthmani&outType=txt-2&agree=true',
  'https://tanzil.net/res/text/metadata/quran-data.xml',
]);

export function verifyBytes(bytes, source) {
  if (bytes.length !== source.bytes) throw new Error('Byte count mismatch: ' + source.path);
  if (createHash('sha256').update(bytes).digest('hex') !== source.sha256) throw new Error('SHA-256 mismatch: ' + source.path);
}

export async function acquireBytes(url, source, fetcher = fetch) {
  const response = await fetcher(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
  if (!response.ok || !response.body) throw new Error('Download failed: HTTP ' + response.status);
  const chunks = [];
  let length = 0;
  for await (const chunk of response.body) {
    length += chunk.byteLength;
    if (length > source.bytes) throw new Error('Download exceeds pinned size: ' + source.path);
    chunks.push(Buffer.from(chunk));
  }
  const bytes = Buffer.concat(chunks);
  verifyBytes(bytes, source);
  return bytes;
}

export async function acquireSources(root) {
  const files = [];
  for (const [index, source] of SOURCES.entries()) {
    const path = resolve(root, source.path);
    const bytes = existsSync(path) ? readFileSync(path) : await acquireBytes(URLS[index], source);
    verifyBytes(bytes, source);
    const manifest = index === 0 ? inspectSource(bytes, source.sha256) : {
      schemaVersion: 1, source: URLS[index], edition: 'Tanzil Quran Metadata XML v1.0',
      sha256: source.sha256, byteLength: bytes.length,
      integrityScope: 'Matches reported Phase 2A source digest; semantic metadata validation pending',
    };
    files.push({ path, bytes, manifestPath: resolve(root, source.manifest), manifest });
  }
  // Complete every download and validation before writing; do not replace existing files.
  for (const entry of files) {
    if (existsSync(entry.manifestPath)) {
      const old = JSON.parse(readFileSync(entry.manifestPath, 'utf8'));
      if (old.sha256 !== entry.manifest.sha256) throw new Error('Existing manifest digest differs: ' + entry.manifestPath);
    }
  }
  for (const entry of files) {
    mkdirSync(dirname(entry.path), { recursive: true });
    mkdirSync(dirname(entry.manifestPath), { recursive: true });
    if (!existsSync(entry.path)) writeFileSync(entry.path, entry.bytes, { flag: 'wx' });
    if (!existsSync(entry.manifestPath)) writeFileSync(entry.manifestPath, JSON.stringify(entry.manifest, null, 2) + '\n', { flag: 'wx' });
  }
  return files.map(entry => ({ path: entry.path, sha256: entry.manifest.sha256 }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    console.log(JSON.stringify(await acquireSources(resolve(process.argv[2] || '.')), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
