import {CHAPTER_CACHE_NAME,chapterEntries,isOwnedChapterCache,supportsChapterCache} from './chapter-cache-access';
import {withChapterCacheMutation} from './offline-cache-lifecycle';
import {loadCanonicalMetadata,loadReaderChapter,type ChapterLoaderOptions} from './load-reader-chapter';

const check=(signal:AbortSignal)=>{if(signal.aborted)throw new DOMException('Cancelled','AbortError');};
function requireCache(){if(!supportsChapterCache())throw Error('Secure offline chapter storage unavailable');}
async function verifySelection(surah:number,options:ChapterLoaderOptions,onProgress?:(completed:number)=>void){
 chapterEntries(surah);
 await loadCanonicalMetadata(options);onProgress?.(1);
 for(const [i,language] of (['ar','en','fr'] as const).entries()){
  await loadReaderChapter(language,surah,options);onProgress?.(i+2);
 }
}

/** User-initiated download. Verify all four payloads before writing any. */
export async function downloadOfflineChapter(surah:number,signal:AbortSignal,onProgress?:(completed:number)=>void){
 requireCache();check(signal);
 return withChapterCacheMutation(async()=>{
 const entries=chapterEntries(surah);
 const verified=new Map<string,Uint8Array<ArrayBuffer>>();
 await verifySelection(surah,{
  signal,
  fetchImpl:(input,init)=>fetch(input,{...init,cache:'no-store'}),
  onVerifiedBytes:(path,bytes)=>verified.set(path,bytes),
 },onProgress);
 check(signal);
 if(verified.size!==entries.length||entries.some(e=>!verified.has(e.path)))throw Error('Incomplete verified download');
 const cache=await caches.open(CHAPTER_CACHE_NAME);
 // Cache Storage writes are not transactional. On interruption, readiness
 // remains false unless all four resources can be independently verified.
 for(const entry of entries){
  check(signal);
  await cache.put(entry.path,new Response(verified.get(entry.path)!,{headers:{'Content-Type':'application/json; charset=utf-8'}}));
 }
 check(signal);
 if(!await checkOfflineChapter(surah,signal))throw Error('Offline chapter verification failed');
 },signal);
}

/** Readiness is verified bytes and schema, not a stored completion flag. */
export async function checkOfflineChapter(surah:number,signal:AbortSignal):Promise<boolean>{
 requireCache();chapterEntries(surah);check(signal);
 try{
  await verifySelection(surah,{signal,fetchImpl:async input=>{
   check(signal);
   const hit=await caches.match(String(input),{cacheName:CHAPTER_CACHE_NAME});
   if(!hit)throw Error('Offline chapter resource missing');
   return hit;
  }});
  check(signal);return true;
 }catch(error){check(signal);if(error instanceof DOMException&&error.name==='AbortError')throw error;return false;}
}
export async function removeOfflineChapter(surah:number){
 requireCache();
 return withChapterCacheMutation(async()=>{
 const entries=chapterEntries(surah);
 if(!await caches.has(CHAPTER_CACHE_NAME))return;
 const cache=await caches.open(CHAPTER_CACHE_NAME);
 // Shared metadata is retained for other downloaded chapters.
 for(const entry of entries.slice(1))await cache.delete(entry.path);
 });
}
export async function clearOfflineChapters(){
 requireCache();
 return withChapterCacheMutation(async()=>{
 for(const name of await caches.keys())if(isOwnedChapterCache(name))await caches.delete(name);
 });
}
