'use client';

import { useState } from 'react';
import { versePath } from '@/lib/quran/public-links';

export function ShareVerse({ id, title }: { id: string; title: string }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const path = versePath(id);

  async function share(native: boolean) {
    setBusy(true);
    setStatus('');
    try {
      const url = new URL(path, window.location.origin).href;
      if (native && navigator.share) {
        await navigator.share({ title, url });
        setStatus('Share menu completed.');
      } else {
        await navigator.clipboard.writeText(url);
        setStatus('Verse link copied.');
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) {
        setStatus('Sharing unavailable. You can copy the link below.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      data-no-print
      aria-label="Share this ayah"
      className="ayati-surface space-y-3 rounded-2xl p-5"
    >
      <div className="flex flex-wrap gap-2.5">
        <button
          disabled={busy}
          type="button"
          onClick={() => void share(false)}
          className="min-h-11 rounded-xl bg-[#102C26] px-4 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:opacity-50 dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2C999] dark:focus-visible:ring-[#D6B981]"
        >
          Copy verse link
        </button>
        <button
          disabled={busy}
          type="button"
          onClick={() => void share(true)}
          className="min-h-11 rounded-xl border border-[#D8D1BE] bg-[#F7F4EB] px-4 text-sm font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:opacity-50 dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:bg-[#232B27] dark:focus-visible:ring-[#D6B981]"
        >
          Share ayah
        </button>
        <button
          type="button"
          className="min-h-11 rounded-xl border border-[#D8D1BE] bg-[#F7F4EB] px-4 text-sm font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:bg-[#232B27] dark:focus-visible:ring-[#D6B981]"
          onClick={() => {
            const details = Array.from(
              document.querySelectorAll<HTMLDetailsElement>('[data-print-notice]')
            );
            const closed = details.filter((d) => !d.open);
            closed.forEach((d) => {
              d.open = true;
            });
            const restore = () =>
              closed.forEach((d) => {
                d.open = false;
              });
            window.addEventListener('afterprint', restore, { once: true });
            window.print();
          }}
        >
          Print / save verse card
        </button>
      </div>
      <p className="break-all text-xs text-[#54665F] dark:text-[#9AA8A2]">
        <a
          href={path}
          className="rounded underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]"
        >
          {path}
        </a>
      </p>
      {status && (
        <p
          role="status"
          className="text-sm font-medium text-[#286652] dark:text-[#D6B981]"
        >
          {status}
        </p>
      )}
    </section>
  );
}
