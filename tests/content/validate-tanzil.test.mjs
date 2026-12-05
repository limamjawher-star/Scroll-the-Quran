import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { AYAH_COUNTS, validateNumberedText, inspectSource } from '../../scripts/content/validate-tanzil.mjs';

// Non-scriptural synthetic test tokens only. Never ship these as Quran data.
const header = '# Tanzil Quran Text (Uthmani, Version 1.1)\n# Copyright synthetic fixture only\n# Creative Commons Attribution synthetic fixture only\n';
const fixture = Buffer.from(header + AYAH_COUNTS.flatMap((count, index) =>
  Array.from({ length: count }, (_, ayah) => (index+1)+'|'+(ayah+1)+'|اختبار')
).join('\n'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

test('canonical count table has 114 surahs and 6236 records', () => {
  assert.equal(AYAH_COUNTS.length, 114);
  assert.equal(AYAH_COUNTS.reduce((a,b)=>a+b,0), 6236);
});
test('preserves text including diacritics and whitespace', () => {
  assert.equal(validateNumberedText('1|1|اِختبار  ', [1]).records[0].arabicText, 'اِختبار  ');
});
test('rejects duplicate, missing, unordered, excess and malformed records', () => {
  for (const input of ['1|1|اختبار\n1|1|اختبار','1|1|اختبار','1|2|اختبار\n1|1|اختبار','1|1|اختبار\n1|2|اختبار\n1|3|اختبار','1|1|abc']) {
    assert.throws(()=>validateNumberedText(input,[2]));
  }
});
test('full synthetic fixture validates structure and checksum, not authenticity', () => {
  const result=inspectSource(fixture,hash(fixture));
  assert.equal(result.ayahCount,6236);
  assert.equal(result.firstReference,'1:1');
  assert.equal(result.lastReference,'114:6');
  assert.match(result.integrityScope,/not independent authentication/);
});
test('rejects tampering and missing checksum', () => {
  assert.throws(()=>inspectSource(fixture,'0'.repeat(64)),/checksum mismatch/);
  assert.throws(()=>inspectSource(fixture,''),/SHA-256/);
});
test('rejects absent edition and copyright notice', () => {
  const bare=Buffer.from(fixture.toString().slice(header.length));
  assert.throws(()=>inspectSource(bare,hash(bare)),/notice missing/);
});
