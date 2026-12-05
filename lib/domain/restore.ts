import type { QuranContentAdapter } from '../quran/types';
import type { AyatiLocalSnapshot, SavedAyah, ReflectionEntry, ReadingPlanEnrollment } from '../storage/types';
import { emptyLibrary, PLAN_IDS, type PlanId, type LibraryState } from './library';

export const MAX_IMPORT_BYTES=4*1024*1024;
export type ConflictChoice='local'|'incoming';
export type RestoreData=Pick<AyatiLocalSnapshot,'progress'|'bookmarks'|'reflections'|'planEnrollments'> & {library:LibraryState};
export type RestoreConflict={kind:'bookmark'|'reflection'|'plan'|'review'|'collection'|'legacy-plan';key:string};
export type RestorePreview={base:AyatiLocalSnapshot;result:AyatiLocalSnapshot;conflicts:RestoreConflict[];added:{bookmarks:number;reflections:number;reviews:number;collections:number;visits:number}};
const fail=():never=>{throw new Error('Invalid or unsupported AYATI backup');};
function object(v:unknown):Record<string,unknown>{
 if(!v||typeof v!=='object'||Array.isArray(v))return fail();
 return v as Record<string,unknown>;
}
function str(v:unknown,max:number):string{
 if(typeof v!=='string'||!v.length||v.length>max)return fail();return v;
}
function int(v:unknown,max:number,min=0):number{
 if(typeof v!=='number'||!Number.isInteger(v)||v<min||v>max)return fail();return v;
}
function date(v:unknown):string{
 const s=str(v,10);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s)return fail();
 return s;
}
function stamp(v:unknown):string{
 const s=str(v,40);
 if(/^\d{4}-\d{2}-\d{2}$/.test(s))return date(s);
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(s)||!Number.isFinite(Date.parse(s)))return fail();
 date(s.slice(0,10));return s;
}
function arr(v:unknown,max:number):unknown[]{
 if(!Array.isArray(v)||v.length>max)return fail();return v;
}
function unique<T>(items:T[],key:(v:T)=>string):T[]{
 if(new Set(items.map(key)).size!==items.length)return fail();return items;
}
function union<T>(a:T[],b:T[]):T[]{return [...new Set([...a,...b])];}
export function parseRestoreFile(text:string,adapter:QuranContentAdapter):RestoreData{
 if(new TextEncoder().encode(text).byteLength>MAX_IMPORT_BYTES)return fail();
 const root=object(JSON.parse(text));
 const wrapped=root.format==='ayati-backup-v1';
 const raw=wrapped?object(root.snapshot):root;
 if(raw.schemaVersion!==2||!raw.preferences||typeof raw.preferences!=='object'||Array.isArray(raw.preferences))return fail();
 if(wrapped&&typeof root.includesReflections!=='boolean')return fail();
 const refs=new Map(adapter.getAllAyahs().map(a=>[a.id,a]));
 const reference=(v:unknown)=>{
  const id=str(v,8);const a=refs.get(id);if(!a)return fail();return a;
 };
 const refList=(v:unknown)=>unique(arr(v,6236).map(x=>reference(x).id),x=>x);
 const rowRef=(r:Record<string,unknown>)=>{
  const a=reference(r.ayahId);
  if(r.surahNumber!==a.surahNumber||r.ayahNumber!==a.ayahNumber)return fail();
  return {ayahId:a.id,surahNumber:a.surahNumber,ayahNumber:a.ayahNumber};
 };
 const p=object(raw.progress);const position=reference(p.lastAyahId);
 if(p.lastSurahNumber!==position.surahNumber||p.lastAyahNumber!==position.ayahNumber)return fail();
 const daily=Object.entries(object(p.dailyHistory));
 if(daily.length>10000)return fail();
 const progress={lastAyahId:position.id,lastSurahNumber:position.surahNumber,lastAyahNumber:position.ayahNumber,
  updatedAt:stamp(p.updatedAt),dailyHistory:Object.fromEntries(daily.map(([d,v])=>[date(d),refList(v)])),visitedAyahIds:refList(p.visitedAyahIds)};
 const bookmarks=unique(arr(raw.bookmarks,6236).map(v=>{
  const r=object(v);const collection=r.collection;
  if(collection!=='favorites'&&collection!=='study'&&collection!=='memorize')return fail();
  return {...rowRef(r),collection,createdAt:stamp(r.createdAt)} satisfies SavedAyah;
 }),r=>r.ayahId);
 const reflections=unique(arr(raw.reflections,6236).map(v=>{
  const r=object(v);return {...rowRef(r),id:str(r.id,160),body:str(r.body,100000),createdAt:stamp(r.createdAt),updatedAt:stamp(r.updatedAt)} satisfies ReflectionEntry;
 }),r=>r.ayahId);
 unique(reflections,r=>r.id);
 if(wrapped&&root.includesReflections===false&&reflections.length)return fail();
 const planEnrollments=unique(arr(raw.planEnrollments,100).map(v=>{
  const r=object(v);return {planId:str(r.planId,120),completedSessions:int(r.completedSessions,10000),startedAt:stamp(r.startedAt),lastSessionAt:stamp(r.lastSessionAt)} satisfies ReadingPlanEnrollment;
 }),r=>r.planId);
 const library=raw.library===undefined?emptyLibrary():object(raw.library);
 const plans=unique(arr(library.plans,4).map(v=>{
  const r=object(v);const id=r.id as PlanId;if(!PLAN_IDS.includes(id))return fail();
  const max=Number(id.split('-')[1]),completed=int(r.completed,max);
  if(r.opened!==null&&(r.opened!==completed||completed===max))return fail();
  return {id,completed,opened:r.opened===null?null:completed};
 }),r=>r.id);
 const reviews=unique(arr(library.reviews,6236).map(v=>{
  const r=object(v);return {ayahId:reference(r.ayahId).id,due:date(r.due),stage:int(r.stage,5),reviews:int(r.reviews,1000000)};
 }),r=>r.ayahId);
 const bookmarked=new Set(bookmarks.map(r=>r.ayahId));
 const collections=unique(arr(library.collections,50).map(v=>{
  const r=object(v);const id=str(r.id,87),name=str(r.name,60);
  if(!/^custom-[a-zA-Z0-9-]{1,80}$/.test(id)||!name.trim()||name!==name.trim())return fail();
  const ayahIds=refList(r.ayahIds);if(ayahIds.some(a=>!bookmarked.has(a)))return fail();
  return {id,name,ayahIds};
 }),r=>r.id);
 unique(collections,r=>r.name.toLowerCase());
 return {progress,bookmarks,reflections,planEnrollments,library:{plans,reviews,collections}};
}

