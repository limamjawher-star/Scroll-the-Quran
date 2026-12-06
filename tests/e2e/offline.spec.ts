import { test, expect, type Page } from '@playwright/test';
import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';
import french from '../../data/quran/generated/french_rashid.json';

async function jump(page:Page,id:string){
  await page.getByRole('button',{name:'Select Surah',exact:true}).click();
  await page.getByRole('searchbox',{name:'Choose a Surah'}).fill(id);
  await page.getByRole('button',{name:'Jump to ayah '+id,exact:true}).click();
  await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText(id);
}
test('complete offline cache permits disconnected reload, Quran navigation and persisted bookmarks',async({page,context})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/?autostart=1');
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller)),{timeout:45000}).toBe(true);
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await expect(page.getByTestId('offline-readiness')).toHaveAttribute('data-state','ready');
  await page.getByRole('tablist',{name:'Translation language'}).getByRole('tab',{name:'Français',exact:true}).click();
  await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('button',{name:'Read',exact:true}).click();
  await page.evaluate(async()=>{const cache=await caches.open('unrelated-app-test');await cache.put('/unrelated-test',new Response('keep'));});
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await jump(page,'2:255');
  const card=page.locator('article[data-ayah-id="2:255"]');
  const ordinal=arabic.ayahs.findIndex(a=>a.id==='2:255');
  await expect(card.locator('[lang="ar"]')).toHaveText(arabic.ayahs[ordinal].arabicText);
  await expect(card.locator('[lang="fr"] > p').first()).toHaveText(french.records[ordinal].translation);
  await card.getByRole('button',{name:'Save Ayah 2:255',exact:true}).filter({visible:true}).click();
  await expect(card.getByRole('button',{name:'Saved 2:255',exact:true}).filter({visible:true})).toBeVisible();
  // Let the existing asynchronous IndexedDB/localStorage write complete before reload.
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ayati_local_snapshot_v1')||'{}').bookmarks?.some((b:{ayahId:string})=>b.ayahId==='2:255')??false)).toBe(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText('2:255');
  await expect(card.getByRole('button',{name:'Saved 2:255',exact:true}).filter({visible:true})).toBeVisible();
  // Chapter mode is experimental and is not part of the complete offline pack.
  // An offline deep link must recover through the existing verified full reader.
  await page.goto('/?chapters=1&progressive=1&autostart=1&ayah=2:255',{waitUntil:'domcontentloaded'});
  await expect(page.getByTestId('chapter-bootstrap-status')).toHaveAttribute('role','alert',{timeout:45000});
  await expect(page.locator('article[data-ayah-id]')).toHaveCount(0);
  await page.getByRole('button',{name:'Open full reader',exact:true}).click();
  await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText('2:255');
  await expect(card.locator('[lang="ar"]')).toHaveText(arabic.ayahs[ordinal].arabicText);
  await expect(card.getByRole('button',{name:'Saved 2:255',exact:true}).filter({visible:true})).toBeVisible();
  expect(new URL(page.url()).searchParams.has('chapters')).toBe(false);
  expect(new URL(page.url()).searchParams.has('progressive')).toBe(false);
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await expect(page.getByTestId('offline-readiness')).toHaveAttribute('data-state','ready');
  const cached=await page.evaluate(async()=>{
    const names=await caches.keys();
    const name=names.find(n=>n.startsWith('ayati-offline-v2-'));
    if(!name)throw Error('No reader cache');
    return {names,paths:(await (await caches.open(name)).keys()).map(r=>new URL(r.url).pathname)};
  });
  expect(cached.names).toContain('unrelated-app-test');
  expect(cached.paths).toContain('/');
  expect(cached.paths.some(p=>p.endsWith('.woff2'))).toBe(true);
  expect(cached.paths.filter(p=>/^\/data\/reader\/(?:arabic|english|french)-[a-f0-9]{64}\.json$/.test(p))).toHaveLength(3);
  expect(cached.paths.every(p=>p==='/'||p==='/manifest.webmanifest'||/^\/data\/reader\/(?:arabic|english|french)-[a-f0-9]{64}\.json$/.test(p)||p.startsWith('/_next/static/')||p.endsWith('.png')||p==='/icon.svg')).toBe(true);
  // A removed asset must make readiness false, not silently claim full offline support.
  await page.evaluate(async()=>{
    const name=(await caches.keys()).find(n=>n.startsWith('ayati-offline-v2-'))!;
    await (await caches.open(name)).delete('/icon.svg');
  });
  await page.getByRole('button',{name:'Check offline files'}).click();
  await expect(page.getByTestId('offline-readiness')).toHaveAttribute('data-state','not-ready');
  await context.setOffline(false);
});
