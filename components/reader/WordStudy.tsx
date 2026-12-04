'use client';
import availability from '@/lib/quran/study-availability.json';
import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useAyati } from '@/components/providers/AyatiProvider';
import type { AyahRecord } from '@/lib/quran/types';
import { CORPUS_SOURCE, studyReference, parseCorpusVerse, groupCorpusWords, type CorpusVerse } from '@/lib/quran/study-resources';

const linkClass="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-[#D8D1BE] p-3 text-sm font-medium text-[#286652] dark:border-[#3B4841] dark:text-[#D6B981]";
export function StudySourceLink({href,children}:{href:string;children:React.ReactNode}){
  return <a href={href} target="_blank" rel="noreferrer" className={linkClass}>{children}<ExternalLink aria-hidden="true" className="h-4 w-4 shrink-0"/></a>;
}

export function WordStudy({ayah}:{ayah:AyahRecord}){
  const {locale}=useAyati();
  const [state,setState]=useState<{data?:CorpusVerse;failed?:boolean}>({});
  const labels={
    en:{title:'Word-by-word morphology',loading:'Loading source annotations…',missing:'Local annotations are unavailable. Open the original linguistic source below.',intro:'Corpus word positions and original Buckwalter codes. These are linguistic annotations, not a translation or replacement for the Quran text.',word:'Word',code:'Source code',tag:'Grammar tag',features:'Morphological features',empty:'Empty source form',terms:'Source notice and integrity',source:'Open full Arabic grammar and word meanings',dictionary:'Arabic vocabulary — As-Siraj'},
    fr:{title:'Morphologie mot à mot',loading:'Chargement des annotations…',missing:'Annotations locales indisponibles. Consultez la source originale ci-dessous.',intro:'Positions des mots et codes Buckwalter originaux du corpus. Ces annotations ne sont ni une traduction ni le texte coranique.',word:'Mot',code:'Code source',tag:'Catégorie grammaticale',features:'Traits morphologiques',empty:'Forme source vide',terms:'Licence et intégrité',source:'Grammaire arabe et sens des mots',dictionary:'Vocabulaire arabe — As-Siraj'},
    ar:{title:'التحليل الصرفي كلمة بكلمة',loading:'جارٍ تحميل التحليل من المصدر…',missing:'التحليل المحلي غير متاح. افتح المصدر الأصلي أدناه.',intro:'مواضع الكلمات ورموز باكوالتر الأصلية من المدونة. هذا تحليل لغوي وليس ترجمة أو بديلاً عن النص القرآني.',word:'كلمة',code:'رمز المصدر',tag:'التصنيف النحوي',features:'الخصائص الصرفية',empty:'صيغة فارغة في المصدر',terms:'الترخيص وسلامة المصدر',source:'النحو العربي ومعاني الكلمات',dictionary:'معاني الكلمات — السراج'},
  }[locale];
  const ref=studyReference(ayah.surahNumber,ayah.ayahNumber);
  useEffect(()=>{
    if(!availability.corpus)return;
    const controller=new AbortController();
    const timer=window.setTimeout(()=>controller.abort(),10000);
    void fetch('/data/study/corpus/'+ayah.surahNumber+'.json',{signal:controller.signal,credentials:'same-origin'}).then(res=>{
      if(!res.ok)throw Error('Study data unavailable');
      return res.json();
    }).then(value=>{if(!controller.signal.aborted)setState({data:parseCorpusVerse(value,ayah.surahNumber,ayah.ayahNumber)});}).catch(()=>{if(!controller.signal.aborted)setState({failed:true});}).finally(()=>window.clearTimeout(timer));
    const onAbort=()=>setState({failed:true});
    // Timeout sets fallback. Unmount abort must not update the component.
    controller.signal.addEventListener('abort',onAbort);
    return()=>{window.clearTimeout(timer);controller.signal.removeEventListener('abort',onAbort);controller.abort();};
  },[ayah.surahNumber,ayah.ayahNumber]);
  return <section className="ayati-surface space-y-4 rounded-2xl p-4" aria-label={labels.title}>
    <h3 className="font-semibold">{labels.title}</h3>
    <p className="text-xs leading-relaxed opacity-85">{labels.intro}</p>
    {!state.data&&<p role="status" className="text-sm">{(!availability.corpus||state.failed)?labels.missing:labels.loading}</p>}
    {state.data&&<div data-testid="corpus-annotations" className="space-y-2">
      {groupCorpusWords(state.data.segments).map(word=><details key={word.position} className="rounded-xl border border-[#D8D1BE] p-3 dark:border-[#3B4841]">
        <summary className="cursor-pointer text-sm font-semibold">{labels.word} {word.position} · <span dir="ltr" className="font-mono font-normal">{word.segments.map(s=>s.form).join(' + ')}</span></summary>
        <div className="mt-3 space-y-3">{word.segments.map(s=><div key={s.segment} className="space-y-1 text-xs">
          <p>{labels.code}: <code dir="ltr">{s.form||labels.empty}</code></p><p>{labels.tag}: <code dir="ltr">{s.tag}</code></p><p className="break-all">{labels.features}: <code dir="ltr">{s.features}</code></p>
        </div>)}</div>
      </details>)}
      <details className="text-xs"><summary className="cursor-pointer py-2">{labels.terms}</summary><p className="break-all">SHA-256: {state.data.sha256}</p><pre className="mt-2 whitespace-pre-wrap break-words font-sans">{state.data.notice}</pre><a href={CORPUS_SOURCE.license} target="_blank" rel="noreferrer" className="underline">GNU GPL</a></details>
    </div>}
    <p className="text-xs opacity-80">Quranic Arabic Corpus · Kais Dukes · v0.4</p>
    <StudySourceLink href={ref.corpus}>{labels.source}</StudySourceLink>
    <StudySourceLink href={ref.seraj}>{labels.dictionary}</StudySourceLink>
  </section>;
}
