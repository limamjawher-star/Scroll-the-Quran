'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import {
  Bookmark,
  BookOpen,
  Compass,
  Moon,
  Route,
  Settings,
  Sun,
} from 'lucide-react';
import { useReaderAyati, type AppSection } from '@/components/providers/AyatiProvider';
import { BrandMark } from '@/components/ui/BrandMark';
import { ImmersiveReader } from '@/components/reader/ImmersiveReader';
import { DeepStudySheet } from '@/components/reader/DeepStudyPanel';




import { OnboardingModal } from '@/components/onboarding/OnboardingModal';
import { OfflineBanner } from '@/components/pwa/OfflineBanner';
import { cn } from '@/lib/utils';

const SectionLoading = () => <div role="status" aria-label="Loading" className="mx-auto mt-12 h-2 w-24 animate-pulse rounded-full bg-[#D8D1BE] motion-reduce:animate-none dark:bg-[#3B4841]" />;
const DiscoverView = dynamic(() => import('@/components/discover/DiscoverView').then(m=>m.DiscoverView),{loading:SectionLoading});
const JourneyView = dynamic(() => import('@/components/journey/JourneyView').then(m=>m.JourneyView),{loading:SectionLoading});
const SavedView = dynamic(() => import('@/components/saved/SavedView').then(m=>m.SavedView),{loading:SectionLoading});
const SettingsView = dynamic(() => import('@/components/settings/SettingsView').then(m=>m.SettingsView),{loading:SectionLoading});

