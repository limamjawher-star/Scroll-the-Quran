import {loadReaderChapter,type CanonicalReaderMetadata,type ReaderChapter,type ChapterLoaderOptions} from './load-reader-chapter';
import {referenceOrdinal,ordinalReference} from './chapter-metadata';
export type PreviewLanguage='ar'|'en'|'fr';
export type PreviewChapter={surah:number;language:PreviewLanguage;arabic:ReaderChapter<'ar'>;translation?:ReaderChapter<'en'|'fr'>};
export function resolvePreviewReference(metadata:CanonicalReaderMetadata,requested:string|null,saved:string):string{
 for(const id of [requested,saved,'1:1'])if(id&&referenceOrdinal(metadata,id)!==undefined)return id;
 throw Error('Canonical start reference unavailable');
}
export function adjacentReference(metadata:CanonicalReaderMetadata,id:string,delta:-1|1):string|undefined{
 const ordinal=referenceOrdinal(metadata,id);
 return ordinal===undefined?undefined:ordinalReference(metadata,ordinal+delta);
}
export async function loadPreviewChapter(surah:number,language:PreviewLanguage,options:ChapterLoaderOptions={}):Promise<PreviewChapter>{
 if(!['ar','en','fr'].includes(language))throw Error('Unsupported preview language');
 const [arabic,translation]=await Promise.all([loadReaderChapter('ar',surah,options),language==='ar'?Promise.resolve(undefined):loadReaderChapter(language,surah,options)]);
 if(translation&&(translation.records.length!==arabic.records.length||translation.records.some((r,i)=>r.id!==arabic.records[i].id)))throw Error('Chapter alignment failure');
 if(options.signal?.aborted)throw Error('Chapter request cancelled');
 return {surah,language,arabic,translation};
}
export function previewVerse(chapter:PreviewChapter,id:string){
 const index=chapter.arabic.records.findIndex(a=>a.id===id);
 if(index<0)return undefined;
 return {arabic:chapter.arabic.records[index],translation:chapter.translation?.records[index]};
}
