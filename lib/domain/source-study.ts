import type { AyahRecord,QuranContentAdapter } from '../quran/types';
import { normalizeSearch } from '../quran/runtime-provider';

export type StudyLanguage='ar'|'en'|'fr';
export type StudyMode='reference'|'phrase';
export type StudyResult={status:'invalid'|'empty'|'found';matches:AyahRecord[];total:number};
export const STUDY_LIMIT=8;
export function retrieveStudySources(adapter:QuranContentAdapter,mode:StudyMode,input:string,language:StudyLanguage):StudyResult{
 const invalid:StudyResult={status:'invalid',matches:[],total:0};
 if(adapter.verificationStatus!=='verified'||input.length>160||!['ar','en','fr'].includes(language))return invalid;
 const query=normalizeSearch(input);
 if(!query)return invalid;
 let matches:AyahRecord[];
 if(mode==='reference'){
  const ref=/^([1-9]\d{0,2})\s*:\s*([1-9]\d{0,2})$/.exec(query);
  if(!ref)return invalid;
  const verse=adapter.getAyahById(ref[1]+':'+ref[2]);
  matches=verse?[verse]:[];
 }else if(mode==='phrase'){
  // A lexical lookup, not semantic interpretation. Match only the chosen source
  // field, not surah names, metadata, other languages, or a generated answer.
  if(query.length<2||!/[\p{L}]/u.test(query))return invalid;
  matches=adapter.searchAyahs(query).filter(a=>normalizeSearch(language==='ar'?a.arabicText:a.translation[language]).includes(query));
 }else return invalid;
 matches=matches.filter(a=>a.verificationStatus==='verified');
 return {status:matches.length?'found':'empty',matches:matches.slice(0,STUDY_LIMIT),total:matches.length};
}
