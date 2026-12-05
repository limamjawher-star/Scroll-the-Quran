import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash,webcrypto} from 'node:crypto';
import manifest from '../../lib/quran/reader-chapter-manifest.json';
import {ChapterLoadError,loadReaderChapter,loadCanonicalMetadata,verifyReaderResource,validateChapterPayload} from '../../lib/quran/load-reader-chapter';
import {referenceOrdinal,ordinalReference,partitionAt} from '../../lib/quran/chapter-metadata';
const subtle=webcrypto.subtle as unknown as SubtleCrypto;
const fetchImpl=async(input:RequestInfo|URL)=>new Response(readFileSync('public'+String(input)));
const options={subtle,fetchImpl};
const isCode=(code:string)=>(e:unknown)=>e instanceof ChapterLoadError&&e.code===code;
test('verified chapter and metadata loader preserves canonical references and handles compressed content length',async()=>{
 const ar=await loadReaderChapter('ar',1,options);
 const en=await loadReaderChapter('en',1,options);
 const fr=await loadReaderChapter('fr',114,options);
 assert.equal(ar.records.length,7);assert.equal(en.records[0].id,'1:1');assert.equal(fr.records.at(-1)?.id,'114:6');
 const metadata=await loadCanonicalMetadata(options);
 for(let i=0;i<6236;i++){const id=ordinalReference(metadata,i);assert.ok(id);assert.equal(referenceOrdinal(metadata,id),i);}
 assert.equal(referenceOrdinal(metadata,'2:287'),undefined);
 assert.equal(partitionAt(metadata.partitions.juz,6235),30);
 await loadReaderChapter('ar',1,{subtle,fetchImpl:async()=>new Response(readFileSync('public'+manifest.chapters.ar[0].path),{headers:{'content-encoding':'gzip','content-length':'123'}})});
});
test('invalid requests, unavailable crypto and cancelled requests reject before network',async()=>{
 const never=async()=>{throw Error('network must not run')};
 for(const n of [0,115,1.5])await assert.rejects(loadReaderChapter('en',n,{subtle,fetchImpl:never}),isCode('reference'));
 await assert.rejects(loadReaderChapter('xx' as 'en',1,{subtle,fetchImpl:never}),isCode('reference'));
 await assert.rejects(loadReaderChapter('ar',1,{subtle:null,fetchImpl:never}),isCode('crypto'));
 const controller=new AbortController();controller.abort();
 await assert.rejects(loadReaderChapter('ar',1,{...options,signal:controller.signal}),isCode('cancelled'));
});
test('wrong lengths, corrupted bytes, HTTP errors and redirects fail closed',async()=>{
 const entry=manifest.chapters.en[0];
 const original=readFileSync('public'+entry.path);
 const corrupted=Buffer.from(original);corrupted[0]^=1;
 for(const bytes of [original.subarray(0,-1),Buffer.concat([original,Buffer.from('x')]),corrupted]){
  await assert.rejects(loadReaderChapter('en',1,{subtle,fetchImpl:async()=>new Response(bytes)}),isCode('integrity'));
 }
 await assert.rejects(loadReaderChapter('en',1,{subtle,fetchImpl:async()=>new Response(null,{status:404})}),isCode('http'));
 await assert.rejects(loadReaderChapter('en',1,{subtle,fetchImpl:async()=>{const r=new Response(original);Object.defineProperty(r,'redirected',{value:true});return r;}}),isCode('integrity'));
});
test('invalid encoding or JSON rejected even with matching synthetic hash; wrong identity rejected',async()=>{
 for(const bytes of [Buffer.from([0xff]),Buffer.from('{')]){
  const sha256=createHash('sha256').update(bytes).digest('hex');
  await assert.rejects(verifyReaderResource({path:'/data/reader/metadata-'+sha256+'.json',sha256,bytes:bytes.length},'metadata',{subtle,fetchImpl:async()=>new Response(bytes)}),isCode('integrity'));
 }
 const entry=manifest.chapters.en[0];
 const data=JSON.parse(readFileSync('public'+entry.path,'utf8'));data.surah=2;
 assert.throws(()=>validateChapterPayload(data,entry,'en'),isCode('integrity'));
});
