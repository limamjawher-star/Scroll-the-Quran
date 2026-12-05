import test from 'node:test';
import assert from 'node:assert/strict';
import {getQuranContentAdapter} from '../../lib/quran';
import {createDefaultSnapshot} from '../../lib/storage/indexeddb';
import {buildBackup, isBackupEnvelope} from '../../lib/supabase/backup-format';
import {applyLibraryAction} from '../../lib/domain/library';
import {parseRestoreFile,previewRestore,applyRestorePreview} from '../../lib/domain/restore';
const adapter=getQuranContentAdapter(),day='2026-12-05';
const note=(body:string)=>({id:'note-1',ayahId:'1:1',surahNumber:1,ayahNumber:1,body,createdAt:day,updatedAt:day});
const saved=(n:number)=>({ayahId:'1:'+n,surahNumber:1,ayahNumber:n,collection:'favorites' as const,createdAt:day});
const parse=(v:unknown)=>parseRestoreFile(JSON.stringify(v),adapter);
test('plain and wrapped version 2 backups import only validated personal data',()=>{
 const s=createDefaultSnapshot();s.reflections=[note('Private sample')];s.bookmarks=[saved(1)];
 s.library!.collections=[{id:'custom-test',name:'Reading',ayahIds:['1:1']}];
 assert.deepEqual(parse(s).reflections,s.reflections);
 assert.deepEqual(parse(buildBackup(s,false)).reflections,[]);
 assert.deepEqual(parse(buildBackup(s,true)).library.collections,s.library!.collections);
});
test('malformed and inconsistent canonical data fail closed',()=>{
 const s=createDefaultSnapshot();s.bookmarks=[{...saved(1),ayahId:'1:8'}];assert.throws(()=>parse(s));
 s.bookmarks=[{...saved(1),ayahNumber:2}];assert.throws(()=>parse(s));
 s.bookmarks=[saved(1),saved(1)];assert.throws(()=>parse(s));
 s.bookmarks=[];s.progress.dailyHistory={'2026-02-30':['1:1']};assert.throws(()=>parse(s));
 s.progress.dailyHistory={};s.library!.plans=[{id:'quran-30',completed:31,opened:null}];assert.throws(()=>parse(s));
 s.library!.plans=[];s.library!.collections=[{id:'custom-test',name:'Reading',ayahIds:['1:2']}];assert.throws(()=>parse(s));
 assert.throws(()=>parse({...createDefaultSnapshot(),schemaVersion:1}));
 assert.throws(()=>parse({format:'ayati-backup-v1',includesReflections:false,snapshot:{...createDefaultSnapshot(),reflections:[note('Private')]}}));
});
test('conflict choices preserve unmatched records and deduplicate reading history',()=>{
 const local=createDefaultSnapshot(),remote=createDefaultSnapshot();
 local.reflections=[note('Local')];remote.reflections=[note('Incoming')];
 local.bookmarks=[saved(1)];remote.bookmarks=[saved(2)];
 local.preferences.theme='dark';
 local.progress.dailyHistory={[day]:['1:1']};remote.progress.dailyHistory={[day]:['1:1','1:2']};
 local.progress.visitedAyahIds=['1:1'];remote.progress.visitedAyahIds=['1:1','1:2'];
 const a=previewRestore(local,parse(remote),'local'),b=previewRestore(local,parse(remote),'incoming');
 assert.equal(a.conflicts.length,1);assert.equal(a.result.reflections[0].body,'Local');assert.equal(b.result.reflections[0].body,'Incoming');
 assert.equal(a.result.bookmarks.length,2);assert.deepEqual(a.result.progress.dailyHistory[day],['1:1','1:2']);
 assert.equal(a.result.preferences.theme,'dark');assert.equal(a.result.progress.lastAyahId,local.progress.lastAyahId);
 assert.equal(local.bookmarks.length,1);assert.equal(applyRestorePreview(local,a),a.result);
 const changed={...local};assert.equal(applyRestorePreview(changed,a),changed);
 assert.equal(previewRestore(a.result,parse(remote),'local').added.bookmarks,0);
});
test('merge refuses ambiguous collection names without modifying local records',()=>{
 const local=createDefaultSnapshot(),remote=createDefaultSnapshot();
 local.library!.collections=[{id:'custom-local',name:'Study',ayahIds:[]}];
 remote.library!.collections=[{id:'custom-remote',name:'study',ayahIds:[]}];
 assert.throws(()=>previewRestore(local,parse(remote),'local'),/Collection/);
 assert.equal(local.library!.collections.length,1);
});

test('equivalent records in a differently ordered export do not create false conflicts',()=>{
 const local=createDefaultSnapshot();
 local.reflections=[note('Same note')];
 local.bookmarks=[saved(1)];
 const remote=parse(local);
 const preview=previewRestore(local,remote,'local');
 assert.deepEqual(preview.conflicts,[]);
});

