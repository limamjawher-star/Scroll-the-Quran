'use client';
import {useEffect,useState} from 'react';
import {createAsyncContentRepository} from '@/lib/quran/async-content-repository';
import {loadChapterReaderContent,type ChapterReaderContent,type AsyncRepository} from '@/lib/quran/chapter-reader-content';
import {loadLocalSnapshotDetailed} from '@/lib/storage/indexeddb';
import {resolvePreviewReference} from '@/lib/quran/progressive-reader';
import {recordBootstrapStart} from '@/lib/quran/startup-metrics';
import {AyatiProvider} from './AyatiProvider';
import {AppShell} from '@/components/layout/AppShell';
import type {Locale} from '@/lib/i18n/types';
import {BrandMark} from '@/components/ui/BrandMark';

export type ChapterSession={repository:AsyncRepository;load:Awaited<ReturnType<typeof loadLocalSnapshotDetailed>>;id:string;content:ChapterReaderContent};
export function ChapterReaderBootstrap(){
 const [state,setState]=useState<{session?:ChapterSession;error?:boolean}>({});
 const [attempt,setAttempt]=useState(0);
 const [locale,setLocale]=useState<Locale>('en');
 const labels={en:{loading:'Verifying your Quran chapter…',error:'The chapter could not be verified or loaded.',retry:'Try again',full:'Open full reader'},fr:{loading:'Vérification de votre sourate…',error:'La sourate n’a pas pu être vérifiée ou chargée.',retry:'Réessayer',full:'Ouvrir le lecteur complet'},ar:{loading:'جارٍ التحقق من السورة…',error:'تعذر التحقق من السورة أو تحميلها.',retry:'حاول مرة أخرى',full:'افتح القارئ الكامل'}}[locale];
 useEffect(()=>{
  recordBootstrapStart();
  const controller=new AbortController();let active=true;
  const timeout=window.setTimeout(()=>{controller.abort();if(active)setState({error:true});},30000);
  const repository=createAsyncContentRepository();
  void Promise.all([repository.getMetadata({signal:controller.signal}),loadLocalSnapshotDetailed()]).then(async([metadata,load])=>{
   if(active&&!controller.signal.aborted)setLocale(load.snapshot.preferences.locale);
   const id=resolvePreviewReference(metadata,new URLSearchParams(location.search).get('ayah'),load.snapshot.progress.lastAyahId);
   const content=await loadChapterReaderContent(repository,Number(id.split(':')[0]),controller.signal);
   if(active&&!controller.signal.aborted)setState({session:{repository,load,id,content}});
  }).catch(()=>{if(active)setState({error:true});}).finally(()=>window.clearTimeout(timeout));
  return()=>{active=false;controller.abort();window.clearTimeout(timeout);};
 },[attempt]);
 if(state.session)return <AyatiProvider adapter={state.session.content} chapterSession={state.session}><AppShell/></AyatiProvider>;
 return <main lang={locale} dir={locale==='ar'?'rtl':'ltr'} className="flex min-h-dvh items-center justify-center px-5 text-center">
  <div className="max-w-sm space-y-5"><div className="flex justify-center"><BrandMark size="md"/></div><h1 className="font-serif text-3xl">AYATI</h1>
  <p data-testid="chapter-bootstrap-status" role={state.error?'alert':'status'}>{state.error?labels.error:labels.loading}</p>
  {state.error&&<div className="flex flex-wrap justify-center gap-3"><button type="button" onClick={()=>{setState({});setAttempt(v=>v+1);}} className="min-h-11 rounded-xl bg-[#286652] px-4 text-white">{labels.retry}</button><button type="button" onClick={()=>{const url=new URL(location.href);url.searchParams.delete('chapters');url.searchParams.delete('progressive');location.assign(url.href);}} className="min-h-11 rounded-xl border px-4">{labels.full}</button></div>}
  </div>
 </main>;
}
