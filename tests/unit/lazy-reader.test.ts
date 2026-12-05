import test from 'node:test';
import assert from 'node:assert/strict';
import {VerifiedQuranContentAdapter} from '../../lib/quran/verified-provider';

test('reader constructs only requested records and reuses canonical identities',()=>{
 const adapter=new VerifiedQuranContentAdapter();
 assert.equal(adapter.getMaterializedRecordCount(),0);
 const first=adapter.getAyahsBySurah(1);
 assert.equal(first.length,7);
 assert.equal(adapter.getMaterializedRecordCount(),7);
 assert.equal(adapter.getAyahsBySurah(1),first);
 assert.equal(adapter.getAyahById('1:1'),first[0]);
 assert.equal(adapter.getAyahById('114:6')?.id,'114:6');
 assert.equal(adapter.getMaterializedRecordCount(),8);
 assert.equal(adapter.getAyahById('114:7'),undefined);
 assert.equal(adapter.getMaterializedRecordCount(),8);
 const full=adapter.getAllAyahs();
 assert.equal(full.length,6236);
 assert.equal(adapter.getMaterializedRecordCount(),6236);
 assert.equal(full[0],first[0]);
 assert.equal(adapter.getAllAyahs(),full);
});
test('juz search does not construct the entire corpus',()=>{
 const adapter=new VerifiedQuranContentAdapter();
 const results=adapter.searchAyahs('juz 30');
 assert.ok(results.length>0&&results.length<6236);
 assert.equal(results[0].id,'78:1');
 assert.equal(adapter.getMaterializedRecordCount(),results.length);
 assert.ok(results.every(a=>a.juzNumber===30));
});
