import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { publicVerse, publicIndexConfig } from '@/lib/quran/public-content';
import { versePath, readerPath } from '@/lib/quran/public-links';
import {
  TANZIL_SOURCE,
  TRANSLATION_EDITIONS,
  TRANSLATION_TERMS,
} from '@/lib/quran/source-info';
import { PublicHeader } from '@/components/public/PublicHeader';
import { ShareVerse } from '@/components/public/ShareVerse';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ surah: string; ayah: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const data = publicVerse(p.surah, p.ayah);
  if (!data) {
    return {
      title: 'Verse not found — AYATI',
      robots: { index: false, follow: false },
    };
  }
  const { verse, chapter } = data;
  const { origin, index } = publicIndexConfig();
  const title = `${chapter.transliteration} ${verse.id} — Quran | AYATI`;
  const description = `Read Quran ${verse.id} in Arabic with published English and French translations, source credits and a direct reading link.`;
  const url = origin ? origin + versePath(verse.id) : undefined;
  return {
    title,
    description,
    robots: { index, follow: index },
    alternates: url ? { canonical: url } : undefined,
    openGraph: {
      title,
      description,
      type: 'website',
      url,
      images: origin
        ? [
            {
              url: `${origin}/social-card`,
              width: 1200,
              height: 630,
              alt: 'AYATI Quran reader',
            },
          ]
        : undefined,
    },
    twitter: {
      card: origin ? 'summary_large_image' : 'summary',
      title,
      description,
      images: origin ? [`${origin}/social-card`] : undefined,
    },
  };
}

