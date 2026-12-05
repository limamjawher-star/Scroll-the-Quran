import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {createAsyncContentRepository} from '../../lib/quran/async-content-repository';
import {loadCanonicalMetadata,loadReaderChapter,type ChapterLoaderOptions} from '../../lib/quran/load-reader-chapter';
import {loadChapterReaderContent} from '../../lib/quran/chapter-reader-content';
import {loadVerseSelection} from '../../lib/quran/load-verse-selection';
import {referenceDiscovery} from '../../lib/domain/reference-discovery';
import {discoverAyahs,readingSuggestions,referenceSuggestions} from '../../lib/domain/discovery';
import {VerifiedQuranContentAdapter} from '../../lib/quran/verified-provider';
import {createDefaultSnapshot} from '../../lib/storage/indexeddb';

const requests:string[]=[];
const options:ChapterLoaderOptions={subtle:webcrypto.subtle as unknown as SubtleCrypto,fetchImpl:async(input:RequestInfo|URL)=>{requests.push(String(input));return new Response(readFileSync('public'+String(input)));}};
const repo=()=>createAsyncContentRepository({chapter:(l,n,o)=>loadReaderChapter(l,n,{...options,...o}),metadata:o=>loadCanonicalMetadata({...options,...o}),complete:async()=>{throw Error('Unexpected full dataset');}});
test('metadata browsing matches complete reference search across languages',async()=>{
 const repository=repo(),signal=new AbortController().signal;
 const chapter=await loadChapterReaderContent(repository,1,signal);
 const full=new VerifiedQuranContentAdapter();
 for(const language of ['all','en','fr','ar'] as const){
  for(const query of ['', '2', '2:255','2:287','٢:٢٥٥','juz 30','جزء ١','115']){
   assert.deepEqual(referenceDiscovery(chapter,query,undefined,language),discoverAyahs(full,query,language).map(a=>a.id));
  }
 }
 assert.equal(referenceDiscovery(chapter,'mercy'),undefined);
 assert.equal(referenceDiscovery(chapter,'','mercy'),undefined);
});
test('bounded verse selection groups chapters, reuses reader records and rejects invalid references',async()=>{
 const repository=repo(),signal=new AbortController().signal;
 const chapter=await loadChapterReaderContent(repository,1,signal);
 const full=new VerifiedQuranContentAdapter();
 requests.length=0;
 const selected=await loadVerseSelection(chapter,repository,['1:1','2:255','2:282','114:6'],signal);
 assert.deepEqual([...selected.entries()].sort(),['1:1','2:255','2:282','114:6'].map(id=>[id,full.getAyahById(id)]).sort());
 assert.equal(requests.length,6);
 assert.ok(requests.every(p=>p.includes('/chapters/')));
 await assert.rejects(loadVerseSelection(chapter,repository,['2:287'],signal));
 await assert.rejects(loadVerseSelection(chapter,repository,Array(19).fill('1:1'),signal));
 const abort=new AbortController();abort.abort();
 await assert.rejects(loadVerseSelection(chapter,repository,['1:1'],abort.signal));
});
test('journey references agree with full reading suggestions at chapter and Quran boundaries',async()=>{
 const repository=repo(),signal=new AbortController().signal;
 const chapter=await loadChapterReaderContent(repository,1,signal);
 const full=new VerifiedQuranContentAdapter();
 const snapshot=createDefaultSnapshot('2026-01-01T00:00:00.000Z'),date=new Date('2026-01-01T12:00:00.000Z');
 for(const id of ['1:7','2:286','114:6']){
  snapshot.progress.lastAyahId=id;
  const a=referenceSuggestions(chapter,snapshot,date),b=readingSuggestions(full,snapshot,date);
  assert.equal(a.current.id,b.current.id);assert.equal(a.remaining,b.remaining);assert.equal(a.finished,b.finished);
  assert.deepEqual(a.sequence.map(x=>x.id),b.sequence.map(x=>x.id));
 }
});
