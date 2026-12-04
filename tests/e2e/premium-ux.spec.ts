import {test,expect} from '@playwright/test';
import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';

test('reading preferences apply without leaving the ayah and persist',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/?autostart=1');
  const card=page.locator('article[data-ayah-id="1:1"]');
  await expect(card.locator('[lang="ar"]')).toHaveText(arabic.ayahs[0].arabicText);
  await expect(page.getByRole('progressbar',{name:'Position in surah'})).toHaveAttribute('aria-valuenow','1');
  await page.getByRole('button',{name:'Reading preferences',exact:true}).click();
  const prefs=page.getByRole('dialog',{name:'Reading preferences',exact:true});
  await expect(prefs).toBeVisible();
  await prefs.getByRole('tab',{name:'Arabic only',exact:true}).click();
  await prefs.getByRole('tab',{name:'A+++',exact:true}).click();
  await prefs.getByRole('tab',{name:'Midnight',exact:true}).click();
  await prefs.getByRole('button',{name:'Focus mode',exact:true}).click();
  await expect(prefs.getByRole('button',{name:'Focus mode',exact:true})).toHaveAttribute('aria-pressed','true');
  await prefs.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(card.locator('[lang="en"]')).toHaveCount(0);
  await expect(card.locator('[lang="fr"]')).toHaveCount(0);
  await expect(card.locator('[lang="ar"]')).toHaveText(arabic.ayahs[0].arabicText);
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.getByRole('progressbar',{name:'Position in surah'})).toHaveCount(0);
  await expect(card.getByRole('button',{name:'Next Ayah',exact:true})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ayati_local_snapshot_v1')||'{}').preferences?.focusMode??false)).toBe(true);
  await page.reload();
  await expect(card.locator('[lang="ar"]')).toHaveText(arabic.ayahs[0].arabicText);
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(card.locator('[lang="en"]')).toHaveCount(0);
});

test('mobile navigation fits and all five screens remain reachable',async({page},testInfo)=>{
  await page.setViewportSize({width:360,height:800});
  await page.goto('/?autostart=1');
  const nav=page.getByRole('navigation',{name:'Mobile navigation'});
  const feed=page.getByTestId('ayah-vertical-feed');
  await expect(feed).toBeVisible();
  const feedBox=await feed.boundingBox(),navBox=await nav.boundingBox();
  expect(feedBox!.y+feedBox!.height).toBeLessThanOrEqual(navBox!.y+2);
  await page.screenshot({path:testInfo.outputPath('reader-mobile.png')});
  for(const name of ['Discover','Journey','Saved']){
    await nav.getByRole('button',{name,exact:true}).click();
    await expect(page.locator('main h1')).toBeVisible();
    await expect(nav.getByRole('button',{name,exact:true})).toHaveAttribute('aria-current','page');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2)).toBe(true);
    await page.screenshot({path:testInfo.outputPath(name.toLowerCase()+'-mobile.png')});
  }
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Settings',exact:true})).toBeVisible();
  await page.screenshot({path:testInfo.outputPath('settings-mobile.png')});
  await nav.getByRole('button',{name:'Journey',exact:true}).click();
  await expect(page.getByRole('region',{name:'Last 7 days'})).toBeVisible();
  await nav.getByRole('button',{name:'Read',exact:true}).click();
  await page.setViewportSize({width:1440,height:900});
  await expect(feed).toBeVisible();
  await page.screenshot({path:testInfo.outputPath('reader-desktop.png')});
});
