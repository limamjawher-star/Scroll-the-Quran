'use client';

import React, { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  Lock,
  Trash2,
} from 'lucide-react';
import { useAyati, type StudyTabId } from '@/components/providers/AyatiProvider';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { cn } from '@/lib/utils';
import { QuranSourceCredit, VerseTranslation } from './VerseTranslation';

export function DeepStudyContent() {
  const {
    adapter,
    studyAyahId,
    studyTab,
    setStudyTab,
    locale,
    t,
    isBookmarked,
    toggleBookmark,
    getReflectionForAyah,
    saveReflection,
    deleteReflection,
  } = useAyati();

  const ayah = adapter.getAyahById(studyAyahId) ?? adapter.getAllAyahs()[0];
  const surah = adapter.getSurah(ayah.surahNumber);
  const existingReflection = getReflectionForAyah(ayah.id);

  const [draftByAyah, setDraftByAyah] = useState<Record<string, string>>({});
  const [savedForAyahId, setSavedForAyahId] = useState<string | null>(null);

  const draft = draftByAyah[ayah.id] ?? existingReflection?.body ?? '';
  const savedFeedback = savedForAyahId === ayah.id;

  const setDraft = (next: string) => {
    setDraftByAyah((prev) => ({ ...prev, [ayah.id]: next }));
  };

  const saved = isBookmarked(ayah.id);

  const handleSaveReflection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    saveReflection(ayah, draft);
    setSavedForAyahId(ayah.id);
    window.setTimeout(() => {
      setSavedForAyahId((cur) => (cur === ayah.id ? null : cur));
    }, 2200);
  };

  return (
    <div className="space-y-6">
      {/* Selected Ayah Reference Header */}
      <div className="space-y-3 border-b border-[#E4DEC9] pb-5 dark:border-[#262E2A]">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
            <span>{surah?.localizedName[locale] ?? `Surah ${ayah.surahNumber}`}</span>
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">{ayah.id}</span>
            <span aria-hidden="true"> · </span>
            <span>
              {t.reader.juzLabel} {ayah.juzNumber}
            </span>
          </div>

          <button
            type="button"
            onClick={() => toggleBookmark(ayah)}
            aria-label={saved ? t.reader.bookmarked : t.reader.bookmark}
            className={cn(
              'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
              saved
                ? 'bg-[#286652]/12 text-[#286652] dark:bg-[#D6B981]/15 dark:text-[#D6B981]'
                : 'text-[#4D5E58] hover:bg-[#EFECE1] dark:text-[#9AA8A2] dark:hover:bg-[#1E2421]'
            )}
          >
            <Bookmark
              className={cn('h-3.5 w-3.5', saved && 'fill-current')}
              aria-hidden="true"
            />
            {saved ? t.reader.bookmarked : t.reader.bookmark}
          </button>
        </div>

        <p
          dir="rtl"
          lang="ar"
          translate="no"
          className="quran-script text-right text-xl leading-[2.1] text-[#102C26] dark:text-[#F5F1E6]"
        >
          {ayah.arabicText}
        </p>

        <VerseTranslation ayah={ayah} className="font-serif text-sm leading-relaxed text-[#3D4E48] dark:text-[#B9C5BF]" />
        <QuranSourceCredit />
      </div>

      {/* Study Mode Switcher */}
      <SegmentedControl<StudyTabId>
        value={studyTab}
        onChange={setStudyTab}
        ariaLabel={t.study.title}
        fullWidth
        options={[
          { value: 'tafsir', label: t.study.tabs.tafsir },
          { value: 'words', label: t.study.tabs.words },
          { value: 'context', label: t.study.tabs.context },
          { value: 'reflect', label: t.study.tabs.reflect },
        ]}
      />

      {studyTab === 'tafsir' && (
        <section className="space-y-3 rounded-2xl border border-[#E2DCCB] p-4 dark:border-[#2B3430]">
          <p className="text-xs leading-relaxed">{locale==='ar'?'اقرأ التفسير من المصدر مباشرة. النص داخل التطبيق غير متاح حتى التحقق من الإصدار.':locale==='fr'?'Consultez le tafsir à la source. Le texte intégré attend la vérification de son édition.':'Read tafsir directly from the publisher. In-app commentary awaits edition verification.'}</p>
          <a href={'https://quranenc.com/en/browse/arabic_mokhtasar/'+ayah.surahNumber+'/'+ayah.ayahNumber} target="_blank" rel="noreferrer" className="block rounded-xl border border-[#D8D1BE] p-3 font-medium text-[#286652] dark:text-[#D6B981]">Al-Mukhtasar · المختصر في تفسير القرآن الكريم · {ayah.id}</a>
          <a href={'https://quranenc.com/en/browse/arabic_moyassar/'+ayah.surahNumber+'/'+ayah.ayahNumber} target="_blank" rel="noreferrer" className="block rounded-xl border border-[#D8D1BE] p-3 font-medium text-[#286652] dark:text-[#D6B981]">Al-Muyassar · التفسير الميسر · {ayah.id}</a>
          <p className="text-[11px] opacity-80">QuranEnc.com · {locale==='ar'?'مصادر خارجية باللغة العربية':locale==='fr'?'Sources externes en arabe':'External Arabic sources'}</p>
        </section>
      )}
      {studyTab !== 'reflect' && studyTab !== 'tafsir' && (
        <p className="rounded-2xl border border-[#E2DCCB] p-4 text-sm leading-relaxed dark:border-[#2B3430]" role="status">
          {ayah.contextSummary[locale]}
        </p>
      )}

      {/* Tab 4: Private Reflection */}
      {studyTab === 'reflect' && (
        <form onSubmit={handleSaveReflection} className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#E2DCCB] bg-[#EFECE1]/60 p-3.5 text-xs leading-relaxed text-[#4D5E58] dark:border-[#2B3430] dark:bg-[#1E2421] dark:text-[#A0AEA8]">
            <Lock
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#286652] dark:text-[#D6B981]"
              aria-hidden="true"
            />
            <span>{t.study.reflectPrivacyNote}</span>
          </div>

          <div className="space-y-2">
            <label
              htmlFor={`reflection-textarea-${ayah.id}`}
              className="block text-xs font-semibold text-[#102C26] dark:text-[#F2EFE6]"
            >
              {t.study.reflectTitle}
            </label>
            <textarea
              id={`reflection-textarea-${ayah.id}`}
              rows={5}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t.study.reflectPlaceholder}
              className="w-full resize-none rounded-2xl border border-[#DDD6C3] bg-[#FBF9F4] p-4 text-sm leading-relaxed text-[#102C26] placeholder:text-[#7A8A84] focus:border-[#286652] focus:outline-none focus:ring-2 focus:ring-[#286652]/20 dark:border-[#2B3430] dark:bg-[#1B211E] dark:text-[#F2EFE6] dark:placeholder:text-[#7E8D87] dark:focus:border-[#D6B981]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={!draft.trim()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#102C26] px-5 py-2.5 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2CA99]"
              >
                {savedFeedback ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {t.study.reflectSaved}
                  </>
                ) : (
                  <>
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    {t.study.reflectSave}
                  </>
                )}
              </button>

              {existingReflection && (
                <button
                  type="button"
                  onClick={() => {
                    deleteReflection(ayah.id);
                    setDraft('');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-[#8B3A3A] transition-colors hover:bg-[#8B3A3A]/10 whitespace-nowrap shrink-0 dark:text-[#E08A8A]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.study.reflectDelete}
                </button>
              )}
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
