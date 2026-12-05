'use client';

import React, { useState } from 'react';
import {
  Check,
  Download,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useAyati } from '@/components/providers/AyatiProvider';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { PWAInstallControl } from '@/components/pwa/PWAInstallControl';
import { RestoreBackupPanel } from './RestoreBackupPanel';
import { CloudBackupPanel } from './CloudBackupPanel';
import { OfflineReadiness } from '@/components/pwa/OfflineReadiness';
import type { Locale } from '@/lib/i18n/types';
import type { ArabicFontScale, ThemePreference } from '@/lib/storage/types';
import { cn } from '@/lib/utils';
import { TANZIL_SOURCE, TRANSLATION_TERMS } from '@/lib/quran/source-info';

export function SettingsView() {
  const {
    adapter,
    snapshot,
    locale,
    t,
    setLocale,
    setTheme,
    setArabicFontScale,
    updatePreferences,
    openOnboarding,
    exportLocalDataJson,
    resetAllLocalData,
  } = useAyati();

  const [confirmingReset, setConfirmingReset] = useState(false);
  const [exportedDone, setExportedDone] = useState(false);

  const registry = adapter.getSourceRegistry();

  const handleExport = () => {
    const json = exportLocalDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ayati-local-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportedDone(true);
    window.setTimeout(() => setExportedDone(false), 2000);
  };

  return (
    <div className="ayati-editorial-page mx-auto w-full max-w-4xl space-y-7 px-5 py-8 pb-28 sm:px-8 md:py-10 md:pb-12">
      <header className="max-w-2xl space-y-2">
        <h1 className="ayati-editorial-heading text-[#102C26] dark:text-[#F7F4EB]">
          {t.settings.title}
        </h1>
        <p className="text-sm leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
          {t.settings.subtitle}
        </p>
      </header>

      {/* Appearance & Language */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-4 ayati-surface rounded-3xl p-6 dark:border-[#28312D] dark:bg-[#1B211E]">
          <h2 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {t.settings.appearanceHeading}
          </h2>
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

        <div className="space-y-4 ayati-surface rounded-3xl p-6 dark:border-[#28312D] dark:bg-[#1B211E]">
          <h2 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {t.settings.languageHeading}
          </h2>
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
      </section>

      {/* Reading Typography & Display */}
      <section className="space-y-6 ayati-surface rounded-3xl p-6 dark:border-[#28312D] dark:bg-[#1B211E]">
        <h2 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
          {t.settings.readingHeading}
        </h2>

        <div className="space-y-3">
          <p className="text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
            {t.settings.arabicSizeLabel}
          </p>
          <SegmentedControl<ArabicFontScale>
            value={snapshot.preferences.arabicFontScale}
            onChange={setArabicFontScale}
            ariaLabel={t.settings.arabicSizeLabel}
            fullWidth
            options={[
              { value: 'sm', label: t.settings.sizes.sm },
              { value: 'md', label: t.settings.sizes.md },
              { value: 'lg', label: t.settings.sizes.lg },
              { value: 'xl', label: t.settings.sizes.xl },
            ]}
          />
        </div>

        <div className="space-y-3">
          <p className="text-xs font-medium">{locale==='ar'?'لغة الترجمة':locale==='fr'?'Langue de traduction':'Translation language'}</p>
          <SegmentedControl<'en' | 'fr'> value={snapshot.preferences.translationLanguage} onChange={language=>updatePreferences({translationLanguage:language})} ariaLabel={locale==='ar'?'لغة الترجمة':locale==='fr'?'Langue de traduction':'Translation language'} fullWidth options={[{value:'en',label:'English'},{value:'fr',label:'Français'}]} />
        </div>
        <div className="divide-y divide-[#EAE4D4] border-t border-[#EAE4D4] dark:divide-[#262E2A] dark:border-[#262E2A]">
          <div className="flex items-center justify-between gap-4 py-4">
            <span className="text-sm font-medium text-[#102C26] dark:text-[#F2EFE6]">
              {t.settings.translationToggleLabel}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={snapshot.preferences.showTranslation}
              aria-label={t.settings.translationToggleLabel}
              onClick={() =>
                updatePreferences({
                  showTranslation: !snapshot.preferences.showTranslation,
                })
              }
              className={cn(
                'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors',
                snapshot.preferences.showTranslation
                  ? 'bg-[#286652] dark:bg-[#D6B981]'
                  : 'bg-[#D5CEBC] dark:bg-[#313C37]'
              )}
            >
              <span
                className={cn(
                  'inline-block h-5 w-5 rounded-full bg-[#F7F4EB] shadow-xs transition-transform dark:bg-[#161A18]',
                  snapshot.preferences.showTranslation
                    ? 'translate-x-6 rtl:-translate-x-6'
                    : 'translate-x-1 rtl:-translate-x-1'
                )}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-medium text-[#102C26] dark:text-[#F2EFE6]">
                {t.settings.focusModeLabel}
              </p>
              <p className="mt-0.5 text-xs text-[#5A6C65] dark:text-[#96A49E]">
                {t.settings.focusModeHint}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={snapshot.preferences.focusMode}
              aria-label={t.settings.focusModeLabel}
              onClick={() =>
                updatePreferences({ focusMode: !snapshot.preferences.focusMode })
              }
              className={cn(
                'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors',
                snapshot.preferences.focusMode
                  ? 'bg-[#286652] dark:bg-[#D6B981]'
                  : 'bg-[#D5CEBC] dark:bg-[#313C37]'
              )}
            >
              <span
                className={cn(
                  'inline-block h-5 w-5 rounded-full bg-[#F7F4EB] shadow-xs transition-transform dark:bg-[#161A18]',
                  snapshot.preferences.focusMode
                    ? 'translate-x-6 rtl:-translate-x-6'
                    : 'translate-x-1 rtl:-translate-x-1'
                )}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Onboarding & PWA Install */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="flex flex-col justify-between space-y-4 ayati-surface rounded-3xl p-6 dark:border-[#28312D] dark:bg-[#1B211E]">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
              {t.settings.onboardingHeading}
            </h2>
            <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
              {t.onboarding.noAccountNote}
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={openOnboarding}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8D1BE] bg-[#F7F4EB] px-4 py-2.5 text-sm font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] whitespace-nowrap shrink-0 dark:border-[#2E3833] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:bg-[#232B27]"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              {t.settings.replayOnboarding}
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-4 ayati-surface rounded-3xl p-6 dark:border-[#28312D] dark:bg-[#1B211E]">
          <h2 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {t.settings.pwaHeading}
          </h2>
          <div>
            <PWAInstallControl t={t} />
            <div className="mt-4"><OfflineReadiness /></div>
          </div>
        </div>
      </section>

      {/* Quran Authenticity & Source Registry */}
      <section className="space-y-5 ayati-surface rounded-3xl p-6 dark:border-[#28312D] dark:bg-[#1B211E]">
        <div className="flex items-start gap-3">
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-[#286652] dark:text-[#D6B981]"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
              {t.settings.authenticityHeading}
            </h2>
            <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
              {t.settings.authenticityIntro}
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#EAE4D4] border-t border-[#EAE4D4] dark:divide-[#262E2A] dark:border-[#262E2A]">
          {registry.map((entry) => (
            <div key={entry.id} className="space-y-1 py-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                  {entry.name}
                </p>
                <span className="text-xs font-medium text-[#286652] dark:text-[#D6B981]">
                  {entry.integrationPhase}
                </span>
              </div>
              <p className="text-xs text-[#54665F] dark:text-[#9AA8A2]">
                {entry.licenseNotes}
              </p>
              <p className="text-[11px] text-[#71827B] dark:text-[#84938D]">
                <a href={entry.providerUrl} className="underline" target="_blank" rel="noreferrer">{entry.providerUrl}</a> · {entry.version} · {entry.attributionRequired}
              </p>
            </div>
          ))}
        </div>
        <details className="text-xs leading-relaxed">
          <summary className="cursor-pointer py-2">Tanzil — copyright &amp; source integrity</summary>
          <p className="break-all">SHA-256: {TANZIL_SOURCE.sha256}</p>
          <pre className="mt-2 whitespace-pre-wrap break-words font-sans">{TANZIL_SOURCE.notice}</pre>
        </details>
        <a href={TRANSLATION_TERMS} target="_blank" rel="noreferrer" className="text-xs underline">QuranEnc — publication terms / feedback</a>
      </section>

      <section className="ayati-surface rounded-3xl p-5 space-y-3"><h2 className="text-sm font-semibold">{locale==='ar'?'آياتي على الويب':locale==='fr'?'AYATI sur le web':'AYATI on the web'}</h2><div className="flex flex-wrap gap-4 text-sm"><a className="underline" href="/about">{locale==='ar'?'حول آياتي':locale==='fr'?'À propos':'About AYATI'}</a><a className="underline" href="/quran">{locale==='ar'?'فهرس القرآن':locale==='fr'?'Index du Coran':'Quran directory'}</a></div></section>
      <section className="ayati-surface rounded-3xl p-5 space-y-2"><h2 className="text-sm font-semibold">{locale==='ar'?'عضوية آياتي':locale==='fr'?'Abonnement AYATI':'AYATI membership'}</h2><p className="text-xs">{locale==='ar'?'القراءة المجانية متاحة. الاشتراك المدفوع غير مفعّل.':locale==='fr'?'Lecture gratuite. Abonnement payant non activé.':'Free reading is available. Paid membership is not active.'}</p><a href="/pricing" className="inline-block py-2 text-sm underline">{locale==='ar'?'عرض الخطط':locale==='fr'?'Voir les offres':'View membership plans'}</a></section>
      <RestoreBackupPanel />
      <CloudBackupPanel />
      {/* Privacy, Local Storage & Sync Blueprint */}
      <section className="space-y-5 ayati-surface rounded-3xl p-6 dark:border-[#28312D] dark:bg-[#1B211E]">
        <div className="space-y-1.5">
          <h2 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {t.settings.syncHeading}
          </h2>
          <p className="text-xs font-semibold text-[#286652] dark:text-[#D6B981]">
            {t.settings.syncStatusLocal}
          </p>
          <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
            {t.settings.syncNote}
          </p>
        </div>

        <div className="space-y-4 border-t border-[#EAE4D4] pt-5 dark:border-[#262E2A]">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
              {t.settings.privacyHeading}
            </h3>
            <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
              {t.settings.privacyNote}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8D1BE] bg-[#F7F4EB] px-4 py-2 text-xs font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] whitespace-nowrap shrink-0 dark:border-[#2E3833] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:bg-[#232B27]"
            >
              {exportedDone ? (
                <Check className="h-4 w-4 text-[#286652] dark:text-[#D6B981]" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {t.settings.exportData}
            </button>

            {!confirmingReset ? (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[#8B3A3A] transition-colors hover:bg-[#8B3A3A]/10 whitespace-nowrap shrink-0 dark:text-[#E08A8A]"
              >
                <RotateCcw className="h-4 w-4" />
                {t.settings.resetData}
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#8B3A3A]/30 bg-[#8B3A3A]/5 px-3.5 py-2 text-xs">
                <span className="text-[#7A2F2F] dark:text-[#E5A3A3]">
                  {t.settings.resetConfirmPrompt}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void resetAllLocalData();
                    setConfirmingReset(false);
                  }}
                  className="min-h-[36px] rounded-lg bg-[#8B3A3A] px-3 py-1 font-semibold text-white hover:bg-[#722B2B]"
                >
                  {t.settings.resetConfirmAction}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="min-h-[36px] rounded-lg px-2.5 py-1 font-medium text-[#4D5E58] hover:bg-[#EFECE1] dark:text-[#A4B2AC] dark:hover:bg-[#242C28]"
                >
                  {t.settings.cancel}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
