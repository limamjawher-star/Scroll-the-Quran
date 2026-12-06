'use client';
import {useEffect,useState} from 'react';
import {useReaderAyati} from '@/components/providers/AyatiProvider';
import {isChapterContent,type AsyncRepository} from '@/lib/quran/chapter-reader-content';
import type {QuranContentAdapter} from '@/lib/quran/types';

/** Complete verified search corpus stays separate from the current reader scope. */
export function useCompleteSearch(required:boolean){
 const {adapter,repository}=useReaderAyati();
 const [attempt,setAttempt]=useState(0);
 const [settled,setSettled]=useState<{repository:AsyncRepository|undefined;attempt:number;adapter?:QuranContentAdapter}>();
 const immediate=isChapterContent(adapter)?undefined:adapter;
 const current=settled?.repository===repository&&settled?.attempt===attempt?settled:undefined;
 const complete=immediate??current?.adapter;
 useEffect(()=>{
  if(!required||complete)return;
  const controller=new AbortController();let active=true;
  const timeout=window.setTimeout(()=>{controller.abort();if(active)setSettled({repository,attempt});},60000);
  void Promise.resolve().then(()=>{
   if(!repository)throw Error('Complete search unavailable');
   return repository.getCompleteAdapter(controller.signal);
  }).then(next=>{
   if(active&&!controller.signal.aborted)setSettled({repository,attempt,adapter:next});
  }).catch(()=>{if(active&&!controller.signal.aborted)setSettled({repository,attempt});}).finally(()=>window.clearTimeout(timeout));
  return()=>{active=false;controller.abort();window.clearTimeout(timeout);};
 },[required,complete,repository,attempt]);
 return {adapter:complete,error:required&&!complete&&!!current,retry:()=>setAttempt(n=>n+1)};
}