// Object property insertion order is not a semantic change in a JSON backup.
function canonicalJson(value:unknown):string{
 return JSON.stringify(value,(_key,v:unknown)=>{
  if(!v||typeof v!=='object'||Array.isArray(v))return v;
  const row=v as Record<string,unknown>;
  return Object.fromEntries(Object.keys(row).sort().map(k=>[k,row[k]]));
 });
}
export function previewRestore(base:AyatiLocalSnapshot,incoming:RestoreData,choice:ConflictChoice):RestorePreview{
 const conflicts:RestoreConflict[]=[];
 const merge=<T>(local:T[],remote:T[],key:(r:T)=>string,kind:RestoreConflict['kind']):T[]=>{
  const map=new Map(local.map(r=>[key(r),r]));
  for(const row of remote){
   const id=key(row),old=map.get(id);
   if(old===undefined)map.set(id,row);
   else if(canonicalJson(old)!==canonicalJson(row)){
    conflicts.push({kind,key:id});if(choice==='incoming')map.set(id,row);
   }
  }
  return [...map.values()];
 };
 const l=base.library??emptyLibrary(),r=incoming.library;
 const bookmarks=merge(base.bookmarks,incoming.bookmarks,x=>x.ayahId,'bookmark');
 const reflections=merge(base.reflections,incoming.reflections,x=>x.ayahId,'reflection');
 unique(reflections,x=>x.id);
 const plans=merge(l.plans,r.plans,x=>x.id,'plan');
 const reviews=merge(l.reviews,r.reviews,x=>x.ayahId,'review');
 const collections=merge(l.collections,r.collections,x=>x.id,'collection');
 // Different collection IDs with the same display name are ambiguous. Stop rather than silently rename or drop.
 if(collections.length>50||new Set(collections.map(c=>c.name.toLowerCase())).size!==collections.length)throw Error('Collection name conflict or limit exceeded');
 const dayHistory={...base.progress.dailyHistory};
 for(const [day,ids] of Object.entries(incoming.progress.dailyHistory))dayHistory[day]=union(dayHistory[day]??[],ids);
 const visitedAyahIds=union(base.progress.visitedAyahIds,incoming.progress.visitedAyahIds);
 const result:AyatiLocalSnapshot={...base,bookmarks,reflections,progress:{...base.progress,dailyHistory:dayHistory,visitedAyahIds},
  planEnrollments:merge(base.planEnrollments,incoming.planEnrollments,x=>x.planId,'legacy-plan'),
  library:{plans,reviews,collections}};
 return {base,result,conflicts,added:{bookmarks:bookmarks.length-base.bookmarks.length,reflections:reflections.length-base.reflections.length,reviews:reviews.length-l.reviews.length,collections:collections.length-l.collections.length,visits:visitedAyahIds.length-base.progress.visitedAyahIds.length}};
}
export function applyRestorePreview(current:AyatiLocalSnapshot,preview:RestorePreview):AyatiLocalSnapshot{
 return current===preview.base?preview.result:current;
}
