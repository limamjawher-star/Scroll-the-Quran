import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {createAsyncContentRepository} from '../../lib/quran/async-content-repository';
import {loadCanonicalMetadata,loadReaderChapter,type ChapterLoaderOptions} from '../../lib/quran/load-reader-chapter';
import {loadChapterReaderContent,isChapterContent} from '../../lib/quran/chapter-reader-content';
import {VerifiedQuranContentAdapter} from '../../lib/quran/verified-provider';

const calls:string[]=[];
const options:ChapterLoaderOptions={subtle:webcrypto.subtle as unknown as SubtleCrypto,fetchImpl:async(input:RequestInfo|URL)=>{calls.push(String(input));return new Response(readFileSync('public'+String(input)));}};
const repository=()=>createAsyncContentRepository({
 chapter:(language,surah,opts)=>loadReaderChapter(language,surah,{...options,...opts}),
 metadata:opts=>loadCanonicalMetadata({...options,...opts}),
 complete:async()=>{throw Error('Whole corpus should not be requested');}
});
test('chapter scoped records are exactly equal to the complete adapter, including both translations and footnotes',async()=>{
 const repo=repository(),full=new VerifiedQuranContentAdapter(),signal=new AbortController().signal;
 await repo.getMetadata({signal});
 for(const n of [1,2,114]){
  const content=await loadChapterReaderContent(repo,n,signal);
  assert.ok(isChapterContent(content));
  assert.deepEqual(content.getAyahsBySurah(n),full.getAyahsBySurah(n));
  assert.deepEqual(content.listSurahs(),full.listSurahs());
  assert.equal(content.listReferences().length,6236);
  assert.equal(content.getAyahById(n===1?'2:1':'1:1'),undefined);
  assert.ok(content.getReference(n===1?'2:1':'1:1'));
  assert.equal('getAllAyahs' in content,false);
  assert.equal('searchAyahs' in content,false);
 }
});
test('chapter scope uses verified cache and does not request monolithic resources',async()=>{
 const repo=repository(),signal=new AbortController().signal;
 await repo.getMetadata({signal});calls.length=0;
 await loadChapterReaderContent(repo,112,signal);
 assert.equal(calls.length,3);
 assert.ok(calls.every(p=>p.includes('/chapters/')));
 await loadChapterReaderContent(repo,112,signal);
 assert.equal(calls.length,3);
 const cancelled=new AbortController();cancelled.abort();
 await assert.rejects(loadChapterReaderContent(repo,112,cancelled.signal));
});
