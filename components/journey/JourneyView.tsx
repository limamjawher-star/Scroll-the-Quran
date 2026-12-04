'use client';

import React from 'react';
import { ArrowUpRight, CheckCircle2, Check } from 'lucide-react';
import { useAyati } from '@/components/providers/AyatiProvider';
import { getLocalDateKey, calculatePlanProgressPercent } from '@/lib/domain/journey';
import { cn } from '@/lib/utils';
import { goalSuggestion, readingSuggestions } from '@/lib/domain/discovery';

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
    startOrAdvancePlan,
    selectSurah,
  } = useAyati();

  const plans = adapter.listReadingPlans();
  const goalReached = todayReadCount >= snapshot.preferences.dailyAyahGoal;
  const weekly=Array.from({length:7},(_,i)=>{const date=new Date();date.setDate(date.getDate()-6+i);const key=getLocalDateKey(date);return {key,label:new Intl.DateTimeFormat(locale,{weekday:'short'}).format(date),count:snapshot.progress.dailyHistory[key]?.length??0};});
  const weekLabel=locale==='ar'?'آخر ٧ أيام':locale==='fr'?'Les 7 derniers jours':'Last 7 days';
  const maxDay=Math.max(1,...weekly.map(d=>d.count));
  const suggestion=goalSuggestion(snapshot.progress,snapshot.preferences.dailyAyahGoal);
  const daily=readingSuggestions(adapter,snapshot);
  const labels={
    en:{today:'Your next reading',remaining:'remaining today',done:'Daily goal reached',end:'You have reached the end of the Quran. Choose where to read next.',open:'Read sequence',suggest:'Suggested daily goal',basis:'Based on your last seven completed days of local activity, not your faith or reading ability.',apply:'Use suggested goal',note:'A flexible reading suggestion, not a religious obligation.'},
    fr:{today:'Votre prochaine lecture',remaining:'restants aujourd’hui',done:'Objectif du jour atteint',end:'Vous avez atteint la fin du Coran. Choisissez votre prochaine lecture.',open:'Lire la séquence',suggest:'Objectif quotidien suggéré',basis:'Selon vos sept derniers jours complets d’activité locale, sans jugement de votre foi ni de votre niveau.',apply:'Adopter cet objectif',note:'Une suggestion de lecture flexible, sans obligation religieuse.'},
    ar:{today:'قراءتك القادمة',remaining:'متبقية اليوم',done:'تم تحقيق هدف اليوم',end:'وصلت إلى نهاية القرآن. اختر موضع القراءة التالي.',open:'اقرأ المقطع',suggest:'هدف يومي مقترح',basis:'بناءً على نشاطك المحلي في الأيام السبعة الماضية، دون تقييم إيمانك أو قدرتك على القراءة.',apply:'اعتمد الهدف المقترح',note:'اقتراح قراءة مرن وليس واجباً دينياً.'},
  }[locale];

  return (
    <div className="ayati-editorial-page mx-auto w-full max-w-5xl space-y-10 px-5 py-8 pb-28 sm:px-8 md:py-10 md:pb-12">
      {/* Header */}
      <header className="max-w-2xl space-y-2">
        <h1 className="ayati-editorial-heading text-[#102C26] dark:text-[#F7F4EB]">
          {t.journey.title}
        </h1>
        <p className="text-sm leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
          {t.journey.subtitle}
        </p>
      </header>

      <section className="rounded-3xl bg-[#102C26] p-6 text-[#F7F4EB]" aria-label={labels.today}>
        <h2 className="text-lg font-semibold">{labels.today}</h2>
        {daily.sequence.length>0?<><p className="mt-2 text-sm text-[#E4DCC6]">{daily.remaining} {t.journey.ayahsUnit} · {labels.remaining}</p><p className="mt-4 text-xl font-semibold" dir="ltr">{daily.sequence[0].id} – {daily.sequence.at(-1)?.id}</p><button type="button" onClick={()=>selectSurah(daily.sequence[0].surahNumber,daily.sequence[0].ayahNumber)} className="mt-5 min-h-11 rounded-xl bg-[#D6B981] px-5 font-semibold text-[#102C26]">{labels.open}</button></>:<p className="mt-3 text-sm">{daily.remaining===0?labels.done:labels.end}</p>}
        <p className="mt-4 text-xs leading-relaxed text-[#E4DCC6]">{labels.note}</p>
      </section>
      {/* Daily Progress & Habit Rhythm */}
      <section
        aria-label={t.journey.todayProgress}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        {/* Daily Ring Summary */}
        <div className="flex flex-col justify-between ayati-surface rounded-3xl p-6 dark:border-[#28312D] dark:bg-[#1B211E] lg:col-span-7">
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            {/* Pure CSS Conic Progress Ring */}
            <div
              className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(#286652 ${dailyGoalPercent}%, rgba(160, 154, 134, 0.22) ${dailyGoalPercent}% 100%)`,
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

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#286652] dark:text-[#D6B981]">
                {t.journey.todayProgress}
              </p>
              <h2 className="text-lg font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                <span className="tabular-nums">{todayReadCount}</span>{' '}
                {t.journey.ayahsToday}
              </h2>
              {goalReached && (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#286652] dark:text-[#D6B981]">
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
                      'min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0',
                      active
                        ? 'bg-[#102C26] text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]'
                        : 'border border-[#E2DCCB] bg-[#F7F4EB] text-[#4A5C56] hover:border-[#286652] dark:border-[#2B3430] dark:bg-[#161A18] dark:text-[#A4B2AC]'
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
          <div className="flex flex-col justify-between ayati-surface rounded-3xl p-6 dark:border-[#28312D] dark:bg-[#1B211E]">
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

          <div className="flex flex-col justify-between ayati-surface rounded-3xl p-6 dark:border-[#28312D] dark:bg-[#1B211E]">
            <p className="text-xs font-medium text-[#5B6D66] dark:text-[#96A49E]">
              {t.journey.totalReadLabel}
            </p>
            <p className="mt-3 text-3xl font-bold tabular-nums text-[#102C26] dark:text-[#F7F4EB]">
              {snapshot.progress.visitedAyahIds.length}{' '}
              <span className="text-sm font-medium text-[#5B6D66] dark:text-[#96A49E]">
                {t.journey.ayahsUnit}
              </span>
            </p>
          </div>
        </div>
      </section>

      {suggestion.reason==='recent-history'&&<section className="ayati-surface rounded-3xl p-5" aria-label={labels.suggest}><h2 className="font-semibold">{labels.suggest}</h2><p className="mt-2 text-xl font-semibold">{suggestion.goal} {t.journey.ayahsUnit}</p><p className="mt-2 text-xs leading-relaxed opacity-80">{labels.basis}</p>{suggestion.goal!==snapshot.preferences.dailyAyahGoal&&<button type="button" onClick={()=>updatePreferences({dailyAyahGoal:suggestion.goal})} className="mt-4 min-h-11 rounded-xl border border-[#D8D1BE] px-4 text-sm font-semibold">{labels.apply}</button>}</section>}
      <section className="ayati-surface rounded-3xl p-5 sm:p-6" aria-label={weekLabel}>
        <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-semibold">{weekLabel}</h2><span className="text-xs text-[#5B6D66] dark:text-[#96A49E]">{weekly.reduce((sum,d)=>sum+d.count,0)} {t.journey.ayahsUnit}</span></div>
        <div className="mt-5 grid grid-cols-7 gap-2">{weekly.map(d=><div key={d.key} className="flex min-w-0 flex-col items-center gap-2" aria-label={d.label+': '+d.count}><span className="text-xs tabular-nums">{d.count}</span><div className="flex h-16 w-full max-w-10 items-end overflow-hidden rounded-lg bg-[#EFECE1] dark:bg-[#303A34]"><div className="w-full rounded-md bg-[#286652] dark:bg-[#D6B981]" style={{height:(d.count/maxDay*100)+'%'}}/></div><span className="truncate text-[10px] text-[#5B6D66] dark:text-[#96A49E]">{d.label}</span></div>)}</div>
      </section>
      {/* Structured Reading Plans */}
      <section aria-label={t.journey.plansHeading} className="space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-[#102C26] dark:text-[#F7F4EB]">
            {t.journey.plansHeading}
          </h2>
          <p className="text-sm text-[#54665F] dark:text-[#9AA8A2]">
            {t.journey.plansSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {plans.map((plan) => {
            const enrollment = snapshot.planEnrollments.find(
              (e) => e.planId === plan.id
            );
            const completed = enrollment?.completedSessions ?? 0;
            const percent = calculatePlanProgressPercent(
              enrollment,
              plan.totalSessions
            );
            const isComplete = completed >= plan.totalSessions;
            const targetSurah =
              plan.surahNumbers[completed % plan.surahNumbers.length] ?? 1;

            return (
              <article
                key={plan.id}
                className="flex flex-col justify-between ayati-surface rounded-2xl p-6 dark:border-[#28312D] dark:bg-[#1B211E]"
              >
                <div>
                  <p className="text-xs font-medium text-[#5B6D66] dark:text-[#96A49E]">
                    <span className="tabular-nums">{plan.totalSessions}</span>{' '}
                    {t.journey.daysUnit}
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">
                      ~{plan.estimatedMinutesPerDay} min
                    </span>
                  </p>

                  <h3 className="mt-2 text-base font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                    {plan.title[locale]}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-[#4D5E58] dark:text-[#A4B2AC]">
                    {plan.description[locale]}
                  </p>

                  {/* Progress Bar */}
                  <div className="mt-5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs tabular-nums text-[#5B6D66] dark:text-[#96A49E]">
                      <span>
                        {completed} / {plan.totalSessions}{' '}
                        {t.journey.dayProgress}
                      </span>
                      <span>{percent}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E8E2D2] dark:bg-[#27302C]">
                      <div
                        className="h-full rounded-full bg-[#286652] transition-[width] duration-300 dark:bg-[#D6B981]"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[#EAE4D4] pt-4 dark:border-[#262E2A]">
                  <button
                    type="button"
                    onClick={() => selectSurah(targetSurah, 1)}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#102C26] px-4 py-2 text-xs font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] whitespace-nowrap shrink-0 dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2CA99]"
                  >
                    <span>
                      {enrollment ? t.journey.resumePlan : t.journey.startPlan}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  {!isComplete ? (
                    <button
                      type="button"
                      onClick={() =>
                        startOrAdvancePlan(plan.id, plan.totalSessions)
                      }
                      className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#D8D1BE] px-3.5 py-2 text-xs font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] whitespace-nowrap shrink-0 dark:border-[#2E3833] dark:text-[#F2EFE6] dark:hover:bg-[#242C28]"
                    >
                      +1
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#286652] dark:text-[#D6B981]">
                      <Check className="h-4 w-4" aria-hidden="true" />
                      {t.journey.completedLabel}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Transparent Freemium Model Preview (Zero Active Payments in Phase 1) */}
      <section
        aria-label={t.journey.plusHeading}
        className="ayati-surface rounded-3xl p-6 sm:p-8 dark:border-[#28312D] dark:bg-[#1B211E]"
      >
        <div className="max-w-2xl space-y-1.5">
          <h2 className="text-lg font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {t.journey.plusHeading}
          </h2>
          <p className="text-sm text-[#54665F] dark:text-[#9AA8A2]">
            {t.journey.plusSubtitle}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-3 border-t border-[#E6E0CE] pt-4 dark:border-[#28312D]">
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                {t.journey.freeTierTitle}
              </h3>
              <span className="text-xs font-semibold tabular-nums text-[#286652] dark:text-[#D6B981]">
                $0
              </span>
            </div>
            <ul className="space-y-2 text-sm text-[#455650] dark:text-[#AEBBB5]">
              <li>Complete Quran reading & vertical scroll flow</li>
              <li>Verified translations, essential tafsir & recitations</li>
              <li>Bookmarks, private reflections, progress & basic plans</li>
            </ul>
          </div>

          <div className="space-y-3 border-t border-[#E6E0CE] pt-4 dark:border-[#28312D]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                {t.journey.plusTierTitle}
              </h3>
              <span className="text-xs font-medium tabular-nums text-[#5B6D66] dark:text-[#96A49E]">
                {t.journey.plusPriceMonthly} · {t.journey.plusPriceAnnual}
              </span>
            </div>
            <ul className="space-y-2 text-sm text-[#455650] dark:text-[#AEBBB5]">
              <li>Advanced memorization & Arabic vocabulary revision</li>
              <li>Personalized study journeys & advanced study notebooks</li>
              <li>Optional source-grounded AI discovery (strictly verified)</li>
            </ul>
            <p className="pt-1 text-xs text-[#6B7B75] dark:text-[#8E9D96]">
              {t.journey.plusComingSoon} · {t.journey.freeAlwaysNote}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
