import Link from 'next/link';
import { BrandMark } from '@/components/ui/BrandMark';

export function PublicHeader() {
  return (
    <header className="border-b border-[#E6DFCD]/80 dark:border-[#242D28]">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4">
        <Link
          href="/about"
          className="inline-flex min-h-11 items-center gap-2.5 rounded-xl px-1 text-base font-semibold tracking-[.16em] text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]"
        >
          <BrandMark size="sm" />
          <span>AYATI</span>
        </Link>
        <nav
          aria-label="Public navigation"
          className="flex flex-wrap items-center gap-3 text-sm"
        >
          <Link
            href="/pricing"
            className="inline-flex min-h-11 items-center rounded-xl px-2 font-medium text-[#41534D] underline-offset-4 transition-colors hover:text-[#102C26] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#B4C0BA] dark:hover:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]"
          >
            Membership
          </Link>
          <Link
            href="/quran"
            className="inline-flex min-h-11 items-center rounded-xl px-2 font-medium text-[#41534D] underline-offset-4 transition-colors hover:text-[#102C26] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#B4C0BA] dark:hover:text-[#F7F4EB] dark:focus-visible:ring-[#D6B981]"
          >
            Quran
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-xl bg-[#102C26] px-4 py-2.5 font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2C999] dark:focus-visible:ring-[#D6B981]"
          >
            Open reader
          </Link>
        </nav>
      </div>
    </header>
  );
}
