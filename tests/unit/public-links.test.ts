import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePublicReference,versePath,readerPath,publicSiteOrigin} from '../../lib/quran/public-links';
import {publicVerse,publicChapters} from '../../lib/quran/public-content';

test('all 6236 canonical public routes resolve without omissions',()=>{
 const chapters=publicChapters();
 assert.equal(chapters.length,114);
 let count=0;
 for(const s of chapters){
  for(let n=1;n<=s.totalAyahCount;n++){
   const data=publicVerse(String(s.number),String(n));
   assert.equal(data?.verse.id,s.number+':'+n);
   assert.equal(versePath(data!.verse.id),'/quran/'+s.number+'/'+n);
   count++;
  }
  assert.equal(publicVerse(String(s.number),String(s.totalAyahCount+1)),null);
 }
 assert.equal(count,6236);
});
test('public links reject malformed references and never include user state',()=>{
 assert.equal(parsePublicReference('01','1'),null);
 assert.equal(parsePublicReference('1','1?note=private'),null);
 assert.equal(publicVerse('115','1'),null);
 assert.equal(publicVerse('1','8'),null);
 assert.throws(()=>versePath('1:1:private'));
 assert.equal(readerPath('2:255'),'/?ayah=2%3A255');
});
test('public canonical origin requires a clean HTTPS origin',()=>{
 assert.equal(publicSiteOrigin('https://ayati.example.org/'),'https://ayati.example.org');
 for(const origin of [undefined,'http://example.org','https://example.org/reader','https://user@example.org','https://example.org/?q=1'])assert.equal(publicSiteOrigin(origin),null);
});
