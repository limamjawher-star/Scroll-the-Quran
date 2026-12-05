import {test,expect} from '@playwright/test';

test('discovery topic and language filters use published text and clear cleanly',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?autostart=1');
 const nav=page.getByRole('navigation',{name:'Mobile navigation'});
 await nav.getByRole('button',{name:'Discover',exact:true}).click();
 await expect(page.getByRole('button',{name:/Continue reading/})).toBeVisible();
 await page.getByLabel('Search language').selectOption('en');
 await page.getByRole('button',{name:'Mercy',exact:true}).click();
 await expect(page.getByRole('button',{name:'Mercy',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('main article').first()).toBeVisible();
 const translations=await page.locator('main article [lang="en"] > p').allTextContents();
 expect(translations.length).toBeGreaterThan(0);
 expect(translations.every(s=>s.toLowerCase().includes('mercy'))).toBe(true);
 await page.getByRole('button',{name:'Clear filters',exact:true}).click();
 await expect(page.getByRole('button',{name:'Mercy',exact:true})).toHaveAttribute('aria-pressed','false');
 await page.getByRole('searchbox',{name:'Discover',exact:true}).fill('2:255');
 await expect(page.locator('main article')).toHaveCount(1);
 await nav.getByRole('button',{name:'Journey',exact:true}).click();
 await expect(page.getByRole('region',{name:'Your next reading'})).toBeVisible();
 await page.getByRole('button',{name:'Read sequence',exact:true}).click();
 await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toBeVisible();
});
