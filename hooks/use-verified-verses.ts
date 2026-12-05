'use client';
import {useEffect,useMemo,useState} from 'react';
import {useReaderAyati} from '@/components/providers/AyatiProvider';
import {loadVerseSelection} from '@/lib/quran/load-verse-selection';
import type {AyahRecord} from '@/lib/quran/types';
import type {ReaderContent} from '@/lib/quran/chapter-reader-content';

export function useVerifiedVerses(ids:readonly string[]){
 const {adapter,repository}=useReaderAyati();
 const key=JSON.stringify(ids);
 const [attempt,setAttempt]=useState(0);
 const [settled,setSettled]=useState<{key:string;adapter:ReaderContent;attempt:number;records?:Map<string,AyahRecord>}>();
 const immediate=useMemo(()=>{
  const records=new Map<string,AyahRecord>();
  for(const id of JSON.parse(key) as string[]){const a=adapter.getAyahById(id);if(a)records.set(id,a);else return undefined;}
  return records;
 },[adapter,key]);
 useEffect(()=>{
  if(immediate)return;
  const controller=new AbortController();let active=true;
  const timeout=window.setTimeout(()=>{controller.abort();if(active)setSettled({key,adapter,attempt});},60000);
  void loadVerseSelection(adapter,repository,JSON.parse(key) as string[],controller.signal).then(records=>{
   if(active&&!controller.signal.aborted)setSettled({key,adapter,attempt,records});
  }).catch(()=>{if(active&&!controller.signal.aborted)setSettled({key,adapter,attempt});}).finally(()=>window.clearTimeout(timeout));
  return()=>{active=false;controller.abort();window.clearTimeout(timeout);};
 },[adapter,repository,key,attempt,immediate]);
 const current=settled?.key===key&&settled.adapter===adapter&&settled.attempt===attempt?settled:undefined;
 const records=immediate??current?.records;
 return {records,loading:!records&&!current,error:!records&&!!current,retry:()=>setAttempt(n=>n+1)};
}
