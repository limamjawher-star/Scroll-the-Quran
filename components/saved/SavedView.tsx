'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookOpenText,
  Search,
  Trash2,
} from 'lucide-react';
import { useReaderAyati } from '@/components/providers/AyatiProvider';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { filterBookmarksByCollection } from '@/lib/domain/journey';
import type { BookmarkCollection } from '@/lib/storage/types';
import {useVerifiedVerses} from '@/hooks/use-verified-verses';
import {VerifiedContentStatus} from '@/components/ui/VerifiedContentStatus';
import { cn } from '@/lib/utils';
import { emptyLibrary } from '@/lib/domain/library';
import { Memorization } from './Memorization';
import {
  QuranSourceCredit,
  VerseTranslation,
} from '@/components/reader/VerseTranslation';

type SavedTab = 'bookmarks' | 'reflections' | 'practice';

const COLLECTIONS: readonly (BookmarkCollection | 'all')[] = [
  'all',
  'favorites',
  'study',
  'memorize',
] as const;

export function SavedView() {
  const {
    adapter,
    hydrated,
    libraryAction,
    snapshot,
    locale,
    t,
    jumpToAyah,
    openDeepStudy,
    toggleBookmark,
    updateBookmarkCollection,
    deleteReflection,
    setActiveSection,
  } = useReaderAyati();

  const [tab, setTab] = useState<SavedTab>('bookmarks');
  const [collection, setCollection] = useState<BookmarkCollection | 'all'>(
    'all'
  );

  const library = snapshot.library ?? emptyLibrary();
  const [customId, setCustomId] = useState('');
  const [collectionName, setCollectionName] = useState('');
  const [noteQuery, setNoteQuery] = useState('');
  const [noteOrder, setNoteOrder] = useState<'recent' | 'oldest'>('recent');
  const [confirmDelete, setConfirmDelete] = useState('');
  const [nameError, setNameError] = useState(false);
  const custom = library.collections.find((c) => c.id === customId);

  const labels = {
    en: {
      practice: 'Practice',
      collections: 'Custom collections',
      name: 'Collection name',
      create: 'Create collection',
      rename: 'Rename collection',
      remove: 'Delete collection',
      all: 'All collections',
      member: 'Add or remove from collection',
      review: 'Add to review',
      queued: 'In review queue',
      search: 'Search private reflections',
      recent: 'Recently updated',
      oldest: 'Oldest first',
      empty: 'No matching reflections',
      confirm: 'Confirm deletion',
      cancel: 'Cancel',
      error: 'Choose a unique collection name (up to 50 collections).',
      deleteNote: 'Delete this reflection?',
    },
    fr: {
      practice: 'Révision',
      collections: 'Collections personnelles',
      name: 'Nom de la collection',
      create: 'Créer une collection',
      rename: 'Renommer la collection',
      remove: 'Supprimer la collection',
      all: 'Toutes les collections',
      member: 'Ajouter ou retirer de la collection',
      review: 'Ajouter à la révision',
      queued: 'Dans la file de révision',
      search: 'Rechercher les réflexions privées',
      recent: 'Modifiées récemment',
      oldest: 'Les plus anciennes',
      empty: 'Aucune réflexion correspondante',
      confirm: 'Confirmer la suppression',
      cancel: 'Annuler',
      error: 'Choisissez un nom unique (50 collections maximum).',
      deleteNote: 'Supprimer cette réflexion ?',
    },
    ar: {
      practice: 'مراجعة',
      collections: 'مجموعات خاصة',
      name: 'اسم المجموعة',
      create: 'إنشاء مجموعة',
      rename: 'إعادة تسمية المجموعة',
      remove: 'حذف المجموعة',
      all: 'كل المجموعات',
      member: 'إضافة أو إزالة من المجموعة',
      review: 'أضف للمراجعة',
      queued: 'في قائمة المراجعة',
      search: 'ابحث في التأملات الخاصة',
      recent: 'الأحدث تعديلاً',
      oldest: 'الأقدم أولاً',
      empty: 'لا توجد تأملات مطابقة',
      confirm: 'تأكيد الحذف',
      cancel: 'إلغاء',
      error: 'اختر اسماً فريداً (٥٠ مجموعة كحد أقصى).',
      deleteNote: 'حذف هذا التأمل؟',
    },
  }[locale];

  const visibleBookmarks = useMemo(
    () =>
      filterBookmarksByCollection(snapshot.bookmarks, collection).filter(
        (b) => !custom || custom.ayahIds.includes(b.ayahId)
      ),
    [snapshot.bookmarks, collection, custom]
  );

  const [bookmarkPage,setBookmarkPage]=useState(0);
  const bookmarkPages=Math.max(1,Math.ceil(visibleBookmarks.length/18));
  const currentBookmarkPage=Math.min(bookmarkPage,bookmarkPages-1);
  const pageBookmarks=visibleBookmarks.slice(currentBookmarkPage*18,(currentBookmarkPage+1)*18);
  const verified=useVerifiedVerses(tab==='bookmarks'?pageBookmarks.map(b=>b.ayahId):[]);
  const pagination=locale==='ar'?{previous:'السابق',next:'التالي'}:locale==='fr'?{previous:'Précédent',next:'Suivant'}:{previous:'Previous',next:'Next'};

  const visibleNotes = useMemo(
    () =>
      snapshot.reflections
        .filter(
          (r) =>
            !noteQuery.trim() ||
            [
              r.ayahId,
              r.body,
              adapter.getSurah(r.surahNumber)?.localizedName[locale] ?? '',
            ].some((v) =>
              v
                .toLocaleLowerCase()
                .includes(noteQuery.trim().toLocaleLowerCase())
            )
        )
        .slice()
        .sort((a, b) =>
          noteOrder === 'recent'
            ? b.updatedAt.localeCompare(a.updatedAt)
            : a.updatedAt.localeCompare(b.updatedAt)
        ),
    [snapshot.reflections, noteQuery, noteOrder, adapter, locale]
  );

  function saveCollection(rename: boolean) {
    const name = collectionName.trim();
    if (
      !name ||
      library.collections.some(
        (c) =>
          c.name.toLocaleLowerCase() === name.toLocaleLowerCase() &&
          (!rename || c.id !== customId)
      ) ||
      (!rename && library.collections.length >= 50)
    ) {
      setNameError(true);
      return;
    }
    const id = rename ? customId : 'custom-' + crypto.randomUUID();
    if (!id) return;
    libraryAction({
      type: rename ? 'rename-collection' : 'create-collection',
      id,
      name,
    });
    setCollectionName('');
    setNameError(false);
    if (!rename) {
      setCustomId(id);
      setCollection('all');
    }
  }

  return (
    <div className="ayati-editorial-page mx-auto w-full max-w-5xl space-y-6 px-5 py-7 pb-28 sm:px-8 md:py-10 md:pb-12">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="ayati-editorial-heading text-[#102C26] dark:text-[#F7F4EB]">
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
            { value: 'practice', label: labels.practice },
          ]}
        />
      </header>

      {tab === 'practice' && <Memorization />}

      {/* Tab 1: Saved Ayahs */}
      {tab === 'bookmarks' && (
        <div className="space-y-5">
          <section
            className="ayati-surface space-y-3 rounded-2xl p-5"
            aria-label={labels.collections}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                {labels.collections}
              </h2>
              {custom && (
                <button
                  type="button"
                  className="min-h-11 rounded-lg px-2 text-xs font-medium text-[#8B3A3A] underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B3A3A] dark:text-[#E08A8A]"
                  onClick={() => {
                    libraryAction({ type: 'remove-collection', id: custom.id });
                    setCustomId('');
                  }}
                >
                  {labels.remove}
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-5">
                <select
                  aria-label={labels.collections}
                  value={customId}
                  onChange={(e) => {
                    setCustomId(e.target.value);
                    setBookmarkPage(0);
                    setCollection('all');
                    setCollectionName('');
                    setNameError(false);
                  }}
                  className="ayati-select block min-h-11 w-full rounded-xl border px-3 text-sm"
                >
                  <option value="">{labels.all}</option>
                  {library.collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.ayahIds.length})
                    </option>
                  ))}
                </select>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveCollection(false);
                }}
                className="flex flex-wrap items-end gap-2 sm:col-span-7"
              >
                <label className="min-w-0 flex-1 text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
                  {labels.name}
                  <input
                    maxLength={60}
                    value={collectionName}
                    onChange={(e) => {
                      setCollectionName(e.target.value);
                      setNameError(false);
                    }}
                    className="ayati-input mt-1 block min-h-11 w-full rounded-xl border px-3 text-sm"
                    required
                  />
                </label>
                <button
                  disabled={!hydrated}
                  className="min-h-11 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-3.5 text-xs font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
                  type="submit"
                >
                  {labels.create}
                </button>
                {custom && (
                  <button
                    type="button"
                    onClick={() => saveCollection(true)}
                    className="min-h-11 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-3.5 text-xs font-medium text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
                  >
                    {labels.rename}
                  </button>
                )}
              </form>
            </div>

            {nameError && (
              <p role="alert" className="text-xs text-[#8B3A3A] dark:text-[#E5A3A3]">
                {labels.error}
              </p>
            )}
          </section>

          <div className="flex flex-wrap gap-2">
            {COLLECTIONS.map((col) => {
              const active = collection === col;
              return (
                <button
                  key={col}
                  type="button"
                  onClick={() => {setCollection(col);setBookmarkPage(0);}}
                  aria-pressed={active}
                  className={cn(
                    'min-h-11 shrink-0 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]',
                    active
                      ? 'bg-[#102C26] text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]'
                      : 'border border-[#E2DCCB] bg-[#FBF9F4] text-[#4A5C56] hover:border-[#286652] dark:border-[#2B3430] dark:bg-[#1B211E] dark:text-[#C2CCC7] dark:hover:border-[#D6B981]'
                  )}
                >
                  {t.saved.collections[col]}
                </button>
              );
            })}
          </div>

          {visibleBookmarks.length === 0 ? (
            <div className="ayati-surface rounded-3xl px-6 py-14 text-center">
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
                className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-[#102C26] px-5 py-2.5 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2C999] dark:focus-visible:ring-[#D6B981]"
              >
                {t.saved.startReadingCta}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {!verified.records&&<VerifiedContentStatus error={verified.error} retry={verified.retry}/>}
              {verified.records&&pageBookmarks.map((item) => {
                const ayah = verified.records?.get(item.ayahId);
                if (!ayah) return null;
                const surah = adapter.getSurah(ayah.surahNumber);

                return (
                  <article
                    key={item.ayahId}
                    className="ayati-surface rounded-2xl p-6"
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
                          className="ayati-select min-h-11 rounded-xl border px-3 py-1.5 text-xs font-medium"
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
                          className="flex h-11 w-11 items-center justify-center rounded-xl text-[#6B7B75] transition-colors hover:bg-[#EFECE1] hover:text-[#8B3A3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B3A3A] dark:text-[#96A49E] dark:hover:bg-[#242C28]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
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

                    <VerseTranslation
                      ayah={ayah}
                      className="mt-3 font-serif text-sm leading-relaxed text-[#41534D] dark:text-[#B4C0BA]"
                    />
                    <div className="mt-2">
                      <QuranSourceCredit />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {library.collections.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          aria-label={`${labels.member} ${c.name} ${ayah.id}`}
                          aria-pressed={c.ayahIds.includes(ayah.id)}
                          onClick={() =>
                            libraryAction({
                              type: 'toggle-member',
                              id: c.id,
                              ayahId: ayah.id,
                            })
                          }
                          className="min-h-11 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-3 text-xs font-medium text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] aria-pressed:border-[#286652] aria-pressed:bg-[#286652] aria-pressed:text-[#F7F4EB] dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#E5E3DB] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981] dark:aria-pressed:border-[#D6B981] dark:aria-pressed:bg-[#D6B981] dark:aria-pressed:text-[#102C26]"
                        >
                          {c.name}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={library.reviews.some(
                          (r) => r.ayahId === ayah.id
                        )}
                        onClick={() =>
                          libraryAction({ type: 'add-review', ayahId: ayah.id })
                        }
                        className="min-h-11 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-3 text-xs font-medium text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#E5E3DB] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
                      >
                        {library.reviews.some((r) => r.ayahId === ayah.id)
                          ? labels.queued
                          : labels.review}
                      </button>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[#EAE4D4] pt-4 dark:border-[#262E2A]">
                      <button
                        type="button"
                        onClick={() => jumpToAyah(ayah.id, false)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-xs font-semibold text-[#102C26] transition-colors hover:text-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#F7F4EB] dark:hover:text-[#D6B981] dark:focus-visible:ring-[#D6B981]"
                      >
                        <span>{t.saved.openInReader}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => openDeepStudy(ayah.id, 'tafsir')}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-xs font-semibold text-[#286652] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#D6B981] dark:focus-visible:ring-[#D6B981]"
                      >
                        <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.reader.deepStudy}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
              {bookmarkPages>1&&<nav aria-label={labels.collections} className="flex items-center justify-between gap-3">
                <button type="button" disabled={currentBookmarkPage===0} onClick={()=>setBookmarkPage(currentBookmarkPage-1)} className="min-h-11 rounded-xl border px-4 disabled:opacity-40">{pagination.previous}</button>
                <span className="text-xs tabular-nums">{currentBookmarkPage+1} / {bookmarkPages}</span>
                <button type="button" disabled={currentBookmarkPage===bookmarkPages-1} onClick={()=>setBookmarkPage(currentBookmarkPage+1)} className="min-h-11 rounded-xl border px-4 disabled:opacity-40">{pagination.next}</button>
              </nav>}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Private Reflections */}
      {tab === 'reflections' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7B75] dark:text-[#8E9D96]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={labels.search}
                placeholder={labels.search}
                value={noteQuery}
                onChange={(e) => setNoteQuery(e.target.value)}
                className="ayati-input min-h-11 w-full rounded-xl border py-2 ps-10 pe-3 text-sm"
              />
            </div>
            <select
              aria-label={labels.recent}
              value={noteOrder}
              onChange={(e) =>
                setNoteOrder(e.target.value as 'recent' | 'oldest')
              }
              className="ayati-select min-h-11 rounded-xl border px-3 text-xs font-medium"
            >
              <option value="recent">{labels.recent}</option>
              <option value="oldest">{labels.oldest}</option>
            </select>
          </div>

          {snapshot.reflections.length === 0 ? (
            <div className="ayati-surface rounded-3xl px-6 py-14 text-center">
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
                className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-[#102C26] px-5 py-2.5 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2C999] dark:focus-visible:ring-[#D6B981]"
              >
                {t.saved.startReadingCta}
              </button>
            </div>
          ) : visibleNotes.length === 0 ? (
            <p
              role="status"
              className="ayati-surface rounded-2xl px-5 py-8 text-center text-sm text-[#54665F] dark:text-[#9AA8A2]"
            >
              {labels.empty}
            </p>
          ) : (
            visibleNotes.map((reflection) => {
              const surah = adapter.getSurah(reflection.surahNumber);
              return (
                <article
                  key={reflection.id}
                  className="ayati-surface rounded-2xl p-6"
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
                      onClick={() => setConfirmDelete(reflection.ayahId)}
                      aria-label={`${t.saved.deleteReflection} ${reflection.ayahId}`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-[#6B7B75] transition-colors hover:bg-[#EFECE1] hover:text-[#8B3A3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B3A3A] dark:text-[#96A49E] dark:hover:bg-[#242C28]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {confirmDelete === reflection.ayahId && (
                    <div
                      role="alert"
                      className="mt-3 space-y-2 rounded-xl border border-[#8B3A3A]/30 bg-[#8B3A3A]/5 p-3.5 text-sm dark:border-[#E08A8A]/30"
                    >
                      <p className="font-medium text-[#7A2F2F] dark:text-[#E5A3A3]">
                        {labels.deleteNote}
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          className="min-h-11 rounded-xl bg-[#8B3A3A] px-3.5 text-xs font-semibold text-[#F7F4EB] transition-colors hover:bg-[#732F2F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B3A3A]"
                          onClick={() => {
                            deleteReflection(reflection.ayahId);
                            setConfirmDelete('');
                          }}
                        >
                          {labels.confirm}
                        </button>
                        <button
                          type="button"
                          className="min-h-11 rounded-xl border border-[#D8D1BE] px-3.5 text-xs font-medium text-[#4D5E58] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#303A34] dark:text-[#C5CFC9] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
                          onClick={() => setConfirmDelete('')}
                        >
                          {labels.cancel}
                        </button>
                      </div>
                    </div>
                  )}

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#1B302A] dark:text-[#E5E3DB]">
                    {reflection.body}
                  </p>

                  <div className="mt-4 flex items-center gap-4 border-t border-[#EAE4D4] pt-3 dark:border-[#262E2A]">
                    <button
                      type="button"
                      onClick={() => openDeepStudy(reflection.ayahId, 'reflect')}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-xs font-semibold text-[#286652] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#D6B981] dark:focus-visible:ring-[#D6B981]"
                    >
                      {t.saved.editReflection}
                    </button>

                    <button
                      type="button"
                      onClick={() => jumpToAyah(reflection.ayahId, false)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-xs font-semibold text-[#102C26] hover:text-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#F7F4EB] dark:hover:text-[#D6B981] dark:focus-visible:ring-[#D6B981]"
                    >
                      <span>{t.saved.openInReader}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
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
