import test from 'node:test';
import assert from 'node:assert/strict';
import { getQuranContentAdapter } from '../../lib/quran';
import { createDefaultSnapshot, sanitizeSnapshot } from '../../lib/storage/indexeddb';
import { applyLibraryAction, planSessions, dueReviews, type LibraryAction } from '../../lib/domain/library';
const adapter=getQuranContentAdapter();
const date=new Date(2026,11,5,12);
const apply=(snapshot:ReturnType<typeof createDefaultSnapshot>,action:LibraryAction)=>applyLibraryAction(snapshot,adapter,action,date);
test('all full Quran plans cover 6236 ordered references exactly once',()=>{
 const canonical=adapter.getAllAyahs().map(a=>a.id);
 for(const id of ['quran-30','quran-60','quran-90'] as const){
  const sessions=planSessions(adapter,id);
  assert.equal(sessions.length,Number(id.split('-')[1]));
  assert.ok(sessions.every(s=>s.length>0));
  assert.deepEqual(sessions.flat(),canonical);
 }
 assert.equal(planSessions(adapter,'quran-30')[29][0],'78:1');
 assert.equal(planSessions(adapter,'short-7').length,7);
});
test('sessions require opening and repeated confirmation cannot advance twice',()=>{
 let s=createDefaultSnapshot();
 assert.equal(apply(s,{type:'complete-session',id:'short-7',index:0}),s);
 s=apply(s,{type:'open-session',id:'short-7',index:0});
 s=apply(s,{type:'complete-session',id:'short-7',index:0});
 assert.equal(s.library?.plans[0].completed,1);
 assert.equal(apply(s,{type:'complete-session',id:'short-7',index:0}),s);
 assert.equal(apply(s,{type:'complete-session',id:'short-7',index:1}),s);
});
test('review queue rejects duplicate additions and stale ratings',()=>{
 let s=apply(createDefaultSnapshot(),{type:'add-review',ayahId:'1:1'});
 assert.equal(dueReviews(s.library!,date).length,1);
 assert.equal(apply(s,{type:'add-review',ayahId:'1:1'}),s);
 assert.equal(apply(s,{type:'add-review',ayahId:'999:1'}),s);
 s=apply(s,{type:'rate-review',ayahId:'1:1',grade:'good',expectedReviews:0});
 assert.equal(s.library?.reviews[0].due,'2026-12-07');
 assert.equal(s.library?.reviews[0].stage,1);
 assert.equal(dueReviews(s.library!,date).length,0);
 assert.equal(apply(s,{type:'rate-review',ayahId:'1:1',grade:'good',expectedReviews:0}),s);
 assert.equal(dueReviews(s.library!,new Date(2026,11,7,12)).length,1);
});
test('custom collections preserve original bookmark when removed',()=>{
 let s=createDefaultSnapshot();
 s.bookmarks=[{ayahId:'1:1',surahNumber:1,ayahNumber:1,collection:'favorites',createdAt:'2026-12-05'}];
 s=apply(s,{type:'create-collection',id:'custom-test',name:' Study notes '});
 s=apply(s,{type:'toggle-member',id:'custom-test',ayahId:'1:1'});
 assert.deepEqual(s.library?.collections[0].ayahIds,['1:1']);
 s=apply(s,{type:'rename-collection',id:'custom-test',name:'New name'});
 assert.equal(s.library?.collections[0].name,'New name');
 assert.equal(apply(s,{type:'create-collection',id:'custom-duplicate',name:'New name'}),s);
 s=apply(s,{type:'remove-collection',id:'custom-test'});
 assert.equal(s.bookmarks.length,1);
 assert.deepEqual(s.library?.collections,[]);
});
test('additive local migration preserves genuine reading history and legacy data',()=>{
 const s=createDefaultSnapshot();
 delete s.library;
 s.progress.visitedAyahIds=['1:1'];
 s.reflections=[{id:'r',ayahId:'1:1',surahNumber:1,ayahNumber:1,body:'Private',createdAt:'2026-12-05',updatedAt:'2026-12-05'}];
 s.planEnrollments=[{planId:'old-plan',completedSessions:1,startedAt:'2026-12-05',lastSessionAt:'2026-12-05'}];
 const migrated=sanitizeSnapshot(s);
 assert.deepEqual(migrated.library,{plans:[],reviews:[],collections:[]});
 assert.deepEqual(migrated.progress,s.progress);
 assert.deepEqual(migrated.reflections,s.reflections);
 assert.deepEqual(migrated.planEnrollments,s.planEnrollments);
 assert.deepEqual(sanitizeSnapshot(migrated),migrated);
});