interface NavDestination {
  id: Exclude<AppSection, 'settings'>;
  labelKey: 'read' | 'discover' | 'journey' | 'saved';
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_DESTINATIONS: readonly NavDestination[] = [
  { id: 'read', labelKey: 'read', icon: BookOpen },
  { id: 'discover', labelKey: 'discover', icon: Compass },
  { id: 'journey', labelKey: 'journey', icon: Route },
  { id: 'saved', labelKey: 'saved', icon: Bookmark },
] as const;

export function AppShell() {
  const {
    activeSection,
    setActiveSection,
    t,
    locale,
    resolvedTheme,
    setTheme,
    todayReadCount,
    snapshot,
    persistenceError,
    contentStatus,
    dismissContentError,
  } = useReaderAyati();

  const persistenceWarning =
    locale === 'ar'
      ? 'تعذر على التخزين المحلي حفظ آخر تغيير. صدّر نسخة احتياطية قبل الإغلاق.'
      : locale === 'fr'
        ? 'Le stockage local n’a pas pu enregistrer votre dernière modification. Exportez une sauvegarde avant de fermer.'
        : 'Local storage could not save your latest change. Export a backup before closing.';

  const toggleQuickTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="flex min-h-dvh w-full bg-[#F7F4EB] text-[#102C26] dark:bg-[#161A18] dark:text-[#F2EFE6]">
      {/* Tablet Slim Rail (768px–1023px) & Desktop Editorial Sidebar (>=1024px) */}
      <aside
        aria-label="Primary navigation"
        className="sticky top-0 hidden h-dvh shrink-0 flex-col justify-between border-e border-[#E4DEC9] bg-[#F3EFE4] py-6 dark:border-[#242C28] dark:bg-[#191E1C] md:flex md:w-[76px] md:items-center lg:w-[256px] lg:items-stretch lg:px-4"
      >
        <div className="flex flex-col gap-7">
          {/* Brand Lockup */}
          <button
            type="button"
            onClick={() => setActiveSection('read')}
            className="flex items-center justify-center gap-3 rounded-xl px-2 py-1 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] lg:justify-start"
          >
            <BrandMark size="md" />
            <div className="hidden min-w-0 lg:block">
              <span className="block text-base font-bold tracking-tight text-[#102C26] dark:text-[#F7F4EB]">
                {t.brand.name}
              </span>
              <span className="block text-[11px] font-medium tracking-tight text-[#5A6C65] whitespace-nowrap dark:text-[#96A49E]">
                {t.brand.tagline}
              </span>
            </div>
          </button>

          {/* 4 Primary Destinations */}
          <nav className="flex flex-col gap-1.5" aria-label="Main sections">
            {PRIMARY_DESTINATIONS.map((dest) => {
              const Icon = dest.icon;
              const isActive = activeSection === dest.id;
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => setActiveSection(dest.id)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={t.nav[dest.labelKey]}
                  className={cn(
                    'flex min-h-[46px] items-center justify-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] lg:justify-start',
                    isActive
                      ? 'bg-[#102C26] text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]'
                      : 'text-[#4A5C56] hover:bg-[#E9E4D4] hover:text-[#102C26] dark:text-[#9AA8A2] dark:hover:bg-[#222A26] dark:hover:text-[#F7F4EB]'
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="hidden lg:inline">{t.nav[dest.labelKey]}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Stack */}
        <div className="flex flex-col gap-2 border-t border-[#E4DEC9] pt-4 dark:border-[#242C28]">
          {/* Quiet Today Counter (Desktop only) */}
          <div className="hidden px-3 pb-2 text-xs text-[#5A6C65] dark:text-[#96A49E] lg:block">
            <span className="font-semibold tabular-nums text-[#102C26] dark:text-[#F7F4EB]">
              {todayReadCount}/{snapshot.preferences.dailyAyahGoal}
            </span>{' '}
            {t.journey.ayahsToday}
          </div>

          <button
            type="button"
            onClick={toggleQuickTheme}
            aria-label={
              resolvedTheme === 'dark'
                ? t.settings.themeLight
                : t.settings.themeDark
            }
            className="flex min-h-[44px] items-center justify-center gap-3 rounded-xl px-3 text-sm font-medium text-[#4A5C56] transition-colors hover:bg-[#E9E4D4] hover:text-[#102C26] dark:text-[#9AA8A2] dark:hover:bg-[#222A26] dark:hover:text-[#F7F4EB] lg:justify-start"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-5 w-5 shrink-0" />
            ) : (
              <Moon className="h-5 w-5 shrink-0" />
            )}
            <span className="hidden whitespace-nowrap lg:inline">
              {resolvedTheme === 'dark'
                ? t.settings.themeLight
                : t.settings.themeDark}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('settings')}
            aria-current={activeSection === 'settings' ? 'page' : undefined}
            aria-label={t.nav.settings}
            className={cn(
              'flex min-h-[44px] items-center justify-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors whitespace-nowrap lg:justify-start',
              activeSection === 'settings'
                ? 'bg-[#102C26] text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]'
                : 'text-[#4A5C56] hover:bg-[#E9E4D4] hover:text-[#102C26] dark:text-[#9AA8A2] dark:hover:bg-[#222A26] dark:hover:text-[#F7F4EB]'
            )}
          >
            <Settings className="h-5 w-5 shrink-0" />
            <span className="hidden lg:inline">{t.nav.settings}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Stage */}
      <main className="min-w-0 flex-1">
        {contentStatus!=='idle'&&<div data-testid="chapter-content-status" role={contentStatus==='error'?'alert':'status'} className="flex items-center justify-center gap-3 border-b border-[#D8D1BE] px-4 py-2 text-center text-xs dark:border-[#303A34]">
          {contentStatus==='loading'?(locale==='ar'?'جارٍ التحقق من المحتوى…':locale==='fr'?'Vérification du contenu…':'Verifying Quran content…'):(locale==='ar'?'تعذر تحميل المحتوى. حاول اختيار الوجهة مرة أخرى.':locale==='fr'?'Impossible de charger le contenu. Sélectionnez à nouveau la destination.':'Content could not be loaded. Choose the destination again to retry.')}
          <button type="button" onClick={dismissContentError} className="min-h-11 rounded-lg border px-3">{t.settings.cancel}</button>
        </div>}
        {persistenceError && (
          <div
            role="alert"
            className="border-b border-[#8B3A3A]/30 bg-[#8B3A3A]/10 px-4 py-2.5 text-center text-xs font-medium text-[#7A2F2F] dark:border-[#E08A8A]/30 dark:bg-[#8B3A3A]/20 dark:text-[#F2C6C6]"
          >
            {persistenceWarning}
          </div>
        )}
        {activeSection !== 'read' && (
          <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#E2DCCB]/80 bg-[#F7F4EB]/95 px-4 backdrop-blur-md dark:border-[#2B3430]/90 dark:bg-[#161A18]/95 md:hidden">
            <button
              type="button"
              onClick={() => setActiveSection('read')}
              className="flex min-h-11 items-center gap-2.5 rounded-xl px-1.5 text-sm font-semibold tracking-tight text-[#102C26] transition-colors hover:bg-[#EFECE1]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#F7F4EB] dark:hover:bg-[#1E2421] dark:focus-visible:ring-[#D6B981]"
            >
              <BrandMark size="sm" />
              <span>{t.brand.name}</span>
            </button>
            {activeSection !== 'settings' && (
              <button
                type="button"
                aria-label={t.nav.settings}
                onClick={() => setActiveSection('settings')}
                className="grid h-11 w-11 place-items-center rounded-xl text-[#4D5E58] transition-colors hover:bg-[#EFECE1] hover:text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#9AA8A2] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]"
              >
                <Settings className="h-5 w-5" />
              </button>
            )}
          </div>
        )}
        {activeSection === 'read' && <ImmersiveReader />}
        {activeSection === 'discover' && <DiscoverView />}
        {activeSection === 'journey' && <JourneyView />}
        {activeSection === 'saved' && <SavedView />}
        {activeSection === 'settings' && <SettingsView />}
      </main>

      {/* Mobile Compact Bottom Tab Bar (< 768px — Scroll the Bible ergonomic thumb bar) */}
      <nav
        aria-label="Mobile navigation"
        className="ayati-mobile-nav fixed inset-x-0 bottom-0 z-30 border-t border-[#E4DEC9] bg-[#F7F4EB]/95 backdrop-blur-md dark:border-[#242C28] dark:bg-[#161A18]/95 md:hidden"
      >
        <div className="grid h-[60px] grid-cols-4 items-center px-2">
          {PRIMARY_DESTINATIONS.map((dest) => {
            const Icon = dest.icon;
            const isActive = activeSection === dest.id;
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => setActiveSection(dest.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]',
                  isActive
                    ? 'text-[#102C26] dark:text-[#D6B981]'
                    : 'text-[#667871] hover:text-[#102C26] dark:text-[#8A9993] dark:hover:text-[#F2EFE6]'
                )}
              >
                <span className="ayati-nav-icon grid h-7 w-11 place-items-center rounded-xl transition-colors">
                  <Icon className="h-[19px] w-[19px]" />
                </span>
                <span className="whitespace-nowrap leading-none">{t.nav[dest.labelKey]}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Deep Study Sheet (mobile/tablet & non-Read views) */}
      <DeepStudySheet />

      {/* Optional Skippable Onboarding Walkthrough */}
      <OnboardingModal />

      {/* Offline Status Indicator */}
      <OfflineBanner message={t.pwa.offlineBanner} />
    </div>
  );
}
