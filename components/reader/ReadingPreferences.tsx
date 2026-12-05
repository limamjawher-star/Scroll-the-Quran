'use client';

import { useReaderAyati } from '@/components/providers/AyatiProvider';
import { Sheet } from '@/components/ui/Sheet';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { ArabicFontScale, ThemePreference } from '@/lib/storage/types';
import { cn } from '@/lib/utils';

export function ReadingPreferences({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { locale, t, snapshot, updatePreferences, setArabicFontScale, setTheme } =
    useReaderAyati();
  const p = snapshot.preferences;
  const labels = {
    en: {
      title: 'Reading preferences',
      translation: 'Translation',
      arabic: 'Arabic only',
      font: 'Arabic text size',
      focus: 'Focus mode',
      focusHint: 'Hides peripheral navigation rails while reading.',
      appearance: 'Appearance',
    },
    fr: {
      title: 'Préférences de lecture',
      translation: 'Traduction',
      arabic: 'Arabe uniquement',
      font: 'Taille du texte arabe',
      focus: 'Mode concentration',
      focusHint: 'Masque les repères périphériques pendant la lecture.',
      appearance: 'Apparence',
    },
    ar: {
      title: 'تفضيلات القراءة',
      translation: 'الترجمة',
      arabic: 'العربية فقط',
      font: 'حجم الخط العربي',
      focus: 'وضع التركيز',
      focusHint: 'يخفف العناصر الجانبية أثناء القراءة.',
      appearance: 'المظهر',
    },
  }[locale];

  return (
    <Sheet open={open} onClose={onClose} title={labels.title} closeLabel={t.settings.cancel}>
      <div className="space-y-6">
        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold tracking-wide text-[#54665F] dark:text-[#9AA8A2]">
            {labels.translation}
          </h3>
          <SegmentedControl<'ar' | 'en' | 'fr'>
            value={p.showTranslation ? p.translationLanguage : 'ar'}
            onChange={(v) =>
              updatePreferences(
                v === 'ar'
                  ? { showTranslation: false }
                  : { showTranslation: true, translationLanguage: v }
              )
            }
            options={[
              { value: 'ar', label: labels.arabic },
              { value: 'en', label: 'English' },
              { value: 'fr', label: 'Français' },
            ]}
            ariaLabel={labels.translation}
            fullWidth
          />
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold tracking-wide text-[#54665F] dark:text-[#9AA8A2]">
            {labels.font}
          </h3>
          <SegmentedControl<ArabicFontScale>
            value={p.arabicFontScale}
            onChange={setArabicFontScale}
            options={[
              { value: 'sm', label: 'A' },
              { value: 'md', label: 'A+' },
              { value: 'lg', label: 'A++' },
              { value: 'xl', label: 'A+++' },
            ]}
            ariaLabel={labels.font}
            fullWidth
          />
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold tracking-wide text-[#54665F] dark:text-[#9AA8A2]">
            {labels.appearance}
          </h3>
          <SegmentedControl<ThemePreference>
            value={p.theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: t.settings.themeLight },
              { value: 'dark', label: t.settings.themeDark },
              { value: 'system', label: t.settings.themeSystem },
            ]}
            ariaLabel={labels.appearance}
            fullWidth
          />
        </div>

        <button
          type="button"
          aria-label={labels.focus}
          aria-describedby="reading-prefs-focus-hint"
          aria-pressed={p.focusMode}
          onClick={() => updatePreferences({ focusMode: !p.focusMode })}
          className="ayati-surface flex min-h-14 w-full items-center justify-between gap-4 rounded-2xl px-4 py-3 text-start transition-colors hover:border-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:hover:border-[#D6B981] dark:focus-visible:ring-[#D6B981]"
        >
          <div>
            <span className="block text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
              {labels.focus}
            </span>
            <span
              id="reading-prefs-focus-hint"
              className="mt-0.5 block text-xs text-[#54665F] dark:text-[#9AA8A2]"
            >
              {labels.focusHint}
            </span>
          </div>
          <span
            aria-hidden="true"
            className={cn(
              'relative h-7 w-12 shrink-0 rounded-full transition-colors',
              p.focusMode ? 'bg-[#286652] dark:bg-[#D6B981]' : 'bg-[#D5CEBC] dark:bg-[#313C37]'
            )}
          >
            <span
              className={cn(
                'absolute top-1 h-5 w-5 rounded-full bg-[#F7F4EB] shadow-xs transition-all dark:bg-[#161A18]',
                p.focusMode ? 'end-1' : 'start-1'
              )}
            />
          </span>
        </button>
      </div>
    </Sheet>
  );
}
