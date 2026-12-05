'use client';

import React, { useMemo, useState } from 'react';
import { Search, Check } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { useReaderAyati } from '@/components/providers/AyatiProvider';
import { cn } from '@/lib/utils';
import { normalizeSearch } from '@/lib/quran/runtime-provider';
import {referenceCatalog} from '@/lib/quran/reference-catalog';

interface SurahPickerSheetProps {
  open: boolean;
  onClose: () => void;
}

export function SurahPickerSheet({ open, onClose }: SurahPickerSheetProps) {
  const { adapter, activeSurahNumber, selectSurah, locale, t } = useReaderAyati();
  const [query, setQuery] = useState('');

  const surahs = useMemo(() => {
    const list = adapter.listSurahs();
    const q = normalizeSearch(query);
    if (!q) return list;
    return list.filter((s) =>
      normalizeSearch(`${s.number} ${s.transliteration} ${s.arabicName} ${s.localizedName[locale]}`).includes(q)
    );
  }, [adapter, query, locale]);

  const references=useMemo(()=>referenceCatalog(adapter),[adapter]);
  const exact = references.getReference(normalizeSearch(query));
  const jumpLabel = locale === 'ar' ? 'انتقل إلى الآية' : locale === 'fr' ? 'Aller au verset' : 'Jump to ayah';

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t.reader.chooseSurah}
      subtitle={`${adapter.listSurahs().length} · ${t.reader.ayahCounter}: 6,236`}
      closeLabel={t.settings.cancel}
    >
      <div className="space-y-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7B75] dark:text-[#8E9D96]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.discover.searchPlaceholder}
            aria-label={t.reader.chooseSurah}
            className="ayati-input min-h-[44px] w-full rounded-xl border py-2.5 ps-10 pe-11 text-sm placeholder:text-[#768680] dark:placeholder:text-[#7F8E88] [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t.discover.searchClear}
              className="absolute end-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#5A6C65] hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#9AA8A2] dark:hover:bg-[#232B27] dark:focus-visible:ring-[#D6B981]"
            >
              ×
            </button>
          )}
        </div>

        {exact && (
          <button
            type="button"
            className="min-h-[44px] w-full rounded-xl bg-[#286652] px-4 py-3 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#1F5141] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2C999] dark:focus-visible:ring-[#D6B981] dark:focus-visible:ring-offset-[#161A18]"
            onClick={() => {
              selectSurah(exact.surahNumber, exact.ayahNumber);
              onClose();
            }}
          >
            {jumpLabel} {exact.id}
          </button>
        )}
        <label className="flex items-center justify-between gap-3 text-sm font-medium text-[#102C26] dark:text-[#F2EFE6]">
          <span>{t.reader.juzLabel}</span>
          <select
            aria-label={t.reader.juzLabel}
            className="ayati-select min-h-11 rounded-xl border px-3 text-sm font-medium"
            value=""
            onChange={(e) => {
              if (!e.target.value) return;
              const target = references.listReferences().find(a=>a.juzNumber===Number(e.target.value));
              if (target) {
                selectSurah(target.surahNumber, target.ayahNumber);
                onClose();
              }
            }}
          >
            <option value="">—</option>
            {Array.from({ length: 30 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
        </label>
        <ul className="divide-y divide-[#E7E2D4] dark:divide-[#262E2A]">
          {surahs.map((surah) => {
            const isSelected = surah.number === activeSurahNumber;
            return (
              <li key={surah.number}>
                <button
                  type="button"
                  onClick={() => {
                    selectSurah(surah.number, 1);
                    setQuery('');
                    onClose();
                  }}
                  className={cn(
                    'flex min-h-[64px] w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-start transition-colors hover:bg-[#EFECE1]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:hover:bg-[#1E2421] dark:focus-visible:ring-[#D6B981]',
                    isSelected && 'bg-[#EFECE1]/90 dark:bg-[#1E2421]'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-xs font-semibold tabular-nums transition-colors',
                        isSelected
                          ? 'border-[#286652] bg-[#286652] text-[#F7F4EB] dark:border-[#D6B981] dark:bg-[#D6B981] dark:text-[#102C26]'
                          : 'border-[#DDD6C3] bg-[#EFECE1] text-[#286652] dark:border-[#34403A] dark:bg-[#232B27] dark:text-[#D6B981]'
                      )}
                    >
                      {surah.number}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                        {surah.localizedName[locale]}
                      </p>
                      <p className="mt-0.5 text-xs text-[#5A6C65] dark:text-[#96A49E]">
                        {surah.revelationPlace === 'meccan'
                          ? t.reader.meccan
                          : t.reader.medinan}
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">
                          {surah.totalAyahCount} {t.reader.ayahCounter}
                        </span>
                        <span aria-hidden="true"> · </span>
                        {t.reader.juzLabel} {surah.juzStart}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      dir="rtl"
                      lang="ar"
                      translate="no"
                      className="quran-script text-lg text-[#102C26] dark:text-[#E8DFC8]"
                    >
                      {surah.arabicName}
                    </span>
                    {isSelected && (
                      <Check
                        className="h-4 w-4 text-[#286652] dark:text-[#D6B981]"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Sheet>
  );
}
