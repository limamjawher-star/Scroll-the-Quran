import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import ar from '../../data/quran/generated/tanzil-arabic-v1.1.json';
import en from '../../data/quran/generated/english_rwwad.json';
import fr from '../../data/quran/generated/french_rashid.json';
import manifest from '../../lib/quran/reader-chapter-manifest.json';
import {deriveChapterResources,completeChapterBytes} from '../../lib/quran/offline-chapter-install';
import {withChapterCacheMutation,isQuotaError} from '../../lib/quran/offline-cache-lifecycle';

test('offline complete preparation reproduces every independently pinned byte',()=>{
 const derived=deriveChapterResources({arabic:ar,english:en,french:fr});
 let bytes=0;
 const verify=(entry:{path:string;sha256:string;bytes:number},data:Uint8Array)=>{
  assert.equal(data.byteLength,entry.bytes);
  assert.equal(createHash('sha256').update(data).digest('hex'),entry.sha256);
  assert.deepEqual(Buffer.from(data),readFileSync('public'+entry.path));
  bytes+=data.byteLength;
 };
 verify(manifest.metadata,derived.metadata);
 for(let n=1;n<=114;n++)for(const l of ['ar','en','fr'] as const)verify(manifest.chapters[l][n-1],derived.chapter(l,n));
 assert.equal(bytes,completeChapterBytes);
});
test('cache mutations serialize, reject cancelled queued work and recover after failure',async()=>{
 const order:string[]=[];
 let release!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve;});
 const first=withChapterCacheMutation(async()=>{order.push('first');await gate;order.push('finished');});
 const controller=new AbortController();
 const second=withChapterCacheMutation(async()=>{order.push('cancelled task ran');},controller.signal);
 const rejected=assert.rejects(second,{name:'AbortError'});
 const third=withChapterCacheMutation(async()=>{order.push('third');throw new DOMException('Full','QuotaExceededError');});
 const quota=assert.rejects(third,error=>isQuotaError(error));
 const fourth=withChapterCacheMutation(async()=>{order.push('fourth');});
 controller.abort();release();
 await first;await rejected;await quota;await fourth;
 assert.deepEqual(order,['first','finished','third','fourth']);
 assert.equal(isQuotaError(new Error('Full')),false);
});
