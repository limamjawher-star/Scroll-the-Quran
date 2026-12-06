import {test,expect,type Page} from '@playwright/test';
import arabic from '../../data/quran/generated/tanzil-arabic-v1.1.json';
import english from '../../data/quran/generated/english_rwwad.json';
test.use({serviceWorkers:'block'});
const whole=/\/data\/reader\/(?:arabic|english|french)-[a-f0-9]+\.json$/;
const card=(page:Page,id:string)=>page.locator('article[data-ayah-id="'+id+'"]');
const selector=(page:Page)=>page.getByRole('button',{name:'Select Surah',exact:true});
async function choose(page:Page,id:string){
 await selector(page).click();
 await page.getByRole('searchbox',{name:'Choose a Surah'}).fill(id);
 await page.getByRole('button',{name:'Jump to ayah '+id,exact:true}).click();
}
test('immersive chapter mode reads and bookmarks before full corpus is requested; Saved stays chapter-scoped',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const paths:string[]=[];const errors:string[]=[];
 page.on('request',r=>paths.push(new URL(r.url()).pathname));
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/?chapters=1&autostart=1&ayah=1:7');
 await expect(selector(page)).toContainText('1:7');
 await expect(card(page,'1:7').locator('[lang="ar"]')).toHaveText(arabic.ayahs[6].arabicText);
 await expect(card(page,'1:7').locator('[lang="en"] > p').first()).toHaveText(english.records[6].translation);
 await card(page,'1:7').getByRole('button',{name:'Next Ayah',exact:true}).click();
 await expect(selector(page)).toContainText('2:1');
 await expect(card(page,'2:1').locator('[lang="ar"]')).toHaveText(arabic.ayahs[7].arabicText);
 await card(page,'2:1').getByRole('button',{name:'Save Ayah 2:1',exact:true}).filter({visible:true}).click();
 await expect(card(page,'2:1').getByRole('button',{name:'Saved 2:1',exact:true}).filter({visible:true})).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ayati_local_snapshot_v1')||'{}').bookmarks?.some((b:{ayahId:string})=>b.ayahId==='2:1'))).toBe(true);
 expect(paths.filter(p=>whole.test(p))).toEqual([]);
 expect(paths.some(p=>p.includes('/chapters/ar/2-'))).toBe(true);
 await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('button',{name:'Saved',exact:true}).click();
 await expect(page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('button',{name:'Saved',exact:true})).toHaveAttribute('aria-current','page');
 expect(paths.filter(p=>whole.test(p))).toEqual([]);
 await expect(page.locator('main article').first()).toContainText('2:1');
 await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('button',{name:'Read',exact:true}).click();
 await expect(selector(page)).toContainText('2:1');
 await expect(card(page,'2:1').getByRole('button',{name:'Saved 2:1',exact:true}).filter({visible:true})).toBeVisible();
 expect(errors).toEqual([]);
});
test('corrupt destination keeps the previous verified chapter and does not persist the failed reference',async({page})=>{
 let corrupt=true;
 await page.route('**/data/reader/chapters/ar/2-*.json',async route=>{
  if(!corrupt){await route.continue();return;}
  const response=await route.fetch();const body=await response.body();body[0]^=1;
  await route.fulfill({response,body});
 });
 await page.goto('/?chapters=1&autostart=1');
 await expect(selector(page)).toContainText('1:1');
 await choose(page,'2:255');
 await expect(page.getByTestId('chapter-content-status')).toHaveAttribute('role','alert');
 await expect(selector(page)).toContainText('1:1');
 await expect(card(page,'2:255')).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('ayati_local_snapshot_v1')||'{}').progress?.lastAyahId)).not.toBe('2:255');
 corrupt=false;
 await choose(page,'2:255');
 await expect(selector(page)).toContainText('2:255');
 await expect(card(page,'2:255').locator('[lang="ar"]')).toHaveText(arabic.ayahs.find(a=>a.id==='2:255')!.arabicText);
 await expect(page.getByTestId('chapter-content-status')).toHaveCount(0);
});
test('latest chapter navigation wins over an earlier delayed request',async({page})=>{
 let release!:()=>void,received!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve;});
 const entered=new Promise<void>(resolve=>{received=resolve;});
 await page.route('**/data/reader/chapters/ar/2-*.json',async route=>{
  received();await gate;
  try{await route.continue();}catch{/* Superseded browser request is cancelled. */}
 });
 await page.goto('/?chapters=1&autostart=1');
 await expect(selector(page)).toContainText('1:1');
 try{
  await choose(page,'2:255');await entered;
  await choose(page,'112:1');
  await expect(selector(page)).toContainText('112:1');
 }finally{release();}
 await expect(card(page,'112:1').locator('[lang="ar"]')).toHaveText(arabic.ayahs.find(a=>a.id==='112:1')!.arabicText);
 await expect(card(page,'2:255')).toHaveCount(0);
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ayati_local_snapshot_v1')||'{}').progress?.lastAyahId)).toBe('112:1');
});

test('corrupt initial chapter fails closed and full-reader fallback preserves direct reference',async({page})=>{
 await page.route('**/data/reader/chapters/ar/2-*.json',async route=>{
  const response=await route.fetch();const body=await response.body();body[0]^=1;
  await route.fulfill({response,body});
 });
 await page.goto('/?chapters=1&progressive=1&autostart=1&ayah=2:255');
 await expect(page.getByTestId('chapter-bootstrap-status')).toHaveAttribute('role','alert');
 await expect(page.locator('article[data-ayah-id]')).toHaveCount(0);
 await page.getByRole('button',{name:'Open full reader',exact:true}).click();
 await expect(selector(page)).toContainText('2:255');
 await expect(card(page,'2:255').locator('[lang="ar"]')).toHaveText(arabic.ayahs.find(a=>a.id==='2:255')!.arabicText);
 const url=new URL(page.url());
 expect(url.searchParams.has('chapters')).toBe(false);
 expect(url.searchParams.has('progressive')).toBe(false);
 expect(url.searchParams.get('ayah')).toBe('2:255');
});
