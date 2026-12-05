import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const manifest=JSON.parse(readFileSync('lib/quran/reader-pack-manifest.json','utf8'));
const files={arabic:'tanzil-arabic-v1.1.json',english:'english_rwwad.json',french:'french_rashid.json'};
test('reader packs preserve every source byte, verse and footnote',()=>{
 assert.equal(manifest.schemaVersion,1);
 assert.deepEqual(Object.keys(manifest.packs).sort(),Object.keys(files).sort());
 for(const [key,name] of Object.entries(files)){
  const original=readFileSync(join('data/quran/generated',name));
  const entry=manifest.packs[key];
  const sha=createHash('sha256').update(original).digest('hex');
  assert.equal(entry.sha256,sha);
  assert.equal(entry.path,'/data/reader/'+key+'-'+sha+'.json');
  assert.equal(entry.bytes,original.length);
  const packaged=readFileSync(join('public',entry.path.slice(1)));
  assert.deepEqual(packaged,original);
  const data=JSON.parse(packaged.toString('utf8'));
  assert.equal((data.ayahs??data.records).length,6236);
  assert.deepEqual(manifest.sources[key],data.source);
 }
});
