import test from 'node:test';
import assert from 'node:assert/strict';
import { getQuranContentAdapter } from '../../lib/quran';
import { createDefaultSnapshot } from '../../lib/storage/indexeddb';
import { discoverAyahs, readingSuggestions, goalSuggestion, GOALS } from '../../lib/domain/discovery';
import { getLocalDateKey } from '../../lib/domain/journey';

const adapter=getQuranContentAdapter();
test('topic results come from actual published English translation matches',()=>{
 const results=discoverAyahs(adapter,'','en','mercy');
 assert.ok(results.length>0);
 assert.ok(results.length<6236);
 assert.ok(results.every(a=>a.translation.en.toLowerCase().includes('mercy')));
 assert.equal(new Set(results.map(a=>a.id)).size,results.length);
});
test('language filters preserve canonical reference lookup and combined filters',()=>{
 for(const language of ['ar','en','fr'] as const)assert.deepEqual(discoverAyahs(adapter,'٢:٢٥٥',language).map(a=>a.id),['2:255']);
 assert.equal(discoverAyahs(adapter,'2:255','en','mercy').length,adapter.getAyahById('2:255')!.translation.en.toLowerCase().includes('mercy')?1:0);
});
test('daily recommendations follow canonical sequence without wrapping',()=>{
 const snapshot=createDefaultSnapshot();
 const date=new Date(2026,11,4,12);
 snapshot.preferences.dailyAyahGoal=5;
 snapshot.progress.lastAyahId='1:7';
 snapshot.progress.dailyHistory[getLocalDateKey(date)]=['1:7'];
 const r=readingSuggestions(adapter,snapshot,date);
 assert.equal(r.remaining,4);
 assert.deepEqual(r.sequence.map(a=>a.id),['2:1','2:2','2:3','2:4']);
 snapshot.progress.lastAyahId='114:6';
 snapshot.progress.dailyHistory[getLocalDateKey(date)]=['114:6'];
 assert.equal(readingSuggestions(adapter,snapshot,date).sequence.length,0);
 assert.equal(readingSuggestions(adapter,snapshot,date).finished,true);
});
test('completed daily goal yields no forced reading; invalid bookmarks ignored',()=>{
 const s=createDefaultSnapshot();const date=new Date(2026,11,4,12);
 s.preferences.dailyAyahGoal=3;
 s.progress.dailyHistory[getLocalDateKey(date)]=['1:1','1:2','1:3'];
 s.bookmarks=[{ayahId:'999:1',surahNumber:999,ayahNumber:1,collection:'favorites',createdAt:'2026-12-04'},{ayahId:'1:2',surahNumber:1,ayahNumber:2,collection:'favorites',createdAt:'2026-12-04'}];
 const r=readingSuggestions(adapter,s,date);
 assert.equal(r.remaining,0);assert.equal(r.sequence.length,0);assert.equal(r.bookmark?.id,'1:2');
});
test('goal recommendation requires sufficient history and never mutates preferences',()=>{
 const s=createDefaultSnapshot();const date=new Date(2026,11,4,12);
 const before=s.preferences.dailyAyahGoal;
 assert.equal(goalSuggestion(s.progress,before,date).reason,'insufficient-history');
 for(let i=1;i<=7;i++){
  const d=new Date(date);d.setDate(d.getDate()-i);
  s.progress.dailyHistory[getLocalDateKey(d)]=adapter.getAllAyahs().slice(0,10).map(a=>a.id);
 }
 const result=goalSuggestion(s.progress,before,date);
 assert.equal(result.goal,10);assert.equal(result.activeDays,7);assert.ok(GOALS.includes(result.goal as typeof GOALS[number]));
 assert.equal(s.preferences.dailyAyahGoal,before);
});
