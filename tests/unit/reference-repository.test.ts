import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {loadCanonicalMetadata,loadReaderChapter,type ChapterLoaderOptions} from '../../lib/quran/load-reader-chapter';
import {metadataReferenceCatalog} from '../../lib/quran/reference-catalog';
import {createAsyncContentRepository,MAX_READER_CHAPTER_CACHE} from '../../lib/quran/async-content-repository';
import {VerifiedQuranContentAdapter} from '../../lib/quran/verified-provider';
import {PLAN_IDS,planSessions,applyLibraryAction} from '../../lib/domain/library';
import {parseRestoreFile} from '../../lib/domain/restore';
import {createDefaultSnapshot} from '../../lib/storage/indexeddb';
const options:ChapterLoaderOptions={subtle:webcrypto.subtle as unknown as SubtleCrypto,fetchImpl:async(input:RequestInfo|URL)=>new Response(readFileSync('public'+String(input)))};

test('metadata catalog matches every reference and plan session without materializing verse text',async()=>{
 const adapter=new VerifiedQuranContentAdapter();
 const catalog=metadataReferenceCatalog(await loadCanonicalMetadata(options));
 assert.equal(catalog.listReferences().length,6236);
 assert.deepEqual(catalog.listReferences(),adapter.listReferences());
 for(const id of PLAN_IDS)assert.deepEqual(planSessions(catalog,id),planSessions(adapter,id));
 assert.equal(adapter.getMaterializedRecordCount(),0);
 assert.equal(catalog.getReference('2:287'),undefined);
 assert.equal(catalog.getReference('01:1'),undefined);
 const full=adapter.getAllAyahs().map(({id,surahNumber,ayahNumber,juzNumber,pageNumber})=>({id,surahNumber,ayahNumber,juzNumber,pageNumber}));
 assert.deepEqual(catalog.listReferences(),full);
});
test('library and backup validation work on canonical references alone and reject invalid references',async()=>{
 const adapter=new VerifiedQuranContentAdapter();
 const catalog=metadataReferenceCatalog(await loadCanonicalMetadata(options));
 const snapshot=createDefaultSnapshot('2026-01-01T00:00:00.000Z');
 const action={type:'add-review',ayahId:'2:255'} as const;
 const date=new Date('2026-01-01T12:00:00.000Z');
 const next=applyLibraryAction(snapshot,catalog,action,date);
 assert.deepEqual(next,applyLibraryAction(snapshot,adapter,action,date));
 assert.equal(applyLibraryAction(snapshot,catalog,{type:'add-review',ayahId:'2:287'},date),snapshot);
 assert.deepEqual(parseRestoreFile(JSON.stringify(next),catalog),parseRestoreFile(JSON.stringify(next),adapter));
 assert.equal(adapter.getMaterializedRecordCount(),0);
 const invalid={...next,progress:{...next.progress,lastAyahId:'2:287',lastSurahNumber:2,lastAyahNumber:287}};
 assert.throws(()=>parseRestoreFile(JSON.stringify(invalid),catalog));
});
test('repository loads verified chapters on demand with bounded cache and explicit complete adapter',async()=>{
 let requests=0,completeLoads=0;
 const repository=createAsyncContentRepository({
  chapter:async(language,surah,opts)=>{requests++;return loadReaderChapter(language,surah,{...options,...opts});},
  metadata:opts=>loadCanonicalMetadata({...options,...opts}),
  complete:async()=>{completeLoads++;return new VerifiedQuranContentAdapter();}
 });
 const a=await repository.getVerse('en','1:1');
 assert.equal(a?.id,'1:1');assert.equal(requests,1);
 await repository.getVerse('en','1:7');
 assert.equal(requests,1);
 assert.equal(await repository.getVerse('en','1:8'),undefined);
 assert.equal(requests,1);assert.equal(completeLoads,0);
 for(let n=2;n<=MAX_READER_CHAPTER_CACHE+1;n++)await repository.getChapter('en',n);
 assert.equal(repository.getCachedChapterCount(),MAX_READER_CHAPTER_CACHE);
 await repository.getChapter('en',1);
 assert.equal(requests,MAX_READER_CHAPTER_CACHE+2);
 const controller=new AbortController();controller.abort();
 await assert.rejects(repository.getChapter('en',1,{signal:controller.signal}));
 assert.equal(completeLoads,0);
 const signal=new AbortController().signal;
 const complete=await repository.getCompleteAdapter(signal);
 assert.equal(complete.getAllAyahs().length,6236);
 assert.equal(await repository.getCompleteAdapter(signal),complete);
 assert.equal(completeLoads,1);
});
test('repository never caches failed or cancelled chapter results',async()=>{
 let calls=0;
 const controller=new AbortController();
 const repository=createAsyncContentRepository({chapter:async(language,surah)=>{
  calls++;
  if(calls===1)throw Error('Synthetic failure');
  const result=await loadReaderChapter(language,surah,options);
  if(calls===2)controller.abort();
  return result;
 }});
 await assert.rejects(repository.getChapter('ar',1));
 assert.equal(repository.getCachedChapterCount(),0);
 await assert.rejects(repository.getChapter('ar',1,{signal:controller.signal}));
 assert.equal(repository.getCachedChapterCount(),0);
 assert.equal((await repository.getChapter('ar',1)).records.length,7);
 assert.equal(repository.getCachedChapterCount(),1);
});
