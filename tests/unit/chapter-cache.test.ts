import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAPTER_CACHE_NAME,chapterEntries,chapterDownloadBytes,isOwnedChapterCache} from '../../lib/quran/chapter-cache-access';
import manifest from '../../lib/quran/reader-chapter-manifest.json';
test('offline chapter selection is confined to the current immutable manifest',()=>{
 assert.equal(CHAPTER_CACHE_NAME,'ayati-chapters-v1-'+manifest.metadata.sha256);
 assert.ok(isOwnedChapterCache(CHAPTER_CACHE_NAME));
 assert.equal(isOwnedChapterCache('ayati-offline-v2-example'),false);
 assert.equal(isOwnedChapterCache('ayati-chapters-v1-unrelated'),false);
 const paths=new Set<string>();
 for(let surah=1;surah<=114;surah++){
  const entries=chapterEntries(surah);
  assert.equal(entries.length,4);
  assert.equal(entries[0].path,manifest.metadata.path);
  assert.equal(chapterDownloadBytes(surah),entries.reduce((n,e)=>n+e.bytes,0));
  for(const [i,lang] of (['ar','en','fr'] as const).entries()){
   assert.equal(entries[i+1].path,manifest.chapters[lang][surah-1].path);
   paths.add(entries[i+1].path);
  }
 }
 assert.equal(paths.size,342);
 for(const n of [0,115,NaN,1.5])assert.throws(()=>chapterEntries(n));
});
