import {test,expect,type Page} from '@playwright/test';
import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';

async function jump(page:Page,id:string){
 await page.getByRole('button',{name:'Select Surah',exact:true}).click();
 await page.getByRole('searchbox',{name:'Choose a Surah'}).fill(id);
 await page.getByRole('button',{name:'Jump to ayah '+id,exact:true}).click();
 await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText(id);
}
const feed=(page:Page)=>page.getByTestId('ayah-vertical-feed');
const verse=(page:Page,id:string)=>page.locator('article[data-ayah-id="'+id+'"]');
async function visibleInFeed(page:Page,id:string){
 await expect.poll(()=>verse(page,id).evaluate(el=>{
  const bounds=el.getBoundingClientRect(),view=el.parentElement!.getBoundingClientRect();
  return bounds.top<view.bottom-1&&bounds.bottom>view.top+1;
 })).toBe(true);
}

test('long-surah rendering defers distant layout while retaining every canonical verse',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?autostart=1');
 await jump(page,'2:1');
 await expect(feed(page)).toHaveAttribute('data-render-strategy','native-window');
 await expect(feed(page).locator('article')).toHaveCount(286);
 await expect.poll(()=>page.evaluate(()=>{
  const items=[...document.querySelectorAll<HTMLElement>('article[data-render-priority="distant"] [lang="ar"]')];
  return items.filter(el=>!el.checkVisibility({contentVisibilityAuto:true})).length;
 })).toBeGreaterThan(0);
 expect(await feed(page).locator('article').evaluateAll(items=>items.map(el=>el.getAttribute('data-ayah-id')))).toEqual(arabic.ayahs.filter(a=>a.surahNumber===2).map(a=>a.id));
 for(const id of ['2:255','2:282','2:286','2:1']){
  await jump(page,id);
  await visibleInFeed(page,id);
  await expect(verse(page,id)).toHaveAttribute('data-render-priority','near');
  await expect(verse(page,id).locator('[lang="ar"]')).toHaveText(arabic.ayahs.find(a=>a.id===id)!.arabicText);
 }
});

test('long ayah remains naturally scrollable across font and viewport changes',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto('/?autostart=1');
 await jump(page,'2:282');
 const card=verse(page,'2:282');
 await visibleInFeed(page,'2:282');
 await page.getByRole('button',{name:'Reading preferences',exact:true}).click();
 const prefs=page.getByRole('dialog',{name:'Reading preferences',exact:true});
 await prefs.getByRole('tab',{name:'A+++',exact:true}).click();
 await prefs.getByRole('button',{name:'Cancel',exact:true}).click();
 await jump(page,'2:281');
 await jump(page,'2:282');
 const sizes=await card.evaluate(el=>({height:el.getBoundingClientRect().height,viewport:el.parentElement!.clientHeight}));
 expect(sizes.height).toBeGreaterThan(sizes.viewport);
 // Scroll within the same long verse, not across the next canonical reference.
 await card.evaluate(el=>{
  const parent=el.parentElement!;
  parent.scrollTo({top:(el as HTMLElement).offsetTop+Math.min(parent.clientHeight/2,(el.getBoundingClientRect().height-parent.clientHeight)/2),behavior:'instant'});
 });
 await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText('2:282');
 await visibleInFeed(page,'2:282');
 await page.setViewportSize({width:430,height:932});
 await jump(page,'2:282');
 await visibleInFeed(page,'2:282');
 await expect(card.locator('[lang="ar"]')).toHaveText(arabic.ayahs.find(a=>a.id==='2:282')!.arabicText);
 await jump(page,'2:286');
 await verse(page,'2:286').getByRole('button',{name:'Next Ayah',exact:true}).click();
 await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText('3:1');
 await visibleInFeed(page,'3:1');
});