test('deletion tombstones prevent ordinary merge resurrection while preserving unrelated and newer records',()=>{
 const local=createDefaultSnapshot('2026-12-05T12:00:00.000Z');
 // Older backup without deletions field (legacy v2 export) containing 1:1 (deleted locally) and 1:2 (unrelated new)
 const olderBackup=createDefaultSnapshot('2026-12-05T09:00:00.000Z');
 olderBackup.bookmarks=[
  {ayahId:'1:1',surahNumber:1,ayahNumber:1,collection:'favorites',createdAt:'2026-12-05T09:00:00.000Z'},
  {ayahId:'1:2',surahNumber:1,ayahNumber:2,collection:'study',createdAt:'2026-12-05T09:00:00.000Z'},
 ];
 olderBackup.reflections=[{id:'ref-1',ayahId:'1:1',surahNumber:1,ayahNumber:1,body:'Old note',createdAt:'2026-12-05T09:00:00.000Z',updatedAt:'2026-12-05T09:00:00.000Z'}];
 olderBackup.library!.reviews=[{ayahId:'1:1',due:'2026-12-05',stage:1,reviews:1}];
 olderBackup.library!.collections=[{id:'custom-deleted',name:'Old group',ayahIds:['1:1']}];

 local.deletions={
  bookmarks:{'1:1':'2026-12-05T10:00:00.000Z'},
  reflections:{'1:1':'2026-12-05T10:00:00.000Z'},
  reviews:{'1:1':'2026-12-05T10:00:00.000Z'},
  collections:{'custom-deleted':'2026-12-05T10:00:00.000Z'},
 };

 // Ordinary 'local' merge suppresses deleted items and keeps unrelated bookmark 1:2.
 const localChoice=previewRestore(local,parse(olderBackup),'local');
 assert.deepEqual(localChoice.result.bookmarks.map(b=>b.ayahId),['1:2']);
 assert.deepEqual(localChoice.result.reflections,[]);
 assert.deepEqual(localChoice.result.library?.reviews,[]);
 assert.deepEqual(localChoice.result.library?.collections,[]);
 assert.equal(localChoice.added.bookmarks,1);
 assert.equal(localChoice.conflicts.length,4);

 // Explicit 'incoming' choice allows user-approved recovery of conflicting items.
 const incomingChoice=previewRestore(local,parse(olderBackup),'incoming');
 assert.equal(incomingChoice.result.bookmarks.length,2);
 assert.equal(incomingChoice.result.reflections.length,1);
 assert.equal(incomingChoice.result.library?.reviews.length,1);
 assert.equal(incomingChoice.result.library?.collections.length,1);

 // Strictly newer re-creation in backup is preserved cleanly without conflict.
 const newerBackup=createDefaultSnapshot('2026-12-05T11:00:00.000Z');
 newerBackup.bookmarks=[{ayahId:'1:1',surahNumber:1,ayahNumber:1,collection:'favorites',createdAt:'2026-12-05T11:00:00.000Z'}];
 const newerMerge=previewRestore(local,parse(newerBackup),'local');
 assert.deepEqual(newerMerge.result.bookmarks.map(b=>b.ayahId),['1:1']);
 assert.equal(newerMerge.conflicts.length,0);
 assert.equal(newerMerge.result.deletions?.bookmarks['1:1'],undefined);
});

test('incoming deletion tombstones respect local preservation by default and prune collections when applied',()=>{
 const date=new Date('2026-12-05T10:00:00.000Z');
 let local=createDefaultSnapshot('2026-12-05T09:00:00.000Z');
 local.bookmarks=[{ayahId:'1:1',surahNumber:1,ayahNumber:1,collection:'favorites',createdAt:'2026-12-05T09:00:00.000Z'}];
 local=applyLibraryAction(local,adapter,{type:'create-collection',id:'custom-keep',name:'Keep'},date);
 local=applyLibraryAction(local,adapter,{type:'toggle-member',id:'custom-keep',ayahId:'1:1'},date);

 let remote=createDefaultSnapshot('2026-12-05T10:00:00.000Z');
 remote.deletions={bookmarks:{'1:1':'2026-12-05T10:00:00.000Z'},reflections:{},reviews:{},collections:{}};

 const keepLocal=previewRestore(local,parse(remote),'local');
 assert.equal(keepLocal.conflicts.length,1);
 assert.equal(keepLocal.result.bookmarks.length,1);
 assert.deepEqual(keepLocal.result.library?.collections[0].ayahIds,['1:1']);

 const applyRemoteDeletion=previewRestore(local,parse(remote),'incoming');
 assert.equal(applyRemoteDeletion.result.bookmarks.length,0);
 assert.deepEqual(applyRemoteDeletion.result.library?.collections[0].ayahIds,[]);
 assert.equal(applyRemoteDeletion.result.deletions?.bookmarks['1:1'],'2026-12-05T10:00:00.000Z');
});

test('buildBackup strips reflection tombstones when includeReflections is false and library actions clear tombstones on re-add',()=>{
 const date=new Date('2026-12-05T10:00:00.000Z');
 let s=createDefaultSnapshot('2026-12-05T09:00:00.000Z');
 s=applyLibraryAction(s,adapter,{type:'add-review',ayahId:'1:1'},date);
 s=applyLibraryAction(s,adapter,{type:'remove-review',ayahId:'1:1'},date);
 assert.ok(s.deletions?.reviews['1:1']);
 s.deletions!.reflections['2:255']='2026-12-05T10:00:00.000Z';

 const withoutReflections=buildBackup(s,false);
 assert.equal(isBackupEnvelope(withoutReflections),true);
 assert.deepEqual(withoutReflections.snapshot.deletions?.reflections,{});
 assert.equal(withoutReflections.snapshot.deletions?.reviews['1:1'],date.toISOString());
 assert.throws(()=>parse({...withoutReflections,snapshot:{...withoutReflections.snapshot,deletions:{bookmarks:{},reflections:{'2:255':'2026-12-05T10:00:00.000Z'},reviews:{},collections:{}}}}));

 const readded=applyLibraryAction(s,adapter,{type:'add-review',ayahId:'1:1'},date);
 assert.equal(readded.deletions?.reviews['1:1'],undefined);
});
