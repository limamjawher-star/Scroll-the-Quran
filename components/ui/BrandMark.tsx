'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Geometric AYATI brand emblem built with pure CSS geometry
 * (two concentric 45-degree rotated squares evoking an eight-point star).
 */
export function BrandMark({ size = 'md', className }: BrandMarkProps) {
  const dimensions =
    size === 'sm'
      ? 'h-7 w-7 rounded-lg'
      : size === 'lg'
        ? 'h-12 w-12 rounded-2xl'
        : 'h-9 w-9 rounded-xl';

  const starBox =
    size === 'sm'
      ? 'h-3.5 w-3.5'
      : size === 'lg'
        ? 'h-6 w-6'
        : 'h-4.5 w-4.5';

  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center bg-[#102C26] text-[#D6B981] dark:bg-[#1E2421] dark:ring-1 dark:ring-[#D6B981]/30',
        dimensions,
        className
      )}
    >
      <span
        className={cn(
          'absolute rounded-[2px] border border-[#D6B981]/90',
          starBox
        )}
      />
      <span
        className={cn(
          'absolute rotate-45 rounded-[2px] border border-[#D6B981]/90',
          starBox
        )}
      />
      <span className="h-1.5 w-1.5 rounded-full bg-[#F7F4EB]" />
    </span>
  );
}
