'use client';

import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  closeLabel?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  closeLabel = 'Close',
  children,
  maxWidthClass = 'md:max-w-xl',
}: SheetProps) {
  const dialogRef=useRef<HTMLDivElement>(null);
  const closeRef=useRef<HTMLButtonElement>(null);
  const closeHandler=useRef(onClose);
  const reduceMotion=useReducedMotion();
  useEffect(()=>{closeHandler.current=onClose;},[onClose]);
  useEffect(()=>{
    if(!open)return;
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const frame=window.requestAnimationFrame(()=>closeRef.current?.focus());
    const handleKeyDown=(event:KeyboardEvent)=>{
      if(event.key==='Escape'){event.preventDefault();closeHandler.current();return;}
      if(event.key!=='Tab')return;
      const items=Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')??[])
        .filter(el=>el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden'&&el.tabIndex>=0);
      if(!items.length){event.preventDefault();dialogRef.current?.focus();return;}
      const first=items[0],last=items[items.length-1],active=document.activeElement;
      if(event.shiftKey&&(active===first||!items.includes(active as HTMLElement))){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&(active===last||!items.includes(active as HTMLElement))){event.preventDefault();first.focus();}
    };
    window.addEventListener('keydown',handleKeyDown);
    return()=>{window.cancelAnimationFrame(frame);window.removeEventListener('keydown',handleKeyDown);if(previous?.isConnected)previous.focus();};
  },[open]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6"
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion?0:0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#102C26]/45 backdrop-blur-[2px] dark:bg-black/65"
          />

          <motion.div
            initial={{ opacity: 0, y: reduceMotion?0:24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduceMotion?0:20 }}
            transition={{ duration: reduceMotion?0:0.22, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              'relative z-10 flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-[#E2DCCB] bg-[#F7F4EB] text-[#102C26] shadow-2xl dark:border-[#2B3430] dark:bg-[#161A18] dark:text-[#F2EFE6] md:rounded-3xl',
              maxWidthClass
            )}
          >
            {/* Mobile grab handle */}
            <div className="flex justify-center pt-3 md:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-[#D2CBB6] dark:bg-[#34403A]" />
            </div>

            <div className="flex items-start justify-between gap-4 border-b border-[#E2DCCB] px-5 py-4 dark:border-[#2B3430]">
              <div className="min-w-0">
                <h2 className="text-base font-semibold tracking-tight text-[#102C26] dark:text-[#F7F4EB]">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-[#54665F] dark:text-[#9AA8A2]">
                    {subtitle}
                  </p>
                )}
              </div>

              <button
                type="button"
                ref={closeRef}
                onClick={onClose}
                aria-label={closeLabel}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#4D5E58] transition-colors hover:bg-[#EFECE1] hover:text-[#102C26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#9AA8A2] dark:hover:bg-[#1E2421] dark:hover:text-[#F7F4EB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 pb-safe">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
