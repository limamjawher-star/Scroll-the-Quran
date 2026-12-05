import {test,expect} from '@playwright/test';
test('membership preview compares plans without granting Plus or activating checkout',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/pricing');
 await expect(page.getByRole('heading',{name:'The Quran stays free.',exact:true})).toBeVisible();
 await expect(page.getByTestId('plus-price')).toHaveText(/3\.99/);
 await page.getByRole('button',{name:'Annual',exact:true}).click();
 await expect(page.getByTestId('plus-price')).toHaveText(/24\.99/);
 await expect(page.getByText('Plus is not available for purchase yet',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:/checkout|subscribe|buy now/i})).toHaveCount(0);
 await page.getByRole('link',{name:'Start reading free',exact:true}).click();
 await expect(page.locator('article[data-ayah-id="1:1"]')).toBeVisible();
});
