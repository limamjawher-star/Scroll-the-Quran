import test from 'node:test';
import assert from 'node:assert/strict';
import { recitationUrl, nextRecitationOrdinal } from '../../lib/quran/recitation';
import data from '../../data/quran/generated/tanzil-arabic-v1.1.json';

test('recitation uses global 1-based canonical numbering for all 6236 verses',()=>{
  const urls=data.ayahs.map((a,i)=>{assert.equal(a.ordinal,i);return recitationUrl('ar.alafasy',a.ordinal);});
  assert.equal(new Set(urls).size,6236);
  assert.match(urls[0],/\/1\.mp3$/);
  assert.match(urls.at(-1)!,/\/6236\.mp3$/);
  assert.match(urls[7],/\/8\.mp3$/);
  assert.match(recitationUrl('ar.husary',261),/\/ar.husary\/262\.mp3$/);
  for(const invalid of [-1,6236,1.5,NaN])assert.throws(()=>recitationUrl('ar.alafasy',invalid));
});
test('repeat, sequential and end-of-Quran boundaries are explicit',()=>{
  assert.equal(nextRecitationOrdinal(6,'continuous'),7);
  assert.equal(nextRecitationOrdinal(6235,'continuous'),null);
  assert.equal(nextRecitationOrdinal(6235,'repeat'),6235);
  assert.equal(nextRecitationOrdinal(10,'single'),null);
  assert.equal(nextRecitationOrdinal(-1,'repeat'),null);
});
