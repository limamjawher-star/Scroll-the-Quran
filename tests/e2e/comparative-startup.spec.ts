import {test,expect,devices} from '@playwright/test';
test.use({...devices['Pixel 7'],serviceWorkers:'block'});
for(const reference of ['1:1','2:255'] as const){
 test('compare complete and chapter-scoped startup at '+reference,async({page,context},info)=>{
 test.setTimeout(120000);
 const cdp=await context.newCDPSession(page);
 await cdp.send('Network.enable');
 await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:10_000_000/8,uploadThroughput:2_000_000/8,connectionType:'cellular4g'});
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 const samples:{mode:string;interactiveMs:number;firstAyahMs:number;transferBytes:number;readerBytes:number;monolithicRequests:number}[]=[];
 for(const mode of ['full','chapter','chapter','full','full','chapter']){
  await page.goto('/?autostart=1&ayah='+encodeURIComponent(reference)+(mode==='chapter'?'&chapters=1':''),{waitUntil:'domcontentloaded'});
  await expect(page.getByRole('button',{name:'Select Surah',exact:true})).toContainText(reference,{timeout:60000});
  await expect(page.locator('article[data-ayah-id="'+reference+'"] [lang="ar"]')).toBeVisible({timeout:60000});
  await page.waitForFunction(()=>typeof globalThis.__AYATI_STARTUP_METRICS__?.controlsInteractiveMs==='number',undefined,{timeout:60000});
  const sample=await page.evaluate(()=>{
   const metrics=globalThis.__AYATI_STARTUP_METRICS__!;
   const resources=performance.getEntriesByType('resource') as PerformanceResourceTiming[];
   return {interactiveMs:Math.round(metrics.controlsInteractiveMs!),firstAyahMs:Math.round(metrics.firstAyahVisibleMs!),transferBytes:resources.reduce((sum,r)=>sum+r.transferSize,0),readerBytes:resources.filter(r=>new URL(r.name).pathname.startsWith('/data/reader/')).reduce((sum,r)=>sum+r.transferSize,0),monolithicRequests:resources.filter(r=>/\/data\/reader\/(?:arabic|english|french)-[a-f0-9]+\.json$/.test(new URL(r.name).pathname)).length};
  });
  samples.push({mode,...sample});
  expect(sample.interactiveMs).toBeGreaterThan(0);
  expect(sample.readerBytes).toBeGreaterThan(0);
  expect(sample.monolithicRequests).toBe(mode==='chapter'?0:3);
  expect(Number.isFinite(sample.firstAyahMs)&&sample.firstAyahMs>0).toBe(true);
 }
 const median=(values:number[])=>values.slice().sort((a,b)=>a-b)[1];
 const summary=Object.fromEntries(['full','chapter'].map(mode=>{const rows=samples.filter(s=>s.mode===mode);return [mode,{interactiveMs:median(rows.map(r=>r.interactiveMs)),firstAyahMs:median(rows.map(r=>r.firstAyahMs)),transferBytes:median(rows.map(r=>r.transferBytes)),readerBytes:median(rows.map(r=>r.readerBytes))}];}));
 const report={profile:{device:'Pixel 7 emulation',cpuThrottle:4,downloadMbps:10,uploadMbps:2,latencyMs:100,httpCache:false,serviceWorker:false,reference,storage:'same local profile, forced reference'},samples,median:summary};
 console.log('AYATI_COMPARATIVE_STARTUP '+JSON.stringify(report));
 await info.attach('comparative-startup.json',{body:JSON.stringify(report,null,2),contentType:'application/json'});
 // No speed assertion: timing is environment-dependent. Verify request isolation only.
});

}
