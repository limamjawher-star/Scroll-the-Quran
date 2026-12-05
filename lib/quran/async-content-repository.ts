import {loadCanonicalMetadata,loadReaderChapter,type ChapterLanguage,type ChapterLoaderOptions,type ReaderChapter,type CanonicalReaderMetadata} from './load-reader-chapter';
import {metadataReferenceCatalog,type ReferenceCatalog} from './reference-catalog';
import {loadReaderAdapter} from './load-reader-packs';
import type {QuranContentAdapter} from './types';

export const MAX_READER_CHAPTER_CACHE=12;
type AnyChapter=ReaderChapter<ChapterLanguage>;
type Loader=typeof loadReaderChapter;
type MetadataLoader=typeof loadCanonicalMetadata;
type CompleteLoader=(signal:AbortSignal)=>Promise<QuranContentAdapter>;
type Dependencies={chapter?:Loader;metadata?:MetadataLoader;complete?:CompleteLoader};
const check=(signal?:AbortSignal)=>{if(signal?.aborted)throw new DOMException('Reader request cancelled','AbortError');};
/**
 * A distinct asynchronous interface, not a QuranContentAdapter. No consumer
 * can accidentally interpret the loaded subset as the complete Quran.
 * Only fully verified resources enter this instance-local bounded cache.
 * Concurrent calls intentionally do not share abort signals or pending work.
 */
export function createAsyncContentRepository(deps:Dependencies={}){
 const cache=new Map<string,AnyChapter>();
 let metadata:CanonicalReaderMetadata|undefined;
 let references:ReferenceCatalog|undefined;
 let complete:QuranContentAdapter|undefined;
 const chapterLoader=deps.chapter??loadReaderChapter;
 const metadataLoader=deps.metadata??loadCanonicalMetadata;
 const completeLoader=deps.complete??loadReaderAdapter;
 async function getMetadata(options:ChapterLoaderOptions={}){
  check(options.signal);
  if(metadata)return metadata;
  const next=await metadataLoader(options);
  check(options.signal);
  metadata=next;return next;
 }
 async function getReferences(options:ChapterLoaderOptions={}){
  check(options.signal);
  if(references)return references;
  const next=metadataReferenceCatalog(await getMetadata(options));
  check(options.signal);references=next;return next;
 }
 async function getChapter<L extends ChapterLanguage>(language:L,surah:number,options:ChapterLoaderOptions={}):Promise<ReaderChapter<L>>{
  check(options.signal);
  if(!['ar','en','fr'].includes(language)||!Number.isInteger(surah)||surah<1||surah>114)throw Error('Invalid chapter request');
  const key=language+':'+surah;
  const cached=cache.get(key);
  if(cached){cache.delete(key);cache.set(key,cached);return cached as ReaderChapter<L>;}
  const chapter=await chapterLoader(language,surah,options);
  check(options.signal);
  cache.delete(key);cache.set(key,chapter);
  while(cache.size>MAX_READER_CHAPTER_CACHE){const oldest=cache.keys().next().value;if(oldest===undefined)break;cache.delete(oldest);}
  return chapter;
 }
 async function getVerse<L extends ChapterLanguage>(language:L,id:string,options:ChapterLoaderOptions={}){
  const catalog=await getReferences(options);
  const ref=catalog.getReference(id);
  if(!ref)return undefined;
  const chapter=await getChapter(language,ref.surahNumber,options);
  check(options.signal);
  const record=chapter.records[ref.ayahNumber-1];
  if(!record||record.id!==id)throw Error('Canonical reference mismatch');
  return record;
 }
 async function getCompleteAdapter(signal:AbortSignal){
  check(signal);
  if(complete)return complete;
  const next=await completeLoader(signal);
  check(signal);
  if(next.verificationStatus!=='verified')throw Error('Complete verified adapter required');
  complete=next;return next;
 }
 return {getMetadata,getReferences,getChapter,getVerse,getCompleteAdapter,getCachedChapterCount:()=>cache.size};
}
