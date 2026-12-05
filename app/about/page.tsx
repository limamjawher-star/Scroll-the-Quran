import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { publicIndexConfig } from '@/lib/quran/public-content';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { origin, index } = publicIndexConfig();
  const title = 'AYATI — Read. Understand. Reflect.';
  const description =
    'A quiet Quran reading companion with authentic Arabic text, published translations, private reflections and reading plans.';
  return {
    title,
    description,
    robots: { index, follow: index },
    alternates: origin ? { canonical: origin + '/about' } : undefined,
    openGraph: {
      title,
      description,
      type: 'website',
      url: origin ? origin + '/about' : undefined,
      images: origin
        ? [
            {
              url: origin + '/social-card',
              width: 1200,
              height: 630,
              alt: 'AYATI — Read. Understand. Reflect.',
            },
          ]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: origin ? [origin + '/social-card'] : undefined,
    },
  };
}

export default function AboutPage() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-5xl space-y-10 px-5 pt-8 pb-16">
        <section className="rounded-[2rem] bg-[#102C26] px-7 py-12 text-[#F7F4EB] sm:px-12 sm:py-20 dark:border dark:border-[#286652]/60">
          <p className="text-xs font-semibold tracking-widest text-[#D6B981]">
            A QUIET MOMENT WITH THE QURAN
          </p>
          <h1 className="mt-5 max-w-2xl font-serif text-4xl leading-tight sm:text-6xl">
            Read. Understand. Reflect.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#E4DCC6]">
            An immersive Quran reader for everyday life. Explore the original
            Arabic text, published translations and thoughtful study tools, at
            your own pace.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-xl bg-[#D6B981] px-6 py-3 text-sm font-semibold text-[#102C26] transition-colors hover:bg-[#E2C999] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EB]"
            >
              Start reading
            </Link>
            <Link
              href="/quran"
              className="inline-flex min-h-11 items-center rounded-xl border border-[#D6B981]/80 px-6 py-3 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#1B3F37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EB]"
            >
              Explore the Quran
            </Link>
          </div>
        </section>

        <section
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          aria-label="Reading features"
        >
          {[
            [
              'Read at your pace',
              'All 114 surahs and 6,236 ayahs in an immersive vertical reader.',
            ],
            [
              'Understand the text',
              'Published English and French translations, with original source attribution.',
            ],
            [
              'Keep a personal library',
              'Save passages, write private reflections and revisit them on your device.',
            ],
            [
              'Build a reading habit',
              'Flexible reading sessions and self-assessed memorization practice.',
            ],
            [
              'Read offline',
              'After a successful initial offline download, the core Quran reader works without internet.',
            ],
            [
              'No account required',
              'Guest reading and local personal-library features remain available.',
            ],
          ].map(([title, body]) => (
            <article key={title} className="ayati-surface rounded-3xl p-6">
              <h2 className="text-lg font-semibold text-[#102C26] dark:text-[#F7F4EB]">
                {title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#455750] dark:text-[#A8B6B0]">
                {body}
              </p>
            </article>
          ))}
        </section>

        <section className="ayati-surface rounded-3xl p-6 sm:p-8">
          <h2 className="font-serif text-2xl text-[#102C26] dark:text-[#F7F4EB]">
            Explore a passage
          </h2>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <Link
              className="inline-flex min-h-11 items-center rounded-xl border border-[#D8D1BE] bg-[#F7F4EB] px-4 font-medium text-[#102C26] transition-colors hover:border-[#286652] hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:border-[#D6B981] dark:focus-visible:ring-[#D6B981]"
              href="/quran/1"
            >
              Al-Fatihah
            </Link>
            <Link
              className="inline-flex min-h-11 items-center rounded-xl border border-[#D8D1BE] bg-[#F7F4EB] px-4 font-medium tabular-nums text-[#102C26] transition-colors hover:border-[#286652] hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:border-[#D6B981] dark:focus-visible:ring-[#D6B981]"
              href="/quran/2/255"
            >
              2:255
            </Link>
            <Link
              className="inline-flex min-h-11 items-center rounded-xl border border-[#D8D1BE] bg-[#F7F4EB] px-4 font-medium text-[#102C26] transition-colors hover:border-[#286652] hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:border-[#D6B981] dark:focus-visible:ring-[#D6B981]"
              href="/quran/112"
            >
              Surah 112
            </Link>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
            Arabic source: Tanzil Project. Published translations: QuranEnc.
            Individual verse pages include edition credits and available
            publisher footnotes.
          </p>
        </section>
      </main>
    </>
  );
}
