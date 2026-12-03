'use client';

import React, { useState } from 'react';
import { Download, CheckCircle2, Smartphone } from 'lucide-react';
import { usePWAInstall } from '@/hooks/use-pwa-install';
import type { Dictionary } from '@/lib/i18n/types';
import { Sheet } from '@/components/ui/Sheet';

interface PWAInstallControlProps {
  t: Dictionary;
}

export function PWAInstallControl({ t }: PWAInstallControlProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="flex items-center gap-3 text-sm text-[#286652] dark:text-[#D6B981]">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>{t.settings.pwaInstalledNote}</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#102C26] px-5 py-2.5 text-sm font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] whitespace-nowrap shrink-0 dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2CA99]"
      >
        <Download className="h-4 w-4" />
        {t.settings.pwaInstallCta}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8D1BE] bg-[#F7F4EB] px-4 py-2.5 text-sm font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] whitespace-nowrap shrink-0 dark:border-[#2B3430] dark:bg-[#1E2421] dark:text-[#F2EFE6] dark:hover:bg-[#27302C]"
        >
          <Smartphone className="h-4 w-4" />
          {t.settings.pwaIosGuideTitle}
        </button>

        <Sheet
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title={t.settings.pwaIosGuideTitle}
          closeLabel={t.settings.cancel}
        >
          <ol className="space-y-3 text-sm leading-relaxed text-[#3A4A44] dark:text-[#B8C4BE]">
            <li>1. {t.settings.pwaIosGuideStep1}</li>
            <li>2. {t.settings.pwaIosGuideStep2}</li>
          </ol>
        </Sheet>
      </>
    );
  }

  return (
    <p className="text-sm leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
      {t.settings.pwaBrowserNote}
    </p>
  );
}
