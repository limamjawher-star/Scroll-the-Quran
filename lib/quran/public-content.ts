import {VerifiedQuranContentAdapter} from './verified-provider';
import {parsePublicReference,publicSiteOrigin} from './public-links';
const adapter=new VerifiedQuranContentAdapter();
export function publicVerse(surah:string,ayah:string){
 const id=parsePublicReference(surah,ayah);
 if(!id)return null;
 const verse=adapter.getAyahById(id);
 const chapter=verse&&adapter.getSurah(verse.surahNumber);
 return verse&&chapter?{verse,chapter}:null;
}
export function publicChapters(){return adapter.listSurahs();}
export function publicIndexConfig(){
 const origin=publicSiteOrigin(process.env.AYATI_PUBLIC_SITE_URL);
 return {origin,index:Boolean(origin&&process.env.AYATI_PUBLIC_INDEXING==='true')};
}
