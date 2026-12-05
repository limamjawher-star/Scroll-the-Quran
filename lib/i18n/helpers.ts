import type { Direction, Locale } from './types';

export const SUPPORTED_LOCALES: readonly Locale[] = ['en', 'ar', 'fr'] as const;

export const DEFAULT_LOCALE: Locale = 'en';

export function isSupportedLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function getDirection(locale: Locale): Direction {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export function formatAyahReference(
  surahNumber: number,
  ayahNumber: number,
  locale: Locale = 'en'
): string {
  if (locale === 'ar') {
    return `${surahNumber}:${ayahNumber}`;
  }
  return `${surahNumber}:${ayahNumber}`;
}

export function getLocalizedLocaleName(locale: Locale): string {
  switch (locale) {
    case 'ar':
      return 'العربية';
    case 'fr':
      return 'Français';
    case 'en':
    default:
      return 'English';
  }
}
