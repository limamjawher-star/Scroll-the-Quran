import manifest from './reader-chapter-manifest.json';
import {cachedChapterResponse} from './chapter-cache-access';
import type {CanonicalMetadata} from './chapter-metadata';
export type ChapterLanguage='ar'|'en'|'fr';
export type ChapterErrorCode='reference'|'network'|'http'|'integrity'|'crypto'|'cancelled';
export class ChapterLoadError extends Error{
 constructor(readonly code:ChapterErrorCode,message:string){super(message);this.name='ChapterLoadError';}
}
type Pack={path:string;sha256:string;bytes:number};
type ChapterEntry=Pack&{language:string;surah:number;start:number;ayahCount:number;sourceId:string;canonicalSha256:string};
type ArabicRecord=typeof import('../../data/quran/generated/tanzil-arabic-v1.1.json')['ayahs'][number];
type TranslationRecord=typeof import('../../data/quran/generated/english_rwwad.json')['records'][number];
export type ReaderChapter<L extends ChapterLanguage>={schemaVersion:1;language:L;surah:number;sourceId:string;canonicalSha256:string;records:(L extends 'ar'?ArabicRecord:TranslationRecord)[]};
export type CanonicalReaderMetadata=Omit<CanonicalMetadata,'surahs'>&Pick<typeof import('../../data/quran/generated/tanzil-arabic-v1.1.json'),'surahs'|'juz'|'pages'|'sajdas'|'metadataSource'> & {sources:Record<ChapterLanguage,{sourceId:string;canonicalSha256:string;source:unknown}>};
export type ChapterLoaderOptions={signal?:AbortSignal;fetchImpl?:typeof fetch;subtle?:SubtleCrypto|null;onVerifiedBytes?:(path:string,bytes:Uint8Array<ArrayBuffer>)=>void};
const fail=(code:ChapterErrorCode,message:string):never=>{throw new ChapterLoadError(code,message);};
const shaPattern=/^[a-f0-9]{64}$/;
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
function cancelled(options:ChapterLoaderOptions){if(options.signal?.aborted)fail('cancelled','Reader content request cancelled');}
export async function verifyReaderResource(entry:Pack,prefix:string,options:ChapterLoaderOptions={}):Promise<unknown>{
 cancelled(options);
 const subtle=options.subtle===undefined?globalThis.crypto?.subtle:options.subtle;
 if(!subtle) return fail('crypto','Secure context required');
 if(!/^(?:metadata|chapters\/(?:ar|en|fr)\/[1-9]\d{0,2})$/.test(prefix)||!shaPattern.test(entry.sha256)||entry.path!=='/data/reader/'+prefix+'-'+entry.sha256+'.json'||!Number.isInteger(entry.bytes)||entry.bytes<1||entry.bytes>1024*1024)return fail('integrity','Invalid trusted resource entry');
 let response:Response;
 try{response=await (options.fetchImpl??fetch)(entry.path,{signal:options.signal,credentials:'same-origin',redirect:'error'});}catch{cancelled(options);return fail('network','Reader content unavailable');}
 cancelled(options);
 if(response.redirected||!['basic','default'].includes(response.type))return fail('integrity','Unexpected reader response');
 if(response.url){
  let url:URL;
  try{url=new URL(response.url);}catch{return fail('integrity','Invalid reader response URL');}
  if(url.pathname!==entry.path||url.search||url.hash||(typeof location!=='undefined'&&url.origin!==location.origin))return fail('integrity','Unexpected reader response URL');
 }
 if(!response.ok)return fail('http','Reader content unavailable');
 // Content-Length may describe compressed bytes; only decoded body length is authoritative.
 // Bound the decoded stream before buffering, including compressed responses.
 const reader=response.body?.getReader();
 if(!reader)return fail('integrity','Missing reader response body');
 const bytes=new Uint8Array(entry.bytes);
 let offset=0;
 try{
  while(true){
   cancelled(options);
   const {done,value}=await reader.read();
   if(done)break;
   if(offset+value.length>bytes.length){await reader.cancel().catch(()=>undefined);return fail('integrity','Reader resource exceeds expected size');}
   bytes.set(value,offset);offset+=value.length;
  }
 }catch(error){if(error instanceof ChapterLoadError)throw error;cancelled(options);return fail('network','Reader resource interrupted');}
 finally{if(options.signal?.aborted)await reader.cancel().catch(()=>undefined);reader.releaseLock();}
 cancelled(options);
 if(offset!==bytes.length)return fail('integrity','Reader resource size mismatch');
 let digest:ArrayBuffer;
 try{digest=await subtle.digest('SHA-256',bytes);}catch{cancelled(options);return fail('crypto','Reader content verification unavailable');}
 cancelled(options);
 const actual=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 if(actual!==entry.sha256)return fail('integrity','Reader resource checksum mismatch');
 let data:unknown;
 try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{return fail('integrity','Invalid reader resource encoding');}
 options.onVerifiedBytes?.(entry.path,bytes);
 return data;
}
/** Only default browser loads consult the optional cache. Injected test/download
 * fetchers retain their exact behavior. Every cached byte is reverified. */
