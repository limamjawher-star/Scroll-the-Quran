import type { Metadata } from 'next';
import Link from 'next/link';
import { publicChapters, publicIndexConfig } from '@/lib/quran/public-content';
import { PublicHeader } from '@/components/public/PublicHeader';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { origin, index } = publicIndexConfig();
  return {
    title: 'Explore the Quran — AYATI',
    description:
      'Browse all 114 surahs and open Quran verses with English and French translations.',
    robots: { index, follow: index },
    alternates: origin ? { canonical: origin + '/quran' } : undefined,
  };
}

export default function QuranDirectory() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-5xl space-y-6 px-5 pt-8 pb-16">
        <header className="space-y-1.5">
          <h1 className="ayati-editorial-heading font-serif text-4xl text-[#102C26] dark:text-[#F7F4EB]">
            Explore the Quran
          </h1>
          <p className="text-sm tabular-nums text-[#54665F] dark:text-[#9AA8A2]">
            All 114 surahs · 6,236 ayahs
          </p>
        </header>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {publicChapters().map((s) => (
            <Link
              className="ayati-surface flex items-center justify-between gap-3 rounded-2xl p-4 transition-colors hover:border-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:hover:border-[#D6B981] dark:focus-visible:ring-[#D6B981]"
              key={s.number}
              href={`/quran/${s.number}`}
            >
              <div className="min-w-0">
                <span className="text-xs tabular-nums text-[#54665F] dark:text-[#9AA8A2]">
                  {s.number} · {s.totalAyahCount} ayahs
                </span>
                <h2 className="mt-1 truncate text-base font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                  {s.transliteration}
                </h2>
              </div>
              <span
                dir="rtl"
                lang="ar"
                className="quran-script shrink-0 text-xl text-[#102C26] dark:text-[#F5F1E6]"
              >
                {s.arabicName}
              </span>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
