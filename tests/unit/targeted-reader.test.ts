import test from 'node:test';
import assert from 'node:assert/strict';
import {VerifiedQuranContentAdapter} from '../../lib/quran/verified-provider';
import {readingSuggestions,discoverAyahs} from '../../lib/domain/discovery';
import {createDefaultSnapshot} from '../../lib/storage/indexeddb';

test('text search materializes matching records only and preserves results',()=>{
 const a=new VerifiedQuranContentAdapter();
 const name=a.getSurah(2)!.transliteration;
 const results=a.searchAyahs(name);
 assert.ok(results.length>0&&results.length<6236);
 assert.equal(a.getMaterializedRecordCount(),results.length);
 assert.equal(results.filter(v=>v.surahNumber===2).length,286);
 assert.equal(a.getAyahById(results[0].id),results[0]);
});
test('canonical discovery and daily suggestion do not instantiate the corpus',()=>{
 const a=new VerifiedQuranContentAdapter();
 assert.deepEqual(discoverAyahs(a,'2:255').map(v=>v.id),['2:255']);
 assert.equal(a.getMaterializedRecordCount(),1);
 const s=createDefaultSnapshot();
 s.progress.lastAyahId='1:7';
 const r=readingSuggestions(a,s,new Date(2026,11,5));
 assert.equal(r.sequence[0].id,'1:7');
 assert.equal(r.sequence[1]?.id,'2:1');
 assert.ok(a.getMaterializedRecordCount()<=25);
});
