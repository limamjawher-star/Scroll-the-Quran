import {test,expect} from '@playwright/test';
import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';
import english from '../../data/quran/generated/english_rwwad.json';
import french from '../../data/quran/generated/french_rashid.json';
import {createDefaultSnapshot} from '../../lib/storage/indexeddb';
test.use({serviceWorkers:'block'});
const wholePack=/\/data\/reader\/(?:arabic|english|french)-[a-f0-9]+\.json$/;
test('verified saved passage appears before full data and hands off to the original app',async({page})=>{
 const snapshot=createDefaultSnapshot('2026-01-01T00:00:00.000Z');
 snapshot.preferences.onboardingPromptDismissed=true;
 snapshot.preferences.translationLanguage='fr';
 snapshot.progress.lastAyahId='112:1';snapshot.progress.lastSurahNumber=112;snapshot.progress.lastAyahNumber=1;
 const original=JSON.stringify(snapshot);
 await page.addInitScript(value=>{if(!localStorage.getItem('ayati_local_snapshot_v1'))localStorage.setItem('ayati_local_snapshot_v1',value);},original);
 let release!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve;});
 const paths:string[]=[];
 page.on('request',r=>paths.push(new URL(r.url()).pathname));
 await page.route(wholePack,async route=>{await gate;await route.continue();});
 try{
  await page.goto('/?progressive=1&autostart=1');
  const early=page.locator('[data-startup-ayah="112:1"]');
  const i=arabic.ayahs.findIndex(a=>a.id==='112:1');
  await expect(early.locator('p[lang="ar"]')).toHaveText(arabic.ayahs[i].arabicText);
  await expect(early.locator('section[lang="fr"] > p').first()).toHaveText(french.records[i].translation);
  await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toHaveCount(0);
  expect(await page.evaluate(()=>localStorage.getItem('ayati_local_snapshot_v1'))).toBe(original);
  expect(paths.some(p=>p.includes('/chapters/en/'))).toBe(false);
 }finally{release();}
 await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText('112:1');
 await expect(page.locator('article[data-ayah-id="112:1"] [lang="ar"]')).toHaveText(arabic.ayahs.find(a=>a.id==='112:1')!.arabicText);
 await expect(page.locator('[data-startup-ayah]')).toHaveCount(0);
});
test('corrupted early chapter never renders and independently verified full reader recovers',async({page})=>{
 await page.route('**/data/reader/chapters/ar/2-*.json',async route=>{
  const response=await route.fetch();const body=await response.body();body[0]^=1;
  await route.fulfill({response,body});
 });
 await page.goto('/?progressive=1&autostart=1&ayah=2:255');
 await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText('2:255');
 await expect(page.locator('[data-startup-ayah]')).toHaveCount(0);
 expect(await page.evaluate(()=>globalThis.__AYATI_STARTUP_METRICS__?.earlyPassagePaintOpportunityMs)).toBeUndefined();
 await expect(page.locator('article[data-ayah-id="2:255"] [lang="ar"]')).toHaveText(arabic.ayahs.find(a=>a.id==='2:255')!.arabicText);
});
test('failed full pack preserves verified early passage and explicit retry restores full reader',async({page})=>{
 let fail=true;
 await page.route(wholePack,async route=>{if(fail)await route.fulfill({status:503,body:'Unavailable'});else await route.continue();});
 await page.goto('/?progressive=1&autostart=1');
 await expect(page.getByTestId('progressive-startup-status')).toHaveAttribute('role','alert');
 const early=page.locator('[data-startup-ayah="1:1"]');
 await expect(early.locator('p[lang="ar"]')).toHaveText(arabic.ayahs[0].arabicText);
 await expect(early.locator('section[lang="en"] > p').first()).toHaveText(english.records[0].translation);
 fail=false;
 await page.getByRole('button',{name:'Try again',exact:true}).click();
 await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText('1:1');
 await expect(page.locator('[data-startup-ayah]')).toHaveCount(0);
});
