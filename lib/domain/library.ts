import {referenceCatalog,type ReferenceSource} from '../quran/reference-catalog';
import type { AyatiLocalSnapshot } from '../storage/types';
import {
  clearDeletionTombstone,
  pruneEmptyDeletions,
  recordDeletionTombstone,
} from '../storage/tombstones';
import { getLocalDateKey } from './journey';

export const PLAN_IDS=['short-7','quran-30','quran-60','quran-90'] as const;
export type PlanId=typeof PLAN_IDS[number];
export type ReviewGrade='again'|'hard'|'good';
export interface PlanState {id:PlanId;completed:number;opened:number|null}
export interface ReviewCard {ayahId:string;due:string;stage:number;reviews:number}
export interface CustomCollection {id:string;name:string;ayahIds:string[]}
export interface LibraryState {plans:PlanState[];reviews:ReviewCard[];collections:CustomCollection[]}
export const emptyLibrary=():LibraryState=>({plans:[],reviews:[],collections:[]});
export type LibraryAction=
 | {type:'open-session';id:PlanId;index:number}
 | {type:'complete-session';id:PlanId;index:number}
 | {type:'add-review';ayahId:string}
 | {type:'rate-review';ayahId:string;grade:ReviewGrade;expectedReviews:number}
 | {type:'remove-review';ayahId:string}
 | {type:'create-collection';id:string;name:string}
 | {type:'rename-collection';id:string;name:string}
 | {type:'remove-collection';id:string}
 | {type:'toggle-member';id:string;ayahId:string};

