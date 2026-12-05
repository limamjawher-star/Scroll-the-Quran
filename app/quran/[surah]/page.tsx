import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { publicVerse, publicIndexConfig } from '@/lib/quran/public-content';
import { PublicHeader } from '@/components/public/PublicHeader';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ surah: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { surah } = await params;
  const s = publicVerse(surah, '1')?.chapter;
  const { origin, index } = publicIndexConfig();
  return s
    ? {
        title: `${s.transliteration} — Quran | AYATI`,
        description: `Explore all ${s.totalAyahCount} ayahs in ${s.transliteration}.`,
        robots: { index, follow: index },
        alternates: origin
          ? { canonical: `${origin}/quran/${s.number}` }
          : undefined,
      }
    : { robots: { index: false, follow: false } };
}

export default async function SurahPage({ params }: Props) {
  const { surah } = await params;
  const s = publicVerse(surah, '1')?.chapter;
  if (!s) notFound();

  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-3xl space-y-6 px-5 pt-8 pb-16">
        <Link
          href="/quran"
          className="inline-flex min-h-11 items-center rounded-lg text-sm font-medium text-[#286652] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#D6B981] dark:focus-visible:ring-[#D6B981]"
        >
          All surahs
        </Link>

        <header className="space-y-2">
          <h1 className="ayati-editorial-heading font-serif text-4xl text-[#102C26] dark:text-[#F7F4EB]">
            {s.transliteration}
          </h1>
          <p
            lang="ar"
            dir="rtl"
            className="quran-script text-3xl text-[#102C26] dark:text-[#F5F1E6]"
          >
            {s.arabicName}
          </p>
          <p className="text-sm tabular-nums text-[#54665F] dark:text-[#9AA8A2]">
            {s.totalAyahCount} ayahs
          </p>
        </header>

        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
          {Array.from({ length: s.totalAyahCount }, (_, i) => (
            <Link
              key={i}
              href={`/quran/${s.number}/${i + 1}`}
              className="ayati-surface flex min-h-11 items-center justify-center rounded-xl p-2 text-center text-sm font-medium tabular-nums text-[#102C26] transition-colors hover:border-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#F2EFE6] dark:hover:border-[#D6B981] dark:focus-visible:ring-[#D6B981]"
            >
              {s.number}:{i + 1}
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
