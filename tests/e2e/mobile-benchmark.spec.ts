import {test,expect,devices,type Page} from '@playwright/test';

// Actual Chromium timings under a documented synthetic mobile profile.
// Not physical-device, field Core Web Vitals, or a guarantee of speedup.
test.use({...devices['Pixel 7'],serviceWorkers:'block'});

async function jump(page:Page,id:string){
 await page.getByRole('button',{name:'Select Surah',exact:true}).click();
 await page.getByRole('searchbox',{name:'Choose a Surah'}).fill(id);
 await page.getByRole('button',{name:'Jump to ayah '+id,exact:true}).click();
 await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText(id);
}

test('measure throttled mobile startup and long-surah rendering',async({page,context},info)=>{
 test.setTimeout(120000);
 const cdp=await context.newCDPSession(page);
 await cdp.send('Network.enable');
 await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:10_000_000/8,uploadThroughput:2_000_000/8,connectionType:'cellular4g'});
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 const startup=[];
 for(let i=0;i<3;i++){
  await page.goto('/?autostart=1',{waitUntil:'domcontentloaded'});
  await expect(page.locator('article[data-ayah-id="1:1"] [lang="ar"]')).toBeVisible({timeout:60000});
  startup.push(await page.evaluate(()=>({
   readerReadyMs:Math.round(performance.now()),
   resourceTransferBytes:performance.getEntriesByType('resource').reduce((sum,e)=>sum+(e as PerformanceResourceTiming).transferSize,0),
  })));
 }
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 await jump(page,'2:1');
 await page.evaluate(()=>document.fonts.ready);
 const measures=[];
 for(const mode of ['native-window','full','full','native-window'] as const){
  const start=Date.now();
  await page.getByTestId('ayah-vertical-feed').evaluate((el,mode)=>{
   el.setAttribute('data-render-strategy',mode);
   el.scrollTo({top:0,behavior:'instant'});
  },mode);
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const layoutMs=Date.now()-start;
  const result=await page.evaluate(async()=>{
   const feed=document.querySelector<HTMLElement>('[data-testid="ayah-vertical-feed"]')!;
   const texts=[...feed.querySelectorAll<HTMLElement>('article [lang="ar"]')];
   const skipped=texts.filter(el=>!el.checkVisibility({contentVisibilityAuto:true})).length;
   const gaps:number[]=[];
   let previous=performance.now();
   for(let i=0;i<32;i++){
    feed.scrollBy({top:Math.max(1,Math.round(feed.clientHeight/4)),behavior:'instant'});
    await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
    const now=performance.now();gaps.push(now-previous);previous=now;
   }
   const sorted=gaps.slice().sort((a,b)=>a-b);
   return {mountedArticles:texts.length,skippedBeforeScroll:skipped,frameGapP95Ms:Math.round(sorted[Math.ceil(sorted.length*.95)-1]*10)/10,frameGapsOver50Ms:gaps.filter(v=>v>50).length};
  });
  measures.push({mode,layoutMs,...result});
 }
 const report={profile:{device:'Pixel 7 emulation',browser:'Chromium',cpuThrottle:4,downloadMbps:10,uploadMbps:2,latencyMs:100,serviceWorker:false,httpCache:false},startup,scrolling:measures};
 console.log('AYATI_MOBILE_BENCHMARK '+JSON.stringify(report));
 await info.attach('mobile-performance.json',{body:JSON.stringify(report,null,2),contentType:'application/json'});
 expect(measures.every(m=>m.mountedArticles===286)).toBe(true);
 expect(measures.filter(m=>m.mode==='native-window').some(m=>m.skippedBeforeScroll>0)).toBe(true);
 // Timings are reported rather than asserting noisy cross-run differences.
 expect(startup.every(s=>s.readerReadyMs>0&&s.resourceTransferBytes>0)).toBe(true);
});
