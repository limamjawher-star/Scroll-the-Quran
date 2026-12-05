'use client';

import { useEffect,useState } from 'react';
import { BookOpenText, ChevronDown } from 'lucide-react';
import { useReaderAyati } from '@/components/providers/AyatiProvider';
import {
  retrieveStudySources,
  type StudyLanguage,
  type StudyMode,
  type StudyResult,
} from '@/lib/domain/source-study';
import { QuranSourceCreditDisplay } from '@/components/reader/VerseTranslation';
import { TafsirStudy } from '@/components/reader/TafsirStudy';
import { TRANSLATION_EDITIONS } from '@/lib/quran/source-info';
import {isChapterContent} from '@/lib/quran/chapter-reader-content';
import {normalizeSearch} from '@/lib/quran/runtime-provider';
import {referenceCatalog} from '@/lib/quran/reference-catalog';
import {loadVerseSelection} from '@/lib/quran/load-verse-selection';
import {VerifiedContentStatus} from '@/components/ui/VerifiedContentStatus';
import { cn } from '@/lib/utils';

export function SourceStudyAssistant() {
  const { adapter, repository, locale, jumpToAyah } = useReaderAyati();
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<StudyMode>('reference');
  const [language, setLanguage] = useState<StudyLanguage>(locale);
  const [input, setInput] = useState('');
  const [request,setRequest]=useState<{mode:StudyMode;input:string;language:StudyLanguage}>();
  const [settled,setSettled]=useState<{request:NonNullable<typeof request>;result?:StudyResult}>();
  const result=settled?.request===request?settled?.result:null;
  const failed=!!request&&settled?.request===request&&!result;
  useEffect(()=>{
    if(!request)return;
    const controller=new AbortController();let active=true;
    const timer=window.setTimeout(()=>{controller.abort();if(active)setSettled({request});},60000);
    const run=async():Promise<StudyResult>=>{
      if(!isChapterContent(adapter))return retrieveStudySources(adapter,request.mode,request.input,request.language);
      const invalid:StudyResult={status:'invalid',matches:[],total:0};
      const query=normalizeSearch(request.input);
      if(request.input.length>160||!query)return invalid;
      if(request.mode==='reference'){
        const match=/^([1-9]\\d{0,2})\\s*:\\s*([1-9]\\d{0,2})$/.exec(query);
        if(!match)return invalid;
        const id=match[1]+':'+match[2];
        if(!referenceCatalog(adapter).getReference(id))return {status:'empty',matches:[],total:0};
        const rows=await loadVerseSelection(adapter,repository,[id],controller.signal);
        const ayah=rows.get(id);
        if(!ayah)throw Error('Verified verse unavailable');
        return {status:'found',matches:[ayah],total:1};
      }
      if(query.length<2||!/[\\p{L}]/u.test(query))return invalid;
      if(!repository)throw Error('Complete search unavailable');
      const complete=await repository.getCompleteAdapter(controller.signal);
      return retrieveStudySources(complete,request.mode,request.input,request.language);
    };
    void run().then(result=>{if(active&&!controller.signal.aborted)setSettled({request,result});}).catch(()=>{if(active&&!controller.signal.aborted)setSettled({request});}).finally(()=>window.clearTimeout(timer));
    return()=>{active=false;controller.abort();window.clearTimeout(timer);};
  },[request,adapter,repository]);
  const [commentary, setCommentary] = useState<string | null>(null);

  const labels = {
    en: {
      title: 'Study assistant',
      intro: 'Explore original sources by verse or exact phrase.',
      scope:
        'Source retrieval only. No AI-generated interpretation, religious ruling or personal advice. Questions are not sent to an AI provider or saved.',
      ref: 'Verse reference',
      phrase: 'Text phrase',
      lang: 'Source language',
      input: 'Study lookup',
      submit: 'Find sources',
      invalid:
        'Enter a valid verse reference (such as 2:255) or a short text phrase.',
      empty:
        'No matching source found. Try a different reference or exact phrase.',
      found: 'Matching passages',
      showing: 'Showing',
      read: 'Read verse',
      tafsir: 'Published tafsir',
      hide: 'Hide tafsir',
      notes: 'Publisher footnotes',
      clear: 'Clear study',
    },
    fr: {
      title: 'Assistant d’étude',
      intro: 'Explorez les sources originales par verset ou expression exacte.',
      scope:
        'Recherche de sources uniquement. Aucun commentaire généré, avis religieux ou conseil personnel. Aucune question envoyée à un service IA ni enregistrée.',
      ref: 'Référence du verset',
      phrase: 'Expression exacte',
      lang: 'Langue de la source',
      input: 'Recherche d’étude',
      submit: 'Trouver les sources',
      invalid:
        'Saisissez une référence valide (2:255) ou une courte expression.',
      empty:
        'Aucune source correspondante. Essayez une autre référence ou expression.',
      found: 'Passages correspondants',
      showing: 'Affichage',
      read: 'Lire le verset',
      tafsir: 'Tafsir publié',
      hide: 'Masquer le tafsir',
      notes: 'Notes de l’éditeur',
      clear: 'Effacer la recherche',
    },
    ar: {
      title: 'مساعد الدراسة',
      intro: 'استكشف المصادر الأصلية برقم الآية أو عبارة مطابقة.',
      scope:
        'بحث في المصادر فقط. لا تفسير مولّد أو فتوى أو نصيحة شخصية. لا تُرسل الأسئلة إلى خدمة ذكاء اصطناعي ولا تُحفظ.',
      ref: 'مرجع الآية',
      phrase: 'عبارة نصية',
      lang: 'لغة المصدر',
      input: 'بحث الدراسة',
      submit: 'ابحث في المصادر',
      invalid: 'أدخل مرجع آية صالحاً مثل 2:255 أو عبارة قصيرة.',
      empty: 'لم يُعثر على مصدر مطابق. جرّب مرجعاً أو عبارة أخرى.',
      found: 'الآيات المطابقة',
      showing: 'عرض',
      read: 'اقرأ الآية',
      tafsir: 'التفسير المنشور',
      hide: 'إخفاء التفسير',
      notes: 'حواشي الناشر',
      clear: 'مسح البحث',
    },
  }[locale];

  const reset = () => {
    setInput('');
    setRequest(undefined);
    setCommentary(null);
  };

  const buttonClass =
    'min-h-11 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-3.5 text-sm font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#3B4841] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]';

  return (
    <section
      aria-label={labels.title}
      className="mt-6 ayati-surface rounded-2xl p-5"
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => {
          setExpanded((v) => !v);
          if (expanded) reset();
        }}
        className="flex min-h-11 w-full items-center gap-3 rounded-xl text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFECE1] text-[#286652] dark:bg-[#242D29] dark:text-[#D6B981]">
          <BookOpenText aria-hidden="true" className="h-5 w-5" />
        </div>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {labels.title}
          </span>
          <span className="block text-xs text-[#54665F] dark:text-[#9AA8A2]">
            {labels.intro}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'h-4 w-4 shrink-0 text-[#54665F] transition-transform duration-200 dark:text-[#9AA8A2]',
            expanded && 'rotate-180'
          )}
        />
      </button>

      {expanded && (
        <div className="mt-4 space-y-4 border-t border-[#E6DFCD] pt-4 dark:border-[#29322D]">
          <p className="rounded-xl bg-[#F3EFE2] px-3.5 py-2.5 text-xs leading-relaxed text-[#455750] dark:bg-[#161B18] dark:text-[#A9B7B0]">
            {labels.scope}
          </p>

          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              setCommentary(null);
              setRequest({mode,input,language});
            }}
          >
            <div className="flex flex-wrap gap-2" role="group" aria-label={labels.title}>
              {(['reference', 'phrase'] as const).map((m) => (
                <button
                  type="button"
                  key={m}
                  aria-pressed={mode === m}
                  onClick={() => {
                    setMode(m);
                    reset();
                  }}
                  className={cn(
                    buttonClass,
                    'aria-pressed:border-[#102C26] aria-pressed:bg-[#102C26] aria-pressed:text-[#F7F4EB] dark:aria-pressed:border-[#D6B981] dark:aria-pressed:bg-[#D6B981] dark:aria-pressed:text-[#102C26]'
                  )}
                >
                  {m === 'reference' ? labels.ref : labels.phrase}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
                {labels.lang}
                <select
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value as StudyLanguage);
                    setRequest(undefined);
                    setCommentary(null);
                  }}
                  className="ayati-select mt-1 block min-h-11 w-full rounded-xl border px-3 text-sm"
                >
                  <option value="ar">العربية</option>
                  <option value="en">English</option>
                  <option value="fr">Français</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-[#54665F] dark:text-[#9AA8A2] sm:col-span-2">
                {labels.input}
                <input
                  required
                  maxLength={160}
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    setRequest(undefined);
                    setCommentary(null);
                  }}
                  placeholder={
                    mode === 'reference'
                      ? '2:255'
                      : language === 'ar'
                        ? 'رحمة'
                        : language === 'fr'
                          ? 'miséricorde'
                          : 'mercy'
                  }
                  className="ayati-input mt-1 block min-h-11 w-full rounded-xl border px-3 text-sm"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="min-h-11 rounded-xl bg-[#102C26] px-4 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2C999] dark:focus-visible:ring-[#D6B981]"
              >
                {labels.submit}
              </button>
              <button type="button" onClick={reset} className={buttonClass}>
                {labels.clear}
              </button>
            </div>
          </form>

          {request&&!result&&<VerifiedContentStatus error={failed} retry={()=>setRequest({...request})}/>}
          {result && (
            <div className="space-y-4 border-t border-[#E6DFCD] pt-4 dark:border-[#29322D]" data-testid="study-results">
              <p
                role="status"
                className="text-sm font-semibold tabular-nums text-[#102C26] dark:text-[#F7F4EB]"
              >
                {result.status === 'invalid'
                  ? labels.invalid
                  : result.status === 'empty'
                    ? labels.empty
                    : `${labels.found}: ${result.total} · ${labels.showing} ${result.matches.length}`}
              </p>

              <div className="divide-y divide-[#E6DFCD] dark:divide-[#29322D]">
                {result.matches.map((ayah) => (
                  <div
                    data-study-reference={ayah.id}
                    key={ayah.id}
                    className="space-y-3 py-4 first:pt-1 last:pb-1"
                  >
                    <h3 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                      {adapter.getSurah(ayah.surahNumber)?.localizedName[locale]} ·{' '}
                      <span className="tabular-nums">{ayah.id}</span>
                    </h3>
                    <p
                      lang="ar"
                      dir="rtl"
                      translate="no"
                      className="quran-script whitespace-pre-wrap break-words text-right text-2xl leading-[2.2] text-[#102C26] dark:text-[#F5F1E6]"
                    >
                      {ayah.arabicText}
                    </p>
                    <QuranSourceCreditDisplay locale={locale} />
                    {language !== 'ar' && (
                      <div lang={language} dir="ltr" translate="no" className="space-y-2">
                        <p className="whitespace-pre-wrap break-words font-serif text-sm leading-relaxed text-[#2F433D] dark:text-[#CDD6D1]">
                          {ayah.translation[language]}
                        </p>
                        <a
                          className="inline-block rounded text-xs text-[#54665F] hover:text-[#286652] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#9AA8A2] dark:hover:text-[#D6B981] dark:focus-visible:ring-[#D6B981]"
                          href={TRANSLATION_EDITIONS[language].url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {TRANSLATION_EDITIONS[language].name} · v
                          {TRANSLATION_EDITIONS[language].version} · QuranEnc.com
                        </a>
                        {ayah.translationFootnotes?.[language] && (
                          <details className="rounded-xl bg-[#F3EFE2] px-3 py-2 text-xs text-[#41534D] dark:bg-[#161B18] dark:text-[#B4C0BA]">
                            <summary className="cursor-pointer py-1 font-medium text-[#102C26] dark:text-[#F7F4EB]">
                              {labels.notes}
                            </summary>
                            <p className="mt-1 whitespace-pre-wrap leading-relaxed">
                              {ayah.translationFootnotes[language]}
                            </p>
                          </details>
                        )}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => jumpToAyah(ayah.id, false)}
                        className={buttonClass}
                      >
                        {labels.read} {ayah.id}
                      </button>
                      <button
                        type="button"
                        aria-expanded={commentary === ayah.id}
                        onClick={() =>
                          setCommentary((v) => (v === ayah.id ? null : ayah.id))
                        }
                        className={buttonClass}
                      >
                        {commentary === ayah.id ? labels.hide : labels.tafsir}{' '}
                        {ayah.id}
                      </button>
                    </div>
                    {commentary === ayah.id && (
                      <TafsirStudy key={ayah.id} ayah={ayah} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
