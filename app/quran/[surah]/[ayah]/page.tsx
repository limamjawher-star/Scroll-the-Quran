import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {publicVerse,publicIndexConfig} from '@/lib/quran/public-content';
import {versePath,readerPath} from '@/lib/quran/public-links';
import {TANZIL_SOURCE,TRANSLATION_EDITIONS,TRANSLATION_TERMS} from '@/lib/quran/source-info';
import {PublicHeader} from '@/components/public/PublicHeader';
import {ShareVerse} from '@/components/public/ShareVerse';
export const dynamic='force-dynamic';
type Props={params:Promise<{surah:string;ayah:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const p=await params,data=publicVerse(p.surah,p.ayah);
 if(!data)return {title:'Verse not found — AYATI',robots:{index:false,follow:false}};
 const {verse,chapter}=data,{origin,index}=publicIndexConfig();
 const title=chapter.transliteration+' '+verse.id+' — Quran | AYATI';
 const description='Read Quran '+verse.id+' in Arabic with published English and French translations, source credits and a direct reading link.';
 const url=origin?origin+versePath(verse.id):undefined;
 return {title,description,robots:{index,follow:index},alternates:url?{canonical:url}:undefined,openGraph:{title,description,type:'website',url,images:origin?[{url:origin+'/social-card',width:1200,height:630,alt:'AYATI Quran reader'}]:undefined},twitter:{card:origin?'summary_large_image':'summary',title,description,images:origin?[origin+'/social-card']:undefined}};
}
export default async function VersePage({params}:Props){
 const p=await params,data=publicVerse(p.surah,p.ayah);
 if(!data)notFound();
 const {verse,chapter}=data;
 const previous=verse.ayahNumber>1?publicVerse(p.surah,String(verse.ayahNumber-1)):null;
 const next=verse.ayahNumber<chapter.totalAyahCount?publicVerse(p.surah,String(verse.ayahNumber+1)):null;
 return <><PublicHeader/><main className="mx-auto max-w-3xl space-y-6 px-5 pb-16">
  <nav aria-label="Breadcrumb" className="text-xs"><Link href="/quran" className="underline">Quran</Link> / {chapter.transliteration} / {verse.id}</nav>
  <article data-print-verse className="ayati-surface rounded-3xl p-6 sm:p-10 space-y-7">
   <div className="text-center"><p lang="ar" dir="rtl" className="quran-script text-2xl">{chapter.arabicName}</p><h1 className="mt-2 font-serif text-3xl">{chapter.transliteration} — {verse.id}</h1><p className="mt-2 text-xs">Juz {verse.juzNumber} · Mushaf page {verse.pageNumber}</p></div>
   <div className="mx-auto w-fit ayati-reader-ornament" aria-hidden="true"><span/></div>
   <p lang="ar" dir="rtl" translate="no" className="quran-script whitespace-pre-wrap break-words text-center text-3xl leading-[2.2] sm:text-4xl">{verse.arabicText}</p>
   <p className="text-center text-xs">Quran text: <a className="underline" href={TANZIL_SOURCE.url}>Tanzil Project</a> · Uthmani 1.1</p>
   {(['en','fr'] as const).map(lang=><section key={lang} lang={lang} className="space-y-3 border-t border-[#D8D1BE] pt-6">
    <h2 className="font-semibold">{lang==='en'?'English translation':'Traduction française'}</h2>
    <p translate="no" className="whitespace-pre-wrap break-words font-serif text-lg leading-relaxed">{verse.translation[lang]}</p>
    {verse.translationFootnotes?.[lang]&&<details className="text-sm" data-print-notice><summary>{lang==='en'?'Publisher footnotes':'Notes de l’éditeur'}</summary><p className="whitespace-pre-wrap">{verse.translationFootnotes[lang]}</p></details>}
    <p className="text-xs"><a className="underline" href={TRANSLATION_EDITIONS[lang].url}>{TRANSLATION_EDITIONS[lang].name}</a> · v{TRANSLATION_EDITIONS[lang].version} · QuranEnc · <a href={TRANSLATION_TERMS} className="underline">Terms</a></p>
   </section>)}
   <details className="text-xs" data-print-notice><summary>Original Quran source notice</summary><p className="whitespace-pre-wrap break-words">{TANZIL_SOURCE.notice}</p></details>
  </article>
  <ShareVerse id={verse.id} title={chapter.transliteration+' '+verse.id+' — AYATI'}/>
  <Link href={readerPath(verse.id)} className="block rounded-xl bg-[#286652] p-4 text-center font-semibold text-white">Read in AYATI</Link>
  <nav aria-label="Adjacent verses" className="flex justify-between gap-3 text-sm">{previous?<Link href={versePath(previous.verse.id)}>Previous · {previous.verse.id}</Link>:<span/>}{next&&<Link href={versePath(next.verse.id)}>Next · {next.verse.id}</Link>}</nav>
 </main></>;
}
