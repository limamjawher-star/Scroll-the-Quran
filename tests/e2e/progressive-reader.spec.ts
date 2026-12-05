import {test,expect} from '@playwright/test';
import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';
import english from '../../data/quran/generated/english_rwwad.json';
import french from '../../data/quran/generated/french_rashid.json';
import {createDefaultSnapshot} from '../../lib/storage/indexeddb';
test.use({serviceWorkers:'block'});
test('progressive preview resumes or opens a direct ayah, loads only selected chapters and preserves local data',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const snapshot=createDefaultSnapshot('2026-01-01T00:00:00.000Z');
 snapshot.preferences.onboardingPromptDismissed=true;
 snapshot.progress.lastAyahId='1:7';snapshot.progress.lastAyahNumber=7;
 const original=JSON.stringify(snapshot);
 await page.addInitScript(value=>{if(!localStorage.getItem('ayati_local_snapshot_v1'))localStorage.setItem('ayati_local_snapshot_v1',value);},original);
 const paths:string[]=[];
 page.on('request',r=>paths.push(new URL(r.url()).pathname));
 await page.goto('/read-preview');
 const passage=page.locator('[data-preview-ayah]');
 await expect(passage).toHaveAttribute('data-preview-ayah','1:7');
 await expect(passage.locator('p[lang="ar"]')).toHaveText(arabic.ayahs[6].arabicText);
 await expect(passage.locator('section[lang="en"] > p').first()).toHaveText(english.records[6].translation);
 expect(paths.some(p=>p.includes('/chapters/fr/'))).toBe(false);
 expect(paths.some(p=>/^\/data\/reader\/(arabic|english|french)-/.test(p))).toBe(false);
 await page.getByRole('button',{name:'Next ayah',exact:true}).click();
 await expect(passage).toHaveAttribute('data-preview-ayah','2:1');
 await page.getByLabel('Ayah',{exact:true}).selectOption('255');
 await expect(passage).toHaveAttribute('data-preview-ayah','2:255');
 await page.getByLabel('Translation',{exact:true}).selectOption('fr');
 const index=arabic.ayahs.findIndex(a=>a.id==='2:255');
 await expect(passage.locator('section[lang="fr"] > p').first()).toHaveText(french.records[index].translation);
 expect(await page.evaluate(()=>localStorage.getItem('ayati_local_snapshot_v1'))).toBe(original);
 expect(paths.some(p=>/^\/data\/reader\/(arabic|english|french)-/.test(p))).toBe(false);
 await expect(page.getByRole('link',{name:'Open full reader'})).toHaveAttribute('href','/?ayah=2%3A255');
 await page.getByRole('link',{name:'Open full reader'}).click();
 await expect(page.locator('article[data-ayah-id="2:255"]')).toBeVisible();
});
test('tampered chapter fails closed and retry restores authentic direct verse',async({page})=>{
 let corrupt=true;
 await page.route('**/data/reader/chapters/ar/2-*.json',async route=>{
  if(!corrupt){await route.continue();return;}
  const response=await route.fetch();const body=await response.body();body[0]^=1;
  await route.fulfill({response,body});
 });
 await page.goto('/read-preview?ayah=2:255');
 await expect(page.getByRole('alert')).toContainText('No unverified text is shown');
 await expect(page.locator('[data-preview-ayah]')).toHaveCount(0);
 corrupt=false;
 await page.getByRole('button',{name:'Try again',exact:true}).click();
 await expect(page.locator('[data-preview-ayah]')).toHaveAttribute('data-preview-ayah','2:255');
});
