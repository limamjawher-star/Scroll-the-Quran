import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const manifest=read('lib/quran/reader-chapter-manifest.json');
const ar=read('data/quran/generated/tanzil-arabic-v1.1.json');
const en=read('data/quran/generated/english_rwwad.json');
const fr=read('data/quran/generated/french_rashid.json');
function load(entry){
 const bytes=readFileSync('public'+entry.path);
 assert.equal(bytes.length,entry.bytes);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
 assert.ok(entry.path.endsWith('-'+entry.sha256+'.json'));
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
test('all 342 chapter packs exactly reconstruct all canonical source records and footnotes',()=>{
 assert.equal(manifest.coverage,6236);
 const paths=new Set();
 for(const [language,source] of Object.entries({ar,en,fr})){
  const entries=manifest.chapters[language];
  assert.equal(entries.length,114);
  const records=[];
  for(const [i,entry] of entries.entries()){
   assert.equal(entry.surah,i+1);assert.equal(entry.language,language);
   assert.equal(entry.start,ar.surahs[i].start);assert.equal(entry.ayahCount,ar.surahs[i].ayahCount);
   assert.equal(entry.path,'/data/reader/chapters/'+language+'/'+(i+1)+'-'+entry.sha256+'.json');
   assert.ok(!paths.has(entry.path));paths.add(entry.path);
   const data=load(entry);
   assert.equal(data.language,language);assert.equal(data.surah,i+1);
   assert.equal(data.sourceId,entry.sourceId);assert.equal(data.canonicalSha256,entry.canonicalSha256);
   assert.equal(data.records.length,entry.ayahCount);
   records.push(...data.records);
  }
  assert.equal(records.length,6236);
  assert.deepEqual(records,source.ayahs??source.records);
 }
 assert.equal(paths.size,342);
});
test('compact metadata preserves every canonical boundary and original source attribution',()=>{
 const m=load(manifest.metadata);
 assert.equal(m.coverage,6236);
 for(const key of ['surahs','juz','pages','sajdas','metadataSource'])assert.deepEqual(m[key],ar[key]);
 for(const [lang,data] of Object.entries({ar,en,fr}))assert.deepEqual(m.sources[lang].source,data.source);
 for(const [field,kind] of [['juzNumber','juz'],['pageNumber','page'],['hizbQuarter','hizb']]){
  const partition=m.partitions[kind];let j=0;
  for(const [i,a] of ar.ayahs.entries()){
   while(partition[j+1]?.ordinal<=i)j++;
   assert.equal(partition[j].index,a[field]);
  }
 }
 assert.equal('ayahs' in m,false);
});
