'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {BrandMark} from '@/components/ui/BrandMark';
import {loadCanonicalMetadata,type CanonicalReaderMetadata} from '@/lib/quran/load-reader-chapter';
import {resolvePreviewReference,adjacentReference,loadPreviewChapter,previewVerse,type PreviewLanguage,type PreviewChapter} from '@/lib/quran/progressive-reader';
import {loadLocalSnapshotDetailed} from '@/lib/storage/indexeddb';
import {TANZIL_SOURCE,TRANSLATION_EDITIONS,TRANSLATION_TERMS} from '@/lib/quran/source-info';
import {readerPath} from '@/lib/quran/public-links';
import type {Locale} from '@/lib/i18n/types';

const copy={
 en:{title:'Reading preview',notice:'A faster, read-only reader preview. Open the full app for bookmarks, study, reading history and offline access.',chapter:'Surah',verse:'Ayah',translation:'Translation',arabic:'Arabic only',previous:'Previous ayah',next:'Next ayah',open:'Open full reader',loading:'Verifying Quran content…',error:'The requested Quran content could not be verified or loaded. No unverified text is shown.',retry:'Try again',footnotes:'Publisher footnotes',source:'Original Quran source notice',terms:'Translation terms'},
 fr:{title:'Aperçu de lecture',notice:'Lecteur rapide en lecture seule. Ouvrez l’application complète pour les favoris, l’étude, l’historique et le mode hors ligne.',chapter:'Sourate',verse:'Verset',translation:'Traduction',arabic:'Arabe uniquement',previous:'Verset précédent',next:'Verset suivant',open:'Ouvrir le lecteur complet',loading:'Vérification du contenu coranique…',error:'Le contenu demandé n’a pas pu être vérifié ou chargé. Aucun texte non vérifié n’est affiché.',retry:'Réessayer',footnotes:'Notes de l’éditeur',source:'Notice originale du texte coranique',terms:'Conditions de traduction'},
 ar:{title:'معاينة القراءة',notice:'معاينة سريعة للقراءة فقط. افتح التطبيق الكامل للمفضلة والدراسة وسجل القراءة والوصول دون اتصال.',chapter:'السورة',verse:'الآية',translation:'الترجمة',arabic:'العربية فقط',previous:'الآية السابقة',next:'الآية التالية',open:'افتح القارئ الكامل',loading:'جارٍ التحقق من محتوى القرآن…',error:'تعذر التحقق من المحتوى المطلوب أو تحميله. لن يُعرض نص غير موثّق.',retry:'حاول مرة أخرى',footnotes:'حواشي الناشر',source:'إشعار المصدر الأصلي للنص القرآني',terms:'شروط الترجمة'}
};
const control='min-h-11 rounded-xl border border-[#D8D1BE] px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#3B4841] dark:focus-visible:ring-[#D6B981] disabled:opacity-40';
export function ProgressiveReaderPreview(){
 const [locale,setLocale]=useState<Locale>('en');
 const [metadata,setMetadata]=useState<CanonicalReaderMetadata>();
 const [target,setTarget]=useState<string>();
 const [language,setLanguage]=useState<PreviewLanguage>('en');
 const [font,setFont]=useState('lg');
 const [chapter,setChapter]=useState<PreviewChapter>();
 const [failed,setFailed]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const [chapterAttempt,setChapterAttempt]=useState(0);
 const surah=target?Number(target.split(':')[0]):undefined;
 const l=copy[locale];
 useEffect(()=>{
  const controller=new AbortController();let active=true;
  const timeout=window.setTimeout(()=>{controller.abort();if(active)setFailed(true);},30000);
  void Promise.all([loadCanonicalMetadata({signal:controller.signal}),loadLocalSnapshotDetailed()]).then(([data,result])=>{
   if(!active||controller.signal.aborted)return;
   const {preferences,progress}=result.snapshot;
   const requested=new URLSearchParams(location.search).get('ayah');
   setLocale(preferences.locale);setFont(preferences.arabicFontScale);
   document.documentElement.lang=preferences.locale;
   document.documentElement.dir=preferences.locale==='ar'?'rtl':'ltr';
   document.documentElement.classList.toggle('dark',preferences.theme==='dark'||(preferences.theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches));
   setLanguage(preferences.showTranslation?preferences.translationLanguage:'ar');
   setTarget(resolvePreviewReference(data,requested,progress.lastAyahId));setMetadata(data);
  }).catch(()=>{if(active)setFailed(true);}).finally(()=>window.clearTimeout(timeout));
  return()=>{active=false;window.clearTimeout(timeout);controller.abort();};
 },[attempt]);
 useEffect(()=>{
  if(!surah)return;
  const controller=new AbortController();let active=true;
  const timeout=window.setTimeout(()=>{controller.abort();if(active)setFailed(true);},30000);
  void loadPreviewChapter(surah,language,{signal:controller.signal}).then(data=>{
   if(active&&!controller.signal.aborted)setChapter(data);
  }).catch(()=>{if(active)setFailed(true);}).finally(()=>window.clearTimeout(timeout));
  return()=>{active=false;window.clearTimeout(timeout);controller.abort();};
 },[surah,language,chapterAttempt]);
 const current=target&&chapter&&chapter.surah===surah&&chapter.language===language&&!failed?previewVerse(chapter,target):undefined;
 const previous=metadata&&target?adjacentReference(metadata,target,-1):undefined;
 const next=metadata&&target?adjacentReference(metadata,target,1):undefined;
 const select=(id:string)=>{if(!metadata)return;setFailed(false);setTarget(id);if(failed)setChapterAttempt(v=>v+1);};
 const retry=()=>{setFailed(false);if(metadata&&target)setChapterAttempt(v=>v+1);else setAttempt(v=>v+1);};
 const sourceLanguage=language==='ar'?undefined:language;
 const edition=sourceLanguage?TRANSLATION_EDITIONS[sourceLanguage]:undefined;
 const sizes:Record<string,string>={sm:'text-2xl',md:'text-3xl',lg:'text-4xl',xl:'text-5xl'};
 return <main lang={locale} dir={locale==='ar'?'rtl':'ltr'} className="mx-auto min-h-dvh w-full max-w-3xl space-y-5 px-5 py-6 pb-12">
  <header className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><BrandMark size="md"/><div><p className="text-xs tracking-widest font-semibold">AYATI</p><h1 className="font-serif text-2xl">{l.title}</h1></div></div><Link prefetch={false} href={target?readerPath(target):'/'} className="inline-flex min-h-11 items-center rounded-xl bg-[#286652] px-4 text-sm font-semibold text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]">{l.open}</Link></header>
  <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">{l.notice}</p>
  {metadata&&target&&<section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
   <label className="col-span-2 text-xs sm:col-span-1">{l.chapter}<select aria-label={l.chapter} className="ayati-select mt-1 block min-h-11 w-full rounded-xl px-3 text-sm" value={surah} onChange={e=>select(e.target.value+':1')}>{metadata.surahs.map(s=><option key={s.number} value={s.number}>{s.number}. {locale==='ar'?s.arabicName:s.transliteration}</option>)}</select></label>
   <label className="text-xs">{l.verse}<select aria-label={l.verse} className="ayati-select mt-1 block min-h-11 w-full rounded-xl px-3 text-sm" value={target.split(':')[1]} onChange={e=>select(surah+':'+e.target.value)}>{Array.from({length:metadata.surahs[(surah??1)-1].ayahCount},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label>
   <label className="text-xs">{l.translation}<select aria-label={l.translation} className="ayati-select mt-1 block min-h-11 w-full rounded-xl px-3 text-sm" value={language} onChange={e=>{setFailed(false);setLanguage(e.target.value as PreviewLanguage);}}><option value="ar">{l.arabic}</option><option value="en">English</option><option value="fr">Français</option></select></label>
  </section>}
  {failed?<section className="ayati-surface rounded-3xl p-6 space-y-3"><p role="alert">{l.error}</p><button type="button" className={control} onClick={retry}>{l.retry}</button></section>:!current?<p role="status" data-testid="progressive-loading" className="py-10 text-center text-sm">{l.loading}</p>:<article data-preview-ayah={current.arabic.id} className="ayati-surface rounded-3xl p-6 sm:p-10 space-y-6">
   <p className="text-center text-xs tabular-nums">{current.arabic.id} · {locale==='ar'?'جزء': 'Juz'} {current.arabic.juzNumber}</p>
   <p lang="ar" dir="rtl" translate="no" className={'quran-script text-center leading-[2.2] whitespace-pre-wrap break-words '+sizes[font]}>{current.arabic.arabicText}</p>
   <p className="text-xs text-center"><a href={TANZIL_SOURCE.url} className="underline">Tanzil Project · Uthmani 1.1</a></p>
   {current.translation&&edition&&<section lang={sourceLanguage} dir="ltr" translate="no" className="border-t border-[#E6DFCD] pt-5 space-y-3 dark:border-[#29322D]"><p className="font-serif text-lg leading-relaxed whitespace-pre-wrap break-words">{current.translation.translation}</p><p className="text-xs"><a href={edition.url} className="underline">{edition.name} · v{edition.version} · QuranEnc.com</a> · <a href={TRANSLATION_TERMS} className="underline">{l.terms}</a></p>{current.translation.footnotes&&<details className="text-xs"><summary className="min-h-11 cursor-pointer py-3">{l.footnotes}</summary><p className="whitespace-pre-wrap break-words">{current.translation.footnotes}</p></details>}</section>}
   <details className="text-xs"><summary className="min-h-11 cursor-pointer py-3">{l.source}</summary><p className="whitespace-pre-wrap break-words">{TANZIL_SOURCE.notice}</p></details>
  </article>}
  {metadata&&target&&<nav aria-label={l.title} className="flex justify-between gap-3"><button type="button" className={control} disabled={!previous} onClick={()=>previous&&select(previous)}>{l.previous}</button><button type="button" className={control} disabled={!next} onClick={()=>next&&select(next)}>{l.next}</button></nav>}
 </main>;
}
