import {loadChapterReaderContent,type ReaderContent,type AsyncRepository} from './chapter-reader-content';
import {referenceCatalog} from './reference-catalog';
import type {AyahRecord} from './types';

/** Resolve a bounded selection, grouping by canonical chapter and never invoking full-corpus loading. */
export async function loadVerseSelection(content:ReaderContent,repository:AsyncRepository|undefined,ids:readonly string[],signal:AbortSignal):Promise<Map<string,AyahRecord>>{
 if(ids.length>18)throw Error('Selection exceeds page size');
 const result=new Map<string,AyahRecord>(),groups=new Map<number,string[]>();
 const refs=referenceCatalog(content);
 const check=()=>{if(signal.aborted)throw new DOMException('Cancelled','AbortError');};
 for(const id of new Set(ids)){
  check();
  const existing=content.getAyahById(id);
  if(existing){result.set(id,existing);continue;}
  const ref=refs.getReference(id);
  if(!ref)throw Error('Invalid canonical reference');
  const group=groups.get(ref.surahNumber)??[];
  group.push(id);groups.set(ref.surahNumber,group);
 }
 for(const [surah,group] of groups){
  check();
  if(!repository)throw Error('Chapter repository unavailable');
  const chapter=await loadChapterReaderContent(repository,surah,signal);
  for(const id of group){const record=chapter.getAyahById(id);if(!record)throw Error('Verified verse unavailable');result.set(id,record);}
 }
 check();return result;
}
