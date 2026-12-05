import type { Metadata } from 'next';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PricingComparison } from '@/components/public/PricingComparison';

export const metadata: Metadata = {
  title: 'AYATI — Free and Plus membership',
  description:
    'Explore AYATI’s free Quran reading tools and proposed optional Plus membership.',
  robots: { index: false, follow: false },
};

export default function PricingPage() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-5xl space-y-8 px-5 pt-6 pb-16">
        <section className="mx-auto max-w-2xl space-y-4 py-6 text-center">
          <p className="text-xs font-semibold tracking-widest text-[#286652] dark:text-[#D6B981]">
            READ. UNDERSTAND. REFLECT.
          </p>
          <h1 className="ayati-editorial-heading font-serif text-4xl text-[#102C26] sm:text-5xl dark:text-[#F7F4EB]">
            The Quran stays free.
          </h1>
          <p className="text-sm leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
            Read, study and build your own library without a subscription. Plus
            is a future optional membership for additional learning tools.
          </p>
        </section>

        <PricingComparison />

        <section className="ayati-surface space-y-2 rounded-3xl p-6 sm:p-8">
          <h2 className="font-serif text-2xl text-[#102C26] dark:text-[#F7F4EB]">
            Membership questions
          </h2>
          <div className="divide-y divide-[#EAE4D4] dark:divide-[#262E2A]">
            <details className="py-1">
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]">
                Will I lose access to the Quran without Plus?
              </summary>
              <p className="pb-3 text-sm leading-relaxed text-[#455750] dark:text-[#A8B6B0]">
                No. Complete Quran reading and the current reading and library
                tools remain free.
              </p>
            </details>
            <details className="py-1">
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]">
                Can I subscribe today?
              </summary>
              <p className="pb-3 text-sm leading-relaxed text-[#455750] dark:text-[#A8B6B0]">
                Not yet. Payment processing, accounts, cancellation and renewal
                management require live certification before launch.
              </p>
            </details>
            <details className="py-1">
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]">
                Do I need an account to read?
              </summary>
              <p className="pb-3 text-sm leading-relaxed text-[#455750] dark:text-[#A8B6B0]">
                No. The reader continues to support guest use and device-local
                data.
              </p>
            </details>
          </div>
        </section>
      </main>
    </>
  );
}
