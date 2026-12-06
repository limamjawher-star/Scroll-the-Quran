import manifest from './reader-pack-manifest.json';
import {RuntimeQuranContentAdapter,type ReaderPacks} from './runtime-provider';
import {recordAdapterTiming,recordPackTiming,safePerfNow} from './startup-metrics';

const utf8Fatal=new TextDecoder('utf-8',{fatal:true});

async function loadPack<T>(
 key:'arabic'|'english'|'french',
 pack:{path:string;sha256:string;bytes:number},
 signal:AbortSignal,
):Promise<T>{
 const packStart=safePerfNow();
 const response=await fetch(pack.path,{signal,credentials:'same-origin',redirect:'error'});
 if(!response.ok)throw Error('Reader content unavailable');
 const buffer=await response.arrayBuffer();
 const fetchEnd=safePerfNow();
 if(buffer.byteLength!==pack.bytes)throw Error('Reader content size mismatch');
 if(!globalThis.crypto?.subtle)throw Error('Secure context required to verify reader content');
 const digest=await crypto.subtle.digest('SHA-256',buffer);
 const actual=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 const hashEnd=safePerfNow();
 if(actual!==pack.sha256)throw Error('Reader content checksum mismatch');
 const parsed=JSON.parse(utf8Fatal.decode(buffer)) as T;
 const parseEnd=safePerfNow();
 recordPackTiming({
  key,
  bytes:buffer.byteLength,
  fetchMs:fetchEnd-packStart,
  hashMs:hashEnd-fetchEnd,
  parseMs:parseEnd-hashEnd,
  totalMs:parseEnd-packStart,
 });
 return parsed;
}
export async function loadVerifiedReaderPacks(signal:AbortSignal):Promise<ReaderPacks>{
 if(!globalThis.crypto?.subtle)throw Error('Secure context required to verify reader content');
 const [arabic,english,french]=await Promise.all([
  loadPack<ReaderPacks['arabic']>('arabic',manifest.packs.arabic,signal),
  loadPack<ReaderPacks['english']>('english',manifest.packs.english,signal),
  loadPack<ReaderPacks['french']>('french',manifest.packs.french,signal),
 ]);
 return {arabic,english,french};
}
export async function loadReaderAdapter(signal:AbortSignal){
 const totalStart=safePerfNow();
 const packs=await loadVerifiedReaderPacks(signal);
 const adapterStart=safePerfNow();
 const adapter=new RuntimeQuranContentAdapter(packs);
 const adapterEnd=safePerfNow();
 recordAdapterTiming(adapterEnd-adapterStart,adapterEnd-totalStart);
 return adapter;
}
