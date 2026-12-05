import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {publicVerse,publicIndexConfig} from '@/lib/quran/public-content';
import {PublicHeader} from '@/components/public/PublicHeader';
export const dynamic='force-dynamic';
type Props={params:Promise<{surah:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{const {surah}=await params,s=publicVerse(surah,'1')?.chapter,{origin,index}=publicIndexConfig();return s?{title:s.transliteration+' — Quran | AYATI',description:'Explore all '+s.totalAyahCount+' ayahs in '+s.transliteration+'.',robots:{index,follow:index},alternates:origin?{canonical:origin+'/quran/'+s.number}:undefined}:{robots:{index:false,follow:false}};}
export default async function SurahPage({params}:Props){const {surah}=await params,s=publicVerse(surah,'1')?.chapter;if(!s)notFound();return <><PublicHeader/><main className="mx-auto max-w-3xl space-y-6 px-5 pb-16"><Link href="/quran" className="text-sm underline">All surahs</Link><h1 className="font-serif text-4xl">{s.transliteration}</h1><p lang="ar" dir="rtl" className="quran-script text-3xl">{s.arabicName}</p><p>{s.totalAyahCount} ayahs</p><div className="grid grid-cols-4 gap-2 sm:grid-cols-8">{Array.from({length:s.totalAyahCount},(_,i)=><Link key={i} href={'/quran/'+s.number+'/'+(i+1)} className="ayati-surface min-h-11 rounded-xl p-3 text-center text-sm">{s.number}:{i+1}</Link>)}</div></main></>;}
