'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpenText,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Headphones,
  MessageSquareText,
  PanelRight,
  Settings2,
  Share2,
  SlidersHorizontal,
} from 'lucide-react';
import { useReaderAyati } from '@/components/providers/AyatiProvider';
import type { AyahRecord, SurahMetadata } from '@/lib/quran/types';
import type { Locale, Dictionary } from '@/lib/i18n/types';
import type { ArabicFontScale, AyatiLocalSnapshot } from '@/lib/storage/types';
import { cn } from '@/lib/utils';
import { versePath } from '@/lib/quran/public-links';
import { recordControlsInteractive, recordFirstAyahVisible } from '@/lib/quran/startup-metrics';
import { SurahPickerSheet } from './SurahPickerSheet';
import { DeepStudyDesktopDock } from './DeepStudyPanel';
import { QuranSourceCreditDisplay, VerseTranslationDisplay } from './VerseTranslation';
import dynamic from 'next/dynamic';
const RecitationPanel = dynamic(() => import('./RecitationPanel').then(m=>m.RecitationPanel));
import { ReadingPreferences } from './ReadingPreferences';
import { RECITATION_PREVIEW_ENABLED } from '@/lib/quran/recitation';

const ARABIC_SCALE_CLASSES: Record<ArabicFontScale, string> = {
  sm: 'text-2xl sm:text-3xl leading-[2.1]',
  md: 'text-[1.75rem] sm:text-[2.15rem] leading-[2.15]',
  lg: 'text-[2rem] sm:text-[2.5rem] leading-[2.2]',
  xl: 'text-[2.3rem] sm:text-[2.85rem] leading-[2.25]',
};

