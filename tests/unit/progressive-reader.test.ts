import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {loadCanonicalMetadata} from '../../lib/quran/load-reader-chapter';
import {resolvePreviewReference,adjacentReference,loadPreviewChapter,previewVerse} from '../../lib/quran/progressive-reader';
const paths:string[]=[];
const options={subtle:webcrypto.subtle as unknown as SubtleCrypto,fetchImpl:async(input:RequestInfo|URL)=>{paths.push(String(input));return new Response(readFileSync('public'+String(input)));}};
test('canonical startup preference and cross-chapter navigation are exact',async()=>{
 const metadata=await loadCanonicalMetadata(options);
 assert.equal(resolvePreviewReference(metadata,'2:255','114:6'),'2:255');
 assert.equal(resolvePreviewReference(metadata,'2:287','114:6'),'114:6');
 assert.equal(resolvePreviewReference(metadata,null,'999:1'),'1:1');
 assert.equal(adjacentReference(metadata,'1:7',1),'2:1');
 assert.equal(adjacentReference(metadata,'2:1',-1),'1:7');
 assert.equal(adjacentReference(metadata,'1:1',-1),undefined);
 assert.equal(adjacentReference(metadata,'114:6',1),undefined);
});
test('selected chapter loads only requested language and aligns exact verse records',async()=>{
 paths.length=0;
 const chapter=await loadPreviewChapter(2,'fr',options);
 assert.equal(paths.length,2);assert.ok(paths.some(p=>p.includes('/chapters/ar/2-')));assert.ok(paths.some(p=>p.includes('/chapters/fr/2-')));
 const verse=previewVerse(chapter,'2:255');
 assert.equal(verse?.arabic.id,'2:255');assert.equal(verse?.translation?.id,'2:255');assert.equal(previewVerse(chapter,'1:1'),undefined);
 paths.length=0;
 const onlyArabic=await loadPreviewChapter(112,'ar',options);
 assert.equal(paths.length,1);assert.equal(onlyArabic.translation,undefined);
});
