import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DEFAULT_NEXT_DIST_DIR,
  ISOLATED_NEXT_DIST_DIR,
  resolveNextDistDir,
} from '../../lib/build/next-dist-dir.mjs';
import {
  getStartupMetrics,
  recordAdapterTiming,
  recordBootstrapStart,
  recordControlsInteractive,
  recordFirstAyahVisible,
  recordPackTiming,
  recordSnapshotHydration,
  resetStartupMetrics,
} from '../../lib/quran/startup-metrics';

test('resolveNextDistDir defaults to .next and validates isolated directory names', () => {
  assert.equal(resolveNextDistDir(undefined), DEFAULT_NEXT_DIST_DIR);
  assert.equal(resolveNextDistDir(''), DEFAULT_NEXT_DIST_DIR);
  assert.equal(resolveNextDistDir('   '), DEFAULT_NEXT_DIST_DIR);
  assert.equal(resolveNextDistDir('.next'), '.next');
  assert.equal(resolveNextDistDir(ISOLATED_NEXT_DIST_DIR), '.next-verify');
  assert.equal(resolveNextDistDir('.next-prod-1'), '.next-prod-1');

  for (const invalid of ['../.next', '.next/sub', '/tmp/next', 'dist', '.next_prod', '.next verify']) {
    assert.throws(() => resolveNextDistDir(invalid), /Invalid AYATI_NEXT_DIST_DIR/);
  }
});

test('offline manifest generator resolves distDir rather than hardcoding .next', () => {
  const script = readFileSync('scripts/build-offline-manifest.mjs', 'utf8');
  assert.match(script, /resolveNextDistDir/);
  assert.doesNotMatch(script, /join\(root,\s*['"]\.next['"]/);
});

test('startup metrics store records stage timings without changing existing behavior', () => {
  resetStartupMetrics();
  recordBootstrapStart();
  recordPackTiming({
    key: 'arabic',
    bytes: 2216635,
    fetchMs: 120.456,
    hashMs: 14.321,
    parseMs: 42.119,
    totalMs: 176.896,
  });
  recordAdapterTiming(8.42, 190.12);
  recordSnapshotHydration(6.789);
  recordFirstAyahVisible();
  recordControlsInteractive();

  const snapshot = getStartupMetrics();
  assert.equal(snapshot.packs.arabic?.bytes, 2216635);
  assert.equal(snapshot.packs.arabic?.fetchMs, 120.46);
  assert.equal(snapshot.adapterInitMs, 8.42);
  assert.equal(snapshot.totalPackLoadMs, 190.12);
  assert.equal(snapshot.snapshotHydrationMs, 6.79);
  assert.equal(typeof snapshot.firstAyahVisibleMs, 'number');
  assert.equal(typeof snapshot.controlsInteractiveMs, 'number');
});
