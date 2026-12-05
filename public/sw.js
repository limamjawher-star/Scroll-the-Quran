/* AYATI: immutable, build-versioned public offline reader cache. */
importScripts('/offline-assets.js');
const BUILD = self.AYATI_OFFLINE_BUILD;
if (!BUILD || !/^[a-f0-9]{32}$/.test(BUILD.version) || !Array.isArray(BUILD.assets)) throw new Error('Invalid offline build manifest');
const CACHE = 'ayati-offline-v2-' + BUILD.version;
const ALLOWED = new Set(BUILD.assets);
const PACK=/^\/data\/reader\/(?:arabic|english|french)-([a-f0-9]{64})\.json$/;
if (!ALLOWED.has('/') || !BUILD.assets.every(p=>!p.includes('..') && !p.includes('//') && (p==='/' || p==='/manifest.webmanifest' || /^\/(?:icon\.svg|apple-touch-icon\.png|pwa-[a-z0-9-]+\.png)$/.test(p) || PACK.test(p) || /^\/_next\/static\/[a-zA-Z0-9_./-]+$/.test(p)))) throw new Error('Invalid offline asset allowlist');

async function ready() {
  const cache = await caches.open(CACHE);
  const matches = await Promise.all(BUILD.assets.map(path=>cache.match(path)));
  return matches.every(Boolean);
}
self.addEventListener('install', event=>{
  event.waitUntil((async()=>{
    try {
      const cache=await caches.open(CACHE);
      // Limit concurrency to avoid flooding mobile connections.
      for(let i=0;i<BUILD.assets.length;i+=6){
        await Promise.all(BUILD.assets.slice(i,i+6).map(async path=>{
          const expected=PACK.exec(path);
          const response=await fetch(path,{cache:expected?'force-cache':'reload',credentials:'same-origin',redirect:'error'});
          if(!response.ok || response.type!=='basic' || response.redirected) throw new Error('Missing offline asset: '+path);
          if(expected){
            const bytes=await response.clone().arrayBuffer();
            const digest=await crypto.subtle.digest('SHA-256',bytes);
            const actual=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
            if(actual!==expected[1])throw Error('Offline Quran data checksum mismatch');
          }
          await cache.put(path,response);
        }));
      }
      if(!await ready())throw new Error('Incomplete offline cache');
    }catch(error){await caches.delete(CACHE);throw error;}
  })());
  // Do not skip waiting: existing clients must finish using their original build.
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key!==CACHE&&(key==='ayati-shell-v1'||key.startsWith('ayati-offline-v2-'))).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  if(event.request.cache==='only-if-cached'&&event.request.mode!=='same-origin')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;
  const isHome=event.request.mode==='navigate'&&url.pathname==='/';
  if(!isHome&&(url.search||!ALLOWED.has(url.pathname)||url.pathname==='/'))return;
  const key=isHome?'/':url.pathname;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const hit=await cache.match(key);
    return hit || fetch(event.request);
  })());
});
self.addEventListener('message',event=>{
  if(event.origin&&event.origin!==self.location.origin)return;
  if(event.data?.type!=='AYATI_CHECK_OFFLINE'||!event.ports[0])return;
  const port=event.ports[0];
  event.waitUntil(ready().then(ok=>port.postMessage({type:'AYATI_OFFLINE_STATUS',ready:ok,version:BUILD.version})).catch(()=>port.postMessage({type:'AYATI_OFFLINE_STATUS',ready:false})));
});
