import type {Metadata} from 'next';
import Link from 'next/link';
import {publicChapters,publicIndexConfig} from '@/lib/quran/public-content';
import {PublicHeader} from '@/components/public/PublicHeader';
export const dynamic='force-dynamic';
export async function generateMetadata():Promise<Metadata>{const {origin,index}=publicIndexConfig();return {title:'Explore the Quran — AYATI',description:'Browse all 114 surahs and open Quran verses with English and French translations.',robots:{index,follow:index},alternates:origin?{canonical:origin+'/quran'}:undefined};}
export default function QuranDirectory(){return <><PublicHeader/><main className="mx-auto max-w-5xl space-y-6 px-5 pb-16"><h1 className="font-serif text-4xl">Explore the Quran</h1><p className="text-sm">All 114 surahs · 6,236 ayahs</p><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{publicChapters().map(s=><Link className="ayati-surface block rounded-2xl p-4 hover:border-[#286652]" key={s.number} href={'/quran/'+s.number}><span className="text-xs">{s.number} · {s.totalAyahCount} ayahs</span><h2 className="mt-1 font-semibold">{s.transliteration}</h2><span dir="rtl" lang="ar" className="quran-script text-xl">{s.arabicName}</span></Link>)}</div></main></>;}
