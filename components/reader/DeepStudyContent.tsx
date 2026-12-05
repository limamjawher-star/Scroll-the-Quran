'use client';

import React, { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  Lock,
  Trash2,
} from 'lucide-react';
import { useReaderAyati, type StudyTabId } from '@/components/providers/AyatiProvider';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {referenceCatalog} from '@/lib/quran/reference-catalog';
import { cn } from '@/lib/utils';
import { QuranSourceCredit, VerseTranslation } from './VerseTranslation';
import { WordStudy } from './WordStudy';
import { TafsirStudy } from './TafsirStudy';

export function DeepStudyContent() {
  const {
    studyContent:adapter,
    studyAyahId,
    studyTab,
    setStudyTab,
    openDeepStudy,
    jumpToAyah,
    locale,
    t,
    isBookmarked,
    toggleBookmark,
    getReflectionForAyah,
    saveReflection,
    deleteReflection,
  } = useReaderAyati();

  const ayah = adapter.getAyahById(studyAyahId) ?? adapter.getAyahsBySurah(1)[0];
  const surah = adapter.getSurah(ayah.surahNumber);
  const existingReflection = getReflectionForAyah(ayah.id);
  const refs=referenceCatalog(adapter);
  const previousSurah=adapter.getSurah(ayah.surahNumber-1);
  const adjacent={
    previous:ayah.ayahNumber>1?refs.getReference(ayah.surahNumber+':'+(ayah.ayahNumber-1)):previousSurah?refs.getReference(previousSurah.number+':'+previousSurah.totalAyahCount):undefined,
    next:refs.getReference(ayah.surahNumber+':'+(ayah.ayahNumber+1))??refs.getReference((ayah.surahNumber+1)+':1'),
  };
  const labels={
    en:{previous:'Previous study verse',next:'Next study verse',context:'Quran location',surah:'Surah',page:'Mushaf page',place:'Surah classification',contextNote:'These are published structural metadata, not a verse-specific account of revelation.',historical:'Historical context requires a verified source and is not yet available.',tafsir:'Published Arabic commentary',external:'Read the scholarly commentary at its publisher. Embedded editions remain unavailable until provenance is verified.',read:'Open in reader',saveError:'Could not save your reflection locally. Your draft stays in this editor.'},
    fr:{previous:'Verset précédent à étudier',next:'Verset suivant à étudier',context:'Repères coraniques',surah:'Sourate',page:'Page du Mushaf',place:'Classification de la sourate',contextNote:'Métadonnées structurelles publiées, et non récit de la révélation du verset.',historical:'Le contexte historique nécessite une source vérifiée et reste indisponible.',tafsir:'Commentaire arabe publié',external:'Consultez le commentaire chez son éditeur. Les éditions intégrées attendent la vérification de leur provenance.',read:'Ouvrir dans le lecteur',saveError:'Impossible d’enregistrer votre réflexion localement. Votre brouillon reste affiché.'},
    ar:{previous:'الآية السابقة للدراسة',next:'الآية التالية للدراسة',context:'موضع الآية في المصحف',surah:'السورة',page:'صفحة المصحف',place:'تصنيف السورة',contextNote:'هذه بيانات موضعية منشورة وليست سبب نزول خاصاً بالآية.',historical:'سياق النزول يحتاج إلى مصدر موثّق ولم يتوفر بعد.',tafsir:'التفسير العربي المنشور',external:'اقرأ التفسير من ناشره. النص المدمج ينتظر التحقق من مصدر الإصدار.',read:'افتح في القارئ',saveError:'تعذر حفظ تأملك محلياً. تبقى مسودتك في المحرر.'},
  }[locale];

  const [draftByAyah, setDraftByAyah] = useState<Record<string, string>>({});
  const [savedForAyahId, setSavedForAyahId] = useState<string | null>(null);
  const [saveErrorForAyahId, setSaveErrorForAyahId] = useState<string | null>(null);

  const draft = draftByAyah[ayah.id] ?? existingReflection?.body ?? '';
  const savedFeedback = savedForAyahId === ayah.id;
  const saveErrorFeedback = saveErrorForAyahId === ayah.id;

  const setDraft = (next: string) => {
    setSaveErrorForAyahId((cur) => (cur === ayah.id ? null : cur));
    setDraftByAyah((prev) => ({ ...prev, [ayah.id]: next }));
  };

  const saved = isBookmarked(ayah.id);

  const handleSaveReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setSaveErrorForAyahId(null);
    const ok = await saveReflection(ayah, draft);
    if (!ok) {
      setSavedForAyahId(null);
      setSaveErrorForAyahId(ayah.id);
      return;
    }
    setSavedForAyahId(ayah.id);
    window.setTimeout(() => {
      setSavedForAyahId((cur) => (cur === ayah.id ? null : cur));
    }, 2200);
  };

  return (
    <div className="space-y-6">
      {/* Selected Ayah Reference Header */}
      <div className="ayati-surface space-y-3 rounded-3xl p-4 sm:p-5">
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

      <nav className="grid grid-cols-[auto_1fr_auto] items-center gap-2" aria-label={t.study.title}>
        <button
          type="button"
          disabled={!adjacent.previous}
          aria-label={labels.previous}
          onClick={() => adjacent.previous && openDeepStudy(adjacent.previous.id, studyTab)}
          className="min-h-11 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-3.5 text-xs font-medium tabular-nums text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#303A34] dark:bg-[#1B211E] dark:text-[#F2EFE6] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
        >
          {adjacent.previous?.id ?? '—'}
        </button>
        <button
          type="button"
          onClick={() => jumpToAyah(ayah.id)}
          className="min-h-11 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-3 text-xs font-semibold tabular-nums text-[#102C26] transition-colors hover:border-[#286652] hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#303A34] dark:bg-[#1B211E] dark:text-[#F2EFE6] dark:hover:border-[#D6B981] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
        >
          {labels.read} · {ayah.id}
        </button>
        <button
          type="button"
          disabled={!adjacent.next}
          aria-label={labels.next}
          onClick={() => adjacent.next && openDeepStudy(adjacent.next.id, studyTab)}
          className="min-h-11 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-3.5 text-xs font-medium tabular-nums text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#303A34] dark:bg-[#1B211E] dark:text-[#F2EFE6] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
        >
          {adjacent.next?.id ?? '—'}
        </button>
      </nav>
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

      {studyTab === 'tafsir' && <TafsirStudy key={ayah.id} ayah={ayah} />}
      {studyTab === 'words' && <WordStudy key={ayah.id} ayah={ayah} />}
      {studyTab === 'context' && (
        <section className="ayati-surface space-y-4 rounded-2xl p-5" aria-label={labels.context}>
          <h3 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {labels.context}
          </h3>
          <dl className="divide-y divide-[#EAE4D4] border-y border-[#EAE4D4] text-sm dark:divide-[#262E2A] dark:border-[#262E2A]">
            {[
              [labels.surah, surah?.localizedName[locale] ?? ayah.surahNumber],
              [t.reader.ayahLabel, ayah.id],
              [t.reader.juzLabel, ayah.juzNumber],
              [labels.page, ayah.pageNumber],
              [
                labels.place,
                surah?.revelationPlace === 'meccan' ? t.reader.meccan : t.reader.medinan,
              ],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-xs text-[#54665F] dark:text-[#9AA8A2]">{label}</dt>
                <dd className="font-semibold tabular-nums text-[#102C26] dark:text-[#F7F4EB]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
            {labels.contextNote}
          </p>
          <a
            href="https://tanzil.net/docs/quran_metadata"
            target="_blank"
            rel="noreferrer"
            className="inline-block rounded text-xs font-medium text-[#286652] underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#D6B981] dark:focus-visible:ring-[#D6B981]"
          >
            Tanzil Quran Metadata v1.0
          </a>
          <p className="border-t border-[#EAE4D4] pt-3 text-xs leading-relaxed text-[#54665F] dark:border-[#262E2A] dark:text-[#9AA8A2]">
            {labels.historical}
          </p>
        </section>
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
              className="ayati-input w-full resize-none rounded-2xl border p-4 text-sm leading-relaxed placeholder:text-[#7A8A84] dark:placeholder:text-[#7E8D87]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={!draft.trim()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#102C26] px-5 py-2.5 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2CA99] dark:focus-visible:ring-[#D6B981]"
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
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-[#8B3A3A] transition-colors hover:bg-[#8B3A3A]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B3A3A] whitespace-nowrap shrink-0 dark:text-[#E08A8A]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.study.reflectDelete}
                </button>
              )}
            </div>
          </div>

          {saveErrorFeedback && (
            <p role="alert" className="text-xs font-medium text-[#8B3A3A] dark:text-[#E08A8A]">
              {labels.saveError}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
