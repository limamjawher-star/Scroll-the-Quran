import manifest from './reader-chapter-manifest.json';
import {loadVerifiedReaderPacks} from './load-reader-packs';
import type {ReaderPacks} from './runtime-provider';
import {verifyReaderResource} from './load-reader-chapter';
import {CHAPTER_CACHE_NAME,chapterEntries,supportsChapterCache} from './chapter-cache-access';
import {withChapterCacheMutation} from './offline-cache-lifecycle';

type Language='ar'|'en'|'fr';
const languages=['ar','en','fr'] as const;
const check=(signal:AbortSignal)=>{if(signal.aborted)throw new DOMException('Cancelled','AbortError');};
export const completeChapterBytes=manifest.metadata.bytes+languages.reduce((sum,l)=>sum+manifest.chapters[l].reduce((n,e)=>n+e.bytes,0),0);
export const completeChapterCount=114;
const encode=(value:unknown)=>new TextEncoder().encode(JSON.stringify(value)+'\n');
/** Reproduce the deterministic packaging, not religious text. Every result
 * must match the independently pinned chapter digest before being stored. */
export function deriveChapterResources(packs:ReaderPacks){
 const {arabic:ar,english:en,french:fr}=packs;
 const datasets={ar,en,fr};
 const sources=Object.fromEntries(languages.map(l=>[l,{sourceId:manifest.sources[l].sourceId,canonicalSha256:manifest.sources[l].canonicalSha256,source:datasets[l].source}]));
 const partitions=(field:'juzNumber'|'pageNumber'|'hizbQuarter')=>ar.ayahs.flatMap((a,i)=>i===0||a[field]!==ar.ayahs[i-1][field]?[{ordinal:i,index:a[field]}]:[]);
 const metadata=encode({schemaVersion:1,surahs:ar.surahs,juz:ar.juz,pages:ar.pages,sajdas:ar.sajdas,metadataSource:ar.metadataSource,sources,partitions:{juz:partitions('juzNumber'),page:partitions('pageNumber'),hizb:partitions('hizbQuarter')},coverage:6236});
 function chapter(l:Language,surah:number){
  const e=manifest.chapters[l][surah-1];
  const records=(l==='ar'?ar.ayahs:datasets[l].records).slice(e.start,e.start+e.ayahCount);
  return encode({schemaVersion:1,language:l,surah,sourceId:e.sourceId,canonicalSha256:e.canonicalSha256,records});
 }
 return {metadata,chapter};
}
export async function installCompleteChapterCache(signal:AbortSignal,onProgress?:(n:number)=>void){
 if(!supportsChapterCache())throw Error('Secure storage unavailable');
 return withChapterCacheMutation(async()=>{
  check(signal);
  const packs=await loadVerifiedReaderPacks(signal);
  const derived=deriveChapterResources(packs);
  const cache=await caches.open(CHAPTER_CACHE_NAME);
  const store=async(entry:{path:string;sha256:string;bytes:number},prefix:string,bytes:Uint8Array<ArrayBuffer>)=>{
   check(signal);
   await verifyReaderResource(entry,prefix,{signal,fetchImpl:async()=>new Response(bytes)});
   check(signal);
   await cache.put(entry.path,new Response(bytes,{headers:{'Content-Type':'application/json; charset=utf-8'}}));
  };
  await store(manifest.metadata,'metadata',derived.metadata);
  for(let surah=1;surah<=114;surah++){
   for(const l of languages)await store(manifest.chapters[l][surah-1],'chapters/'+l+'/'+surah,derived.chapter(l,surah));
   onProgress?.(surah);
  }
  check(signal);
  if(!await verifyCompleteChapterCache(signal))throw Error('Incomplete offline installation');
 },signal);
}
/** All 343 resources are independently reverified, no completion flag. */
export async function verifyCompleteChapterCache(signal:AbortSignal,onProgress?:(n:number)=>void):Promise<boolean>{
 if(!supportsChapterCache())return false;
 const fetchImpl:typeof fetch=async input=>{
  check(signal);
  const hit=await caches.match(String(input),{cacheName:CHAPTER_CACHE_NAME});
  if(!hit)throw Error('Missing cached resource');
  return hit;
 };
 try{
  await verifyReaderResource(manifest.metadata,'metadata',{signal,fetchImpl});
  for(let surah=1;surah<=114;surah++){
   const entries=chapterEntries(surah);
   for(const [i,l] of languages.entries())await verifyReaderResource(entries[i+1],'chapters/'+l+'/'+surah,{signal,fetchImpl});
   onProgress?.(surah);
  }
  check(signal);return true;
 }catch{check(signal);return false;}
}
