'use client';
import {useEffect,useState,useSyncExternalStore} from 'react';
import dynamic from 'next/dynamic';
import {AyatiProvider} from './AyatiProvider';
import {AppShell} from '@/components/layout/AppShell';
import {BrandMark} from '@/components/ui/BrandMark';
import {loadReaderAdapter} from '@/lib/quran/load-reader-packs';
import {recordBootstrapStart} from '@/lib/quran/startup-metrics';
import type {QuranContentAdapter} from '@/lib/quran/types';
import type {Locale} from '@/lib/i18n/types';

const ProgressiveStartup=dynamic(()=>import('./ProgressiveStartup').then(m=>m.ProgressiveStartup),{ssr:false,loading:()=> <main className="flex min-h-dvh items-center justify-center text-sm"><p role="status">AYATI</p></main>});

const ChapterReaderBootstrap=dynamic(()=>import('./ChapterReaderBootstrap').then(m=>m.ChapterReaderBootstrap),{ssr:false,loading:()=> <main className="flex min-h-dvh items-center justify-center text-sm"><p role="status">AYATI</p></main>});

const subscribeMode=(notify:()=>void)=>{window.addEventListener('popstate',notify);return()=>window.removeEventListener('popstate',notify);};
const readMode=()=>{const params=new URLSearchParams(window.location.search);return params.get('chapters')==='1'?'chapters':params.get('progressive')==='1'?'progressive':'full';};
const serverMode=():string|null=>null;

export function ReaderBootstrap(){
 const progressive=useSyncExternalStore(subscribeMode,readMode,serverMode);
 if(progressive===null)return <main className="flex min-h-dvh items-center justify-center text-sm"><p role="status">AYATI</p></main>;
 return progressive==='chapters'?<ChapterReaderBootstrap/>:progressive==='progressive'?<ProgressiveStartup/>:<FullReaderBootstrap/>;
}

function FullReaderBootstrap(){
 const [state,setState]=useState<{adapter?:QuranContentAdapter;failed?:boolean}>({});
 const [attempt,setAttempt]=useState(0);
 const [locale,setLocale]=useState<Locale>('en');
 useEffect(()=>{
  recordBootstrapStart();
  const controller=new AbortController();
  const timer=window.setTimeout(()=>controller.abort(),60000);
  // Read only the display language; the full provider hydrates after content verification.
  const languageTimer=window.setTimeout(()=>{
   try{
    const preference=JSON.parse(localStorage.getItem('ayati_local_snapshot_v1')||'{}').preferences?.locale;
    if(preference==='ar'||preference==='fr'||preference==='en')setLocale(preference);
   }catch{/* Default English on missing or invalid local preferences. */}
  },0);
  let active=true;
  void loadReaderAdapter(controller.signal).then(adapter=>{if(active&&!controller.signal.aborted)setState({adapter});}).catch(()=>{if(active)setState({failed:true});}).finally(()=>window.clearTimeout(timer));
  return()=>{active=false;window.clearTimeout(timer);window.clearTimeout(languageTimer);controller.abort();};
 },[attempt]);
 const labels={
  en:{loading:'Preparing the Quran reader…',description:'Verifying the original Arabic text and published translations.',error:'The Quran content could not be verified or downloaded. No incomplete content is displayed.',retry:'Try again'},
  fr:{loading:'Préparation du lecteur…',description:'Vérification du texte arabe et des traductions publiées.',error:'Impossible de vérifier ou télécharger les données. Aucun contenu incomplet n’est affiché.',retry:'Réessayer'},
  ar:{loading:'جارٍ تجهيز قارئ القرآن…',description:'التحقق من النص العربي والترجمات المنشورة.',error:'تعذر التحقق من المحتوى أو تنزيله. لن يُعرض محتوى ناقص.',retry:'حاول مرة أخرى'},
 }[locale];
 if(state.adapter)return <AyatiProvider adapter={state.adapter}><AppShell/></AyatiProvider>;
 return <main className="flex min-h-dvh items-center justify-center bg-[#F7F4EB] px-6 text-[#102C26] dark:bg-[#161A18] dark:text-[#F2EFE6]" lang={locale} dir={locale==='ar'?'rtl':'ltr'}>
  <div className="w-full max-w-sm space-y-5 text-center">
   <div className="flex justify-center"><BrandMark size="md"/></div>
   <h1 className="font-serif text-3xl tracking-tight">AYATI</h1>
   <p role={state.failed?'alert':'status'} data-testid="reader-bootstrap-status" className="text-sm font-semibold">{state.failed?labels.error:labels.loading}</p>
   {!state.failed&&<><div aria-hidden="true" className="mx-auto h-1.5 w-24 animate-pulse rounded-full bg-[#286652] dark:bg-[#D6B981] motion-reduce:animate-none"/><p className="text-xs text-[#54665F] dark:text-[#9AA8A2]">{labels.description}</p></>}
   {state.failed&&<button type="button" onClick={()=>{setState({});setAttempt(v=>v+1);}} className="min-h-11 rounded-xl bg-[#102C26] px-5 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2CA99] dark:focus-visible:ring-[#D6B981]">{labels.retry}</button>}
  </div>
 </main>;
}
