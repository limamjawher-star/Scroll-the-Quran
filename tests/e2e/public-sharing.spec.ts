import {test,expect} from '@playwright/test';
import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';
import english from '../../data/quran/generated/english_rwwad.json';
import french from '../../data/quran/generated/french_rashid.json';

test('public verse server renders authentic text without private storage or reader packs',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
 const page=await context.newPage();
 const requests:string[]=[];page.on('request',r=>requests.push(r.url()));
 const response=await page.goto('/quran/2/255');
 expect(response?.status()).toBe(200);
 const card=page.locator('[data-print-verse]');
 await expect(card.locator('p[lang="ar"][translate="no"]')).toHaveText(arabic.ayahs.find(a=>a.id==='2:255')!.arabicText);
 await expect(card.locator('section[lang="en"] p[translate="no"]')).toHaveText(english.records.find(a=>a.id==='2:255')!.translation);
 await expect(card.locator('section[lang="fr"] p[translate="no"]')).toHaveText(french.records.find(a=>a.id==='2:255')!.translation);
 await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
 expect(requests.some(url=>url.includes('/data/reader/'))).toBe(false);
 const invalid=await page.goto('/quran/1/8');
 expect(invalid?.status()).toBe(404);
 await context.close();
});
test('public directories, branded social image and reader deep links',async({page,request})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/about');
 await expect(page.getByRole('heading',{name:'Read. Understand. Reflect.',exact:true})).toBeVisible();
 await page.getByRole('link',{name:'Explore the Quran',exact:true}).click();
 await expect(page.locator('main h2')).toHaveCount(114);
 await page.goto('/quran/1');
 await expect(page.locator('main a[href^="/quran/1/"]')).toHaveCount(7);
 await page.goto('/quran/2/255');
 await page.getByRole('link',{name:'Read in AYATI',exact:true}).click();
 await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText('2:255');
 await expect(page.locator('article[data-ayah-id="2:255"] [lang="ar"]')).toHaveText(arabic.ayahs.find(a=>a.id==='2:255')!.arabicText);
 const image=await request.get('/social-card');
 expect(image.ok()).toBe(true);expect(image.headers()['content-type']).toContain('image/png');
 const robots=await request.get('/robots.txt');expect(await robots.text()).toContain('Disallow: /');
});
test('sharing copies only the canonical public link',async({page,context})=>{
 await context.grantPermissions(['clipboard-read','clipboard-write']);
 await page.goto('/quran/1/1?private=example');
 await page.getByRole('button',{name:'Copy verse link',exact:true}).click();
 await expect(page.getByRole('status')).toHaveText('Verse link copied.');
 expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(new URL('/quran/1/1',page.url()).href);
});
