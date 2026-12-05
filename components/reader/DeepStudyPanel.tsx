'use client';

import React from 'react';
import { X } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { useReaderAyati } from '@/components/providers/AyatiProvider';
import { useMediaQuery } from '@/hooks/use-media-query';
import dynamic from 'next/dynamic';
const DeepStudyContent = dynamic(() => import('./DeepStudyContent').then(m=>m.DeepStudyContent),{loading:()=> <div role="status" aria-label="Loading" className="mx-auto my-8 h-2 w-24 rounded-full bg-[#D8D1BE]"/>});

/**
 * Mobile & Tablet bottom sheet for Deep Study.
 * Only mounts when the desktop docked split-pane is NOT active, preventing duplicate DOM IDs.
 */
export function DeepStudySheet() {
  const { studyOpen, closeDeepStudy, activeSection, t } = useReaderAyati();
  const isDesktopXl = useMediaQuery('(min-width: 1280px)');

  if (!studyOpen || (isDesktopXl && activeSection === 'read')) {
    return null;
  }

  return (
    <Sheet
      open={studyOpen}
      onClose={closeDeepStudy}
      title={t.study.title}
      closeLabel={t.reader.closeStudy}
      maxWidthClass="md:max-w-2xl"
    >
      <DeepStudyContent />
    </Sheet>
  );
}

/**
 * Docked desktop side-inspector panel for Deep Study next to the vertical reader.
 * Only mounts at >= 1280px inside the Read view.
 */
export function DeepStudyDesktopDock() {
  const { studyOpen, closeDeepStudy, t } = useReaderAyati();
  const isDesktopXl = useMediaQuery('(min-width: 1280px)');

  if (!studyOpen || !isDesktopXl) return null;

  return (
    <aside
      aria-label={t.study.title}
      className="flex h-dvh w-[420px] shrink-0 flex-col border-s border-[#E2DCCB] bg-[#F4F0E5] dark:border-[#262E2A] dark:bg-[#191E1C]"
    >
      <div className="flex h-14 items-center justify-between border-b border-[#E2DCCB] px-6 dark:border-[#262E2A]">
        <h2 className="text-sm font-semibold tracking-tight text-[#102C26] dark:text-[#F7F4EB]">
          {t.study.title}
        </h2>
        <button
          type="button"
          onClick={closeDeepStudy}
          aria-label={t.reader.closeStudy}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-[#4D5E58] transition-colors hover:bg-[#E7E2D4] hover:text-[#102C26] dark:text-[#9AA8A2] dark:hover:bg-[#232B27] dark:hover:text-[#F7F4EB]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <DeepStudyContent />
      </div>
    </aside>
  );
}
