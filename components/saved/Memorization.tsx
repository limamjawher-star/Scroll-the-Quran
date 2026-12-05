'use client';

import { useState } from 'react';
import { useReaderAyati } from '@/components/providers/AyatiProvider';
import {
  dueReviews,
  emptyLibrary,
  type ReviewCard,
  type ReviewGrade,
} from '@/lib/domain/library';
import {referenceCatalog} from '@/lib/quran/reference-catalog';
import {useVerifiedVerses} from '@/hooks/use-verified-verses';
import {VerifiedContentStatus} from '@/components/ui/VerifiedContentStatus';
import { QuranSourceCredit } from '@/components/reader/VerseTranslation';

function PracticeCard({ card }: { card: ReviewCard }) {
  const { adapter, locale, libraryAction } = useReaderAyati();
  const [revealed, setRevealed] = useState(false);
  const verified=useVerifiedVerses(revealed?[card.ayahId]:[]);
  const ayah=verified.records?.get(card.ayahId);
  const ref=referenceCatalog(adapter).getReference(card.ayahId);

  const labels = {
    en: {
      prompt: 'Recall the ayah from memory, then reveal the original.',
      reveal: 'Reveal ayah',
      again: 'Again',
      hard: 'Difficult',
      good: 'Recalled',
      note: 'Self-assessed recall, not verified memorization.',
    },
    fr: {
      prompt: 'Récitez de mémoire, puis révélez le texte original.',
      reveal: 'Afficher le verset',
      again: 'À revoir',
      hard: 'Difficile',
      good: 'Rappel réussi',
      note: 'Auto-évaluation, pas une mémorisation certifiée.',
    },
    ar: {
      prompt: 'استذكر الآية ثم أظهر النص الأصلي.',
      reveal: 'أظهر الآية',
      again: 'أعد المراجعة',
      hard: 'صعب',
      good: 'استذكرت',
      note: 'تقييم ذاتي وليس إثباتاً للحفظ.',
    },
  }[locale];

  if (!ref) return null;

  return (
    <div className="space-y-4 border-t border-[#E6DFCD] pt-5 dark:border-[#29322D]">
      <p className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
        {adapter.getSurah(ref.surahNumber)?.localizedName[locale]} ·{' '}
        <span className="tabular-nums">{ref.id}</span>
      </p>

      {!revealed ? (
        <>
          <p className="text-sm text-[#54665F] dark:text-[#9AA8A2]">
            {labels.prompt}
          </p>
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="min-h-11 rounded-xl bg-[#102C26] px-5 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2C999] dark:focus-visible:ring-[#D6B981]"
          >
            {labels.reveal}
          </button>
        </>
      ) : !ayah ? <VerifiedContentStatus error={verified.error} retry={verified.retry}/> : (
        <>
          <p
            lang="ar"
            dir="rtl"
            translate="no"
            className="quran-script text-right text-2xl leading-[2.2] text-[#102C26] dark:text-[#F5F1E6]"
          >
            {ayah.arabicText}
          </p>
          <QuranSourceCredit />
          <div className="grid grid-cols-3 gap-2">
            {(['again', 'hard', 'good'] as ReviewGrade[]).map((grade) => (
              <button
                type="button"
                key={grade}
                onClick={() =>
                  libraryAction({
                    type: 'rate-review',
                    ayahId: card.ayahId,
                    grade,
                    expectedReviews: card.reviews,
                  })
                }
                className="min-h-11 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-2 text-xs font-semibold text-[#102C26] transition-colors hover:border-[#286652] hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:border-[#D6B981] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
              >
                {labels[grade]}
              </button>
            ))}
          </div>
        </>
      )}
      <p className="text-xs text-[#54665F] dark:text-[#9AA8A2]">{labels.note}</p>
    </div>
  );
}

