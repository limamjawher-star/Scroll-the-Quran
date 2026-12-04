import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { checkSnapshot } from '../../scripts/content/check-phase2-snapshot.mjs';

// Synthetic, non-scriptural data only.
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'ayati-snapshot-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = Buffer.from('test data');
  const sha256 = createHash('sha256').update(source).digest('hex');
  const options = { sources: [{ path: 'source.txt', bytes: source.length, sha256, manifest: 'manifest.json' }], json: ['bundle.json'], code: ['adapter.ts'] };
  writeFileSync(join(root, 'source.txt'), source);
  writeFileSync(join(root, 'manifest.json'), JSON.stringify({ sha256 }));
  writeFileSync(join(root, 'bundle.json'), '{"test":true}');
  writeFileSync(join(root, 'adapter.ts'), '// fixture');
  return { root, options };
}
test('accepts intact snapshot and reports scope', t => {
  const { root, options } = fixture(t);
  const result = checkSnapshot(root, options);
  assert.equal(result.ok, true);
  assert.equal(result.checks.length, 4);
  assert.match(result.scope, /not translation/);
});
test('rejects same-length modified source', t => {
  const { root, options } = fixture(t);
  writeFileSync(join(root, 'source.txt'), 'fake data');
  assert.equal(checkSnapshot(root, options).checks[0].reason, 'SHA-256 mismatch');
});
test('rejects a missing generated artifact', t => {
  const { root, options } = fixture(t);
  rmSync(join(root, 'bundle.json'));
  assert.equal(checkSnapshot(root, options).ok, false);
});
test('rejects missing manifest digest and empty bundle', t => {
  const { root, options } = fixture(t);
  writeFileSync(join(root, 'manifest.json'), '{}');
  writeFileSync(join(root, 'bundle.json'), '[]');
  const result = checkSnapshot(root, options);
  assert.equal(result.ok, false);
  assert.equal(result.checks.filter(c => c.status === 'FAIL').length, 2);
});
