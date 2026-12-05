'use client';
import {useState} from 'react';
import {versePath} from '@/lib/quran/public-links';
export function ShareVerse({id,title}:{id:string;title:string}){
 const [status,setStatus]=useState('');
 const [busy,setBusy]=useState(false);
 const path=versePath(id);
 async function share(native:boolean){
  setBusy(true);setStatus('');
  try{
   const url=new URL(path,window.location.origin).href;
   if(native&&navigator.share){await navigator.share({title,url});setStatus('Share menu completed.');}
   else {await navigator.clipboard.writeText(url);setStatus('Verse link copied.');}
  }catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))setStatus('Sharing unavailable. You can copy the link below.');}
  finally{setBusy(false);}
 }
 return <section data-no-print aria-label="Share this ayah" className="space-y-3">
  <div className="flex flex-wrap gap-2">
   <button disabled={busy} type="button" onClick={()=>void share(false)} className="min-h-11 rounded-xl bg-[#102C26] px-4 text-sm font-semibold text-white">Copy verse link</button>
   <button disabled={busy} type="button" onClick={()=>void share(true)} className="min-h-11 rounded-xl border border-[#D8D1BE] px-4 text-sm font-semibold">Share ayah</button>
  </div>
  <button type="button" className="min-h-11 rounded-xl border border-[#D8D1BE] px-4 text-sm font-semibold" onClick={()=>{
   const details=Array.from(document.querySelectorAll<HTMLDetailsElement>('[data-print-notice]'));
   const closed=details.filter(d=>!d.open);closed.forEach(d=>{d.open=true;});
   const restore=()=>closed.forEach(d=>{d.open=false;});
   window.addEventListener('afterprint',restore,{once:true});
   window.print();
  }}>Print / save verse card</button>
  <p className="break-all text-xs"><a href={path}>{path}</a></p>
  {status&&<p role="status" className="text-sm">{status}</p>}
 </section>;
}
