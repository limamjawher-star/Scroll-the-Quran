import { test, expect, type Page } from '@playwright/test';
import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';
import english from '../../data/quran/generated/english_rwwad.json';
import french from '../../data/quran/generated/french_rashid.json';

const first = (page: Page, id: string) => page.locator('article[data-ayah-id="' + id + '"]');
async function jump(page: Page, id: string) {
  await page.getByRole('button', { name:'Select Surah', exact:true }).click();
  await page.getByRole('searchbox', { name:'Choose a Surah' }).fill(id);
  await page.getByRole('button', { name:'Jump to ayah ' + id, exact:true }).click();
  await expect(page.getByRole('button', { name:'Select Surah', exact:true })).toContainText(id);
}

test('verified reader renders exact Arabic and English on seven viewports', async ({ page }) => {
  const errors: string[]=[];
  page.on('pageerror', error=>errors.push(error.message));
  for (const [width,height] of [[360,800],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080]]) {
    await page.setViewportSize({width,height});
    await page.goto('/?autostart=1');
    const card=first(page,'1:1');
    await expect(card).toBeVisible();
    expect(await card.locator('[lang="ar"]').textContent()).toBe(arabic.ayahs[0].arabicText);
    expect(await card.locator('[lang="en"] > p').first().textContent()).toBe(english.records[0].translation);
    await expect(card.getByText('Quran text: Tanzil Project', {exact:false})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth+2)).toBe(true);
    await expect(page.getByRole('button',{name:'Preview Audio Player'})).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('direct navigation, long ayah, cross-surah next and bookmark', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/?autostart=1');
  await jump(page,'2:282');
  const card=first(page,'2:282');
  const expected=arabic.ayahs.find(a=>a.id==='2:282')!;
  expect(await card.locator('[lang="ar"]').textContent()).toBe(expected.arabicText);
  const feed=page.getByTestId('ayah-vertical-feed');
  expect(await card.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThan(await feed.evaluate(el=>el.clientHeight));
  await jump(page,'1:7');
  await first(page,'1:7').getByRole('button',{name:'Next Ayah',exact:true}).click();
  await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText('2:1');
  await first(page,'2:1').getByRole('button',{name:'Save Ayah 2:1',exact:true}).filter({visible:true}).click();
  await expect(first(page,'2:1').getByRole('button',{name:'Saved 2:1',exact:true}).filter({visible:true})).toBeVisible();
});

test('independent French translation, Arabic-only mode and persisted preferences',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/?autostart=1');
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await page.getByRole('tablist',{name:'Translation language'}).getByRole('tab',{name:'Français',exact:true}).click();
  await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('button',{name:'Read',exact:true}).click();
  expect(await first(page,'1:1').locator('[lang="fr"] > p').first().textContent()).toBe(french.records[0].translation);
  await page.reload();
  await expect(first(page,'1:1').locator('[lang="fr"] > p').first()).toBeVisible();
  await page.getByRole('button',{name:'Hide Translation',exact:true}).click();
  await expect(first(page,'1:1').locator('[lang="fr"]')).toHaveCount(0);
});
