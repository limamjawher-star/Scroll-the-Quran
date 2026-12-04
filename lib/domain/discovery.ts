import type { QuranContentAdapter, AyahRecord } from '../quran/types';
import type { AyatiLocalSnapshot, ReadingProgress } from '../storage/types';
import { getLocalDateKey } from './journey';

export const GOALS=[3,5,10,20] as const;
export const TOPICS=[
 {id:'mercy',labels:{en:'Mercy',fr:'Miséricorde',ar:'الرحمة'},terms:{en:'mercy',fr:'miséricorde',ar:'رحم'}},
 {id:'patience',labels:{en:'Patience',fr:'Patience',ar:'الصبر'},terms:{en:'patience',fr:'patience',ar:'صبر'}},
 {id:'gratitude',labels:{en:'Gratitude',fr:'Reconnaissance',ar:'الشكر'},terms:{en:'grateful',fr:'reconnaissant',ar:'شكر'}},
 {id:'guidance',labels:{en:'Guidance',fr:'Guidance',ar:'الهداية'},terms:{en:'guidance',fr:'guidée',ar:'هدى'}},
] as const;
export type TopicId=typeof TOPICS[number]['id'];
export type SearchLanguage='all'|'en'|'fr'|'ar';

const normalized=(s:string)=>s.normalize('NFKD').replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u08d3-\u08ff\u06d6-\u06ed\u0640]/gu,'').toLowerCase().trim();
export function discoverAyahs(adapter:QuranContentAdapter,query:string,language:SearchLanguage='all',topic?:TopicId):AyahRecord[]{
 const selected=TOPICS.find(t=>t.id===topic);
 const corpus=adapter.getAllAyahs();
 const matches=(ayah:AyahRecord,term:string,lang:SearchLanguage)=>{
  const q=normalized(term);
  const fields=lang==='all'?[ayah.arabicText,ayah.translation.en,ayah.translation.fr]:[lang==='ar'?ayah.arabicText:ayah.translation[lang]];
  return fields.some(f=>normalized(f).includes(q));
 };
 let results=query.trim()?adapter.searchAyahs(query):corpus;
 // Canonical references and metadata navigation remain independent of translation filters.
 const q=query.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x6f0));
 if(query.trim()&&language!=='all'&&!/^(?:\d+(?::\d+)?|(?:juz|جزء)\s+\d+)$/i.test(q))results=results.filter(a=>matches(a,query,language));
 if(selected)results=results.filter(a=>language==='all'?(['en','fr','ar'] as const).some(l=>matches(a,selected.terms[l],l)):matches(a,selected.terms[language],language));
 return results;
}

export function goalSuggestion(progress:ReadingProgress,current:number,date=new Date()){
 const counts=Array.from({length:7},(_,i)=>{const d=new Date(date);d.setDate(d.getDate()-i-1);return new Set(progress.dailyHistory[getLocalDateKey(d)]??[]).size;});
 const active=counts.filter(n=>n>0).length;
 if(active<3)return {goal:current,activeDays:active,average:0,reason:'insufficient-history' as const};
 const average=counts.reduce((a,b)=>a+b,0)/7;
 const goal=GOALS.reduce((best,n)=>Math.abs(n-average)<Math.abs(best-average)?n:best,GOALS[0] as number);
 return {goal,activeDays:active,average,reason:'recent-history' as const};
}

export function readingSuggestions(adapter:QuranContentAdapter,snapshot:AyatiLocalSnapshot,date=new Date()){
 const all=adapter.getAllAyahs();
 const current=adapter.getAyahById(snapshot.progress.lastAyahId)??all[0];
 const index=all.findIndex(a=>a.id===current.id);
 const today=new Set(snapshot.progress.dailyHistory[getLocalDateKey(date)]??[]);
 const goal=Math.max(1,Math.min(20,snapshot.preferences.dailyAyahGoal||5));
 const remaining=Math.max(0,goal-today.size);
 let start=Math.max(0,index);
 while(start<all.length&&today.has(all[start].id))start++;
 // Keep the suggested passage consecutive; stop before a previously visited ayah.
 const sequence:AyahRecord[]=[];
 for(let i=start;i<all.length&&sequence.length<remaining;i++){
  if(today.has(all[i].id))break;
  sequence.push(all[i]);
 }
 const bookmark=snapshot.bookmarks.find(b=>adapter.getAyahById(b.ayahId));
 return {current,remaining,sequence,bookmark:bookmark?adapter.getAyahById(bookmark.ayahId):undefined,finished: start>=all.length};
}
