import {test,expect} from '@playwright/test';
import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';
import english from '../../data/quran/generated/english_rwwad.json';
test.use({serviceWorkers:'block'});
test('reader rejects a corrupted content pack and retries without displaying incomplete Quran',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const pattern='**/data/reader/english-*.json';
 await page.route(pattern,async route=>{
  const response=await route.fetch();
  const bytes=Buffer.from(await response.body());
  bytes[bytes.length-1]^=1;
  await route.fulfill({status:200,contentType:'application/json',body:bytes});
 });
 await page.goto('/?autostart=1');
 await expect(page.getByTestId('reader-bootstrap-status')).toContainText('could not be verified');
 await expect(page.locator('article[data-ayah-id]')).toHaveCount(0);
 await page.unroute(pattern);
 await page.getByRole('button',{name:'Try again',exact:true}).click();
 const verse=page.locator('article[data-ayah-id="1:1"]');
 await expect(verse.locator('[lang="ar"]')).toHaveText(arabic.ayahs[0].arabicText);
 await expect(verse.locator('[lang="en"] > p').first()).toHaveText(english.records[0].translation);
});
