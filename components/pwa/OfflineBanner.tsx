'use client';

import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/use-online-status';

interface OfflineBannerProps {
  message: string;
}

export function OfflineBanner({ message }: OfflineBannerProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed start-4 bottom-20 z-40 flex items-center gap-2 rounded-xl border border-[#D6B981]/50 bg-[#102C26] px-3.5 py-2 text-xs font-medium text-[#F7F4EB] shadow-lg md:bottom-4"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#D6B981]" />
      <span>{message}</span>
    </div>
  );
}
