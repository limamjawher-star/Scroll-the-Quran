'use client';
import availability from '@/lib/quran/study-availability.json';
import manifest from '@/data/quran/manifests/arabic_moyassar.manifest.json';
import { useEffect, useState } from 'react';
import { useAyati } from '@/components/providers/AyatiProvider';
import type { AyahRecord } from '@/lib/quran/types';
import { StudySourceLink } from './WordStudy';
import { studyReference } from '@/lib/quran/study-resources';
type RecordData={translation:string;footnotes:string|null;version:string;sha256:string};
function validate(data:unknown,ayah:AyahRecord):RecordData{
  if(!data||typeof data!=='object')throw Error('Missing commentary');
  const value=data as {surah?:unknown;source?:{key?:unknown;provider?:unknown;edition?:{version?:unknown;publisher?:unknown};sha256?:unknown};records?:Record<string,{translation?:unknown;footnotes?:unknown}>};
  const source=value.source;
  const row=value.records?.[ayah.id];
  if(value.surah!==ayah.surahNumber||source?.key!=='arabic_moyassar'||source.provider!=='QuranEnc.com'||source.edition?.version!=='1.0.1'||source.edition.publisher!=='King Fahd Complex for Printing the Holy Quran in Madinah'||typeof source.sha256!=='string'||source.sha256!==manifest.chapters[ayah.surahNumber-1]?.sha256||typeof row?.translation!=='string'||!row.translation.trim()||(row.footnotes!==null&&typeof row.footnotes!=='string'))throw Error('Invalid commentary provenance or reference');
  return {translation:row.translation,footnotes:row.footnotes,version:source.edition.version,sha256:source.sha256};
}
export function TafsirStudy({ayah}:{ayah:AyahRecord}){
  const {locale}=useAyati();
  const [state,setState]=useState<{data?:RecordData;failed?:boolean}>({});
  const ref=studyReference(ayah.surahNumber,ayah.ayahNumber);
  const labels={
    en:{title:'Published Arabic commentary',loading:'Checking available commentary…',missing:'Embedded commentary is unavailable. Read directly at the publisher below.',note:'Published human commentary, distinct from the Quran text.',footnotes:'Publisher footnotes',source:'Read the original edition',integrity:'Edition integrity'},
    fr:{title:'Commentaire arabe publié',loading:'Vérification du commentaire disponible…',missing:'Commentaire intégré indisponible. Consultez les sources ci-dessous.',note:'Commentaire humain publié, distinct du texte coranique.',footnotes:'Notes de l’éditeur',source:'Lire l’édition originale',integrity:'Intégrité de l’édition'},
    ar:{title:'التفسير العربي المنشور',loading:'جارٍ التحقق من التفسير المتاح…',missing:'التفسير المدمج غير متاح. اقرأ من الناشر مباشرة أدناه.',note:'تفسير بشري منشور منفصل عن النص القرآني.',footnotes:'حواشي الناشر',source:'اقرأ الإصدار الأصلي',integrity:'سلامة الإصدار'},
  }[locale];
  useEffect(()=>{
    if(!availability.muyassar)return;
    const controller=new AbortController();
    const onAbort=()=>setState({failed:true});
    controller.signal.addEventListener('abort',onAbort);
    const timer=window.setTimeout(()=>controller.abort(),10000);
    void fetch('/data/study/tafsir/arabic_moyassar/'+ayah.surahNumber+'.json',{signal:controller.signal,credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('Edition unavailable');return r.json();}).then(v=>{if(!controller.signal.aborted)setState({data:validate(v,ayah)});}).catch(()=>{if(!controller.signal.aborted)setState({failed:true});}).finally(()=>window.clearTimeout(timer));
    return()=>{window.clearTimeout(timer);controller.signal.removeEventListener('abort',onAbort);controller.abort();};
  },[ayah]);
  return <section className="ayati-surface space-y-3 rounded-2xl p-4" aria-label={labels.title}>
    <h3 className="font-semibold">{labels.title}</h3>
    <p className="text-xs leading-relaxed">{labels.note}</p>
    {!state.data&&<p role="status" className="text-xs leading-relaxed">{(!availability.muyassar||state.failed)?labels.missing:labels.loading}</p>}
    {state.data&&<div data-testid="embedded-tafsir" className="space-y-3">
      <p className="text-xs font-semibold">Al-Muyassar · King Fahd Complex · QuranEnc · v{state.data.version}</p>
      <p dir="rtl" lang="ar" translate="no" className="whitespace-pre-wrap break-words text-start text-lg leading-[2]">{state.data.translation}</p>
      {state.data.footnotes&&<details><summary className="cursor-pointer text-sm">{labels.footnotes}</summary><p dir="rtl" lang="ar" className="whitespace-pre-wrap text-sm leading-relaxed">{state.data.footnotes}</p></details>}
      <details className="text-xs"><summary className="cursor-pointer">{labels.integrity}</summary><p className="break-all">SHA-256: {state.data.sha256}</p></details>
    </div>}
    <StudySourceLink href={ref.muyassar}>Al-Muyassar · التفسير الميسر · {ayah.id}</StudySourceLink>
    <p className="text-xs opacity-80">King Fahd Complex · QuranEnc</p>
    <StudySourceLink href={ref.mukhtasar}>Al-Mukhtasar · المختصر في تفسير القرآن الكريم · {ayah.id}</StudySourceLink>
    <p className="text-xs opacity-80">Tafsir Center for Quranic Studies · QuranEnc</p>
  </section>;
}
