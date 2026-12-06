import {test,expect} from '@playwright/test';
import manifest from '../../lib/quran/reader-chapter-manifest.json';
import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';
const cacheName='ayati-chapters-v1-'+manifest.metadata.sha256;
test('complete verified chapter library can be prepared from the installed offline Quran and checked after eviction',async({page,context})=>{
 test.setTimeout(180000);
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?autostart=1');
 await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller)),{timeout:45000}).toBe(true);
 await page.getByRole('button',{name:'Settings',exact:true}).filter({visible:true}).click();
 await expect(page.getByTestId('offline-readiness')).toHaveAttribute('data-state','ready',{timeout:45000});
 await context.setOffline(true);
 await page.getByRole('button',{name:'Prepare all 114 surahs',exact:true}).click();
 const status=page.getByTestId('complete-chapter-status');
 await expect(status).toHaveAttribute('data-state','ready',{timeout:90000});
 expect(await page.evaluate(async name=>(await(await caches.open(name)).keys()).length,cacheName)).toBe(343);
 await page.goto('/?chapters=1&autostart=1&ayah=114:6',{waitUntil:'domcontentloaded'});
 await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText('114:6');
 await expect(page.locator('article[data-ayah-id="114:6"] [lang="ar"]')).toHaveText(arabic.ayahs.at(-1)!.arabicText);
 await page.getByRole('button',{name:'Settings',exact:true}).filter({visible:true}).click();
 await page.getByRole('button',{name:'Verify complete chapter library',exact:true}).click();
 await expect(status).toHaveAttribute('data-state','ready',{timeout:60000});
 await page.evaluate(async({name,path})=>{await(await caches.open(name)).delete(path);},{name:cacheName,path:manifest.chapters.fr[113].path});
 await page.getByRole('button',{name:'Verify complete chapter library',exact:true}).click();
 await expect(status).toHaveAttribute('data-state','missing',{timeout:60000});
 // The full original offline installation is not affected by chapter eviction.
 await expect(page.getByTestId('offline-readiness')).toHaveAttribute('data-state','ready');
 await context.setOffline(false);
});
test('quota failure never reports a complete chapter installation',async({page,context})=>{
 test.setTimeout(90000);
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?autostart=1');
 await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller)),{timeout:45000}).toBe(true);
 await page.getByRole('button',{name:'Settings',exact:true}).filter({visible:true}).click();
 await expect(page.getByTestId('offline-readiness')).toHaveAttribute('data-state','ready');
 await page.evaluate(()=>{
  const original=Cache.prototype.put;
  Cache.prototype.put=function(request,response){
   const path=typeof request==='string'?request:request instanceof URL?request.pathname:new URL(request.url).pathname;
   if(path.includes('/data/reader/chapters/'))return Promise.reject(new DOMException('Synthetic storage limit','QuotaExceededError'));
   return original.call(this,request,response);
  };
 });
 await context.setOffline(true);
 await page.getByRole('button',{name:'Prepare all 114 surahs',exact:true}).click();
 const status=page.getByTestId('complete-chapter-status');
 await expect(status).toHaveAttribute('data-state','quota');
 await expect(status).toContainText('Not enough browser storage');
 await page.getByRole('button',{name:'Verify complete chapter library',exact:true}).click();
 await expect(status).toHaveAttribute('data-state','missing');
 await expect(page.getByTestId('offline-readiness')).toHaveAttribute('data-state','ready');
 await context.setOffline(false);
});
