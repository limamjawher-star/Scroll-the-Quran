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
  MessageSquareText,
  PanelRight,
  Pause,
  Play,
  Settings2,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useAyati } from '@/components/providers/AyatiProvider';
import type { ArabicFontScale } from '@/lib/storage/types';
import { cn } from '@/lib/utils';
import { SurahPickerSheet } from './SurahPickerSheet';
import { DeepStudyDesktopDock } from './DeepStudyPanel';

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
    openDeepStudy,
    studyOpen,
    closeDeepStudy,
    isBookmarked,
    toggleBookmark,
    getReflectionForAyah,
    updatePreferences,
    setActiveSection,
    openOnboarding,
  } = useAyati();

  const surah = adapter.getSurah(activeSurahNumber) ?? adapter.listSurahs()[0];
  const ayahs = useMemo(
    () => adapter.getAyahsBySurah(surah.number),
    [adapter, surah.number]
  );

  const [surahPickerOpen, setSurahPickerOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [audioPlayingId, setAudioPlayingId] = useState<string | null>(null);
  const [audioProgress, setAudioProgress] = useState(0);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<number, HTMLElement>>(new Map());
  const programmaticScrollRef = useRef(false);

  const activeAyah =
    ayahs.find((a) => a.ayahNumber === activeAyahNumber) ?? ayahs[0];

  const scrollToAyahNumber = useCallback(
    (ayahNum: number, smooth = true) => {
      const targetEl = itemRefs.current.get(ayahNum);
      if (targetEl) {
        programmaticScrollRef.current = true;
        targetEl.scrollIntoView({
          behavior: smooth ? 'smooth' : 'auto',
          block: 'start',
        });
        window.setTimeout(() => {
          programmaticScrollRef.current = false;
        }, 420);
      }
      setCurrentAyahInView(surah.number, ayahNum);
    },
    [setCurrentAyahInView, surah.number]
  );

  // Align feed when surah or externally jumped ayah changes
  useEffect(() => {
    const targetEl = itemRefs.current.get(activeAyahNumber);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  }, [surah.number, activeAyahNumber]);

  // Track which ayah frame is centered during natural vertical scrolling
  useEffect(() => {
    const container = feedRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (programmaticScrollRef.current) return;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const num = Number(entry.target.getAttribute('data-ayah-number'));
            if (num && num !== activeAyahNumber) {
              setCurrentAyahInView(surah.number, num);
            }
          }
        }
      },
      { root: container, threshold: [0.55, 0.75] }
    );

    ayahs.forEach((ayah) => {
      const el = itemRefs.current.get(ayah.ayahNumber);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [ayahs, activeAyahNumber, setCurrentAyahInView, surah.number]);

  // Keyboard navigation (ArrowUp / ArrowDown) for desktop accessibility
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (surahPickerOpen) return;

      if (event.key === 'ArrowDown' && activeAyahNumber < ayahs.length) {
        event.preventDefault();
        scrollToAyahNumber(activeAyahNumber + 1);
      } else if (event.key === 'ArrowUp' && activeAyahNumber > 1) {
        event.preventDefault();
        scrollToAyahNumber(activeAyahNumber - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeAyahNumber, ayahs.length, scrollToAyahNumber, surahPickerOpen]);

  // Recitation scaffold timer (explicitly visual preview — verified Qari audio loads in Phase 2)
  useEffect(() => {
    if (!audioPlayingId) {
      return;
    }
    const interval = window.setInterval(() => {
      setAudioProgress((prev) => {
        if (prev >= 100) {
          setAudioPlayingId(null);
          return 0;
        }
        return prev + 5;
      });
    }, 300);
    return () => window.clearInterval(interval);
  }, [audioPlayingId]);

  const toggleAudioPreview = (ayahId: string) => {
    if (audioPlayingId === ayahId) {
      setAudioPlayingId(null);
      setAudioProgress(0);
    } else {
      setAudioProgress(0);
      setAudioPlayingId(ayahId);
    }
  };

  const handleCopyReference = async (ayahId: string) => {
    const label = `${surah.localizedName[locale]} (${ayahId}) — AYATI`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(label);
      }
    } catch {
      // Fallback gracefully if clipboard API is unavailable
    }
    setCopiedId(ayahId);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const showOnboardingBar =
    !snapshot.preferences.onboardingCompleted &&
    !snapshot.preferences.onboardingPromptDismissed &&
    !snapshot.preferences.focusMode;

  const isPlayingCurrent = audioPlayingId === activeAyah.id;

  return (
    <div className="relative flex h-dvh w-full overflow-hidden">
      {/* Main Vertical Reading Stage */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Compact Floating Reader Top Bar (kept strictly compact for <=15% mobile sticky cap) */}
        <header className="z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E5DFCE]/80 bg-[#F7F4EB]/92 px-4 backdrop-blur-md dark:border-[#242C28]/80 dark:bg-[#161A18]/92 sm:px-6">
          {/* Surah Selector Trigger */}
          <button
            type="button"
            onClick={() => setSurahPickerOpen(true)}
            aria-label={t.reader.surahSelector}
            className="inline-flex min-h-[44px] max-w-[230px] items-center gap-2 rounded-xl px-2.5 py-1.5 text-start transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:hover:bg-[#1E2421] sm:max-w-xs"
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
          <div className="flex items-center gap-1 shrink-0">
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
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#4D5E58] transition-colors hover:bg-[#EFECE1] hover:text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#9AA8A2] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB]"
            >
              {snapshot.preferences.showTranslation ? (
                <Eye className="h-[18px] w-[18px]" />
              ) : (
                <EyeOff className="h-[18px] w-[18px]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleAudioPreview(activeAyah.id)}
              aria-label={
                isPlayingCurrent ? t.reader.audioPause : t.reader.audioPlay
              }
              title={t.reader.audioPending}
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652]',
                isPlayingCurrent
                  ? 'bg-[#102C26] text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]'
                  : 'text-[#4D5E58] hover:bg-[#EFECE1] hover:text-[#102C26] dark:text-[#9AA8A2] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB]'
              )}
            >
              {isPlayingCurrent ? (
                <Pause className="h-[18px] w-[18px]" />
              ) : (
                <Play className="h-[18px] w-[18px]" />
              )}
            </button>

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
                'hidden h-11 items-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 xl:inline-flex',
                studyOpen
                  ? 'bg-[#102C26] text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]'
                  : 'text-[#4D5E58] hover:bg-[#EFECE1] hover:text-[#102C26] dark:text-[#9AA8A2] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB]'
              )}
            >
              <PanelRight className="h-4 w-4" aria-hidden="true" />
              {t.reader.deepStudy}
            </button>

            {showOnboardingBar && (
              <button
                type="button"
                onClick={openOnboarding}
                aria-label={t.reader.personalizeAction}
                title={t.reader.personalizePrompt}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#286652] transition-colors hover:bg-[#EFECE1] whitespace-nowrap shrink-0 dark:text-[#D6B981] dark:hover:bg-[#1E2421]"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t.reader.personalizeAction}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveSection('settings')}
              aria-label={t.nav.settings}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#4D5E58] transition-colors hover:bg-[#EFECE1] hover:text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#9AA8A2] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB] md:hidden"
            >
              <Settings2 className="h-[18px] w-[18px]" />
            </button>
          </div>
        </header>

        {/* Active Audio Scaffold Strip (only appears when user triggers Play Preview) */}
        {audioPlayingId && (
          <div className="z-20 flex items-center justify-between gap-4 border-b border-[#E5DFCE] bg-[#EFECE1]/95 px-4 py-2 text-xs text-[#283E37] dark:border-[#262E2A] dark:bg-[#1C221F]/95 dark:text-[#C5D1CB] sm:px-6">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate font-medium">
                {t.reader.reciterLabel} · {surah.localizedName[locale]}{' '}
                <span className="tabular-nums">{activeAyah.id}</span>
              </p>
              <div className="h-1 w-full overflow-hidden rounded-full bg-[#DDD6C3] dark:bg-[#2B3430]">
                <div
                  className="h-full bg-[#286652] transition-[width] duration-300 dark:bg-[#D6B981]"
                  style={{ width: `${audioProgress}%` }}
                />
              </div>
              <p className="truncate text-[11px] text-[#5F716A] dark:text-[#909E98]">
                {t.reader.audioPending}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAudioPlayingId(null)}
              aria-label={t.reader.audioPause}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-[#E2DCCB] dark:hover:bg-[#27302C]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Scroll-the-Bible Inspired Vertical Scrubber Rail (Start Edge) */}
        {!snapshot.preferences.focusMode && (
          <nav
            aria-label="Ayah progress rail"
            className="pointer-events-auto absolute start-2.5 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-center gap-1.5 sm:flex md:start-4"
          >
            <button
              type="button"
              onClick={() =>
                activeAyahNumber > 1 && scrollToAyahNumber(activeAyahNumber - 1)
              }
              disabled={activeAyahNumber <= 1}
              aria-label={t.reader.previousAyah}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#667871] transition-colors hover:bg-[#EFECE1] hover:text-[#102C26] disabled:opacity-25 dark:text-[#8E9D96] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB]"
            >
              <ChevronUp className="h-4 w-4" />
            </button>

            <div className="flex flex-col items-center gap-2 py-1">
              {ayahs.map((ayah) => {
                const isActive = ayah.ayahNumber === activeAyahNumber;
                return (
                  <button
                    key={ayah.id}
                    type="button"
                    onClick={() => scrollToAyahNumber(ayah.ayahNumber)}
                    aria-label={`${t.reader.ayahLabel} ${ayah.ayahNumber}`}
                    aria-current={isActive ? 'step' : undefined}
                    className="group flex h-6 w-8 items-center justify-center focus-visible:outline-none"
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
                activeAyahNumber < ayahs.length &&
                scrollToAyahNumber(activeAyahNumber + 1)
              }
              disabled={activeAyahNumber >= ayahs.length}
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
          className="ayati-scroll-hide relative flex-1 snap-y snap-mandatory overflow-y-auto pb-20 md:pb-0"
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
                className="relative flex min-h-[calc(100dvh-7.5rem)] snap-start flex-col items-center justify-center px-5 py-10 sm:px-14 md:min-h-[calc(100dvh-3.5rem)] md:px-20 lg:px-24"
              >
                <div className="mx-auto flex w-full max-w-2xl flex-col items-center text-center">
                  {/* Quiet Unboxed Structural Reference (Zero-Pill Discipline) */}
                  <div className="mb-7 flex flex-wrap items-center justify-center gap-2 text-xs font-medium tracking-wide text-[#5B6D66] dark:text-[#96A49E]">
                    <span>{surah.localizedName[locale]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {t.reader.ayahLabel} {ayah.ayahNumber} {t.reader.ofLabel}{' '}
                      {ayahs.length}
                    </span>
                    {!snapshot.preferences.focusMode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {t.reader.juzLabel} {ayah.juzNumber}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Arabic Quranic Script Slot — Always dir="rtl" lang="ar", never truncated */}
                  <p
                    dir="rtl"
                    lang="ar"
                    className={cn(
                      'quran-script w-full text-center font-normal text-[#102C26] dark:text-[#F6F2E7]',
                      ARABIC_SCALE_CLASSES[snapshot.preferences.arabicFontScale]
                    )}
                  >
                    {ayah.arabicText}
                  </p>

                  {/* Translation Slot */}
                  {snapshot.preferences.showTranslation && (
                    <p className="mt-7 max-w-xl font-serif text-base leading-[1.75] text-[#3B4C46] dark:text-[#BAC6C0] sm:text-lg">
                      {ayah.translation[locale]}
                    </p>
                  )}

                  {/* Transparent Content Authenticity Placeholder Notice */}
                  <p className="mt-5 max-w-lg text-[11px] leading-relaxed text-[#71827B] dark:text-[#84938D]">
                    {ayah.placeholderNotice[locale]}
                  </p>

                  {/* Primary Calm Study Trigger — Tap to Understand (Scroll the Bible signature) */}
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => openDeepStudy(ayah.id, 'tafsir')}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-5 py-2.5 text-sm font-semibold text-[#102C26] transition-colors hover:border-[#286652] hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] whitespace-nowrap shrink-0 dark:border-[#2C3631] dark:bg-[#1C221F] dark:text-[#F2EFE6] dark:hover:border-[#D6B981] dark:hover:bg-[#242C28]"
                    >
                      <BookOpenText
                        className="h-4 w-4 text-[#286652] dark:text-[#D6B981]"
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
                          'flex h-11 w-11 items-center justify-center rounded-xl transition-colors',
                          bookmarked
                            ? 'text-[#286652] dark:text-[#D6B981]'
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
                          'flex h-11 w-11 items-center justify-center rounded-xl transition-colors',
                          hasReflection
                            ? 'text-[#286652] dark:text-[#D6B981]'
                            : 'text-[#5A6C65] hover:bg-[#EFECE1] dark:text-[#96A49E] dark:hover:bg-[#1E2421]'
                        )}
                      >
                        <MessageSquareText className="h-5 w-5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleCopyReference(ayah.id)}
                        aria-label={`${t.reader.share} ${ayah.id}`}
                        className="flex h-11 w-11 items-center justify-center rounded-xl text-[#5A6C65] transition-colors hover:bg-[#EFECE1] dark:text-[#96A49E] dark:hover:bg-[#1E2421]"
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
                  {ayah.ayahNumber < ayahs.length && !snapshot.preferences.focusMode && (
                    <button
                      type="button"
                      onClick={() => scrollToAyahNumber(ayah.ayahNumber + 1)}
                      className="mt-10 inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#6C7E77] transition-colors hover:text-[#102C26] dark:text-[#879690] dark:hover:text-[#F2EFE6]"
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
                      'flex h-11 w-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652]',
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
                      'flex h-11 w-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652]',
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
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-[#5A6C65] transition-colors hover:bg-[#EFECE1] hover:text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#96A49E] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB]"
                  >
                    {isCopied ? (
                      <Check className="h-5 w-5 text-[#286652] dark:text-[#D6B981]" />
                    ) : (
                      <Share2 className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Desktop Docked Deep Study Split-Pane */}
      <DeepStudyDesktopDock />

      {/* Surah Selection Sheet */}
      <SurahPickerSheet
        open={surahPickerOpen}
        onClose={() => setSurahPickerOpen(false)}
      />
    </div>
  );
}
