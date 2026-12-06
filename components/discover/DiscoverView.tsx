'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookOpenText,
  Check,
  Search,
  X,
} from 'lucide-react';
import { useReaderAyati } from '@/components/providers/AyatiProvider';
import { QuranSourceCredit, VerseTranslation } from '@/components/reader/VerseTranslation';
import {referenceDiscovery} from '@/lib/domain/reference-discovery';
import {useVerifiedVerses} from '@/hooks/use-verified-verses';
import {useCompleteSearch} from '@/hooks/use-complete-search';
import {VerifiedContentStatus} from '@/components/ui/VerifiedContentStatus';
import { cn } from '@/lib/utils';
import { SourceStudyAssistant } from './SourceStudyAssistant';
import {
  discoverAyahs,
  referenceSuggestions,
  TOPICS,
  type TopicId,
  type SearchLanguage,
} from '@/lib/domain/discovery';

export function DiscoverView() {
  const {
    adapter,
    snapshot,
    locale,
    t,
    jumpToAyah,
    openDeepStudy,
    isBookmarked,
    toggleBookmark,
  } = useReaderAyati();

  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [topic, setTopic] = useState<TopicId | undefined>();
  const [language, setLanguage] = useState<SearchLanguage>('all');
  const deferredQuery = useDeferredValue(query);
  const referenceIds=useMemo(()=>referenceDiscovery(adapter,deferredQuery,topic,language),[adapter,deferredQuery,topic,language]);
  const search=useCompleteSearch(referenceIds===undefined);
  const results=useMemo(()=>referenceIds===undefined&&search.adapter?discoverAyahs(search.adapter,deferredQuery,language,topic):undefined,[referenceIds,search.adapter,deferredQuery,language,topic]);
  const total=referenceIds?.length??results?.length;
  const pageCount=Math.max(1,Math.ceil((total??0)/18));
  const currentPage=Math.min(page,pageCount-1);
  const pageIds=referenceIds?.slice(currentPage*18,(currentPage+1)*18)??[];
  const verified=useVerifiedVerses(pageIds);
  const pageRecords=referenceIds!==undefined?(verified.records?pageIds.map(id=>verified.records!.get(id)!):undefined):results?.slice(currentPage*18,(currentPage+1)*18);
  const ready=total!==undefined&&pageRecords!==undefined;
  const searchLabel =
    locale === 'ar'
      ? 'ابحث بنص أو سورة أو 2:255'
      : locale === 'fr'
        ? 'Rechercher un verset, sourate ou 2:255'
        : 'Search verses, surahs, or 2:255';
  const nextLabel =
    locale === 'ar' ? 'التالي' : locale === 'fr' ? 'Suivant' : 'Next';
  const previousLabel =
    locale === 'ar' ? 'السابق' : locale === 'fr' ? 'Précédent' : 'Previous';
  const suggestions = useMemo(
    () => referenceSuggestions(adapter, snapshot),
    [adapter, snapshot]
  );
  const labels = {
    en: {
      resume: 'Continue reading',
      saved: 'Revisit saved ayah',
      topic: 'Explore by words',
      all: 'All',
      language: 'Search language',
      note: 'Literal text matches in the Quran and published translations, not a scholarly thematic classification.',
      clear: 'Clear filters',
    },
    fr: {
      resume: 'Reprendre la lecture',
      saved: 'Revoir un verset enregistré',
      topic: 'Explorer par mots',
      all: 'Tous',
      language: 'Langue de recherche',
      note: 'Correspondances textuelles du Coran et des traductions publiées, pas une classification thématique savante.',
      clear: 'Effacer les filtres',
    },
    ar: {
      resume: 'تابع القراءة',
      saved: 'راجع آية محفوظة',
      topic: 'استكشف بالكلمات',
      all: 'الكل',
      language: 'لغة البحث',
      note: 'مطابقات نصية في القرآن والترجمات المنشورة، وليست تصنيفاً موضوعياً تفسيرياً.',
      clear: 'مسح الفلاتر',
    },
  }[locale];

  const hasFilters = Boolean(topic || language !== 'all' || query);

  const clearAllFilters = () => {
    setTopic(undefined);
    setLanguage('all');
    setQuery('');
    setPage(0);
  };

  return (
    <div className="ayati-editorial-page mx-auto w-full max-w-5xl px-5 py-7 pb-28 sm:px-8 md:py-10 md:pb-12">
      {/* Section Header */}
      <header className="max-w-2xl space-y-2">
        <h1 className="ayati-editorial-heading text-[#102C26] dark:text-[#F7F4EB]">
          {t.discover.title}
        </h1>
        <p className="text-sm leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
          {t.discover.subtitle}
        </p>
      </header>

      {/* Primary Search & Controls */}
      <div className="mt-6 space-y-5">
        <div className="relative max-w-2xl">
          <Search
            className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7B75] dark:text-[#8E9D96]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder={searchLabel}
            aria-label={t.discover.title}
            className="ayati-input min-h-[52px] w-full rounded-2xl border py-3 ps-11 pe-12 text-sm shadow-xs [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setPage(0);
              }}
              aria-label={t.discover.searchClear}
              className="absolute end-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-[#6B7B75] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#96A49E] dark:hover:bg-[#252E2A] dark:focus-visible:ring-[#D6B981]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2.5 text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
            <span>{labels.language}</span>
            <select
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value as SearchLanguage);
                setPage(0);
              }}
              className="ayati-select min-h-11 rounded-xl border px-3 text-xs font-medium"
            >
              <option value="all">{labels.all}</option>
              <option value="ar">العربية</option>
              <option value="en">English</option>
              <option value="fr">Français</option>
            </select>
          </label>
          {hasFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="min-h-11 rounded-xl px-3 text-xs font-semibold text-[#286652] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#D6B981] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
            >
              {labels.clear}
            </button>
          )}
        </div>

        {/* Structured Topic Selector Tiles (non-pill) */}
        <section aria-label={labels.topic} className="space-y-2.5">
          <h2 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {labels.topic}
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {TOPICS.map((item) => {
              const selected = topic === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setTopic((v) => (v === item.id ? undefined : item.id));
                    setPage(0);
                  }}
                  className={cn(
                    'flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-start text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]',
                    selected
                      ? 'border-[#102C26] bg-[#102C26] text-[#F7F4EB] dark:border-[#D6B981] dark:bg-[#D6B981] dark:text-[#102C26]'
                      : 'border-[#DDD6C3] bg-[#FBF9F4] text-[#2F423C] hover:border-[#286652] dark:border-[#2B3430] dark:bg-[#1B211E] dark:text-[#D7DED9] dark:hover:border-[#D6B981]'
                  )}
                >
                  <span className="truncate">{item.labels[locale]}</span>
                  {selected && (
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
            {labels.note}
          </p>
        </section>
      </div>

      {/* Continue Reading & Revisit Saved Cards */}
      {!query && !topic && (
        <section className="mt-6 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => jumpToAyah(suggestions.current.id, false)}
            className="flex min-h-[104px] flex-col justify-between rounded-2xl border border-[#102C26] bg-[#102C26] p-5 text-start text-[#F7F4EB] transition-colors hover:bg-[#183C34] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#286652]/60 dark:focus-visible:ring-[#D6B981]"
          >
            <div>
              <span className="text-xs font-medium text-[#D6B981]">
                {labels.resume}
              </span>
              <span className="mt-1.5 block text-lg font-semibold">
                {adapter.getSurah(suggestions.current.surahNumber)?.localizedName[locale]}{' '}
                · <span className="tabular-nums">{suggestions.current.id}</span>
              </span>
            </div>
            <ArrowUpRight className="mt-3 h-4 w-4 text-[#D6B981]" aria-hidden="true" />
          </button>

          {suggestions.bookmark && (
            <button
              type="button"
              onClick={() => jumpToAyah(suggestions.bookmark!.id, false)}
              className="ayati-surface flex min-h-[104px] flex-col justify-between rounded-2xl p-5 text-start transition-colors hover:border-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:hover:border-[#D6B981] dark:focus-visible:ring-[#D6B981]"
            >
              <div>
                <span className="text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
                  {labels.saved}
                </span>
                <span className="mt-1.5 block text-lg font-semibold tabular-nums text-[#102C26] dark:text-[#F7F4EB]">
                  {suggestions.bookmark.id}
                </span>
              </div>
              <Bookmark
                className="mt-3 h-4 w-4 text-[#286652] dark:text-[#D6B981]"
                aria-hidden="true"
              />
            </button>
          )}
        </section>
      )}

      {/* Verifiable Source Study Drawer */}
      <SourceStudyAssistant />

      {/* Result Count & Feed */}
      <div className="mt-7">
        <p className="text-xs font-medium text-[#5A6C65] dark:text-[#96A49E]">
          <span aria-live="polite" className="tabular-nums font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {total??'—'}
          </span>{' '}
          {t.discover.resultsCount}
        </p>

        {!ready?<div className="mt-4"><VerifiedContentStatus error={referenceIds===undefined?search.error:verified.error} retry={referenceIds===undefined?search.retry:verified.retry}/></div>:total === 0 ? (
          <div className="mt-4 ayati-surface rounded-3xl px-6 py-12 text-center">
            <Search
              className="mx-auto h-6 w-6 text-[#8A9993]"
              aria-hidden="true"
            />
            <h2 className="mt-3 text-base font-semibold text-[#102C26] dark:text-[#F7F4EB]">
              {t.discover.noResultsTitle}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#54665F] dark:text-[#9AA8A2]">
              {t.discover.noResultsBody}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#102C26] px-5 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2C999] dark:focus-visible:ring-[#D6B981]"
              >
                {labels.clear}
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {pageRecords?.map((ayah) => {
              const surah = adapter.getSurah(ayah.surahNumber);
              const saved = isBookmarked(ayah.id);

              return (
                <article
                  key={ayah.id}
                  className="ayati-surface flex flex-col justify-between rounded-2xl p-6 transition-colors hover:border-[#C7BFA8] dark:hover:border-[#3A4741]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
                        <span>{surah?.localizedName[locale]}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{ayah.id}</span>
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
                          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]',
                          saved
                            ? 'text-[#286652] dark:text-[#D6B981]'
                            : 'text-[#64766F] hover:bg-[#EFECE1] dark:text-[#909E98] dark:hover:bg-[#242C28]'
                        )}
                      >
                        <Bookmark
                          className={cn('h-4 w-4', saved && 'fill-current')}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <p
                      dir="rtl"
                      lang="ar"
                      translate="no"
                      className="quran-script mt-4 text-right text-xl leading-[2.05] text-[#102C26] dark:text-[#F5F1E6]"
                    >
                      {ayah.arabicText}
                    </p>

                    <VerseTranslation
                      ayah={ayah}
                      className="mt-3 font-serif text-sm leading-relaxed text-[#41534D] dark:text-[#B4C0BA]"
                    />
                    <div className="mt-2">
                      <QuranSourceCredit />
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#ECE7D8] pt-4 dark:border-[#262E2A]">
                    <button
                      type="button"
                      onClick={() => jumpToAyah(ayah.id, false)}
                      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-1 text-xs font-semibold text-[#102C26] transition-colors hover:text-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#F7F4EB] dark:hover:text-[#D6B981] dark:focus-visible:ring-[#D6B981]"
                    >
                      <span>{t.discover.readInFlow}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => openDeepStudy(ayah.id, 'tafsir')}
                      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold text-[#286652] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#D6B981] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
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

        {ready&&pageCount > 1 && (
          <nav
            aria-label={t.discover.title}
            className="mt-6 flex items-center justify-between gap-3 text-sm"
          >
            <button
              type="button"
              disabled={currentPage === 0}
              className="min-h-11 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-4 font-medium text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#303A34] dark:bg-[#1B211E] dark:text-[#F2EFE6] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
              onClick={() => {
                setPage(currentPage - 1);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
            >
              {previousLabel}
            </button>
            <span
              aria-live="polite"
              className="tabular-nums text-[#54665F] dark:text-[#9AA8A2]"
            >
              {currentPage + 1} / {pageCount}
            </span>
            <button
              type="button"
              disabled={currentPage === pageCount - 1}
              className="min-h-11 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-4 font-medium text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#303A34] dark:bg-[#1B211E] dark:text-[#F2EFE6] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
              onClick={() => {
                setPage(currentPage + 1);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
            >
              {nextLabel}
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
