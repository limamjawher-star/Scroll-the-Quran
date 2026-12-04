import test from 'node:test';
import assert from 'node:assert/strict';
import { getQuranContentAdapter, VerifiedQuranContentAdapter } from '../../lib/quran';
import { normalizeSearch } from '../../lib/quran/verified-provider';
import { createDefaultSnapshot, sanitizeSnapshot } from '../../lib/storage/indexeddb';
import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';
import english from '../../data/quran/generated/english_rwwad.json';
import french from '../../data/quran/generated/french_rashid.json';

const adapter=getQuranContentAdapter();
test('verified adapter is active and complete',()=>{
  assert.ok(adapter instanceof VerifiedQuranContentAdapter);
  assert.equal(adapter.verificationStatus,'verified');
  assert.equal(adapter.listSurahs().length,114);
  assert.equal(adapter.getAllAyahs().length,6236);
  assert.equal(new Set(adapter.getAllAyahs().map(a=>a.id)).size,6236);
  assert.equal(adapter.getAllAyahs()[0].id,'1:1');
  assert.equal(adapter.getAllAyahs().at(-1)?.id,'114:6');
  for(const s of arabic.surahs) assert.equal(adapter.getAyahsBySurah(s.number).length,s.ayahCount);
});
test('all Arabic verses, translation strings and footnotes equal approved bundles',()=>{
  for (const [i,a] of adapter.getAllAyahs().entries()) {
    assert.equal(a.id,arabic.ayahs[i].id);
    assert.equal(a.arabicText,arabic.ayahs[i].arabicText);
    assert.equal(a.juzNumber,arabic.ayahs[i].juzNumber);
    assert.equal(a.pageNumber,arabic.ayahs[i].pageNumber);
    assert.equal(a.translation.en,english.records[i].translation);
    assert.equal(a.translation.fr,french.records[i].translation);
    assert.equal(a.translationFootnotes?.en,english.records[i].footnotes);
    assert.equal(a.translationFootnotes?.fr,french.records[i].footnotes);
    assert.equal(a.audioDurationSeconds,0);
    assert.deepEqual(a.words,[]);
    assert.deepEqual(a.themes,[]);
  }
});
test('canonical search, Arabic digits, surah and juz queries',()=>{
  for(const id of ['1:1','2:255','2:282','9:1','27:30','95:1','97:1','112:1','114:6'])assert.deepEqual(adapter.searchAyahs(id).map(a=>a.id),[id]);
  assert.equal(adapter.searchAyahs('٢:٢٥٥')[0]?.id,'2:255');
  assert.equal(adapter.searchAyahs('2').length,286);
  assert.equal(adapter.searchAyahs('juz 30')[0]?.id,'78:1');
  const sample=adapter.getAyahById('2:255')!;
  assert.ok(adapter.searchAyahs(normalizeSearch(sample.arabicText).slice(0,20)).some(a=>a.id===sample.id));
  assert.equal(adapter.searchAyahs('','mercy').length,0);
});
test('legacy placeholder reading and plans do not become genuine reading totals',()=>{
  const legacy=createDefaultSnapshot();
  legacy.schemaVersion=1;
  legacy.progress.visitedAyahIds=['1:1','1:2'];
  legacy.progress.dailyHistory={'2026-12-03':['1:1','1:2']};
  legacy.preferences.locale='fr';
  legacy.bookmarks=[{ayahId:'1:2',surahNumber:1,ayahNumber:2,collection:'favorites',createdAt:'2026-12-03'}];
  legacy.reflections=[{id:'note',ayahId:'1:2',surahNumber:1,ayahNumber:2,body:'Private test note',createdAt:'2026-12-03',updatedAt:'2026-12-03'}];
  legacy.planEnrollments=[{planId:'test',completedSessions:1,startedAt:'2026-12-03',lastSessionAt:'2026-12-03'}];
  const migrated=sanitizeSnapshot(legacy);
  assert.equal(migrated.schemaVersion,2);
  assert.deepEqual(migrated.progress.visitedAyahIds,[]);
  assert.deepEqual(migrated.progress.dailyHistory,{});
  assert.deepEqual(migrated.legacyPlaceholderProgress,legacy.progress);
  assert.deepEqual(migrated.legacyPlaceholderPlans,legacy.planEnrollments);
  assert.deepEqual(migrated.bookmarks,legacy.bookmarks);
  assert.deepEqual(migrated.reflections,legacy.reflections);
  assert.equal(migrated.preferences.translationLanguage,'fr');
  assert.deepEqual(sanitizeSnapshot(migrated),migrated);
});
