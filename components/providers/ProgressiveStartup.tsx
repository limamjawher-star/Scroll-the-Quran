'use client';
import {useEffect,useState} from 'react';
import {AyatiProvider} from './AyatiProvider';
import {AppShell} from '@/components/layout/AppShell';
import {BrandMark} from '@/components/ui/BrandMark';
import {QuranSourceCreditDisplay} from '@/components/reader/VerseTranslation';
import {loadInitialPassage,type InitialPassage} from '@/lib/quran/initial-passage';
import {loadReaderAdapter} from '@/lib/quran/load-reader-packs';
import {loadLocalSnapshotDetailed} from '@/lib/storage/indexeddb';
import {TANZIL_SOURCE,TRANSLATION_EDITIONS,TRANSLATION_TERMS} from '@/lib/quran/source-info';
import {recordBootstrapStart,recordEarlyPassageVisible} from '@/lib/quran/startup-metrics';
import type {QuranContentAdapter} from '@/lib/quran/types';
import type {ArabicFontScale} from '@/lib/storage/types';

type Stage={kind:'initial'}|{kind:'early';passage:InitialPassage}|{kind:'fallback'};
const copy={
 en:{loading:'Preparing your reading…',early:'Your passage is ready. Preparing the full reader…',fallback:'Preparing the full Quran reader…',error:'The full reader could not be verified or loaded. Try again.',retry:'Try again',source:'Original Quran source notice',notes:'Publisher footnotes',terms:'Translation terms'},
 fr:{loading:'Préparation de votre lecture…',early:'Votre verset est prêt. Préparation du lecteur complet…',fallback:'Préparation du lecteur coranique complet…',error:'Le lecteur complet n’a pas pu être vérifié ou chargé. Réessayez.',retry:'Réessayer',source:'Notice originale du texte coranique',notes:'Notes de l’éditeur',terms:'Conditions de traduction'},
 ar:{loading:'جارٍ تجهيز قراءتك…',early:'آيتك جاهزة. جارٍ تجهيز القارئ الكامل…',fallback:'جارٍ تجهيز قارئ القرآن الكامل…',error:'تعذر التحقق من القارئ الكامل أو تحميله. حاول مرة أخرى.',retry:'حاول مرة أخرى',source:'إشعار المصدر الأصلي للنص القرآني',notes:'حواشي الناشر',terms:'شروط الترجمة'},
};
const sizes:Record<ArabicFontScale,string>={sm:'text-2xl',md:'text-3xl',lg:'text-4xl',xl:'text-5xl'};

