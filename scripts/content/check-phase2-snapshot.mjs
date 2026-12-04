import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Pins reported by Phase 2A. These are not independently authenticated publisher hashes.
export const SOURCES = Object.freeze([
  { path: 'data/quran/sources/tanzil/quran-uthmani.txt', sha256: '6933e133dd56db778c801bf738848454e43648105a151e8d84d86a7cae39ec5f', bytes: 1396087, manifest: 'data/quran/manifests/tanzil-uthmani-v1.1.manifest.json' },
  { path: 'data/quran/sources/tanzil/quran-data.xml', sha256: '8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a', bytes: 77234, manifest: 'data/quran/manifests/tanzil-metadata-v1.0.manifest.json' },
]);
export const REQUIRED_JSON = Object.freeze([
  'data/quran/generated/bootstrap.json',
  'public/data/quran/uthmani-v1.1.json',
  'public/data/quran/translation-english_rwwad.json',
  'public/data/quran/translation-french_rashid.json',
]);
export const REQUIRED_CODE = Object.freeze(['lib/quran/verified-provider.ts', 'lib/quran/index.ts', 'package.json', 'bun.lock']);

function containsDigest(value, digest) {
  if (typeof value === 'string') return value.toLowerCase() === digest;
  if (value && typeof value === 'object') return Object.values(value).some(item => containsDigest(item, digest));
  return false;
}

export function checkSnapshot(root, { sources = SOURCES, json = REQUIRED_JSON, code = REQUIRED_CODE } = {}) {
  const checks = [];
  function check(path, verify) {
    try {
      const bytes = readFileSync(resolve(root, path));
      verify(bytes);
      checks.push({ path, status: 'PASS' });
    } catch (error) {
      checks.push({ path, status: 'FAIL', reason: error.code === 'ENOENT' ? 'Missing file' : error.message });
    }
  }
  for (const source of sources) {
    check(source.path, bytes => {
      if (bytes.length !== source.bytes) throw new Error('Byte length mismatch');
      if (createHash('sha256').update(bytes).digest('hex') !== source.sha256) throw new Error('SHA-256 mismatch');
    });
    check(source.manifest, bytes => {
      if (!containsDigest(JSON.parse(bytes.toString('utf8')), source.sha256)) throw new Error('Reported digest not found in manifest');
    });
  }
  for (const path of json) check(path, bytes => {
    const value = JSON.parse(bytes.toString('utf8'));
    if (!value || typeof value !== 'object' || Object.keys(value).length === 0) throw new Error('Empty JSON bundle');
  });
  for (const path of code) check(path, bytes => {
    if (!bytes.toString('utf8').trim()) throw new Error('Empty file');
  });
  return { ok: checks.every(check => check.status === 'PASS'), checks, scope: 'Snapshot presence and reported source hash checks only; not translation, bundle mapping, runtime or religious certification.' };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = checkSnapshot(resolve(process.argv[2] || '.'));
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}
