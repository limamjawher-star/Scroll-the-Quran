// Share only public canonical references, never local library or account data.
export function parsePublicReference(surah:string,ayah:string):string|null{
 if(!/^[1-9]\d{0,2}$/.test(surah)||!/^[1-9]\d{0,2}$/.test(ayah)||Number(surah)>114||Number(ayah)>286)return null;
 return surah+':'+ayah;
}
export function versePath(id:string):string{
 const parts=id.split(':');
 if(parts.length!==2||!parsePublicReference(parts[0],parts[1]))throw Error('Invalid Quran reference');
 return '/quran/'+parts.join('/');
}
export function readerPath(id:string):string{return '/?ayah='+encodeURIComponent(id);}
export function publicSiteOrigin(raw:string|undefined):string|null{
 if(!raw)return null;
 try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.pathname==='/'&&!u.search&&!u.hash&&u.hostname.includes('.')?u.origin:null;}catch{return null;}
}