export function Memorization() {
  const { snapshot, adapter, libraryAction, locale, hydrated } = useReaderAyati();
  const library = snapshot.library ?? emptyLibrary();
  const refs=referenceCatalog(adapter);
  const due = dueReviews(library).filter((c) => refs.getReference(c.ayahId));
  const [reference, setReference] = useState('');
  const [invalid, setInvalid] = useState(false);

  const labels = {
    en: {
      title: 'Memorization practice',
      ref: 'Ayah reference',
      add: 'Add to review',
      due: 'Due for review',
      queue: 'Review queue',
      empty: 'No reviews due. Add a verse to begin.',
      invalid: 'Enter a valid ayah reference, for example 1:1.',
      remove: 'Remove review',
      next: 'Next review',
      note: 'Review intervals increase from one to thirty days according to your own recall ratings.',
    },
    fr: {
      title: 'Pratique de mémorisation',
      ref: 'Référence du verset',
      add: 'Ajouter à la révision',
      due: 'À réviser',
      queue: 'File de révision',
      empty: 'Aucune révision prévue. Ajoutez un verset.',
      invalid: 'Saisissez une référence valide, par exemple 1:1.',
      remove: 'Retirer de la révision',
      next: 'Prochaine révision',
      note: 'Les intervalles augmentent de un à trente jours selon votre auto-évaluation.',
    },
    ar: {
      title: 'تدريب الحفظ',
      ref: 'مرجع الآية',
      add: 'أضف للمراجعة',
      due: 'للمراجعة',
      queue: 'قائمة المراجعة',
      empty: 'لا توجد مراجعات مستحقة. أضف آية للبدء.',
      invalid: 'أدخل مرجع آية صالحاً مثل 1:1.',
      remove: 'إزالة المراجعة',
      next: 'المراجعة القادمة',
      note: 'تزداد فترات المراجعة من يوم إلى ثلاثين يوماً حسب تقييمك الذاتي.',
    },
  }[locale];

  return (
    <section
      aria-label={labels.title}
      className="ayati-surface space-y-5 rounded-3xl p-6"
    >
      <div className="space-y-1">
        <h2 className="text-xl font-semibold text-[#102C26] dark:text-[#F7F4EB]">
          {labels.title}
        </h2>
        <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
          {labels.note}
        </p>
      </div>

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const ref = reference
            .trim()
            .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660))
            .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0));
          if (!refs.getReference(ref)) {
            setInvalid(true);
            return;
          }
          libraryAction({ type: 'add-review', ayahId: ref });
          setReference('');
          setInvalid(false);
        }}
      >
        <label className="min-w-0 flex-1 text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
          {labels.ref}
          <input
            value={reference}
            onChange={(e) => {
              setReference(e.target.value);
              setInvalid(false);
            }}
            placeholder="1:1"
            maxLength={12}
            className="ayati-input mt-1 block min-h-11 w-full rounded-xl border px-3 text-sm"
            required
          />
        </label>
        <button
          disabled={!hydrated}
          type="submit"
          className="min-h-11 rounded-xl bg-[#102C26] px-4 text-xs font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2C999] dark:focus-visible:ring-[#D6B981]"
        >
          {labels.add}
        </button>
      </form>

      {invalid && (
        <p role="alert" className="text-xs text-[#8B3A3A] dark:text-[#E5A3A3]">
          {labels.invalid}
        </p>
      )}

      <p className="text-sm font-semibold tabular-nums text-[#102C26] dark:text-[#F7F4EB]">
        {labels.due}: {due.length}
      </p>

      {due[0] ? (
        <PracticeCard
          key={`${due[0].ayahId}:${due[0].reviews}`}
          card={due[0]}
        />
      ) : (
        <p className="text-sm text-[#54665F] dark:text-[#9AA8A2]">
          {labels.empty}
        </p>
      )}

      {library.reviews.length > 0 && (
        <details className="border-t border-[#E6DFCD] pt-4 dark:border-[#29322D]">
          <summary className="cursor-pointer py-1 text-sm font-semibold tabular-nums text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]">
            {labels.queue} ({library.reviews.length})
          </summary>
          <ul className="mt-3 divide-y divide-[#E2DCCB] dark:divide-[#29322D]">
            {library.reviews.map((c) => (
              <li
                key={c.ayahId}
                className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs text-[#455750] dark:text-[#B4C0BA]"
              >
                <span className="tabular-nums">
                  {c.ayahId} · {labels.next}: {c.due}
                </span>
                <button
                  type="button"
                  aria-label={`${labels.remove} ${c.ayahId}`}
                  onClick={() =>
                    libraryAction({ type: 'remove-review', ayahId: c.ayahId })
                  }
                  className="min-h-11 rounded-lg px-2 font-medium text-[#8B3A3A] underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B3A3A] dark:text-[#E08A8A]"
                >
                  {labels.remove}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