export default async function VersePage({ params }: Props) {
  const p = await params;
  const data = publicVerse(p.surah, p.ayah);
  if (!data) notFound();
  const { verse, chapter } = data;
  const previous =
    verse.ayahNumber > 1
      ? publicVerse(p.surah, String(verse.ayahNumber - 1))
      : null;
  const next =
    verse.ayahNumber < chapter.totalAyahCount
      ? publicVerse(p.surah, String(verse.ayahNumber + 1))
      : null;

  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-3xl space-y-6 px-5 pt-6 pb-16">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[#54665F] dark:text-[#9AA8A2]"
        >
          <Link
            href="/quran"
            className="inline-flex min-h-11 items-center rounded underline underline-offset-4 hover:text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:hover:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]"
          >
            Quran
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/quran/${chapter.number}`}
            className="inline-flex min-h-11 items-center rounded underline-offset-4 hover:text-[#102C26] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:hover:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]"
          >
            {chapter.transliteration}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="tabular-nums font-medium text-[#102C26] dark:text-[#F7F4EB]">
            {verse.id}
          </span>
        </nav>

        <article
          data-print-verse
          className="ayati-surface space-y-7 rounded-3xl p-6 sm:p-10"
        >
          <div className="text-center">
            <p
              lang="ar"
              dir="rtl"
              className="quran-script text-2xl text-[#102C26] dark:text-[#F5F1E6]"
            >
              {chapter.arabicName}
            </p>
            <h1 className="mt-2 font-serif text-3xl text-[#102C26] dark:text-[#F7F4EB]">
              {chapter.transliteration} —{' '}
              <span className="tabular-nums">{verse.id}</span>
            </h1>
            <p className="mt-2 text-xs tabular-nums text-[#54665F] dark:text-[#9AA8A2]">
              Juz {verse.juzNumber} · Mushaf page {verse.pageNumber}
            </p>
          </div>

          <div className="ayati-reader-ornament mx-auto w-fit" aria-hidden="true">
            <span />
          </div>

          <p
            lang="ar"
            dir="rtl"
            translate="no"
            className="quran-script whitespace-pre-wrap break-words text-center text-3xl leading-[2.2] text-[#102C26] sm:text-4xl dark:text-[#F5F1E6]"
          >
            {verse.arabicText}
          </p>

          <p className="text-center text-xs text-[#54665F] dark:text-[#9AA8A2]">
            Quran text:{' '}
            <a
              className="rounded underline underline-offset-4 hover:text-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:hover:text-[#D6B981] dark:focus-visible:ring-[#D6B981]"
              href={TANZIL_SOURCE.url}
            >
              Tanzil Project
            </a>{' '}
            · Uthmani 1.1
          </p>

          {(['en', 'fr'] as const).map((lang) => (
            <section
              key={lang}
              lang={lang}
              className="space-y-3 border-t border-[#E6DFCD] pt-6 dark:border-[#29322D]"
            >
              <h2 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                {lang === 'en'
                  ? 'English translation'
                  : 'Traduction française'}
              </h2>
              <p
                translate="no"
                className="whitespace-pre-wrap break-words font-serif text-lg leading-relaxed text-[#2F433D] dark:text-[#CDD6D1]"
              >
                {verse.translation[lang]}
              </p>
              {verse.translationFootnotes?.[lang] && (
                <details
                  className="rounded-xl bg-[#F3EFE2] px-3.5 py-2 text-sm text-[#41534D] dark:bg-[#161B18] dark:text-[#B4C0BA]"
                  data-print-notice
                >
                  <summary className="cursor-pointer py-1 font-medium text-[#102C26] dark:text-[#F7F4EB]">
                    {lang === 'en'
                      ? 'Publisher footnotes'
                      : 'Notes de l’éditeur'}
                  </summary>
                  <p className="mt-1 whitespace-pre-wrap leading-relaxed">
                    {verse.translationFootnotes[lang]}
                  </p>
                </details>
              )}
              <p className="text-xs text-[#54665F] dark:text-[#9AA8A2]">
                <a
                  className="rounded underline underline-offset-4 hover:text-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:hover:text-[#D6B981] dark:focus-visible:ring-[#D6B981]"
                  href={TRANSLATION_EDITIONS[lang].url}
                >
                  {TRANSLATION_EDITIONS[lang].name}
                </a>{' '}
                · v{TRANSLATION_EDITIONS[lang].version} · QuranEnc ·{' '}
                <a
                  href={TRANSLATION_TERMS}
                  className="rounded underline underline-offset-4 hover:text-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:hover:text-[#D6B981] dark:focus-visible:ring-[#D6B981]"
                >
                  Terms
                </a>
              </p>
            </section>
          ))}

          <details
            className="rounded-xl bg-[#F3EFE2] px-3.5 py-2 text-xs text-[#41534D] dark:bg-[#161B18] dark:text-[#B4C0BA]"
            data-print-notice
          >
            <summary className="cursor-pointer py-1 font-medium text-[#102C26] dark:text-[#F7F4EB]">
              Original Quran source notice
            </summary>
            <p className="mt-1.5 whitespace-pre-wrap break-words leading-relaxed">
              {TANZIL_SOURCE.notice}
            </p>
          </details>
        </article>

        <ShareVerse
          id={verse.id}
          title={`${chapter.transliteration} ${verse.id} — AYATI`}
        />

        <Link
          href={readerPath(verse.id)}
          className="flex min-h-11 items-center justify-center rounded-xl bg-[#286652] p-4 text-center text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#1F5141] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2C999] dark:focus-visible:ring-[#D6B981]"
        >
          Read in AYATI
        </Link>

        <nav
          aria-label="Adjacent verses"
          className="flex items-center justify-between gap-3 text-sm"
        >
          {previous ? (
            <Link
              href={versePath(previous.verse.id)}
              className="inline-flex min-h-11 items-center rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-4 font-medium tabular-nums text-[#102C26] transition-colors hover:border-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#303A34] dark:bg-[#1B211E] dark:text-[#F2EFE6] dark:hover:border-[#D6B981] dark:focus-visible:ring-[#D6B981]"
            >
              Previous · {previous.verse.id}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={versePath(next.verse.id)}
              className="inline-flex min-h-11 items-center rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-4 font-medium tabular-nums text-[#102C26] transition-colors hover:border-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#303A34] dark:bg-[#1B211E] dark:text-[#F2EFE6] dark:hover:border-[#D6B981] dark:focus-visible:ring-[#D6B981]"
            >
              Next · {next.verse.id}
            </Link>
          )}
        </nav>
      </main>
    </>
  );
}
