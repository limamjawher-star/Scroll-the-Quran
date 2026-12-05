'use client';

import { useReaderAyati } from '@/components/providers/AyatiProvider';
import { TANZIL_SOURCE, TRANSLATION_EDITIONS } from '@/lib/quran/source-info';
import type { Locale } from '@/lib/i18n/types';
import type { AyatiLocalSnapshot } from '@/lib/storage/types';
import type { AyahRecord } from '@/lib/quran/types';

export function QuranSourceCredit() {
  const { locale } = useReaderAyati();
  return <QuranSourceCreditDisplay locale={locale} />;
}

export function QuranSourceCreditDisplay({ locale }: { locale: Locale }) {
  const label =
    locale === 'ar'
      ? 'النص القرآني: مشروع تنزيل'
      : locale === 'fr'
        ? 'Texte coranique : projet Tanzil'
        : 'Quran text: Tanzil Project';
  return (
    <a
      href={TANZIL_SOURCE.url}
      target="_blank"
      rel="noreferrer"
      className="inline-block rounded text-[11px] text-[#64766F] transition-colors hover:text-[#102C26] hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#9AA8A2] dark:hover:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]"
    >
      {label} · Uthmani 1.1
    </a>
  );
}

export function VerseTranslation({ ayah, className }: { ayah: AyahRecord; className?: string }) {
  const { locale, snapshot } = useReaderAyati();
  return (
    <VerseTranslationDisplay
      ayah={ayah}
      className={className}
      locale={locale}
      preferences={snapshot.preferences}
    />
  );
}

export function VerseTranslationDisplay({
  ayah,
  className,
  locale,
  preferences,
}: {
  ayah: AyahRecord;
  className?: string;
  locale: Locale;
  preferences: AyatiLocalSnapshot['preferences'];
}) {
  if (!preferences.showTranslation) return null;
  const language = preferences.translationLanguage;
  const edition = TRANSLATION_EDITIONS[language];
  const footnotes = ayah.translationFootnotes?.[language];
  const footnoteLabel =
    locale === 'ar'
      ? 'حواشي الترجمة'
      : locale === 'fr'
        ? 'Notes de traduction'
        : 'Translation footnotes';
  return (
    <div className={className} lang={language} dir="ltr" translate="no">
      <p className="whitespace-pre-wrap break-words [text-wrap:pretty]">
        {ayah.translation[language]}
      </p>
      <a
        href={edition.url}
        target="_blank"
        rel="noreferrer"
        className="mt-2.5 inline-block rounded text-[11px] leading-relaxed text-[#64766F] transition-colors hover:text-[#102C26] hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#9AA8A2] dark:hover:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]"
      >
        {edition.name} · v{edition.version} · QuranEnc.com
      </a>
      {footnotes && (
        <details className="mt-3 rounded-xl border border-[#E2DCCB] bg-[#FBF9F4]/70 px-3.5 py-1 text-start text-xs leading-relaxed dark:border-[#2B3430] dark:bg-[#1B211E]">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium text-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#D6B981] dark:focus-visible:ring-[#D6B981]">
            {footnoteLabel}
          </summary>
          <p className="whitespace-pre-wrap break-words border-t border-[#E8E2D2] py-2.5 text-[#41534D] dark:border-[#262E2A] dark:text-[#BAC6C0]">
            {footnotes}
          </p>
        </details>
      )}
    </div>
  );
}
