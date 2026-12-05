import type {MetadataRoute} from 'next';
import {publicChapters,publicIndexConfig} from '@/lib/quran/public-content';
export const dynamic='force-dynamic';
export default function sitemap():MetadataRoute.Sitemap{
 const {origin,index}=publicIndexConfig();
 if(!index||!origin)return [];
 return [{url:origin+'/about'},{url:origin+'/quran'},...publicChapters().flatMap(s=>[{url:origin+'/quran/'+s.number},...Array.from({length:s.totalAyahCount},(_,i)=>({url:origin+'/quran/'+s.number+'/'+(i+1)}))])];
}
