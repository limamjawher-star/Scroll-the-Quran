'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Lock } from 'lucide-react';
import {
  priceFor,
  formatPrice,
  annualSavingsCents,
  type BillingInterval,
} from '@/lib/domain/membership';
import { cn } from '@/lib/utils';

export function PricingComparison() {
  const [interval, setInterval] = useState<BillingInterval>('monthly');
  const free = [
    'Complete Quran — all 6,236 ayahs',
    'Published translations and available tafsir',
    'Bookmarks, collections and private reflections',
    'Reading plans and memorization practice',
    'Core offline Quran reader',
    'Guest access — no account required',
  ];
  const planned = [
    'Advanced learning journeys',
    'Enhanced vocabulary and study practice',
    'Advanced reading insights',
    'Additional personalization tools',
  ];

  return (
    <section className="space-y-7" aria-label="Membership plans">
      <div
        className="mx-auto flex w-fit gap-1 rounded-xl border border-[#DDD6C3] bg-[#EFECE1]/70 p-1 dark:border-[#2B3430] dark:bg-[#1B211E]"
        role="group"
        aria-label="Billing interval"
      >
        {(['monthly', 'annual'] as const).map((period) => {
          const active = interval === period;
          return (
            <button
              type="button"
              key={period}
              aria-pressed={active}
              onClick={() => setInterval(period)}
              className={cn(
                'min-h-11 rounded-lg px-5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]',
                active
                  ? 'bg-[#102C26] text-[#F7F4EB] dark:bg-[#D6B981] dark:text-[#102C26]'
                  : 'text-[#4A5C56] hover:text-[#102C26] dark:text-[#A4B2AC] dark:hover:text-[#F7F4EB]'
              )}
            >
              {period === 'monthly' ? 'Monthly' : 'Annual'}
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <article className="ayati-surface flex flex-col space-y-5 rounded-3xl p-6 sm:p-8">
          <div>
            <h2 className="font-serif text-3xl text-[#102C26] dark:text-[#F7F4EB]">
              Free
            </h2>
            <p className="mt-2 text-sm text-[#54665F] dark:text-[#9AA8A2]">
              The Quran and your everyday reading tools.
            </p>
          </div>
          <p className="text-4xl font-semibold tabular-nums text-[#102C26] dark:text-[#F7F4EB]">
            USD 0
          </p>
          <ul className="flex-1 space-y-3 text-sm text-[#2F433D] dark:text-[#CDD6D1]">
            {free.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <Check
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#286652] dark:text-[#D6B981]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <Link
            href="/"
            className="flex min-h-11 items-center justify-center rounded-xl bg-[#102C26] p-3 text-center text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2C999] dark:focus-visible:ring-[#D6B981]"
          >
            Start reading free
          </Link>
        </article>

        <article className="flex flex-col space-y-5 rounded-3xl bg-[#102C26] p-6 text-[#F7F4EB] sm:p-8 dark:border dark:border-[#286652]/60">
          <div>
            <p className="text-xs font-semibold tracking-widest text-[#D6B981]">
              PLANNED MEMBERSHIP
            </p>
            <h2 className="mt-2 font-serif text-3xl text-[#F7F4EB]">
              AYATI Plus
            </h2>
            <p className="mt-2 text-sm text-[#E4DCC6]">
              Optional future tools for deeper study.
            </p>
          </div>
          <div>
            <p
              data-testid="plus-price"
              className="text-4xl font-semibold tabular-nums text-[#F7F4EB]"
            >
              {formatPrice(priceFor(interval))}
            </p>
            <p className="mt-1 text-sm text-[#E4DCC6]">
              per {interval === 'monthly' ? 'month' : 'year'} · Proposed pricing
            </p>
            {interval === 'annual' && (
              <p className="mt-2 text-xs tabular-nums text-[#D6B981]">
                Proposed annual saving: {formatPrice(annualSavingsCents())}{' '}
                versus 12 monthly payments.
              </p>
            )}
          </div>
          <ul className="flex-1 space-y-3 text-sm text-[#E8E2D2]">
            {planned.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <Lock
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#D6B981]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="rounded-xl border border-[#D6B981]/60 p-3 text-center text-sm font-semibold text-[#F7F4EB]">
            Plus is not available for purchase yet
          </p>
          <p className="text-xs leading-relaxed text-[#B4C4BC]">
            No checkout, payment, trial or renewal is active. Features and
            prices may change before launch.
          </p>
        </article>
      </div>
    </section>
  );
}