async function readReaderResource(entry:Pack,prefix:string,options:ChapterLoaderOptions){
 if(!options.fetchImpl){
  try{
   cancelled(options);
   const hit=await cachedChapterResponse(entry.path);
   if(hit)return await verifyReaderResource(entry,prefix,{...options,fetchImpl:async()=>hit});
  }catch{cancelled(options);/* Missing or damaged cache: use verified network path. */}
 }
 return verifyReaderResource(entry,prefix,options);
}
export function validateChapterPayload<L extends ChapterLanguage>(data:unknown,entry:ChapterEntry,language:L):ReaderChapter<L>{
 if(!object(data)||data.schemaVersion!==1||data.language!==language||data.surah!==entry.surah||data.sourceId!==entry.sourceId||data.canonicalSha256!==entry.canonicalSha256||!Array.isArray(data.records)||data.records.length!==entry.ayahCount)return fail('integrity','Chapter identity or coverage mismatch');
 for(const [i,row] of data.records.entries()){
  if(!object(row)||row.id!==entry.surah+':'+(i+1))return fail('integrity','Chapter reference mismatch');
  if(language==='ar'){
   if(row.ordinal!==entry.start+i||row.surahNumber!==entry.surah||row.ayahNumber!==i+1||typeof row.arabicText!=='string'||!row.arabicText||!Number.isInteger(row.juzNumber)||!Number.isInteger(row.pageNumber)||!Number.isInteger(row.hizbQuarter))return fail('integrity','Invalid Arabic record');
  }else if(typeof row.translation!=='string'||!row.translation||!Number.isInteger(row.sourceId)||(row.footnotes!==null&&typeof row.footnotes!=='string'))return fail('integrity','Invalid translation record');
 }
 return data as unknown as ReaderChapter<L>;
}
export async function loadReaderChapter<L extends ChapterLanguage>(language:L,surah:number,options:ChapterLoaderOptions={}):Promise<ReaderChapter<L>>{
 if(!['ar','en','fr'].includes(language)||!Number.isInteger(surah)||surah<1||surah>114)return fail('reference','Invalid chapter request');
 const entry=manifest.chapters[language][surah-1];
 if(!entry||entry.surah!==surah||entry.language!==language)return fail('integrity','Missing trusted chapter entry');
 return validateChapterPayload(await readReaderResource(entry,'chapters/'+language+'/'+surah,options),entry,language);
}
export async function loadCanonicalMetadata(options:ChapterLoaderOptions={}):Promise<CanonicalReaderMetadata>{
 const data=await readReaderResource(manifest.metadata,'metadata',options);
 if(!object(data)||data.schemaVersion!==1||data.coverage!==6236||!Array.isArray(data.surahs)||data.surahs.length!==114||!object(data.partitions)||!object(data.sources))return fail('integrity','Invalid canonical metadata');
 let start=0;
 for(const [i,s] of data.surahs.entries()){
  if(!object(s)||s.number!==i+1||s.start!==start||s.ayahCount!==manifest.chapters.ar[i].ayahCount)return fail('integrity','Canonical metadata mismatch');
  start+=Number(s.ayahCount);
 }
 if(start!==6236)return fail('integrity','Canonical metadata coverage mismatch');
 for(const language of ['ar','en','fr'] as const){
  const source=data.sources[language],pin=manifest.sources[language];
  if(!object(source)||source.sourceId!==pin.sourceId||source.canonicalSha256!==pin.canonicalSha256||!object(source.source))return fail('integrity','Canonical source identity mismatch');
 }
 for(const [key,maximum] of [['juz',30],['page',604],['hizb',240]] as const){
  const ranges=data.partitions[key];
  if(!Array.isArray(ranges)||ranges.length!==maximum)return fail('integrity','Canonical partition coverage mismatch');
  let last=-1;
  for(const [i,range] of ranges.entries()){
   if(!object(range)||range.index!==i+1||typeof range.ordinal!=='number'||!Number.isInteger(range.ordinal)||range.ordinal<=last||range.ordinal>=6236||(i===0&&range.ordinal!==0))return fail('integrity','Canonical partition identity mismatch');
   last=range.ordinal;
  }
 }
 return data as unknown as CanonicalReaderMetadata;
}
