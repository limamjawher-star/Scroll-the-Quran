'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, CloudDownload, RefreshCw } from 'lucide-react';
import { useAyati } from '@/components/providers/AyatiProvider';

type Status = 'checking' | 'ready' | 'not-ready' | 'unsupported';

export function OfflineReadiness() {
  const { locale } = useAyati();
  const [status, setStatus] = useState<Status>('checking');
  const [update, setUpdate] = useState(false);

  const labels = {
    en: {
      heading: 'Offline Quran',
      checking: 'Checking downloaded reading files…',
      ready: 'Ready for offline reading',
      notReady:
        'Offline files not ready. Stay online, reload and check again.',
      unsupported:
        'Offline installation is unavailable in this browser or development preview.',
      note: 'Arabic Quran, English and French translations, search and local notes. Audio and external study links need internet. Browser storage can be cleared or evicted.',
      refresh: 'Check offline files',
      update:
        'An update is ready. Close all AYATI tabs and reopen to use the new version.',
    },
    fr: {
      heading: 'Coran hors ligne',
      checking: 'Vérification des fichiers…',
      ready: 'Prêt pour la lecture hors ligne',
      notReady:
        'Fichiers indisponibles. Restez connecté, rechargez et vérifiez.',
      unsupported:
        'Installation hors ligne indisponible dans ce navigateur ou aperçu.',
      note: 'Coran arabe, traductions anglaise et française, recherche et notes locales. Audio et liens externes nécessitent Internet. Le navigateur peut effacer les fichiers.',
      refresh: 'Vérifier les fichiers',
      update:
        'Une mise à jour est prête. Fermez tous les onglets AYATI puis rouvrez l’application.',
    },
    ar: {
      heading: 'القرآن دون اتصال',
      checking: 'جارٍ التحقق من ملفات القراءة…',
      ready: 'جاهز للقراءة دون اتصال',
      notReady: 'الملفات غير جاهزة. ابق متصلاً وأعد تحميل الصفحة ثم تحقق.',
      unsupported: 'التثبيت دون اتصال غير متاح في هذا المتصفح أو المعاينة.',
      note: 'النص العربي والترجمتان والبحث والملاحظات المحلية. الصوت والروابط الخارجية تحتاج إلى الإنترنت. قد يحذف المتصفح الملفات.',
      refresh: 'تحقق من الملفات',
      update:
        'تحديث جاهز. أغلق جميع تبويبات آياتي ثم أعد فتح التطبيق.',
    },
  }[locale];

  const check = useCallback(async () => {
    if (
      process.env.NODE_ENV !== 'production' ||
      !('serviceWorker' in navigator) ||
      !window.isSecureContext
    ) {
      setStatus('unsupported');
      return;
    }
    setStatus('checking');
    try {
      const registration = await navigator.serviceWorker.getRegistration('/');
      setUpdate(Boolean(registration?.waiting));
      const worker = navigator.serviceWorker.controller;
      if (!worker) {
        setStatus('not-ready');
        return;
      }
      const channel = new MessageChannel();
      const result = await new Promise<boolean>((resolve) => {
        const timer = window.setTimeout(() => {
          channel.port1.close();
          resolve(false);
        }, 3000);
        channel.port1.onmessage = (event) => {
          window.clearTimeout(timer);
          channel.port1.close();
          resolve(
            event.data?.type === 'AYATI_OFFLINE_STATUS' &&
              event.data.ready === true
          );
        };
        worker.postMessage({ type: 'AYATI_CHECK_OFFLINE' }, [channel.port2]);
      });
      setStatus(result ? 'ready' : 'not-ready');
    } catch {
      setStatus('not-ready');
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void check();
    }, 0);
    if (!('serviceWorker' in navigator)) {
      return () => window.clearTimeout(timer);
    }
    const changed = () => {
      void check();
    };
    navigator.serviceWorker.addEventListener('controllerchange', changed);
    window.addEventListener('online', changed);
    return () => {
      window.clearTimeout(timer);
      navigator.serviceWorker.removeEventListener('controllerchange', changed);
      window.removeEventListener('online', changed);
    };
  }, [check]);

  return (
    <div className="space-y-3 border-t border-[#EAE4D4] pt-4 dark:border-[#262E2A]">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
        <CloudDownload
          className="h-4 w-4 text-[#286652] dark:text-[#D6B981]"
          aria-hidden="true"
        />
        <span>{labels.heading}</span>
      </h3>
      <p
        role="status"
        data-testid="offline-readiness"
        data-state={status}
        className="flex items-center gap-2 text-xs font-medium text-[#102C26] dark:text-[#F2EFE6]"
      >
        {status === 'ready' && (
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-[#286652] dark:text-[#D6B981]"
            aria-hidden="true"
          />
        )}
        <span>
          {status === 'ready'
            ? labels.ready
            : status === 'checking'
              ? labels.checking
              : status === 'unsupported'
                ? labels.unsupported
                : labels.notReady}
        </span>
      </p>
      <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
        {labels.note}
      </p>
      {update && (
        <p className="text-xs font-medium text-[#286652] dark:text-[#D6B981]">
          {labels.update}
        </p>
      )}
      {status !== 'unsupported' && (
        <button
          type="button"
          disabled={status === 'checking'}
          onClick={() => void check()}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D8D1BE] bg-[#F7F4EB] px-3.5 text-xs font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:opacity-50 dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:bg-[#232B27] dark:focus-visible:ring-[#D6B981]"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {labels.refresh}
        </button>
      )}
    </div>
  );
}
