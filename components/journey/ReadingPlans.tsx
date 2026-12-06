'use client';

import { useMemo, useState } from 'react';
import { useReaderAyati } from '@/components/providers/AyatiProvider';
import {
  PLAN_IDS,
  planSessions,
  emptyLibrary,
  type PlanId,
} from '@/lib/domain/library';
import { cn } from '@/lib/utils';

export function ReadingPlans() {
  const { adapter, snapshot, locale, libraryAction, jumpToAyah, hydrated } =
    useReaderAyati();
  const library = snapshot.library ?? emptyLibrary();
  const [selected, setSelected] = useState<PlanId>('quran-30');
  const sessions = useMemo(
    () => planSessions(adapter, selected),
    [adapter, selected]
  );
  const plan = library.plans.find((p) => p.id === selected);
  const completed = plan?.completed ?? 0;
  const current = sessions[completed];

  const labels = {
    en: {
      title: 'Structured reading plans',
      short: '7 short-surah sessions',
      full: 'Complete Quran',
      session: 'Session',
      open: 'Open reading session',
      confirm: 'Confirm session read',
      done: 'Plan completed',
      note: 'Confirm only after reading the entire session. This is your own record, not a test of comprehension.',
      old: 'Previous plan records are retained in your local data export. They are not converted into completed sessions.',
      unit: 'ayahs',
      description:
        '30 sessions follow juz boundaries; 60 and 90 sessions divide the Quran by ayah count.',
    },
    fr: {
      title: 'Plans de lecture structurés',
      short: '7 séances de sourates courtes',
      full: 'Coran complet',
      session: 'Séance',
      open: 'Ouvrir la séance',
      confirm: 'Confirmer la lecture',
      done: 'Plan terminé',
      note: 'Confirmez uniquement après lecture de toute la séance. Il s’agit de votre suivi personnel.',
      old: 'Les anciens plans sont conservés dans votre export local, sans conversion en séances terminées.',
      unit: 'versets',
      description:
        '30 séances suivent les juz ; 60 et 90 répartissent le Coran par nombre de versets.',
    },
    ar: {
      title: 'خطط قراءة منظمة',
      short: '٧ جلسات للسور القصيرة',
      full: 'ختم القرآن',
      session: 'جلسة',
      open: 'افتح جلسة القراءة',
      confirm: 'تأكيد إتمام القراءة',
      done: 'اكتملت الخطة',
      note: 'أكّد بعد قراءة الجلسة كاملة. هذا سجل شخصي وليس اختباراً للفهم.',
      old: 'سجلات الخطط السابقة محفوظة في التصدير المحلي دون تحويلها إلى جلسات مكتملة.',
      unit: 'آيات',
      description: '٣٠ جلسة حسب الأجزاء، و٦٠ أو ٩٠ جلسة حسب عدد الآيات.',
    },
  }[locale];

  return (
    <section
      className="ayati-surface space-y-5 rounded-3xl p-6"
      aria-label={labels.title}
    >
      <div className="space-y-1">
        <h2 className="text-xl font-semibold text-[#102C26] dark:text-[#F7F4EB]">
          {labels.title}
        </h2>
        <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
          {labels.description}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {PLAN_IDS.map((id) => {
          const isSelected = selected === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelected(id)}
              className={cn(
                'min-h-14 rounded-xl border px-3 py-2 text-xs font-semibold leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]',
                isSelected
                  ? 'border-[#102C26] bg-[#102C26] text-[#F7F4EB] dark:border-[#D6B981] dark:bg-[#D6B981] dark:text-[#102C26]'
                  : 'border-[#D8D1BE] bg-[#FBF9F4] text-[#102C26] hover:border-[#286652] dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#E5E3DB] dark:hover:border-[#D6B981]'
              )}
            >
              {id === 'short-7'
                ? labels.short
                : `${labels.full} · ${id.split('-')[1]}`}
            </button>
          );
        })}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm font-medium text-[#102C26] dark:text-[#F7F4EB]">
          <span className="tabular-nums">
            {completed} / {sessions.length} {labels.session}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={labels.title}
          aria-valuenow={completed}
          aria-valuemin={0}
          aria-valuemax={sessions.length}
          className="h-2 overflow-hidden rounded-full bg-[#E8E2D2] dark:bg-[#27302C]"
        >
          <div
            className="h-full bg-[#286652] transition-all dark:bg-[#D6B981]"
            style={{ width: `${(completed / sessions.length) * 100}%` }}
          />
        </div>
      </div>

      {current ? (
        <div className="space-y-4 border-t border-[#EAE4D4] pt-4 dark:border-[#262E2A]">
          <div>
            <p
              dir="ltr"
              className="text-xl font-semibold tabular-nums text-[#102C26] dark:text-[#F7F4EB]"
            >
              {current[0]} – {current.at(-1)}
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-[#54665F] dark:text-[#9AA8A2]">
              {current.length} {labels.unit}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              disabled={!hydrated}
              type="button"
              onClick={() => {
                libraryAction({
                  type: 'open-session',
                  id: selected,
                  index: completed,
                });
                jumpToAyah(current[0], false);
              }}
              className="min-h-11 rounded-xl bg-[#102C26] px-4 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2C999] dark:focus-visible:ring-[#D6B981]"
            >
              {labels.open}
            </button>
            <button
              type="button"
              disabled={!hydrated || plan?.opened !== completed}
              onClick={() =>
                libraryAction({
                  type: 'complete-session',
                  id: selected,
                  index: completed,
                })
              }
              className="min-h-11 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-4 text-sm font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
            >
              {labels.confirm}
            </button>
          </div>
        </div>
      ) : (
        <p
          role="status"
          className="text-sm font-semibold text-[#286652] dark:text-[#D6B981]"
        >
          {labels.done}
        </p>
      )}

      <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
        {labels.note}
      </p>
      {snapshot.planEnrollments.length > 0 && (
        <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
          {labels.old}
        </p>
      )}
    </section>
  );
}
