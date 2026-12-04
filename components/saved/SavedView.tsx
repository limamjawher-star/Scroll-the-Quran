'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookOpenText,
  Trash2,
} from 'lucide-react';
import { useAyati } from '@/components/providers/AyatiProvider';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { filterBookmarksByCollection } from '@/lib/domain/journey';
import type { BookmarkCollection } from '@/lib/storage/types';
import { cn } from '@/lib/utils';
import { QuranSourceCredit, VerseTranslation } from '@/components/reader/VerseTranslation';

type SavedTab = 'bookmarks' | 'reflections';

const COLLECTIONS: readonly (BookmarkCollection | 'all')[] = [
  'all',
  'favorites',
  'study',
  'memorize',
] as const;

export function SavedView() {
  const {
    adapter,
    snapshot,
    locale,
    t,
    jumpToAyah,
    openDeepStudy,
    toggleBookmark,
    updateBookmarkCollection,
    deleteReflection,
    setActiveSection,
  } = useAyati();

  const [tab, setTab] = useState<SavedTab>('bookmarks');
  const [collection, setCollection] = useState<BookmarkCollection | 'all'>(
    'all'
  );

  const visibleBookmarks = useMemo(
    () => filterBookmarksByCollection(snapshot.bookmarks, collection),
    [snapshot.bookmarks, collection]
  );

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-5 py-8 pb-28 sm:px-8 md:py-10 md:pb-12">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-[#102C26] dark:text-[#F7F4EB] sm:text-3xl">
            {t.saved.title}
          </h1>
          <p className="text-sm text-[#54665F] dark:text-[#9AA8A2]">
            {t.saved.subtitle}
          </p>
        </div>

        <SegmentedControl<SavedTab>
          value={tab}
          onChange={setTab}
          ariaLabel={t.saved.title}
          options={[
            {
              value: 'bookmarks',
              label: `${t.saved.tabBookmarks} (${snapshot.bookmarks.length})`,
            },
            {
              value: 'reflections',
              label: `${t.saved.tabReflections} (${snapshot.reflections.length})`,
            },
          ]}
        />
      </header>

      {/* Tab 1: Saved Ayahs */}
      {tab === 'bookmarks' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {COLLECTIONS.map((col) => {
              const active = collection === col;
              return (
                <button
                  key={col}
                  type="button"
                  onClick={() => setCollection(col)}
                  aria-pressed={active}
                  className={cn(
                    'min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
                    active
                      ? 'bg-[#102C26] text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]'
                      : 'border border-[#E2DCCB] bg-[#FBF9F4] text-[#4A5C56] hover:border-[#286652] dark:border-[#2B3430] dark:bg-[#1B211E] dark:text-[#A4B2AC]'
                  )}
                >
                  {t.saved.collections[col]}
                </button>
              );
            })}
          </div>

          {visibleBookmarks.length === 0 ? (
            <div className="rounded-3xl border border-[#E2DCCB] bg-[#FBF9F4] px-6 py-14 text-center dark:border-[#28312D] dark:bg-[#1B211E]">
              <Bookmark
                className="mx-auto h-7 w-7 text-[#8A9993]"
                aria-hidden="true"
              />
              <h2 className="mt-4 text-base font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                {t.saved.emptyBookmarksTitle}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#54665F] dark:text-[#9AA8A2]">
                {t.saved.emptyBookmarksBody}
              </p>
              <button
                type="button"
                onClick={() => setActiveSection('read')}
                className="mt-6 inline-flex min-h-[44px] items-center rounded-xl bg-[#102C26] px-5 py-2.5 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] dark:bg-[#D6B981] dark:text-[#102C26]"
              >
                {t.saved.startReadingCta}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleBookmarks.map((item) => {
                const ayah = adapter.getAyahById(item.ayahId);
                if (!ayah) return null;
                const surah = adapter.getSurah(ayah.surahNumber);

                return (
                  <article
                    key={item.ayahId}
                    className="rounded-2xl border border-[#E2DCCB] bg-[#FBF9F4] p-6 dark:border-[#28312D] dark:bg-[#1B211E]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
                        {surah?.localizedName[locale]} ·{' '}
                        <span className="tabular-nums">{ayah.id}</span>
                      </p>

                      <div className="flex items-center gap-2">
                        <label className="sr-only" htmlFor={`col-${ayah.id}`}>
                          {t.saved.collectionLabel}
                        </label>
                        <select
                          id={`col-${ayah.id}`}
                          value={item.collection}
                          onChange={(e) =>
                            updateBookmarkCollection(
                              ayah.id,
                              e.target.value as BookmarkCollection
                            )
                          }
                          className="min-h-[36px] rounded-lg border border-[#DDD6C3] bg-[#F7F4EB] px-2.5 py-1 text-xs font-medium text-[#102C26] dark:border-[#2B3430] dark:bg-[#161A18] dark:text-[#F2EFE6]"
                        >
                          <option value="favorites">
                            {t.saved.collections.favorites}
                          </option>
                          <option value="study">
                            {t.saved.collections.study}
                          </option>
                          <option value="memorize">
                            {t.saved.collections.memorize}
                          </option>
                        </select>

                        <button
                          type="button"
                          onClick={() => toggleBookmark(ayah)}
                          aria-label={`${t.saved.removeBookmark} ${ayah.id}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#6B7B75] hover:bg-[#EFECE1] hover:text-[#8B3A3A] dark:text-[#96A49E] dark:hover:bg-[#242C28]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <p
                      dir="rtl"
                      lang="ar"
                      translate="no"
                      className="quran-script mt-4 text-right text-xl leading-[2.1] text-[#102C26] dark:text-[#F5F1E6]"
                    >
                      {ayah.arabicText}
                    </p>

                    <VerseTranslation ayah={ayah} className="mt-3 font-serif text-sm leading-relaxed text-[#41534D] dark:text-[#B4C0BA]" />
                    <div className="mt-2"><QuranSourceCredit /></div>

                    <div className="mt-5 flex items-center gap-4 border-t border-[#EAE4D4] pt-4 dark:border-[#262E2A]">
                      <button
                        type="button"
                        onClick={() => jumpToAyah(ayah.id, false)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#102C26] hover:text-[#286652] dark:text-[#F7F4EB] dark:hover:text-[#D6B981]"
                      >
                        <span>{t.saved.openInReader}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => openDeepStudy(ayah.id, 'tafsir')}
                        className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#286652] hover:underline dark:text-[#D6B981]"
                      >
                        <BookOpenText className="h-3.5 w-3.5" />
                        <span>{t.reader.deepStudy}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Private Reflections */}
      {tab === 'reflections' && (
        <div className="space-y-4">
          {snapshot.reflections.length === 0 ? (
            <div className="rounded-3xl border border-[#E2DCCB] bg-[#FBF9F4] px-6 py-14 text-center dark:border-[#28312D] dark:bg-[#1B211E]">
              <BookOpenText
                className="mx-auto h-7 w-7 text-[#8A9993]"
                aria-hidden="true"
              />
              <h2 className="mt-4 text-base font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                {t.saved.emptyReflectionsTitle}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#54665F] dark:text-[#9AA8A2]">
                {t.saved.emptyReflectionsBody}
              </p>
              <button
                type="button"
                onClick={() => setActiveSection('read')}
                className="mt-6 inline-flex min-h-[44px] items-center rounded-xl bg-[#102C26] px-5 py-2.5 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] dark:bg-[#D6B981] dark:text-[#102C26]"
              >
                {t.saved.startReadingCta}
              </button>
            </div>
          ) : (
            snapshot.reflections.map((reflection) => {
              const surah = adapter.getSurah(reflection.surahNumber);
              return (
                <article
                  key={reflection.id}
                  className="rounded-2xl border border-[#E2DCCB] bg-[#FBF9F4] p-6 dark:border-[#28312D] dark:bg-[#1B211E]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
                      {surah?.localizedName[locale]} ·{' '}
                      <span className="tabular-nums">{reflection.ayahId}</span>
                      <span aria-hidden="true"> · </span>
                      <time dateTime={reflection.updatedAt}>
                        {new Date(reflection.updatedAt).toLocaleDateString()}
                      </time>
                    </p>

                    <button
                      type="button"
                      onClick={() => deleteReflection(reflection.ayahId)}
                      aria-label={`${t.saved.deleteReflection} ${reflection.ayahId}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#6B7B75] hover:bg-[#EFECE1] hover:text-[#8B3A3A] dark:text-[#96A49E] dark:hover:bg-[#242C28]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#1B302A] dark:text-[#E5E3DB]">
                    {reflection.body}
                  </p>

                  <div className="mt-4 flex items-center gap-4 border-t border-[#EAE4D4] pt-3 dark:border-[#262E2A]">
                    <button
                      type="button"
                      onClick={() => openDeepStudy(reflection.ayahId, 'reflect')}
                      className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#286652] hover:underline dark:text-[#D6B981]"
                    >
                      {t.saved.editReflection}
                    </button>

                    <button
                      type="button"
                      onClick={() => jumpToAyah(reflection.ayahId, false)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#102C26] hover:text-[#286652] dark:text-[#F7F4EB] dark:hover:text-[#D6B981]"
                    >
                      <span>{t.saved.openInReader}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
