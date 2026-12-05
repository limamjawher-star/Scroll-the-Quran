'use client';
import {useEffect,useState} from 'react';
import {createAsyncContentRepository} from '@/lib/quran/async-content-repository';
import {loadChapterReaderContent,type ChapterReaderContent,type AsyncRepository} from '@/lib/quran/chapter-reader-content';
import {loadLocalSnapshotDetailed} from '@/lib/storage/indexeddb';
import {resolvePreviewReference} from '@/lib/quran/progressive-reader';
import {recordBootstrapStart} from '@/lib/quran/startup-metrics';
import {AyatiProvider} from './AyatiProvider';
import {AppShell} from '@/components/layout/AppShell';
import {BrandMark} from '@/components/ui/BrandMark';

export type ChapterSession={repository:AsyncRepository;load:Awaited<ReturnType<typeof loadLocalSnapshotDetailed>>;id:string;content:ChapterReaderContent};
export function ChapterReaderBootstrap(){
 const [state,setState]=useState<{session?:ChapterSession;error?:boolean}>({});
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>{
  recordBootstrapStart();
  const controller=new AbortController();let active=true;
  const timeout=window.setTimeout(()=>{controller.abort();if(active)setState({error:true});},30000);
  const repository=createAsyncContentRepository();
  void Promise.all([repository.getMetadata({signal:controller.signal}),loadLocalSnapshotDetailed()]).then(async([metadata,load])=>{
   const id=resolvePreviewReference(metadata,new URLSearchParams(location.search).get('ayah'),load.snapshot.progress.lastAyahId);
   const content=await loadChapterReaderContent(repository,Number(id.split(':')[0]),controller.signal);
   if(active&&!controller.signal.aborted)setState({session:{repository,load,id,content}});
  }).catch(()=>{if(active)setState({error:true});}).finally(()=>window.clearTimeout(timeout));
  return()=>{active=false;controller.abort();window.clearTimeout(timeout);};
 },[attempt]);
 if(state.session)return <AyatiProvider adapter={state.session.content} chapterSession={state.session}><AppShell/></AyatiProvider>;
 return <main className="flex min-h-dvh items-center justify-center px-5 text-center">
  <div className="max-w-sm space-y-5"><div className="flex justify-center"><BrandMark size="md"/></div><h1 className="font-serif text-3xl">AYATI</h1>
  <p data-testid="chapter-bootstrap-status" role={state.error?'alert':'status'}>{state.error?'The chapter could not be verified or loaded.':'Verifying your Quran chapter…'}</p>
  {state.error&&<div className="flex flex-wrap justify-center gap-3"><button type="button" onClick={()=>{setState({});setAttempt(v=>v+1);}} className="min-h-11 rounded-xl bg-[#286652] px-4 text-white">Try again</button><button type="button" onClick={()=>{const url=new URL(location.href);url.searchParams.delete('chapters');location.assign(url.href);}} className="min-h-11 rounded-xl border px-4">Open full reader</button></div>}
  </div>
 </main>;
}
