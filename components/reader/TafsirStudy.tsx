'use client';

import availability from '@/lib/quran/study-availability.json';
import { useCallback, useEffect, useState } from 'react';
import { RotateCw, ShieldCheck } from 'lucide-react';
import { useReaderAyati } from '@/components/providers/AyatiProvider';
import {
  loadVerifiedStudyResource,
  StudyLoadError,
} from '@/lib/quran/load-study-resource';
import { studyReference } from '@/lib/quran/study-resources';
import type { AyahRecord } from '@/lib/quran/types';
import { StudySourceLink } from './WordStudy';

type RecordData = {
  translation: string;
  footnotes: string | null;
  version: string;
  packSha256: string;
  sourceSha256: string;
};

type TafsirState =
  | { ayahId: string; status: 'loading' }
  | { ayahId: string; status: 'ready'; data: RecordData }
  | { ayahId: string; status: 'offline' | 'network' | 'integrity' | 'unavailable' };

const retryBtnClass =
  'inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D8D1BE] px-3.5 text-xs font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#3B4841] dark:text-[#F2EFE6] dark:hover:bg-[#1E2421] dark:focus-visible:ring-[#D6B981]';

export function TafsirStudy({ ayah }: { ayah: AyahRecord }) {
  const { adapter, locale } = useReaderAyati();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<TafsirState>(() => ({
    ayahId: ayah.id,
    status: availability.muyassar ? 'loading' : 'unavailable',
  }));

  const ref = studyReference(ayah.surahNumber, ayah.ayahNumber);
  const expectedAyahCount = adapter.getSurah(ayah.surahNumber)?.totalAyahCount;

  const labels = {
    en: {
      title: 'Published Arabic commentary',
      loading: 'Verifying and loading published commentary…',
      missing: 'Embedded commentary is unavailable. Read directly at the publisher below.',
      offline:
        'Published commentary is not downloaded for offline use. Reconnect and retry or visit the publisher when online.',
      network:
        'Unable to load the commentary right now. Retry verification or read directly at the publisher below.',
      integrity:
        'Commentary integrity verification failed, so unverified text was not displayed. Retry or read directly at the publisher below.',
      retry: 'Retry verification',
      verified: 'Cryptographically verified',
      note: 'Published human commentary, distinct from the Quran text.',
      footnotes: 'Publisher footnotes',
      integrityTitle: 'Edition integrity',
      packHash: 'Verified file SHA-256',
      sourceHash: 'Pinned source SHA-256',
    },
    fr: {
      title: 'Commentaire arabe publié',
      loading: 'Vérification et chargement du commentaire publié…',
      missing: 'Commentaire intégré indisponible. Consultez les sources ci-dessous.',
      offline:
        'Vous semblez hors ligne. Reconnectez-vous pour réessayer ou consultez les sources ci-dessous.',
      network:
        'Impossible de charger le commentaire pour le moment. Réessayez ou consultez les sources ci-dessous.',
      integrity:
        'La vérification d’intégrité du commentaire a échoué ; le texte non vérifié n’a pas été affiché. Réessayez ou consultez les sources ci-dessous.',
      retry: 'Réessayer la vérification',
      verified: 'Vérifié cryptographiquement',
      note: 'Commentaire humain publié, distinct du texte coranique.',
      footnotes: 'Notes de l’éditeur',
      integrityTitle: 'Intégrité de l’édition',
      packHash: 'SHA-256 du fichier vérifié',
      sourceHash: 'SHA-256 de la source épinglée',
    },
    ar: {
      title: 'التفسير العربي المنشور',
      loading: 'جارٍ التحقق من التفسير المنشور وتحميله…',
      missing: 'التفسير المدمج غير متاح. اقرأ من الناشر مباشرة أدناه.',
      offline: 'التفسير المنشور غير متاح للتنزيل دون اتصال. أعد المحاولة أو زر موقع الناشر عند الاتصال.',
      network: 'تعذر تحميل التفسير حالياً. أعد المحاولة أو اقرأ من الناشر أدناه.',
      integrity:
        'تعذر التحقق من سلامة ملف التفسير، ولذلك لم يُعرض محتوى غير موثق. أعد المحاولة أو اقرأ من الناشر أدناه.',
      retry: 'إعادة التحقق',
      verified: 'تم التحقق تشفيرياً',
      note: 'تفسير بشري منشور منفصل عن النص القرآني.',
      footnotes: 'حواشي الناشر',
      integrityTitle: 'سلامة الإصدار',
      packHash: 'بصمة الملف المتحقَّق منه (SHA-256)',
      sourceHash: 'بصمة المصدر المعتمد (SHA-256)',
    },
  }[locale];

  useEffect(() => {
    if (!availability.muyassar) {
      return;
    }

    let active = true;
    let timedOut = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 10000);

    void loadVerifiedStudyResource('tafsir', ayah.surahNumber, {
      signal: controller.signal,
    })
      .then((verified) => {
        if (!active) return;

        if (
          typeof expectedAyahCount === 'number' &&
          Object.keys(verified.data.records).length !== expectedAyahCount
        ) {
          throw new StudyLoadError('integrity', 'Unexpected tafsir chapter ayah coverage');
        }

        const row = verified.data.records[ayah.id];
        if (!row || typeof row.translation !== 'string' || !row.translation.trim()) {
          throw new StudyLoadError('integrity', 'Tafsir verse record missing');
        }

        setState({
          ayahId: ayah.id,
          status: 'ready',
          data: {
            translation: row.translation,
            footnotes: row.footnotes ?? null,
            version: verified.version,
            packSha256: verified.packSha256,
            sourceSha256: verified.sourceSha256,
          },
        });
      })
      .catch((error: unknown) => {
        if (!active) return;

        if (timedOut) {
          setState({ ayahId: ayah.id, status: 'network' });
          return;
        }
        if (error instanceof StudyLoadError) {
          if (error.code === 'cancelled') return;
          if (error.code === 'offline') {
            setState({ ayahId: ayah.id, status: 'offline' });
            return;
          }
          if (
            error.code === 'integrity' ||
            error.code === 'crypto-unavailable' ||
            error.code === 'invalid-reference'
          ) {
            setState({ ayahId: ayah.id, status: 'integrity' });
            return;
          }
        }
        setState({ ayahId: ayah.id, status: 'network' });
      })
      .finally(() => {
        window.clearTimeout(timer);
      });

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [ayah.id, ayah.surahNumber, expectedAyahCount, attempt]);

  const handleRetry = useCallback(() => {
    setState({ ayahId: ayah.id, status: 'loading' });
    setAttempt((count) => count + 1);
  }, [ayah.id]);

  const effectiveState: TafsirState =
    !availability.muyassar
      ? { ayahId: ayah.id, status: 'unavailable' }
      : state.ayahId === ayah.id
        ? state
        : { ayahId: ayah.id, status: 'loading' };

  const errorMessage =
    effectiveState.status === 'offline'
      ? labels.offline
      : effectiveState.status === 'integrity'
        ? labels.integrity
        : effectiveState.status === 'network'
          ? labels.network
          : effectiveState.status === 'unavailable'
            ? labels.missing
            : null;

  return (
    <section className="ayati-surface space-y-4 rounded-2xl p-5" aria-label={labels.title}>
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">{labels.title}</h3>
        <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">{labels.note}</p>
      </div>

      {effectiveState.status === 'loading' && (
        <div role="status" className="space-y-2 py-2">
          <p className="text-xs text-[#54665F] dark:text-[#9AA8A2]">{labels.loading}</p>
          <div aria-hidden="true" className="h-2 w-32 animate-pulse rounded-full bg-[#E2DCCB] dark:bg-[#2B3430] motion-reduce:animate-none" />
        </div>
      )}

      {errorMessage && (
        <div
          role="status"
          data-testid="tafsir-error"
          className="space-y-3 rounded-xl border border-[#8B3A3A]/30 bg-[#8B3A3A]/5 p-4 dark:border-[#E08A8A]/30 dark:bg-[#8B3A3A]/15"
        >
          <p className="text-xs leading-relaxed text-[#7A2F2F] dark:text-[#F2C6C6]">{errorMessage}</p>
          {effectiveState.status !== 'unavailable' && (
            <button
              type="button"
              data-testid="tafsir-retry"
              onClick={handleRetry}
              className={retryBtnClass}
            >
              <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {labels.retry}
            </button>
          )}
        </div>
      )}

      {effectiveState.status === 'ready' && (
        <div data-testid="embedded-tafsir" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#EAE4D4] py-2.5 text-xs dark:border-[#262E2A]">
            <p className="font-semibold text-[#102C26] dark:text-[#F7F4EB]">
              Al-Muyassar · King Fahd Complex · QuranEnc · v{effectiveState.data.version}
            </p>
            <span className="inline-flex items-center gap-1 font-medium text-[#286652] dark:text-[#D6B981]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {labels.verified}
            </span>
          </div>
          <p
            dir="rtl"
            lang="ar"
            translate="no"
            className="quran-script whitespace-pre-wrap break-words text-start text-[1.2rem] leading-[2.05] text-[#102C26] dark:text-[#F5F1E6]"
          >
            {effectiveState.data.translation}
          </p>
          {effectiveState.data.footnotes && (
            <details className="rounded-xl border border-[#E2DCCB] bg-[#F7F4EB]/70 px-3.5 py-1 dark:border-[#2B3430] dark:bg-[#161A18]/60">
              <summary className="flex min-h-11 cursor-pointer items-center text-xs font-semibold text-[#286652] dark:text-[#D6B981]">
                {labels.footnotes}
              </summary>
              <p
                dir="rtl"
                lang="ar"
                className="whitespace-pre-wrap border-t border-[#E8E2D2] py-2.5 text-sm leading-relaxed text-[#3D4E48] dark:border-[#262E2A] dark:text-[#B9C5BF]"
              >
                {effectiveState.data.footnotes}
              </p>
            </details>
          )}
          <details className="border-t border-[#EAE4D4] pt-2 text-xs text-[#54665F] dark:border-[#262E2A] dark:text-[#9AA8A2]">
            <summary className="flex min-h-11 cursor-pointer items-center font-medium hover:text-[#102C26] dark:hover:text-[#F7F4EB]">
              {labels.integrityTitle}
            </summary>
            <div className="space-y-1.5 pb-2 font-mono text-[11px]">
              <p className="break-all">
                {labels.packHash}: {effectiveState.data.packSha256}
              </p>
              <p className="break-all opacity-80">
                {labels.sourceHash}: {effectiveState.data.sourceSha256}
              </p>
            </div>
          </details>
        </div>
      )}

      <div className="space-y-2.5 border-t border-[#EAE4D4] pt-4 dark:border-[#262E2A]">
        <div className="space-y-1">
          <StudySourceLink href={ref.muyassar}>
            Al-Muyassar · التفسير الميسر · {ayah.id}
          </StudySourceLink>
          <p className="px-1 text-[11px] text-[#64766F] dark:text-[#9AA8A2]">
            King Fahd Complex · QuranEnc
          </p>
        </div>
        <div className="space-y-1">
          <StudySourceLink href={ref.mukhtasar}>
            Al-Mukhtasar · المختصر في تفسير القرآن الكريم · {ayah.id}
          </StudySourceLink>
          <p className="px-1 text-[11px] text-[#64766F] dark:text-[#9AA8A2]">
            Tafsir Center for Quranic Studies · QuranEnc
          </p>
        </div>
      </div>
    </section>
  );
}