export function ImmersiveReader() {
  const {
    adapter,
    snapshot,
    locale,
    t,
    activeSurahNumber,
    activeAyahNumber,
    setCurrentAyahInView,
    selectSurah,
    hydrated,
    openDeepStudy,
    studyOpen,
    closeDeepStudy,
    isBookmarked,
    toggleBookmark,
    getReflectionForAyah,
    updatePreferences,
    setActiveSection,
    requestCompleteContent,
  } = useReaderAyati();

  const surah = adapter.getSurah(activeSurahNumber) ?? adapter.listSurahs()[0];
  const ayahs = useMemo(
    () => adapter.getAyahsBySurah(surah.number),
    [adapter, surah.number]
  );

  const [surahPickerOpen, setSurahPickerOpen] = useState(false);
  const [preferencesOpen,setPreferencesOpen]=useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [recitationOpen, setRecitationOpen] = useState(false);
  const listenLabel=locale==='ar'?'استمع إلى الآية':locale==='fr'?'Écouter le verset':'Listen to ayah';

  const feedRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<number, HTMLElement>>(new Map());
  const lastObservedRef = useRef<string | null>(null);
  const activeIdRef = useRef<string>('1:1');

  const activeAyah =
    ayahs[activeAyahNumber-1] ?? ayahs[0];

  const scrollToAyahNumber = useCallback(
    (ayahNum: number) => {
      if (ayahNum < 1) {
        const previous = adapter.getSurah(surah.number - 1);
        if (previous) selectSurah(previous.number, previous.totalAyahCount);
      } else if (ayahNum > ayahs.length) {
        const next = adapter.getSurah(surah.number + 1);
        if (next) selectSurah(next.number, 1);
      } else {
        setCurrentAyahInView(surah.number, ayahNum);
      }
    },
    [adapter, ayahs.length, selectSurah, setCurrentAyahInView, surah.number]
  );

  // External jumps align the feed. A naturally scrolled long ayah is never snapped back.
  useEffect(() => {
    const id = surah.number + ':' + activeAyahNumber;
    activeIdRef.current = id;
    if (lastObservedRef.current === id) {
      lastObservedRef.current = null;
      return;
    }
    lastObservedRef.current = null;
    const target = itemRefs.current.get(activeAyahNumber);
    const container = feedRef.current;
    if (target && container) {
      container.scrollTo({ top: target.offsetTop, behavior: 'auto' });
    }
  }, [surah.number, activeAyahNumber, hydrated]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      recordFirstAyahVisible();
      if (hydrated) {
        recordControlsInteractive();
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [hydrated]);

  // Use the viewport center instead of a percentage of an article's height;
  // a very long verse can never satisfy a fixed intersection-ratio threshold.
  useEffect(() => {
    const container = feedRef.current;
    if (!container || !hydrated) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const bounds = container.getBoundingClientRect();
        const center = bounds.top + bounds.height / 2;
        // Articles are ordered and nonoverlapping. Binary search avoids measuring
        // hundreds of elements on each frame in Al-Baqarah.
        let low=1, high=ayahs.length;
        while(low<=high){
          const num=Math.floor((low+high)/2);
          const article=itemRefs.current.get(num);
          if(!article)break;
          const rect=article.getBoundingClientRect();
          if(center<rect.top){high=num-1;continue;}
          if(center>=rect.bottom){low=num+1;continue;}
          const id=surah.number+':'+num;
          if(activeIdRef.current!==id){
            lastObservedRef.current=id;
            activeIdRef.current=id;
            setCurrentAyahInView(surah.number,num);
          }
          break;
        }
      });
    };
    container.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [ayahs, hydrated, setCurrentAyahInView, surah.number]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (surahPickerOpen || preferencesOpen || studyOpen || (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, button, summary, [contenteditable="true"]'))) return;
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const current = itemRefs.current.get(activeAyahNumber);
      const container = feedRef.current;
      if (current && container) {
        const item = current.getBoundingClientRect();
        const view = container.getBoundingClientRect();
        // Let ordinary keyboard scrolling reveal long verses before advancing.
        if (event.key === 'ArrowDown' && item.bottom > view.bottom + 4) return;
        if (event.key === 'ArrowUp' && item.top < view.top - 4) return;
      }
      event.preventDefault();
      scrollToAyahNumber(activeAyahNumber + (event.key === 'ArrowDown' ? 1 : -1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeAyahNumber, scrollToAyahNumber, studyOpen, surahPickerOpen, preferencesOpen]);

  const [copyError,setCopyError]=useState(false);
  const handleCopyReference = useCallback(async (ayahId: string) => {
    const label = new URL(versePath(ayahId),window.location.origin).href;
    setCopyError(false);
    try {
      if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');
      await navigator.clipboard.writeText(label);
      setCopiedId(ayahId);
      window.setTimeout(()=>setCopiedId(null),1800);
    } catch {
      setCopyError(true);
    }
  },[]);

  const preferenceLabel=locale==='ar'?'تفضيلات القراءة':locale==='fr'?'Préférences de lecture':'Reading preferences';


  return (
    <div className="ayati-reader relative flex w-full overflow-hidden">
      {/* Main Vertical Reading Stage */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Compact Floating Reader Top Bar (kept strictly compact for <=15% mobile sticky cap) */}
        <header className="z-20 flex h-14 shrink-0 items-center justify-between gap-1 border-b border-[#E5DFCE]/60 bg-[#F7F4EB]/95 px-2 backdrop-blur-md dark:border-[#242C28]/80 dark:bg-[#161A18]/95 sm:gap-3 sm:px-6">
          {/* Surah Selector Trigger */}
          <button
            type="button"
            onClick={() => setSurahPickerOpen(true)}
            aria-label={t.reader.surahSelector}
            className="inline-flex min-h-[44px] min-w-0 max-w-[230px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-start transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:hover:bg-[#1E2421] dark:focus-visible:ring-[#D6B981] sm:max-w-xs"
          >
            <span className="truncate text-sm font-semibold tracking-tight text-[#102C26] dark:text-[#F7F4EB]">
              {surah.localizedName[locale]}
            </span>
            <span className="text-xs font-medium tabular-nums text-[#5B6D66] dark:text-[#96A49E]">
              {surah.number}:{activeAyahNumber}
            </span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-[#5B6D66] dark:text-[#96A49E]"
              aria-hidden="true"
            />
          </button>

          {/* Compact Utility Controls */}
          <div className="flex items-center gap-0.5 shrink-0 sm:gap-1">
            <button
              type="button"
              onClick={() =>
                updatePreferences({
                  showTranslation: !snapshot.preferences.showTranslation,
                })
              }
              aria-label={
                snapshot.preferences.showTranslation
                  ? t.reader.hideTranslation
                  : t.reader.showTranslation
              }
              title={
                snapshot.preferences.showTranslation
                  ? t.reader.hideTranslation
                  : t.reader.showTranslation
              }
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#4D5E58] transition-colors hover:bg-[#EFECE1] hover:text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#9AA8A2] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]"
            >
              {snapshot.preferences.showTranslation ? (
                <Eye className="h-[18px] w-[18px]" />
              ) : (
                <EyeOff className="h-[18px] w-[18px]" />
              )}
            </button>

            {RECITATION_PREVIEW_ENABLED && (
              <button
                type="button"
                aria-label={listenLabel}
                aria-expanded={recitationOpen}
                onClick={() => recitationOpen?setRecitationOpen(false):requestCompleteContent(()=>setRecitationOpen(true))}
                className="grid h-11 w-11 place-items-center rounded-xl text-[#286652] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#D6B981] dark:hover:bg-[#1E2421] dark:focus-visible:ring-[#D6B981]"
              >
                <Headphones className="h-[18px] w-[18px]" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (studyOpen) {
                  closeDeepStudy();
                } else {
                  openDeepStudy(activeAyah.id, 'tafsir');
                }
              }}
              aria-label={studyOpen ? t.reader.closeStudy : t.reader.dockStudy}
              className={cn(
                'hidden h-11 items-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981] xl:inline-flex',
                studyOpen
                  ? 'bg-[#102C26] text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]'
                  : 'text-[#4D5E58] hover:bg-[#EFECE1] hover:text-[#102C26] dark:text-[#9AA8A2] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB]'
              )}
            >
              <PanelRight className="h-4 w-4" aria-hidden="true" />
              {t.reader.deepStudy}
            </button>

            <button
              type="button"
              onClick={() => setPreferencesOpen(true)}
              aria-label={preferenceLabel}
              title={preferenceLabel}
              className="grid h-11 w-11 place-items-center rounded-xl text-[#4D5E58] transition-colors hover:bg-[#EFECE1] hover:text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#9AA8A2] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]"
            >
              <SlidersHorizontal className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('settings')}
              aria-label={t.nav.settings}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#4D5E58] transition-colors hover:bg-[#EFECE1] hover:text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#9AA8A2] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981] md:hidden"
            >
              <Settings2 className="h-[18px] w-[18px]" />
            </button>
          </div>
        </header>
        {!snapshot.preferences.focusMode && <div className="h-[2px] shrink-0 bg-[#E8E2D2] dark:bg-[#303A34]" role="progressbar" aria-label={locale==='ar'?'موضع الآية في السورة':locale==='fr'?'Position dans la sourate':'Position in surah'} aria-valuemin={0} aria-valuemax={ayahs.length} aria-valuenow={activeAyahNumber}><div className="h-full rounded-full bg-[#286652] transition-[width] duration-200 dark:bg-[#D6B981]" style={{width:(activeAyahNumber/ayahs.length*100)+'%'}}/></div>}
        {copyError && <p role="alert" className="px-4 py-2 text-xs text-[#8B3A3A] dark:text-[#E5A3A3]">{locale==='ar'?'تعذر نسخ المرجع.':locale==='fr'?'Impossible de copier la référence.':'Could not copy the reference.'}</p>}
        {RECITATION_PREVIEW_ENABLED && recitationOpen && <RecitationPanel onClose={()=>setRecitationOpen(false)} />}

        {/* Scroll-the-Bible Inspired Vertical Scrubber Rail (Start Edge) */}
        {!snapshot.preferences.focusMode && (
          <nav
            aria-label="Ayah progress rail"
            className="pointer-events-auto absolute start-2.5 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-center gap-1.5 sm:flex md:start-4"
          >
            <button
              type="button"
              onClick={() =>
                scrollToAyahNumber(activeAyahNumber - 1)
              }
              disabled={surah.number === 1 && activeAyahNumber <= 1}
              aria-label={t.reader.previousAyah}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#667871] transition-colors hover:bg-[#EFECE1] hover:text-[#102C26] disabled:opacity-25 dark:text-[#8E9D96] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB]"
            >
              <ChevronUp className="h-4 w-4" />
            </button>

            <div className="flex flex-col items-center gap-2 py-1">
              {ayahs.filter(a => Math.abs(a.ayahNumber - activeAyahNumber) <= 3 || a.ayahNumber === 1 || a.ayahNumber === ayahs.length).map((ayah) => {
                const isActive = ayah.ayahNumber === activeAyahNumber;
                return (
                  <button
                    key={ayah.id}
                    type="button"
                    onClick={() => scrollToAyahNumber(ayah.ayahNumber)}
                    aria-label={`${t.reader.ayahLabel} ${ayah.ayahNumber}`}
                    aria-current={isActive ? 'step' : undefined}
                    className="group flex h-6 w-8 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]"
                  >
                    <span
                      className={cn(
                        'block rounded-full transition-all duration-200',
                        isActive
                          ? 'h-5 w-1.5 bg-[#102C26] dark:bg-[#D6B981]'
                          : 'h-1.5 w-1.5 bg-[#C9C1AD] group-hover:bg-[#286652] dark:bg-[#3A4640] dark:group-hover:bg-[#D6B981]/70'
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                scrollToAyahNumber(activeAyahNumber + 1)
              }
              disabled={surah.number === 114 && activeAyahNumber >= ayahs.length}
              aria-label={t.reader.nextAyah}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#667871] transition-colors hover:bg-[#EFECE1] hover:text-[#102C26] disabled:opacity-25 dark:text-[#8E9D96] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB]"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </nav>
        )}

        {/* Full-Height Vertical Snap Ayah Feed */}
        <div
          ref={feedRef}
          data-testid="ayah-vertical-feed"
          data-render-strategy={ayahs.length>=40?"native-window":"full"}
          tabIndex={0}
          aria-label={locale==='ar'?'قراءة القرآن':locale==='fr'?'Lecture du Coran':'Quran reading feed'}
          className="ayati-reader-feed ayati-scroll-hide relative min-h-0 flex-1 snap-y snap-proximity overflow-y-auto"
        >
          {ayahs.map((ayah) => {
            const bookmarked = isBookmarked(ayah.id);
            const hasReflection = Boolean(getReflectionForAyah(ayah.id));
            const isCopied = copiedId === ayah.id;

            return (
              <article
                key={ayah.id}
                ref={(el) => {
                  if (el) {
                    itemRefs.current.set(ayah.ayahNumber, el);
                  } else {
                    itemRefs.current.delete(ayah.ayahNumber);
                  }
                }}
                data-ayah-number={ayah.ayahNumber}
                data-ayah-id={ayah.id}
                data-render-priority={Math.abs(ayah.ayahNumber-activeAyahNumber)<=2?"near":"distant"}
                className="ayati-reader-article relative flex snap-start flex-col items-center justify-center px-5 py-8 sm:px-14 md:px-20 lg:px-24"
              >
                <VerseBody ayah={ayah} surah={surah} locale={locale} t={t} preferences={snapshot.preferences} bookmarked={bookmarked} hasReflection={hasReflection} isCopied={isCopied} openDeepStudy={openDeepStudy} toggleBookmark={toggleBookmark} scrollToAyahNumber={scrollToAyahNumber} handleCopyReference={handleCopyReference}/>
              </article>
            );
          })}
        </div>
      </div>

      {/* Desktop Docked Deep Study Split-Pane */}
      <ReadingPreferences open={preferencesOpen} onClose={()=>setPreferencesOpen(false)} />
      <DeepStudyDesktopDock />

      {/* Surah Selection Sheet */}
      <SurahPickerSheet
        open={surahPickerOpen}
        onClose={() => setSurahPickerOpen(false)}
      />
    </div>
  );
}

type VerseBodyProps={
  ayah:AyahRecord;surah:SurahMetadata;locale:Locale;t:Dictionary;
  preferences:AyatiLocalSnapshot['preferences'];bookmarked:boolean;hasReflection:boolean;isCopied:boolean;
  openDeepStudy:(id:string,tab:'tafsir'|'reflect')=>void;toggleBookmark:(ayah:AyahRecord)=>void;
  scrollToAyahNumber:(n:number)=>void;handleCopyReference:(id:string)=>Promise<void>;
};
const VerseBody=React.memo(function VerseBody({ayah,surah,locale,t,preferences,bookmarked,hasReflection,isCopied,openDeepStudy,toggleBookmark,scrollToAyahNumber,handleCopyReference}:VerseBodyProps){
 return <>
                <div className="mx-auto flex w-full max-w-2xl flex-col items-center text-center">
                  {/* Quiet Unboxed Structural Reference (Zero-Pill Discipline) */}
                  <div className="mb-5 flex flex-wrap items-center justify-center gap-2 text-xs font-medium tracking-wide text-[#5B6D66] dark:text-[#96A49E]">
                    <span>{surah.localizedName[locale]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {t.reader.ayahLabel} {ayah.ayahNumber} {t.reader.ofLabel}{' '}
                      {surah.totalAyahCount}
                    </span>
                    {!preferences.focusMode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {t.reader.juzLabel} {ayah.juzNumber}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="ayati-reader-ornament mb-7" aria-hidden="true"><span/></div>
                  {/* Arabic Quranic Script Slot — Always dir="rtl" lang="ar", never truncated */}
                  <p
                    dir="rtl"
                    lang="ar"
                    translate="no"
                    className={cn(
                      'quran-script w-full text-center font-normal text-[#102C26] dark:text-[#F6F2E7]',
                      ARABIC_SCALE_CLASSES[preferences.arabicFontScale]
                    )}
                  >
                    {ayah.arabicText}
                  </p>

                   <VerseTranslationDisplay locale={locale} preferences={preferences} ayah={ayah} className="mt-7 max-w-xl font-serif text-base leading-[1.8] text-[#3B4C46] dark:text-[#C0CCC6] sm:text-lg" />
                   <div className="mt-3"><QuranSourceCreditDisplay locale={locale} /></div>

                   {/* Primary Calm Study Trigger — Tap to Understand (Scroll the Bible signature) */}
                   <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
                     <button
                       type="button"
                       onClick={() => openDeepStudy(ayah.id, 'tafsir')}
                       className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#286652] bg-[#102C26] px-5 py-2.5 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F4EB] whitespace-nowrap shrink-0 dark:border-[#D6B981] dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2CA99] dark:focus-visible:ring-[#D6B981] dark:focus-visible:ring-offset-[#161A18]"
                     >
                       <BookOpenText
                         className="h-4 w-4 text-[#D6B981] dark:text-[#102C26]"
                         aria-hidden="true"
                       />
                       {t.reader.tapToStudy}
                     </button>

                     {/* Mobile / Inline Quick Action Row for narrow viewports */}
                     <div className="flex items-center gap-1 sm:hidden">
                       <button
                         type="button"
                         onClick={() => toggleBookmark(ayah)}
                         aria-label={
                           bookmarked
                             ? `${t.reader.bookmarked} ${ayah.id}`
                             : `${t.reader.bookmark} ${ayah.id}`
                         }
                         className={cn(
                           'flex h-11 w-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]',
                           bookmarked
                             ? 'bg-[#286652]/12 text-[#286652] dark:bg-[#D6B981]/18 dark:text-[#D6B981]'
                             : 'text-[#5A6C65] hover:bg-[#EFECE1] dark:text-[#96A49E] dark:hover:bg-[#1E2421]'
                         )}
                       >
                         <Bookmark
                           className={cn('h-5 w-5', bookmarked && 'fill-current')}
                         />
                       </button>

                       <button
                         type="button"
                         onClick={() => openDeepStudy(ayah.id, 'reflect')}
                         aria-label={`${t.reader.reflect} ${ayah.id}`}
                         className={cn(
                           'flex h-11 w-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]',
                           hasReflection
                             ? 'bg-[#286652]/12 text-[#286652] dark:bg-[#D6B981]/18 dark:text-[#D6B981]'
                             : 'text-[#5A6C65] hover:bg-[#EFECE1] dark:text-[#96A49E] dark:hover:bg-[#1E2421]'
                         )}
                       >
                         <MessageSquareText className="h-5 w-5" />
                       </button>

                       <button
                         type="button"
                         onClick={() => void handleCopyReference(ayah.id)}
                         aria-label={`${t.reader.share} ${ayah.id}`}
                         className="flex h-11 w-11 items-center justify-center rounded-xl text-[#5A6C65] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#96A49E] dark:hover:bg-[#1E2421] dark:focus-visible:ring-[#D6B981]"
                       >
                         {isCopied ? (
                           <Check className="h-5 w-5 text-[#286652] dark:text-[#D6B981]" />
                         ) : (
                           <Share2 className="h-5 w-5" />
                         )}
                       </button>
                     </div>
                   </div>

                   {/* Subtle Next Ayah Advance Cue */}
                   {(ayah.ayahNumber < surah.totalAyahCount || surah.number < 114) && (
                     <button
                       type="button"
                       onClick={() => scrollToAyahNumber(ayah.ayahNumber + 1)}
                       className="mt-6 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[#6C7E77] transition-colors hover:bg-[#EFECE1]/60 hover:text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#8E9D96] dark:hover:bg-[#1E2421] dark:hover:text-[#F2EFE6] dark:focus-visible:ring-[#D6B981]"
                     >
                       <span>{t.reader.nextAyah}</span>
                       <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                     </button>
                   )}
                 </div>

                 {/* Minimalist Edge Action Rail (Tablet & Desktop — Scroll the Bible inspired) */}
                 <div className="absolute end-3 bottom-12 hidden flex-col items-center gap-2 sm:flex md:end-6">
                   <button
                     type="button"
                     onClick={() => toggleBookmark(ayah)}
                     aria-label={
                       bookmarked
                         ? `${t.reader.bookmarked} ${ayah.id}`
                         : `${t.reader.bookmark} ${ayah.id}`
                     }
                     title={bookmarked ? t.reader.bookmarked : t.reader.bookmark}
                     className={cn(
                       'flex h-11 w-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]',
                       bookmarked
                         ? 'bg-[#286652]/12 text-[#286652] dark:bg-[#D6B981]/18 dark:text-[#D6B981]'
                         : 'text-[#5A6C65] hover:bg-[#EFECE1] hover:text-[#102C26] dark:text-[#96A49E] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB]'
                     )}
                   >
                     <Bookmark
                       className={cn('h-5 w-5', bookmarked && 'fill-current')}
                     />
                   </button>

                   <button
                     type="button"
                     onClick={() => openDeepStudy(ayah.id, 'reflect')}
                     aria-label={`${t.reader.reflect} ${ayah.id}`}
                     title={t.reader.reflect}
                     className={cn(
                       'flex h-11 w-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]',
                       hasReflection
                         ? 'bg-[#286652]/12 text-[#286652] dark:bg-[#D6B981]/18 dark:text-[#D6B981]'
                         : 'text-[#5A6C65] hover:bg-[#EFECE1] hover:text-[#102C26] dark:text-[#96A49E] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB]'
                     )}
                   >
                     <MessageSquareText className="h-5 w-5" />
                   </button>

                   <button
                     type="button"
                     onClick={() => void handleCopyReference(ayah.id)}
                     aria-label={`${t.reader.share} ${ayah.id}`}
                     title={isCopied ? t.reader.copied : t.reader.share}
                     className="flex h-11 w-11 items-center justify-center rounded-xl text-[#5A6C65] transition-colors hover:bg-[#EFECE1] hover:text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#96A49E] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]"
                   >
                     {isCopied ? (
                       <Check className="h-5 w-5 text-[#286652] dark:text-[#D6B981]" />
                     ) : (
                       <Share2 className="h-5 w-5" />
                     )}
                   </button>
                 </div>
  </>;
});
