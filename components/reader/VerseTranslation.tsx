'use client';

import { useAyati } from '@/components/providers/AyatiProvider';
import { TANZIL_SOURCE, TRANSLATION_EDITIONS } from '@/lib/quran/verified-provider';
import type { AyahRecord } from '@/lib/quran/types';

export function QuranSourceCredit() {
  const { locale } = useAyati();
  const label = locale === 'ar' ? 'النص القرآني: مشروع تنزيل' : locale === 'fr' ? 'Texte coranique : projet Tanzil' : 'Quran text: Tanzil Project';
  return <a href={TANZIL_SOURCE.url} target="_blank" rel="noreferrer" className="text-[11px] underline underline-offset-2 text-[#64766F] dark:text-[#9AA8A2]">{label} · Uthmani 1.1</a>;
}

export function VerseTranslation({ ayah, className }: { ayah: AyahRecord; className?: string }) {
  const { locale, snapshot } = useAyati();
  if (!snapshot.preferences.showTranslation) return null;
  const language = snapshot.preferences.translationLanguage;
  const edition = TRANSLATION_EDITIONS[language];
  const footnotes = ayah.translationFootnotes?.[language];
  const footnoteLabel = locale === 'ar' ? 'حواشي الترجمة' : locale === 'fr' ? 'Notes de traduction' : 'Translation footnotes';
  return (
    <div className={className} lang={language} dir="ltr" translate="no">
      <p className="whitespace-pre-wrap break-words [text-wrap:pretty]">{ayah.translation[language]}</p>
      <a href={edition.url} target="_blank" rel="noreferrer" className="mt-2 block text-[11px] leading-relaxed text-[#64766F] underline underline-offset-2 dark:text-[#9AA8A2]">{edition.name} · v{edition.version} · QuranEnc.com</a>
      {footnotes && (
        <details className="mt-3 text-start text-xs leading-relaxed">
          <summary className="cursor-pointer py-2">{footnoteLabel}</summary>
          <p className="whitespace-pre-wrap break-words">{footnotes}</p>
        </details>
      )}
    </div>
  );
}
