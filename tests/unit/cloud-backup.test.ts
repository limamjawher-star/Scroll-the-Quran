import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveCloudConfig} from '../../lib/supabase/cloud-config';
import {buildBackup,isBackupEnvelope} from '../../lib/supabase/backup-format';
import {createDefaultSnapshot} from '../../lib/storage/indexeddb';
const url='https://example.supabase.co',key='sb_publishable_synthetic_fixture';
test('cloud activation requires explicit flag and hosted publishable credentials',()=>{
 assert.deepEqual(resolveCloudConfig('true',url,key),{url,key});
 for(const [flag,host,k] of [['false',url,key],['true','http://example.supabase.co',key],['true','https://example.supabase.co.evil.test',key],['true',url,'sb_secret_test'],['true',url,'legacy-jwt'],['true',url+'/path',key]])assert.equal(resolveCloudConfig(flag,host,k),null);
});
test('backup excludes private reflections by default and never mutates local data',()=>{
 const s=createDefaultSnapshot();
 s.reflections=[{id:'test',ayahId:'1:1',surahNumber:1,ayahNumber:1,body:'Synthetic private test',createdAt:'2026-12-05',updatedAt:'2026-12-05'}];
 s.legacyPlaceholderProgress=s.progress;
 const b=buildBackup(s,false);
 assert.equal(b.includesReflections,false);assert.deepEqual(b.snapshot.reflections,[]);
 assert.equal(b.snapshot.legacyPlaceholderProgress,undefined);assert.equal(s.reflections.length,1);
 assert.ok(isBackupEnvelope(b));
 assert.equal(buildBackup(s,true).snapshot.reflections[0].body,'Synthetic private test');
 assert.equal(isBackupEnvelope({...b,snapshot:{...b.snapshot,reflections:s.reflections}}),false);
});
test('invalid schema and oversized data are rejected before upload',()=>{
 const s=createDefaultSnapshot();
 assert.throws(()=>buildBackup({...s,schemaVersion:1},false));
 s.reflections=[{id:'test',ayahId:'1:1',surahNumber:1,ayahNumber:1,body:'x'.repeat(950000),createdAt:'2026-12-05',updatedAt:'2026-12-05'}];
 assert.throws(()=>buildBackup(s,true),/size limit/);
 assert.equal(isBackupEnvelope({format:'ayati-backup-v1'}),false);
});
