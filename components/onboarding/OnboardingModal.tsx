'use client';

import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { BrandMark } from '@/components/ui/BrandMark';
import { useReaderAyati } from '@/components/providers/AyatiProvider';
import type { Locale } from '@/lib/i18n/types';
import type { ThemePreference } from '@/lib/storage/types';
import { cn } from '@/lib/utils';

export function OnboardingModal() {
  const {
    onboardingOpen,
    closeOnboarding,
    snapshot,
    locale,
    t,
    setLocale,
    setTheme,
    updatePreferences,
  } = useReaderAyati();

  const [step, setStep] = useState<1 | 2 | 3>(1);

  const handleClose = (completed = false) => {
    setStep(1);
    closeOnboarding(completed);
  };

  const goalChoices = [
    { value: 3, label: t.onboarding.intent2Min },
    { value: 5, label: t.onboarding.intent5Min },
    { value: 10, label: t.onboarding.intent10Min },
    { value: 20, label: t.onboarding.intent20Min },
  ];

  return (
    <Sheet
      open={onboardingOpen}
      onClose={() => handleClose(false)}
      title={`${t.brand.name} · ${t.onboarding.stepLabel} ${step} / 3`}
      subtitle={t.brand.tagline}
      closeLabel={t.onboarding.skip}
      maxWidthClass="md:max-w-lg"
    >
      <div className="space-y-6">
        {step === 1 && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <BrandMark size="lg" />
              <div>
                <h3 className="text-lg font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                  {t.onboarding.step1Title}
                </h3>
                <p className="text-xs text-[#54665F] dark:text-[#9AA8A2]">
                  {t.brand.arabicName} · {t.brand.tagline}
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#455650] dark:text-[#B4C0BA]">
              {t.onboarding.step1Body}
            </p>

            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#102C26] dark:text-[#F2EFE6]">
                  {t.settings.languageHeading}
                </p>
                <SegmentedControl<Locale>
                  value={locale}
                  onChange={setLocale}
                  ariaLabel={t.settings.languageHeading}
                  fullWidth
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'ar', label: 'العربية' },
                    { value: 'fr', label: 'Français' },
                  ]}
                />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#102C26] dark:text-[#F2EFE6]">
                  {t.settings.appearanceHeading}
                </p>
                <SegmentedControl<ThemePreference>
                  value={snapshot.preferences.theme}
                  onChange={setTheme}
                  ariaLabel={t.settings.appearanceHeading}
                  fullWidth
                  options={[
                    { value: 'light', label: t.settings.themeLight },
                    { value: 'dark', label: t.settings.themeDark },
                    { value: 'system', label: t.settings.themeSystem },
                  ]}
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h3 className="text-lg font-semibold text-[#102C26] dark:text-[#F7F4EB]">
              {t.onboarding.step2Title}
            </h3>
            <p className="text-sm leading-relaxed text-[#455650] dark:text-[#B4C0BA]">
              {t.onboarding.step2Body}
            </p>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {goalChoices.map((choice) => {
                const active = snapshot.preferences.dailyAyahGoal === choice.value;
                return (
                  <button
                    key={choice.value}
                    type="button"
                    onClick={() =>
                      updatePreferences({ dailyAyahGoal: choice.value })
                    }
                    aria-pressed={active}
                    className={cn(
                      'flex min-h-[52px] items-center justify-center rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors',
                      active
                        ? 'border-[#102C26] bg-[#102C26] text-[#F7F4EB] dark:border-[#D6B981] dark:bg-[#D6B981] dark:text-[#102C26]'
                        : 'border-[#E2DCCB] bg-[#FBF9F4] text-[#102C26] hover:border-[#286652] dark:border-[#2B3430] dark:bg-[#1B211E] dark:text-[#F2EFE6]'
                    )}
                  >
                    {choice.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#286652]/12 text-[#286652] dark:bg-[#D6B981]/15 dark:text-[#D6B981]">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="text-lg font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                {t.onboarding.step3Title}
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-[#455650] dark:text-[#B4C0BA]">
              {t.onboarding.step3Body}
            </p>
            <p className="rounded-2xl border border-[#E2DCCB] bg-[#EFECE1]/60 p-4 text-xs text-[#4D5E58] dark:border-[#2B3430] dark:bg-[#1E2421] dark:text-[#A4B2AC]">
              {t.onboarding.noAccountNote}
            </p>
          </div>
        )}

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3 border-t border-[#E4DEC9] pt-4 dark:border-[#262E2A]">
          {step === 1 ? (
            <button
              type="button"
              onClick={() => handleClose(false)}
              className="min-h-[44px] rounded-xl px-3 text-xs font-semibold text-[#5A6C65] hover:text-[#102C26] dark:text-[#96A49E] dark:hover:text-[#F2EFE6]"
            >
              {t.onboarding.skip}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="min-h-[44px] rounded-xl px-4 text-xs font-semibold text-[#5A6C65] hover:bg-[#EFECE1] dark:text-[#96A49E] dark:hover:bg-[#1E2421]"
            >
              {t.onboarding.back}
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              className="min-h-[44px] rounded-xl bg-[#102C26] px-6 py-2.5 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] dark:bg-[#D6B981] dark:text-[#102C26]"
            >
              {t.onboarding.next}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleClose(true)}
              className="min-h-[44px] rounded-xl bg-[#102C26] px-6 py-2.5 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] dark:bg-[#D6B981] dark:text-[#102C26]"
            >
              {t.onboarding.finish}
            </button>
          )}
        </div>
      </div>
    </Sheet>
  );
}
