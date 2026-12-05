'use client';
import {useState} from 'react';
import {BookOpenText} from 'lucide-react';
import {useAyati} from '@/components/providers/AyatiProvider';
import {retrieveStudySources,type StudyLanguage,type StudyMode,type StudyResult} from '@/lib/domain/source-study';
import {QuranSourceCreditDisplay} from '@/components/reader/VerseTranslation';
import {TafsirStudy} from '@/components/reader/TafsirStudy';
import {TRANSLATION_EDITIONS} from '@/lib/quran/source-info';

export function SourceStudyAssistant(){
 const {adapter,locale,jumpToAyah}=useAyati();
 const [expanded,setExpanded]=useState(false);
 const [mode,setMode]=useState<StudyMode>('reference');
 const [language,setLanguage]=useState<StudyLanguage>(locale);
 const [input,setInput]=useState('');
 const [result,setResult]=useState<StudyResult|null>(null);
 const [commentary,setCommentary]=useState<string|null>(null);
 const labels={
 en:{title:'Study assistant',intro:'Explore original sources by verse or exact phrase.',scope:'Source retrieval only. No AI-generated interpretation, religious ruling or personal advice. Questions are not sent to an AI provider or saved.',ref:'Verse reference',phrase:'Text phrase',lang:'Source language',input:'Study lookup',submit:'Find sources',invalid:'Enter a valid verse reference (such as 2:255) or a short text phrase.',empty:'No matching source found. Try a different reference or exact phrase.',found:'Matching passages',showing:'Showing',read:'Read verse',tafsir:'Published tafsir',hide:'Hide tafsir',notes:'Publisher footnotes',clear:'Clear study'},
 fr:{title:'Assistant d’étude',intro:'Explorez les sources originales par verset ou expression exacte.',scope:'Recherche de sources uniquement. Aucun commentaire généré, avis religieux ou conseil personnel. Aucune question envoyée à un service IA ni enregistrée.',ref:'Référence du verset',phrase:'Expression exacte',lang:'Langue de la source',input:'Recherche d’étude',submit:'Trouver les sources',invalid:'Saisissez une référence valide (2:255) ou une courte expression.',empty:'Aucune source correspondante. Essayez une autre référence ou expression.',found:'Passages correspondants',showing:'Affichage',read:'Lire le verset',tafsir:'Tafsir publié',hide:'Masquer le tafsir',notes:'Notes de l’éditeur',clear:'Effacer la recherche'},
 ar:{title:'مساعد الدراسة',intro:'استكشف المصادر الأصلية برقم الآية أو عبارة مطابقة.',scope:'بحث في المصادر فقط. لا تفسير مولّد أو فتوى أو نصيحة شخصية. لا تُرسل الأسئلة إلى خدمة ذكاء اصطناعي ولا تُحفظ.',ref:'مرجع الآية',phrase:'عبارة نصية',lang:'لغة المصدر',input:'بحث الدراسة',submit:'ابحث في المصادر',invalid:'أدخل مرجع آية صالحاً مثل 2:255 أو عبارة قصيرة.',empty:'لم يُعثر على مصدر مطابق. جرّب مرجعاً أو عبارة أخرى.',found:'الآيات المطابقة',showing:'عرض',read:'اقرأ الآية',tafsir:'التفسير المنشور',hide:'إخفاء التفسير',notes:'حواشي الناشر',clear:'مسح البحث'}
 }[locale];
 const reset=()=>{setInput('');setResult(null);setCommentary(null);};
 const button='min-h-11 rounded-xl border border-[#D8D1BE] px-3 text-sm font-semibold dark:border-[#3B4841]';
 return <section aria-label={labels.title} className="mt-6 ayati-surface rounded-3xl p-5 space-y-4">
  <button type="button" aria-expanded={expanded} onClick={()=>{setExpanded(v=>!v);if(expanded)reset();}} className="flex min-h-11 w-full items-center gap-3 text-start">
   <BookOpenText aria-hidden="true" className="h-5 w-5 shrink-0 text-[#286652] dark:text-[#D6B981]"/><span className="flex-1"><span className="block font-semibold">{labels.title}</span><span className="block text-xs opacity-80">{labels.intro}</span></span><span aria-hidden="true">{expanded?'−':'+'}</span>
  </button>
  {expanded&&<>
   <p className="text-xs leading-relaxed opacity-80">{labels.scope}</p>
   <form className="space-y-3" onSubmit={e=>{e.preventDefault();setCommentary(null);setResult(retrieveStudySources(adapter,mode,input,language));}}>
    <div className="flex flex-wrap gap-2" role="group" aria-label={labels.title}>{(['reference','phrase'] as const).map(m=><button type="button" key={m} aria-pressed={mode===m} onClick={()=>{setMode(m);reset();}} className={button+' aria-pressed:bg-[#286652] aria-pressed:text-white'}>{m==='reference'?labels.ref:labels.phrase}</button>)}</div>
    <label className="block text-xs">{labels.lang}<select value={language} onChange={e=>{setLanguage(e.target.value as StudyLanguage);setResult(null);setCommentary(null);}} className="mt-1 block min-h-11 w-full rounded-xl border border-[#D8D1BE] bg-transparent px-3 text-sm"><option value="ar">العربية</option><option value="en">English</option><option value="fr">Français</option></select></label>
    <label className="block text-xs">{labels.input}<input required maxLength={160} value={input} onChange={e=>{setInput(e.target.value);setResult(null);setCommentary(null);}} placeholder={mode==='reference'?'2:255':language==='ar'?'رحمة':language==='fr'?'miséricorde':'mercy'} className="mt-1 block min-h-11 w-full rounded-xl border border-[#D8D1BE] bg-transparent px-3 text-sm"/></label>
    <div className="flex flex-wrap gap-2"><button type="submit" className="min-h-11 rounded-xl bg-[#102C26] px-4 text-sm font-semibold text-white dark:bg-[#D6B981] dark:text-[#102C26]">{labels.submit}</button><button type="button" onClick={reset} className={button}>{labels.clear}</button></div>
   </form>
   {result&&<div className="space-y-3" data-testid="study-results">
    <p role="status" className="text-sm font-semibold">{result.status==='invalid'?labels.invalid:result.status==='empty'?labels.empty:labels.found+': '+result.total+' · '+labels.showing+' '+result.matches.length}</p>
    {result.matches.map(ayah=><div data-study-reference={ayah.id} key={ayah.id} className="rounded-2xl border border-[#D8D1BE] p-4 space-y-3 dark:border-[#3B4841]">
     <h3 className="font-semibold">{adapter.getSurah(ayah.surahNumber)?.localizedName[locale]} · {ayah.id}</h3>
     <p lang="ar" dir="rtl" translate="no" className="quran-script whitespace-pre-wrap break-words text-2xl leading-[2.2]">{ayah.arabicText}</p><QuranSourceCreditDisplay locale={locale}/>
     {language!=='ar'&&<div lang={language} dir="ltr" translate="no" className="space-y-2"><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{ayah.translation[language]}</p><a className="text-xs underline" href={TRANSLATION_EDITIONS[language].url} target="_blank" rel="noreferrer">{TRANSLATION_EDITIONS[language].name} · v{TRANSLATION_EDITIONS[language].version} · QuranEnc.com</a>{ayah.translationFootnotes?.[language]&&<details className="text-xs"><summary>{labels.notes}</summary><p className="whitespace-pre-wrap">{ayah.translationFootnotes[language]}</p></details>}</div>}
     <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>jumpToAyah(ayah.id,false)} className={button}>{labels.read} {ayah.id}</button><button type="button" aria-expanded={commentary===ayah.id} onClick={()=>setCommentary(v=>v===ayah.id?null:ayah.id)} className={button}>{commentary===ayah.id?labels.hide:labels.tafsir} {ayah.id}</button></div>
     {commentary===ayah.id&&<TafsirStudy key={ayah.id} ayah={ayah}/>}
    </div>)}
   </div>}
  </>}
 </section>;
}
