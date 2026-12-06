import {test,expect,type Page} from '@playwright/test';
import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';
import manifest from '../../lib/quran/reader-chapter-manifest.json';
const cacheName='ayati-chapters-v1-'+manifest.metadata.sha256;
const status=(page:Page)=>page.getByTestId('offline-chapter-status');
async function settings(page:Page){
 await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('button',{name:'Settings',exact:true}).click();
 await expect(page.getByTestId('offline-readiness')).toHaveAttribute('data-state','ready',{timeout:45000});
}
test('explicit downloads permit verified chapter reload offline, detect damaged files and preserve the complete offline reader',async({page,context})=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?autostart=1');
 await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller)),{timeout:45000}).toBe(true);
 await settings(page);
 expect(await page.evaluate(name=>caches.has(name),cacheName)).toBe(false);
 await page.getByRole('button',{name:'Download chapter',exact:true}).click();
 await expect(status(page)).toHaveAttribute('data-state','ready',{timeout:45000});
 await page.getByLabel('Surah to download',{exact:true}).selectOption('2');
 await page.getByRole('button',{name:'Download chapter',exact:true}).click();
 await expect(status(page)).toHaveAttribute('data-state','ready',{timeout:45000});
 const paths=await page.evaluate(async name=>(await(await caches.open(name)).keys()).map(r=>new URL(r.url).pathname),cacheName);
 expect(paths).toHaveLength(7);
 expect(paths).toContain(manifest.metadata.path);
 await context.setOffline(true);
 await page.goto('/?chapters=1&autostart=1&ayah=1:7',{waitUntil:'domcontentloaded'});
 const picker=page.getByRole('button',{name:'Select Surah',exact:true});
 await expect(picker).toContainText('1:7');
 await page.locator('article[data-ayah-id="1:7"]').getByRole('button',{name:'Next Ayah',exact:true}).click();
 await expect(picker).toContainText('2:1');
 const card=page.locator('article[data-ayah-id="2:1"]');
 await expect(card.locator('[lang="ar"]')).toHaveText(arabic.ayahs[7].arabicText);
 await card.getByRole('button',{name:'Save Ayah 2:1',exact:true}).filter({visible:true}).click();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ayati_local_snapshot_v1')||'{}').bookmarks?.some((b:{ayahId:string})=>b.ayahId==='2:1'))).toBe(true);
 // Remove the original explicit 1:7 link so reload tests persisted progress.
 await page.goto('/?chapters=1&autostart=1',{waitUntil:'domcontentloaded'});
 await expect(picker).toContainText('2:1');
 await page.reload({waitUntil:'domcontentloaded'});
 await expect(picker).toContainText('2:1');
 await expect(card.getByRole('button',{name:'Saved 2:1',exact:true}).filter({visible:true})).toBeVisible();
 await page.evaluate(async({name,path})=>{
  const cache=await caches.open(name);
  const response=await cache.match(path);
  if(!response)throw Error('Expected cached chapter');
  const bytes=new Uint8Array(await response.arrayBuffer());bytes[0]^=1;
  await cache.put(path,new Response(bytes));
 },{name:cacheName,path:manifest.chapters.ar[1].path});
 await page.reload({waitUntil:'domcontentloaded'});
 await expect(page.getByTestId('chapter-bootstrap-status')).toHaveAttribute('role','alert',{timeout:45000});
 await expect(page.locator('article[data-ayah-id]')).toHaveCount(0);
 await page.getByRole('button',{name:'Open full reader',exact:true}).click();
 await expect(picker).toContainText('2:1');
 await expect(card.locator('[lang="ar"]')).toHaveText(arabic.ayahs[7].arabicText);
 await expect(card.getByRole('button',{name:'Saved 2:1',exact:true}).filter({visible:true})).toBeVisible();
 await settings(page);
 await page.getByLabel('Surah to download',{exact:true}).selectOption('2');
 await page.getByRole('button',{name:'Verify chapter files',exact:true}).click();
 await expect(status(page)).toHaveAttribute('data-state','missing');
 await page.getByRole('button',{name:'Remove chapter files',exact:true}).click();
 await expect(status(page)).toHaveAttribute('data-state','removed');
 await page.getByLabel('Surah to download',{exact:true}).selectOption('1');
 await page.getByRole('button',{name:'Verify chapter files',exact:true}).click();
 await expect(status(page)).toHaveAttribute('data-state','ready');
 await page.evaluate(async()=>{await caches.open('unrelated-test-cache');});
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Remove all chapter downloads',exact:true}).click();
 await expect(status(page)).toHaveAttribute('data-state','removed');
 const names=await page.evaluate(()=>caches.keys());
 expect(names).not.toContain(cacheName);
 expect(names).toContain('unrelated-test-cache');
 expect(names.some(n=>n.startsWith('ayati-offline-v2-'))).toBe(true);
 await context.setOffline(false);
});
test('a corrupted network download writes no chapter files',async({page,context})=>{
 test.setTimeout(90000);
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?autostart=1');
 await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller)),{timeout:45000}).toBe(true);
 await settings(page);
 // The existing worker does not intercept chapter resource paths.
 await context.route('**/data/reader/chapters/ar/1-*.json',async route=>{
  const response=await route.fetch();const body=await response.body();body[0]^=1;
  await route.fulfill({response,body});
 });
 await page.getByRole('button',{name:'Download chapter',exact:true}).click();
 await expect(status(page)).toHaveAttribute('data-state','error');
 expect(await page.evaluate(name=>caches.has(name),cacheName)).toBe(false);
});