/** Opt-in startup bridge: never passes a partial adapter to the interactive app. */
export function ProgressiveStartup(){
 const [stage,setStage]=useState<Stage>({kind:'initial'});
 const [adapter,setAdapter]=useState<QuranContentAdapter>();
 const [failed,setFailed]=useState(false);
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>{
  recordBootstrapStart();
  let active=true;
  const controller=new AbortController();
  const timer=window.setTimeout(()=>{controller.abort();if(active)setStage({kind:'fallback'});},8000);
  void Promise.resolve().then(()=>{
   if(!active||controller.signal.aborted)return;
   if(navigator.onLine===false){setStage({kind:'fallback'});return;}
   return loadInitialPassage(new URLSearchParams(location.search).get('ayah'),async()=>(await loadLocalSnapshotDetailed()).snapshot,{signal:controller.signal});
  }).then(passage=>{
   if(!passage||!active||controller.signal.aborted)return;
   const {preferences}=passage;
   document.documentElement.lang=preferences.locale;
   document.documentElement.dir=preferences.locale==='ar'?'rtl':'ltr';
   document.documentElement.classList.toggle('dark',preferences.theme==='dark'||(preferences.theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches));
   setStage({kind:'early',passage});
  }).catch(()=>{if(active&&!controller.signal.aborted)setStage({kind:'fallback'});}).finally(()=>window.clearTimeout(timer));
  return()=>{active=false;window.clearTimeout(timer);controller.abort();};
 },[]);
 useEffect(()=>{
  if(stage.kind==='initial')return;
  let active=true,started=false,first=0,second=0,timer=0;
  const controller=new AbortController();
  // Give the verified early passage a paint opportunity. The timer also
  // allows startup to proceed in a hidden tab where animation frames pause.
  const start=()=>{
   if(!active||started)return;
   started=true;
   if(stage.kind==='early')recordEarlyPassageVisible();
   timer=window.setTimeout(()=>{controller.abort();if(active)setFailed(true);},60000);
   void loadReaderAdapter(controller.signal).then(next=>{
    if(active&&!controller.signal.aborted)setAdapter(next);
   }).catch(()=>{if(active)setFailed(true);}).finally(()=>window.clearTimeout(timer));
  };
  const paintFallback=window.setTimeout(start,200);
  first=requestAnimationFrame(()=>{second=requestAnimationFrame(start);});
  return()=>{active=false;window.clearTimeout(paintFallback);window.clearTimeout(timer);cancelAnimationFrame(first);cancelAnimationFrame(second);controller.abort();};
 },[stage,attempt]);

 if(adapter)return <AyatiProvider adapter={adapter}><AppShell/></AyatiProvider>;
 const passage=stage.kind==='early'?stage.passage:undefined;
 const locale=passage?.preferences.locale??'en';
 const l=copy[locale];
 const translation=passage?.verse.translation;
 const language=passage?.preferences.translationLanguage??'en';
 const edition=TRANSLATION_EDITIONS[language];
 return <main lang={locale} dir={locale==='ar'?'rtl':'ltr'} className="flex min-h-dvh flex-col items-center bg-[#F7F4EB] px-5 py-8 text-[#102C26] dark:bg-[#161A18] dark:text-[#F2EFE6]">
  <div className="w-full max-w-2xl space-y-5">
   <header className="flex items-center gap-3"><BrandMark size="md"/><h1 className="font-serif text-2xl">AYATI</h1></header>
   <p role={failed?'alert':'status'} data-testid="progressive-startup-status" className="text-center text-sm font-medium">{failed?l.error:passage?l.early:stage.kind==='fallback'?l.fallback:l.loading}</p>
   {passage&&<article data-startup-ayah={passage.id} className="ayati-surface space-y-5 rounded-3xl p-6 sm:p-9">
    <p className="text-center text-sm font-medium tabular-nums">{locale==='ar'?passage.surah.arabicName:passage.surah.transliteration} · {passage.id}</p>
    <p lang="ar" dir="rtl" translate="no" className={'quran-script whitespace-pre-wrap break-words text-center leading-[2.2] '+sizes[passage.preferences.arabicFontScale]}>{passage.verse.arabic.arabicText}</p>
    <div className="text-center"><QuranSourceCreditDisplay locale={locale}/></div>
    {translation&&<section lang={language} dir="ltr" translate="no" className="space-y-3 border-t border-[#E6DFCD] pt-5 dark:border-[#29322D]"><p className="whitespace-pre-wrap break-words font-serif text-lg leading-relaxed">{translation.translation}</p><p className="text-xs"><a href={edition.url} className="underline">{edition.name} · v{edition.version} · QuranEnc.com</a> · <a href={TRANSLATION_TERMS} className="underline">{l.terms}</a></p>{translation.footnotes&&<details className="text-xs"><summary className="min-h-11 cursor-pointer py-3">{l.notes}</summary><p className="whitespace-pre-wrap break-words">{translation.footnotes}</p></details>}</section>}
    <details className="text-xs"><summary className="min-h-11 cursor-pointer py-3">{l.source}</summary><p className="whitespace-pre-wrap break-words">{TANZIL_SOURCE.notice}</p></details>
   </article>}
   {failed&&<button type="button" onClick={()=>{setFailed(false);setAttempt(v=>v+1);}} className="mx-auto block min-h-11 rounded-xl bg-[#286652] px-5 text-sm font-semibold text-white dark:bg-[#D6B981] dark:text-[#102C26]">{l.retry}</button>}
  </div>
 </main>;
}
