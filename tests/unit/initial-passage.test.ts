import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {loadInitialPassage} from '../../lib/quran/initial-passage';
import {createDefaultSnapshot} from '../../lib/storage/indexeddb';
const calls:string[]=[];
const options={subtle:webcrypto.subtle as unknown as SubtleCrypto,fetchImpl:async(input:RequestInfo|URL)=>{calls.push(String(input));return new Response(readFileSync('public'+String(input)));}};
test('initial passage uses saved canonical position and only selected translation',async()=>{
 calls.length=0;
 const snapshot=createDefaultSnapshot();
 snapshot.progress.lastAyahId='112:1';snapshot.preferences.translationLanguage='fr';
 const original=JSON.stringify(snapshot);
 const result=await loadInitialPassage(null,async()=>snapshot,options);
 assert.equal(result.id,'112:1');assert.equal(result.verse.translation?.id,'112:1');
 assert.equal(calls.length,3);
 assert.ok(calls.some(p=>p.includes('/chapters/ar/112-')));
 assert.ok(calls.some(p=>p.includes('/chapters/fr/112-')));
 assert.ok(!calls.some(p=>p.includes('/chapters/en/')));
 assert.equal(JSON.stringify(snapshot),original);
});
test('valid shared reference wins and hidden translation requests Arabic only',async()=>{
 calls.length=0;
 const snapshot=createDefaultSnapshot();snapshot.preferences.showTranslation=false;
 const result=await loadInitialPassage('2:255',async()=>snapshot,options);
 assert.equal(result.id,'2:255');assert.equal(result.verse.translation,undefined);
 assert.equal(calls.length,2);
 assert.ok(calls.some(p=>p.includes('/chapters/ar/2-')));
});
