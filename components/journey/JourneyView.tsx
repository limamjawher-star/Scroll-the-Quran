'use client';

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useReaderAyati } from '@/components/providers/AyatiProvider';
import { getLocalDateKey } from '@/lib/domain/journey';
import { cn } from '@/lib/utils';
import { ReadingPlans } from './ReadingPlans';
import { goalSuggestion, referenceSuggestions } from '@/lib/domain/discovery';

const GOAL_OPTIONS = [3, 5, 10, 20] as const;

export function JourneyView() {
  const {
    adapter,
    snapshot,
    locale,
    t,
    todayReadCount,
    dailyGoalPercent,
    currentStreak,
    updatePreferences,
    selectSurah,
  } = useReaderAyati();

  const goalReached = todayReadCount >= snapshot.preferences.dailyAyahGoal;
  const weekly = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + i);
    const key = getLocalDateKey(date);
    return {
      key,
      label: new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date),
      count: snapshot.progress.dailyHistory[key]?.length ?? 0,
      isToday: i === 6,
    };
  });
  const weekLabel =
    locale === 'ar'
      ? 'آخر ٧ أيام'
      : locale === 'fr'
        ? 'Les 7 derniers jours'
        : 'Last 7 days';
  const maxDay = Math.max(1, ...weekly.map((d) => d.count));
  const suggestion = goalSuggestion(
    snapshot.progress,
    snapshot.preferences.dailyAyahGoal
  );
  const daily = referenceSuggestions(adapter, snapshot);
  const labels = {
    en: {
      today: 'Your next reading',
      remaining: 'remaining today',
      done: 'Daily goal reached',
      end: 'You have reached the end of the Quran. Choose where to read next.',
      open: 'Read sequence',
      suggest: 'Suggested daily goal',
      basis:
        'Based on your last seven completed days of local activity, not your faith or reading ability.',
      apply: 'Use suggested goal',
      note: 'A flexible reading suggestion, not a religious obligation.',
    },
    fr: {
      today: 'Votre prochaine lecture',
      remaining: 'restants aujourd’hui',
      done: 'Objectif du jour atteint',
      end: 'Vous avez atteint la fin du Coran. Choisissez votre prochaine lecture.',
      open: 'Lire la séquence',
      suggest: 'Objectif quotidien suggéré',
      basis:
        'Selon vos sept derniers jours complets d’activité locale, sans jugement de votre foi ni de votre niveau.',
      apply: 'Adopter cet objectif',
      note: 'Une suggestion de lecture flexible, sans obligation religieuse.',
    },
    ar: {
      today: 'قراءتك القادمة',
      remaining: 'متبقية اليوم',
      done: 'تم تحقيق هدف اليوم',
      end: 'وصلت إلى نهاية القرآن. اختر موضع القراءة التالي.',
      open: 'اقرأ المقطع',
      suggest: 'هدف يومي مقترح',
      basis:
        'بناءً على نشاطك المحلي في الأيام السبعة الماضية، دون تقييم إيمانك أو قدرتك على القراءة.',
      apply: 'اعتمد الهدف المقترح',
      note: 'اقتراح قراءة مرن وليس واجباً دينياً.',
    },
  }[locale];

  return (
    <div className="ayati-editorial-page mx-auto w-full max-w-5xl space-y-8 px-5 py-7 pb-28 sm:px-8 md:py-10 md:pb-12">
      {/* Header */}
      <header className="max-w-2xl space-y-2">
        <h1 className="ayati-editorial-heading text-[#102C26] dark:text-[#F7F4EB]">
          {t.journey.title}
        </h1>
        <p className="text-sm leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
          {t.journey.subtitle}
        </p>
      </header>

      {/* Primary Action: Next Reading */}
      <section
        className="rounded-3xl bg-[#102C26] p-6 text-[#F7F4EB] dark:border dark:border-[#286652]/60"
        aria-label={labels.today}
      >
        <h2 className="text-lg font-semibold text-[#F7F4EB]">{labels.today}</h2>
        {daily.sequence.length > 0 ? (
          <>
            <p className="mt-1.5 text-sm tabular-nums text-[#E4DCC6]">
              {daily.remaining} {t.journey.ayahsUnit} · {labels.remaining}
            </p>
            <p
              className="mt-4 text-2xl font-semibold tracking-tight tabular-nums text-[#F7F4EB]"
              dir="ltr"
            >
              {daily.sequence[0].id} – {daily.sequence.at(-1)?.id}
            </p>
            <button
              type="button"
              onClick={() =>
                selectSurah(
                  daily.sequence[0].surahNumber,
                  daily.sequence[0].ayahNumber
                )
              }
              className="mt-5 min-h-11 rounded-xl bg-[#D6B981] px-5 text-sm font-semibold text-[#102C26] transition-colors hover:bg-[#E2C999] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EB]"
            >
              {labels.open}
            </button>
          </>
        ) : (
          <p className="mt-3 text-sm text-[#E4DCC6]">
            {daily.remaining === 0 ? labels.done : labels.end}
          </p>
        )}
        <p className="mt-4 text-xs leading-relaxed text-[#B4C4BC]">
          {labels.note}
        </p>
      </section>

      {/* Daily Progress & Habit Rhythm */}
      <section
        aria-label={t.journey.todayProgress}
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        {/* Daily Ring Summary */}
        <div className="ayati-surface flex flex-col justify-between rounded-3xl p-6 lg:col-span-7">
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            {/* CSS Conic Progress Ring adapted cleanly to light Emerald and dark Muted Gold */}
            <div
              className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(var(--ayati-accent) ${dailyGoalPercent}%, rgba(160, 154, 134, 0.22) ${dailyGoalPercent}% 100%)`,
              }}
              aria-label={`${dailyGoalPercent}%`}
            >
              <div className="flex h-[88px] w-[88px] flex-col items-center justify-center rounded-full bg-[#FBF9F4] dark:bg-[#1B211E]">
                <span className="text-2xl font-bold tabular-nums text-[#102C26] dark:text-[#F7F4EB]">
                  {todayReadCount}
                </span>
                <span className="text-[11px] font-medium tabular-nums text-[#60726B] dark:text-[#909E98]">
                  / {snapshot.preferences.dailyAyahGoal}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#286652] dark:text-[#D6B981]">
                {t.journey.todayProgress}
              </p>
              <h2 className="text-lg font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                <span className="tabular-nums">{todayReadCount}</span>{' '}
                {t.journey.ayahsToday}
              </h2>
              {goalReached && (
                <p className="inline-flex items-center gap-1.5 pt-0.5 text-xs font-medium text-[#286652] dark:text-[#D6B981]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.journey.goalCompleted}</span>
                </p>
              )}
            </div>
          </div>

          {/* Interactive Daily Goal Selector */}
          <div className="mt-6 border-t border-[#EAE4D4] pt-5 dark:border-[#262E2A]">
            <p className="mb-2.5 text-xs font-medium text-[#5A6C65] dark:text-[#96A49E]">
              {t.journey.adjustGoal}
            </p>
            <div className="flex flex-wrap gap-2">
              {GOAL_OPTIONS.map((goal) => {
                const active = snapshot.preferences.dailyAyahGoal === goal;
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => updatePreferences({ dailyAyahGoal: goal })}
                    aria-pressed={active}
                    className={cn(
                      'min-h-11 shrink-0 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]',
                      active
                        ? 'bg-[#102C26] text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]'
                        : 'border border-[#E2DCCB] bg-[#F7F4EB] text-[#4A5C56] hover:border-[#286652] dark:border-[#2B3430] dark:bg-[#161A18] dark:text-[#C5CFC9] dark:hover:border-[#D6B981]'
                    )}
                  >
                    {goal} {t.journey.ayahsUnit}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Streak & Studied Metrics */}
        <div className="grid grid-cols-2 gap-4 lg:col-span-5 lg:grid-cols-1">
          <div className="ayati-surface flex flex-col justify-between rounded-3xl p-6">
            <p className="text-xs font-medium text-[#5B6D66] dark:text-[#96A49E]">
              {t.journey.streakLabel}
            </p>
            <p className="mt-3 text-3xl font-bold tabular-nums text-[#102C26] dark:text-[#F7F4EB]">
              {currentStreak}{' '}
              <span className="text-sm font-medium text-[#5B6D66] dark:text-[#96A49E]">
                {t.journey.daysUnit}
              </span>
            </p>
          </div>

          <div className="ayati-surface flex flex-col justify-between rounded-3xl p-6">
            <p className="text-xs font-medium text-[#5B6D66] dark:text-[#96A49E]">
              {t.journey.totalReadLabel}
            </p>
            <p className="mt-3 text-3xl font-bold tabular-nums text-[#102C26] dark:text-[#F7F4EB]">
              {snapshot.progress.visitedAyahIds.length}{' '}
              <span className="text-sm font-medium text-[#5B6D66] dark:text-[#96A49E]">
                {t.journey.totalCorpusOutOf}
              </span>
            </p>
          </div>
        </div>
      </section>

      {suggestion.reason === 'recent-history' && (
        <section
          className="ayati-surface rounded-3xl p-6"
          aria-label={labels.suggest}
        >
          <h2 className="text-base font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {labels.suggest}
          </h2>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#286652] dark:text-[#D6B981]">
            {suggestion.goal} {t.journey.ayahsUnit}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
            {labels.basis}
          </p>
          {suggestion.goal !== snapshot.preferences.dailyAyahGoal && (
            <button
              type="button"
              onClick={() => updatePreferences({ dailyAyahGoal: suggestion.goal })}
              className="mt-4 min-h-11 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-4 text-sm font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:bg-[#242C28] dark:focus-visible:ring-[#D6B981]"
            >
              {labels.apply}
            </button>
          )}
        </section>
      )}

      {/* 7-Day Activity Chart */}
      <section className="ayati-surface rounded-3xl p-6" aria-label={weekLabel}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {weekLabel}
          </h2>
          <span className="text-xs font-medium tabular-nums text-[#5B6D66] dark:text-[#96A49E]">
            {weekly.reduce((sum, d) => sum + d.count, 0)} {t.journey.ayahsUnit}
          </span>
        </div>
        <div className="mt-5 grid grid-cols-7 gap-2.5">
          {weekly.map((d) => (
            <div
              key={d.key}
              className="flex min-w-0 flex-col items-center gap-2"
              aria-label={`${d.label}: ${d.count}`}
            >
              <span className="text-xs font-medium tabular-nums text-[#455750] dark:text-[#C5CFC9]">
                {d.count}
              </span>
              <div className="flex h-16 w-full max-w-10 items-end overflow-hidden rounded-lg bg-[#EFECE1] dark:bg-[#27302C]">
                <div
                  className={cn(
                    'w-full rounded-md transition-all',
                    d.isToday
                      ? 'bg-[#102C26] dark:bg-[#D6B981]'
                      : 'bg-[#286652]/80 dark:bg-[#D6B981]/70'
                  )}
                  style={{ height: `${(d.count / maxDay) * 100}%` }}
                />
              </div>
              <span
                className={cn(
                  'truncate text-[11px]',
                  d.isToday
                    ? 'font-semibold text-[#102C26] dark:text-[#F7F4EB]'
                    : 'text-[#5B6D66] dark:text-[#96A49E]'
                )}
              >
                {d.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      <ReadingPlans />
    </div>
  );
}
