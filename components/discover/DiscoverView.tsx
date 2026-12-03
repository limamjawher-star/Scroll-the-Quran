'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookOpenText,
  Search,
  X,
} from 'lucide-react';
import { useAyati } from '@/components/providers/AyatiProvider';
import type { DiscoveryThemeId } from '@/lib/quran/types';
import { cn } from '@/lib/utils';

const THEME_IDS: readonly DiscoveryThemeId[] = [
  'mercy',
  'guidance',
  'patience',
  'gratitude',
  'reflection',
  'peace',
] as const;

export function DiscoverView() {
  const {
    adapter,
    locale,
    t,
    jumpToAyah,
    openDeepStudy,
    isBookmarked,
    toggleBookmark,
  } = useAyati();

  const [query, setQuery] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<DiscoveryThemeId | 'all'>(
    'all'
  );

  const results = useMemo(
    () => adapter.searchAyahs(query, selectedTheme),
    [adapter, query, selectedTheme]
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 pb-28 sm:px-8 md:py-10 md:pb-12">
      {/* Section Header */}
      <header className="max-w-2xl space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-balance text-[#102C26] dark:text-[#F7F4EB] sm:text-3xl">
          {t.discover.title}
        </h1>
        <p className="text-sm leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
          {t.discover.subtitle}
        </p>
      </header>

      {/* Search & Interactive Theme Filters */}
      <div className="mt-7 space-y-4">
        <div className="relative max-w-xl">
          <Search
            className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7B75] dark:text-[#8E9D96]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.discover.searchPlaceholder}
            aria-label={t.discover.title}
            className="min-h-[48px] w-full rounded-2xl border border-[#DDD6C3] bg-[#FBF9F4] py-3 ps-11 pe-11 text-sm text-[#102C26] placeholder:text-[#768680] focus:border-[#286652] focus:outline-none focus:ring-2 focus:ring-[#286652]/20 dark:border-[#2B3430] dark:bg-[#1B211E] dark:text-[#F2EFE6] dark:placeholder:text-[#7F8E88] dark:focus:border-[#D6B981]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t.discover.searchClear}
              className="absolute end-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#6B7B75] hover:bg-[#EFECE1] dark:text-[#96A49E] dark:hover:bg-[#252E2A]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Functional Filter Controls */}
        <div
          role="group"
          aria-label={t.discover.allThemes}
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setSelectedTheme('all')}
            aria-pressed={selectedTheme === 'all'}
            className={cn(
              'min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
              selectedTheme === 'all'
                ? 'bg-[#102C26] text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]'
                : 'border border-[#E2DCCB] bg-[#FBF9F4] text-[#4A5C56] hover:border-[#286652] hover:text-[#102C26] dark:border-[#2B3430] dark:bg-[#1B211E] dark:text-[#A4B2AC] dark:hover:border-[#D6B981]'
            )}
          >
            {t.discover.allThemes}
          </button>

          {THEME_IDS.map((themeId) => {
            const active = selectedTheme === themeId;
            return (
              <button
                key={themeId}
                type="button"
                onClick={() => setSelectedTheme(themeId)}
                aria-pressed={active}
                className={cn(
                  'min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
                  active
                    ? 'bg-[#102C26] text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]'
                    : 'border border-[#E2DCCB] bg-[#FBF9F4] text-[#4A5C56] hover:border-[#286652] hover:text-[#102C26] dark:border-[#2B3430] dark:bg-[#1B211E] dark:text-[#A4B2AC] dark:hover:border-[#D6B981]'
                )}
              >
                {t.discover.themes[themeId]}
              </button>
            );
          })}
        </div>

        <p className="text-xs font-medium text-[#64766F] dark:text-[#8E9D96]">
          <span className="tabular-nums">{results.length}</span>{' '}
          {t.discover.resultsCount}
        </p>
      </div>

      {/* Results Editorial Feed */}
      {results.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-[#E2DCCB] bg-[#FBF9F4] px-6 py-12 text-center dark:border-[#2B3430] dark:bg-[#1B211E]">
          <h2 className="text-base font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {t.discover.noResultsTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#54665F] dark:text-[#9AA8A2]">
            {t.discover.noResultsBody}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {results.slice(0, 18).map((ayah) => {
            const surah = adapter.getSurah(ayah.surahNumber);
            const saved = isBookmarked(ayah.id);

            return (
              <article
                key={ayah.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2DCCB] bg-[#FBF9F4] p-6 transition-colors hover:border-[#C7BFA8] dark:border-[#28312D] dark:bg-[#1B211E] dark:hover:border-[#3A4741]"
              >
                <div>
                  {/* Quiet Unboxed Metadata */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
                      <span>{surah?.localizedName[locale]}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{ayah.id}</span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {ayah.themes
                          .slice(0, 2)
                          .map((th) => t.discover.themes[th])
                          .join(' / ')}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleBookmark(ayah)}
                      aria-label={
                        saved
                          ? `${t.reader.bookmarked} ${ayah.id}`
                          : `${t.reader.bookmark} ${ayah.id}`
                      }
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors',
                        saved
                          ? 'text-[#286652] dark:text-[#D6B981]'
                          : 'text-[#64766F] hover:bg-[#EFECE1] dark:text-[#909E98] dark:hover:bg-[#242C28]'
                      )}
                    >
                      <Bookmark
                        className={cn('h-4 w-4', saved && 'fill-current')}
                      />
                    </button>
                  </div>

                  {/* Arabic Script Preview */}
                  <p
                    dir="rtl"
                    lang="ar"
                    className="quran-script mt-4 text-right text-xl leading-[2.05] text-[#102C26] dark:text-[#F5F1E6]"
                  >
                    {ayah.arabicText}
                  </p>

                  {/* Translation Preview */}
                  <p className="mt-3 font-serif text-sm leading-relaxed text-[#41534D] dark:text-[#B4C0BA]">
                    {ayah.translation[locale]}
                  </p>
                </div>

                {/* Action Footer */}
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#ECE7D8] pt-4 dark:border-[#262E2A]">
                  <button
                    type="button"
                    onClick={() => jumpToAyah(ayah.id, false)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#102C26] transition-colors hover:text-[#286652] whitespace-nowrap shrink-0 dark:text-[#F7F4EB] dark:hover:text-[#D6B981]"
                  >
                    <span>{t.discover.readInFlow}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => openDeepStudy(ayah.id, 'tafsir')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#286652] transition-colors hover:bg-[#EFECE1] whitespace-nowrap shrink-0 dark:text-[#D6B981] dark:hover:bg-[#242C28]"
                  >
                    <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.discover.openStudy}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
