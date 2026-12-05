'use client';

import { useEffect, useRef, useState } from 'react';
import { Headphones, X } from 'lucide-react';
import { useAyati } from '@/components/providers/AyatiProvider';
import { RECITERS, RECITATION_TERMS, recitationUrl, nextRecitationOrdinal, type ReciterId, type RecitationMode } from '@/lib/quran/recitation';

export function RecitationPanel({ onClose }: { onClose: () => void }) {
  const { adapter, activeAyah, jumpToAyah, locale } = useAyati();
  const corpus = adapter.getAllAyahs();
  const ordinal = corpus.findIndex(a=>a.id===activeAyah.id);
  const [reciter,setReciter] = useState<ReciterId>('ar.alafasy');
  const [mode,setMode] = useState<RecitationMode>('single');
  const [speed,setSpeed] = useState(1);
  const [error,setError] = useState(false);
  const media = useRef<HTMLAudioElement>(null);
  const track = useRef('');
  const labels = {
    en:{title:'Listen to ayah',reciter:'Reciter',mode:'Playback',speed:'Speed',single:'This ayah',repeat:'Repeat ayah',continuous:'Continue reading',retry:'Retry',error:'Audio could not play. Check your connection and retry.',credit:'Streaming: Al Quran Cloud · free educational preview',close:'Close recitation'},
    fr:{title:'Écouter le verset',reciter:'Récitateur',mode:'Lecture',speed:'Vitesse',single:'Ce verset',repeat:'Répéter',continuous:'Lecture continue',retry:'Réessayer',error:'Lecture impossible. Vérifiez votre connexion et réessayez.',credit:'Streaming : Al Quran Cloud · aperçu éducatif gratuit',close:'Fermer la récitation'},
    ar:{title:'استمع إلى الآية',reciter:'القارئ',mode:'التشغيل',speed:'السرعة',single:'هذه الآية',repeat:'تكرار الآية',continuous:'متابعة التلاوة',retry:'إعادة المحاولة',error:'تعذر تشغيل التلاوة. تحقق من الاتصال وحاول مجدداً.',credit:'البث من Al Quran Cloud · نسخة تعليمية مجانية',close:'إغلاق التلاوة'},
  }[locale];
  useEffect(()=>{
    const audio=media.current;
    if(!audio || ordinal<0) return;
    const url=recitationUrl(reciter,ordinal);
    if(track.current!==url){
      audio.pause();
      track.current=url;
      audio.src=url;
      audio.playbackRate=speed;
      setError(false);
    }
  },[ordinal,reciter,speed]);
  useEffect(()=>{const audio=media.current;if(audio) audio.playbackRate=speed;},[speed]);
  useEffect(()=>{
    const audio=media.current;
    return ()=>{if(audio){audio.pause();audio.removeAttribute('src');audio.load();}};
  },[]);
  const advance=()=>{
    const audio=media.current;
    if(!audio) return;
    const next=nextRecitationOrdinal(ordinal,mode);
    if(next===null) return;
    if(next===ordinal){audio.currentTime=0;void audio.play().catch(()=>setError(true));return;}
    const target=corpus[next];
    if(!target) return;
    const url=recitationUrl(reciter,next);
    track.current=url;
    audio.src=url;
    audio.playbackRate=speed;
    jumpToAyah(target.id);
    void audio.play().catch(()=>setError(true));
  };
  const retry=()=>{
    const audio=media.current;
    if(!audio || ordinal<0)return;
    setError(false);
    audio.src=recitationUrl(reciter,ordinal);
    track.current=audio.src;
    audio.playbackRate=speed;
    void audio.play().catch(()=>setError(true));
  };
  return <section aria-label={labels.title} className="z-20 shrink-0 border-b border-[#E5DFCE] bg-[#F3EFE4] px-4 py-3 shadow-sm dark:border-[#262E2A] dark:bg-[#1B211E]">
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-2 text-xs font-semibold"><Headphones className="h-4 w-4" />{labels.title} · {activeAyah.id}</span>
      <button type="button" onClick={onClose} aria-label={labels.close} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-black/5"><X className="h-4 w-4"/></button>
    </div>
    <div className="mt-2 grid grid-cols-1 items-end gap-2 text-xs sm:grid-cols-[minmax(0,1fr)_auto_auto]">
      <label className="min-w-0 flex-1">{labels.reciter}<select aria-label={labels.reciter} value={reciter} onChange={e=>setReciter(e.target.value as ReciterId)} className="mt-1 block min-h-10 w-full rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] p-2 text-[#102C26] dark:border-[#3B4841] dark:bg-[#1E2421] dark:text-[#F2EFE6]">{RECITERS.map(r=><option key={r.id} value={r.id}>{locale==='ar'?r.arabicName:r.name}</option>)}</select></label>
      <label>{labels.mode}<select aria-label={labels.mode} value={mode} onChange={e=>setMode(e.target.value as RecitationMode)} className="mt-1 block min-h-10 w-full rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] p-2 text-[#102C26] dark:border-[#3B4841] dark:bg-[#1E2421] dark:text-[#F2EFE6]"><option value="single">{labels.single}</option><option value="repeat">{labels.repeat}</option><option value="continuous">{labels.continuous}</option></select></label>
      <label>{labels.speed}<select aria-label={labels.speed} value={speed} onChange={e=>setSpeed(Number(e.target.value))} className="mt-1 block min-h-10 w-full rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] p-2 text-[#102C26] dark:border-[#3B4841] dark:bg-[#1E2421] dark:text-[#F2EFE6]">{[0.75,1,1.25,1.5].map(s=><option key={s} value={s}>{s}×</option>)}</select></label>
    </div>
    <audio ref={media} controls preload="none" controlsList="nodownload" onEnded={advance} onPlaying={()=>setError(false)} onError={()=>setError(true)} className="mt-3 h-10 w-full" data-testid="recitation-audio" />
    {error&&<div role="alert" className="mt-2 flex items-center justify-between gap-2 text-xs text-red-700 dark:text-red-300">{labels.error}<button type="button" onClick={retry} className="rounded border px-3 py-2">{labels.retry}</button></div>}
    <a className="mt-1 block text-[10px] underline opacity-80" href={RECITATION_TERMS} target="_blank" rel="noreferrer">{labels.credit}</a>
  </section>;
}
