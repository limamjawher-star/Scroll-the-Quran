import {test,expect} from '@playwright/test';
test('guest mode never connects to cloud with preview disabled',async({page})=>{
 const requests:string[]=[];
 page.on('request',r=>{if(new URL(r.url()).hostname.endsWith('.supabase.co'))requests.push(r.url());});
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?autostart=1');
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 await expect(page.getByTestId('cloud-backup-disabled')).toBeVisible();
 await expect(page.getByRole('button',{name:'Create account or send sign-in code'})).toHaveCount(0);
 await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('button',{name:'Read',exact:true}).click();
 await expect(page.locator('article[data-ayah-id="1:1"]')).toBeVisible();
 expect(requests).toEqual([]);
});
