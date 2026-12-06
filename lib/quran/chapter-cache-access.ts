import manifest from './reader-chapter-manifest.json';

export const CHAPTER_CACHE_PREFIX='ayati-chapters-v1-';
export const CHAPTER_CACHE_NAME=CHAPTER_CACHE_PREFIX+manifest.metadata.sha256;
export function supportsChapterCache():boolean{
 return typeof window!=='undefined'&&window.isSecureContext&&typeof globalThis.caches!=='undefined'&&!!globalThis.crypto?.subtle;
}
export function chapterEntries(surah:number){
 if(!Number.isInteger(surah)||surah<1||surah>114)throw Error('Invalid chapter number');
 return [manifest.metadata,...(['ar','en','fr'] as const).map(language=>manifest.chapters[language][surah-1])];
}
export function chapterDownloadBytes(surah:number){return chapterEntries(surah).reduce((sum,entry)=>sum+entry.bytes,0);}
export function isOwnedChapterCache(name:string){return /^ayati-chapters-v1-[a-f0-9]{64}$/.test(name);}
export async function cachedChapterResponse(path:string):Promise<Response|undefined>{
 if(!supportsChapterCache())return undefined;
 // A read must not create an empty cache or trigger an automatic download.
 return caches.match(path,{cacheName:CHAPTER_CACHE_NAME});
}
