import manifest from './reader-pack-manifest.json';
import {RuntimeQuranContentAdapter,type ReaderPacks} from './runtime-provider';

async function loadPack<T>(pack:{path:string;sha256:string;bytes:number},signal:AbortSignal):Promise<T>{
 const response=await fetch(pack.path,{signal,credentials:'same-origin',redirect:'error'});
 if(!response.ok)throw Error('Reader content unavailable');
 const buffer=await response.arrayBuffer();
 if(buffer.byteLength!==pack.bytes)throw Error('Reader content size mismatch');
 if(!globalThis.crypto?.subtle)throw Error('Secure context required to verify reader content');
 const digest=await crypto.subtle.digest('SHA-256',buffer);
 const actual=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 if(actual!==pack.sha256)throw Error('Reader content checksum mismatch');
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer)) as T;
}
export async function loadReaderAdapter(signal:AbortSignal){
 const [arabic,english,french]=await Promise.all([
  loadPack<ReaderPacks['arabic']>(manifest.packs.arabic,signal),
  loadPack<ReaderPacks['english']>(manifest.packs.english,signal),
  loadPack<ReaderPacks['french']>(manifest.packs.french,signal),
 ]);
 return new RuntimeQuranContentAdapter({arabic,english,french});
}