export function planSessions(adapter:ReferenceSource,id:PlanId){
 if(!PLAN_IDS.includes(id))return [];
 const all=referenceCatalog(adapter).listReferences();
 if(id==='short-7')return [1,103,108,109,112,113,114].map(n=>all.filter(a=>a.surahNumber===n).map(a=>a.id));
 const days=Number(id.split('-')[1]);
 if(days===30)return Array.from({length:30},(_,i)=>all.filter(a=>a.juzNumber===i+1).map(a=>a.id));
 return Array.from({length:days},(_,i)=>all.slice(Math.floor(i*all.length/days),Math.floor((i+1)*all.length/days)).map(a=>a.id));
}
const validRef=(value:unknown):value is string=>typeof value==='string'&&/^[1-9]\d{0,2}:[1-9]\d{0,2}$/.test(value);
const validDate=(value:unknown):value is string=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value));
const int=(n:unknown,max:number):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=max;
const nameOf=(name:string)=>name.trim().slice(0,60);
export function sanitizeLibrary(raw:unknown):LibraryState{
 if(!raw||typeof raw!=='object')return emptyLibrary();
 const x=raw as Partial<LibraryState>;
 const plans=Array.isArray(x.plans)?x.plans.filter(p=>p&&PLAN_IDS.includes(p.id)&&int(p.completed,Number(p.id.split('-')[1]))&&(p.opened===null||p.opened===p.completed)).filter((p,i,a)=>a.findIndex(v=>v.id===p.id)===i):[];
 const reviews=Array.isArray(x.reviews)?x.reviews.filter(r=>r&&validRef(r.ayahId)&&validDate(r.due)&&int(r.stage,5)&&int(r.reviews,1000000)).filter((r,i,a)=>a.findIndex(v=>v.ayahId===r.ayahId)===i):[];
 const collections=Array.isArray(x.collections)?x.collections.filter(c=>c&&typeof c.id==='string'&&/^custom-[a-zA-Z0-9-]{1,80}$/.test(c.id)&&typeof c.name==='string'&&nameOf(c.name)&&Array.isArray(c.ayahIds)).filter((c,i,a)=>a.findIndex(v=>v.id===c.id)===i).map(c=>({id:c.id,name:nameOf(c.name),ayahIds:[...new Set(c.ayahIds.filter(validRef))]})).slice(0,50):[];
 return {plans,reviews,collections};
}
export function dueReviews(library:LibraryState,date=new Date()){
 const today=getLocalDateKey(date);
 return library.reviews.filter(c=>c.due<=today).sort((a,b)=>a.due.localeCompare(b.due)||a.ayahId.localeCompare(b.ayahId));
}
export function applyLibraryAction(snapshot:AyatiLocalSnapshot,adapter:ReferenceSource,action:LibraryAction,date=new Date()):AyatiLocalSnapshot{
 const library=snapshot.library??emptyLibrary();
 const today=getLocalDateKey(date);
 const nowIso=date.toISOString();
 let next=library;
 let nextDeletions=pruneEmptyDeletions(snapshot.deletions);
 if(action.type==='open-session'||action.type==='complete-session'){
  const sessions=planSessions(adapter,action.id);
  const current=library.plans.find(p=>p.id===action.id)??{id:action.id,completed:0,opened:null};
  if(action.index!==current.completed||!sessions[action.index]?.length)return snapshot;
  if(action.type==='complete-session'&&current.opened!==action.index)return snapshot;
  const plan:PlanState=action.type==='open-session'?{...current,opened:action.index}:{...current,completed:current.completed+1,opened:null};
  next={...library,plans:[...library.plans.filter(p=>p.id!==action.id),plan]};
 }else if(action.type==='add-review'){
  if(!referenceCatalog(adapter).getReference(action.ayahId)||library.reviews.some(r=>r.ayahId===action.ayahId))return snapshot;
  next={...library,reviews:[...library.reviews,{ayahId:action.ayahId,due:today,stage:0,reviews:0}]};
  nextDeletions=clearDeletionTombstone(nextDeletions,'reviews',action.ayahId);
 }else if(action.type==='rate-review'){
  const card=library.reviews.find(r=>r.ayahId===action.ayahId);
  if(!card||card.due>today||card.reviews!==action.expectedReviews||!['again','hard','good'].includes(action.grade))return snapshot;
  const stage=action.grade==='again'?0:action.grade==='hard'?Math.max(0,card.stage-1):Math.min(5,card.stage+1);
  const days=action.grade==='again'?1:action.grade==='hard'?1:[1,2,4,7,14,30][stage];
  const due=new Date(date);due.setDate(due.getDate()+days);
  next={...library,reviews:library.reviews.map(r=>r.ayahId===card.ayahId?{...card,stage,due:getLocalDateKey(due),reviews:card.reviews+1}:r)};
 }else if(action.type==='remove-review'){
  if(!library.reviews.some(r=>r.ayahId===action.ayahId))return snapshot;
  next={...library,reviews:library.reviews.filter(r=>r.ayahId!==action.ayahId)};
  nextDeletions=recordDeletionTombstone(nextDeletions,'reviews',action.ayahId,nowIso);
 }else if(action.type==='create-collection'||action.type==='rename-collection'){
  const name=nameOf(action.name);
  if(!name||library.collections.some(c=>c.id!==action.id&&c.name.toLocaleLowerCase()===name.toLocaleLowerCase()))return snapshot;
  if(action.type==='create-collection'){
   if(library.collections.length>=50||!/^custom-[a-zA-Z0-9-]{1,80}$/.test(action.id)||library.collections.some(c=>c.id===action.id))return snapshot;
   next={...library,collections:[...library.collections,{id:action.id,name,ayahIds:[]}]};
   nextDeletions=clearDeletionTombstone(nextDeletions,'collections',action.id);
  }else next={...library,collections:library.collections.map(c=>c.id===action.id?{...c,name}:c)};
 }else if(action.type==='remove-collection'){
  if(!library.collections.some(c=>c.id===action.id))return snapshot;
  next={...library,collections:library.collections.filter(c=>c.id!==action.id)};
  nextDeletions=recordDeletionTombstone(nextDeletions,'collections',action.id,nowIso);
 }else if(action.type==='toggle-member'){
  if(!referenceCatalog(adapter).getReference(action.ayahId)||!snapshot.bookmarks.some(b=>b.ayahId===action.ayahId))return snapshot;
  next={...library,collections:library.collections.map(c=>c.id===action.id?{...c,ayahIds:c.ayahIds.includes(action.ayahId)?c.ayahIds.filter(id=>id!==action.ayahId):[...c.ayahIds,action.ayahId]}:c)};
 }
 const out:AyatiLocalSnapshot={...snapshot,library:next};
 if(nextDeletions)out.deletions=nextDeletions;else delete out.deletions;
 return out;
}
