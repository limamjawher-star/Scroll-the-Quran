'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (next: T) => void;
  options: SegmentedOption<T>[];
  ariaLabel: string;
  className?: string;
  fullWidth?: boolean;
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  className,
  fullWidth = false,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center gap-1 rounded-xl bg-[#EFECE1] p-1 dark:bg-[#1E2421]',
        fullWidth && 'flex w-full',
        className
      )}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              'min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:focus-visible:ring-[#D6B981]',
              fullWidth && 'min-w-0 flex-1 whitespace-normal break-words px-1.5 text-center sm:px-3',
              isActive
                ? 'bg-[#F7F4EB] text-[#102C26] shadow-xs dark:bg-[#28312D] dark:text-[#F7F4EB]'
                : 'text-[#4D5E58] hover:text-[#102C26] dark:text-[#9BA8A2] dark:hover:text-[#F2EFE6]'
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
