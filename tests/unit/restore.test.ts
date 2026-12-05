import test from 'node:test';
import assert from 'node:assert/strict';
import {getQuranContentAdapter} from '../../lib/quran';
import {createDefaultSnapshot} from '../../lib/storage/indexeddb';
import {buildBackup} from '../../lib/supabase/backup-format';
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
