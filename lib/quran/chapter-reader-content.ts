import type {createAsyncContentRepository} from './async-content-repository';
import {buildVerifiedAyahRecord,buildSurahMetadata} from './runtime-provider';
import type {AyahRecord,SurahMetadata,QuranContentAdapter} from './types';
import type {ReferenceCatalog} from './reference-catalog';

export type AsyncRepository=ReturnType<typeof createAsyncContentRepository>;
/** Explicitly scoped, deliberately not a QuranContentAdapter: no search or full-corpus methods. */
export interface ChapterReaderContent extends ReferenceCatalog{
 readonly scope:'chapter';
 readonly surahNumber:number;
 listSurahs():SurahMetadata[];
 getSurah(n:number):SurahMetadata|undefined;
 getAyahsBySurah(n:number):AyahRecord[];
 getAyahById(id:string):AyahRecord|undefined;
}
export type ReaderContent=QuranContentAdapter|ChapterReaderContent;
export function isChapterContent(content:ReaderContent):content is ChapterReaderContent{return 'scope' in content&&content.scope==='chapter';}
export async function loadChapterReaderContent(repository:AsyncRepository,surah:number,signal:AbortSignal):Promise<ChapterReaderContent>{
 const [metadata,references,arabic,english,french]=await Promise.all([
  repository.getMetadata({signal}),repository.getReferences({signal}),
  repository.getChapter('ar',surah,{signal}),repository.getChapter('en',surah,{signal}),repository.getChapter('fr',surah,{signal})
 ]);
 if(signal.aborted)throw new DOMException('Cancelled','AbortError');
 const rows=arabic.records.map((a,i)=>{
  const en=english.records[i],fr=french.records[i];
  if(!en||!fr||a.id!==en.id||a.id!==fr.id)throw Error('Chapter alignment failure');
  return buildVerifiedAyahRecord(a,en,fr);
 });
 if(rows.length!==metadata.surahs[surah-1]?.ayahCount||rows.length!==english.records.length||rows.length!==french.records.length)throw Error('Chapter coverage failure');
 const surahs=buildSurahMetadata(metadata.surahs);
 const records=new Map(rows.map(a=>[a.id,a]));
 return {scope:'chapter',surahNumber:surah,listSurahs:()=>surahs,getSurah:n=>surahs[n-1],
  getAyahsBySurah:n=>n===surah?rows:[],getAyahById:id=>records.get(id),
  getReference:references.getReference,listReferences:references.listReferences};
}
