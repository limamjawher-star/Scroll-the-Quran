'use client';

import availability from '@/lib/quran/study-availability.json';
import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, RotateCw, ShieldCheck } from 'lucide-react';
import { useReaderAyati } from '@/components/providers/AyatiProvider';
import {
  loadVerifiedStudyResource,
  StudyLoadError,
} from '@/lib/quran/load-study-resource';
import {
  CORPUS_SOURCE,
  groupCorpusWords,
  parseCorpusVerse,
  studyReference,
  type CorpusVerse,
} from '@/lib/quran/study-resources';
import type { AyahRecord } from '@/lib/quran/types';

const linkClass =
  'flex min-h-11 items-center justify-between gap-3 rounded-xl border border-[#D8D1BE] bg-[#F7F4EB]/70 px-3.5 py-2.5 text-sm font-medium text-[#286652] transition-colors hover:border-[#286652] hover:bg-[#EFECE1]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#303A34] dark:bg-[#161A18]/60 dark:text-[#D6B981] dark:hover:border-[#D6B981] dark:hover:bg-[#222A26] dark:focus-visible:ring-[#D6B981]';

const retryBtnClass =
  'inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D8D1BE] bg-[#FBF9F4] px-3.5 text-xs font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:border-[#303A34] dark:bg-[#1B211E] dark:text-[#F2EFE6] dark:hover:bg-[#222A26] dark:focus-visible:ring-[#D6B981]';

export function StudySourceLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
      {children}
      <ExternalLink aria-hidden="true" className="h-4 w-4 shrink-0" />
    </a>
  );
}

type VerifiedCorpusDisplay = {
  verse: CorpusVerse;
  packSha256: string;
  sourceSha256: string;
};

type CorpusState =
  | { ayahId: string; status: 'loading' }
  | { ayahId: string; status: 'ready'; data: VerifiedCorpusDisplay }
  | { ayahId: string; status: 'offline' | 'network' | 'integrity' | 'unavailable' };

export function WordStudy({ ayah }: { ayah: AyahRecord }) {
  const { adapter, locale } = useReaderAyati();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<CorpusState>(() => ({
    ayahId: ayah.id,
    status: availability.corpus ? 'loading' : 'unavailable',
  }));

  const expectedAyahCount = adapter.getSurah(ayah.surahNumber)?.totalAyahCount;

  const labels = {
    en: {
      title: 'Word-by-word morphology',
      loading: 'Verifying and loading source annotations…',
      missing: 'Local annotations are unavailable. Open the original linguistic source below.',
      offline:
        'Linguistic study files are not downloaded for offline use. Reconnect and retry or visit the source when online.',
      network:
        'Unable to load linguistic annotations right now. Retry verification or open the original source below.',
      integrity:
        'Annotation integrity verification failed, so unverified data was not displayed. Retry or open the original source below.',
      retry: 'Retry verification',
      verified: 'Cryptographically verified',
      intro:
        'Corpus word positions and original Buckwalter codes. These are linguistic annotations, not a translation or replacement for the Quran text.',
      word: 'Word',
      code: 'Source code',
      tag: 'Grammar tag',
      features: 'Morphological features',
      empty: 'Empty source form',
      terms: 'Source notice and integrity',
      packHash: 'Verified file SHA-256',
      sourceHash: 'Pinned source SHA-256',
      source: 'Open full Arabic grammar and word meanings',
      dictionary: 'Arabic vocabulary — As-Siraj',
    },
    fr: {
      title: 'Morphologie mot à mot',
      loading: 'Vérification et chargement des annotations…',
      missing: 'Annotations locales indisponibles. Consultez la source originale ci-dessous.',
      offline:
        'Vous semblez hors ligne. Reconnectez-vous pour réessayer ou consultez la source originale ci-dessous.',
      network:
        'Impossible de charger les annotations pour le moment. Réessayez ou consultez la source originale ci-dessous.',
      integrity:
        'La vérification d’intégrité des annotations a échoué ; les données non vérifiées n’ont pas été affichées. Réessayez ou consultez la source originale ci-dessous.',
      retry: 'Réessayer la vérification',
      verified: 'Vérifié cryptographiquement',
      intro:
        'Positions des mots et codes Buckwalter originaux du corpus. Ces annotations ne sont ni une traduction ni le texte coranique.',
      word: 'Mot',
      code: 'Code source',
      tag: 'Catégorie grammaticale',
      features: 'Traits morphologiques',
      empty: 'Forme source vide',
      terms: 'Licence et intégrité',
      packHash: 'SHA-256 du fichier vérifié',
      sourceHash: 'SHA-256 de la source épinglée',
      source: 'Grammaire arabe et sens des mots',
      dictionary: 'Vocabulaire arabe — As-Siraj',
    },
    ar: {
      title: 'التحليل الصرفي كلمة بكلمة',
      loading: 'جارٍ التحقق من التحليل اللغوي وتحميله…',
      missing: 'التحليل المحلي غير متاح. افتح المصدر الأصلي أدناه.',
      offline: 'ملفات الدراسة اللغوية غير متاحة للتنزيل دون اتصال. أعد المحاولة أو زر المصدر عند الاتصال.',
      network: 'تعذر تحميل التحليل اللغوي حالياً. أعد المحاولة أو افتح المصدر الأصلي أدناه.',
      integrity:
        'تعذر التحقق من سلامة ملف التحليل اللغوي، ولذلك لم تُعرض بيانات غير موثقة. أعد المحاولة أو افتح المصدر الأصلي أدناه.',
      retry: 'إعادة التحقق',
      verified: 'تم التحقق تشفيرياً',
      intro:
        'مواضع الكلمات ورموز باكوالتر الأصلية من المدونة. هذا تحليل لغوي وليس ترجمة أو بديلاً عن النص القرآني.',
      word: 'كلمة',
      code: 'رمز المصدر',
      tag: 'التصنيف النحوي',
      features: 'الخصائص الصرفية',
      empty: 'صيغة فارغة في المصدر',
      terms: 'الترخيص وسلامة المصدر',
      packHash: 'بصمة الملف المتحقَّق منه (SHA-256)',
      sourceHash: 'بصمة المصدر المعتمد (SHA-256)',
      source: 'النحو العربي ومعاني الكلمات',
      dictionary: 'معاني الكلمات — السراج',
    },
  }[locale];

  const ref = studyReference(ayah.surahNumber, ayah.ayahNumber);

  useEffect(() => {
    if (!availability.corpus) {
      return;
    }

    let active = true;
    let timedOut = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 10000);

    void loadVerifiedStudyResource('corpus', ayah.surahNumber, {
      signal: controller.signal,
    })
      .then((verified) => {
        if (!active) return;

        if (
          typeof expectedAyahCount === 'number' &&
          Object.keys(verified.data.records).length !== expectedAyahCount
        ) {
          throw new StudyLoadError('integrity', 'Unexpected corpus chapter ayah coverage');
        }

        let verse: CorpusVerse;
        try {
          verse = parseCorpusVerse(verified.data, ayah.surahNumber, ayah.ayahNumber);
        } catch {
          throw new StudyLoadError('integrity', 'Corpus annotation structure mismatch');
        }

        setState({
          ayahId: ayah.id,
          status: 'ready',
          data: {
            verse,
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
  }, [ayah.id, ayah.surahNumber, ayah.ayahNumber, expectedAyahCount, attempt]);

  const handleRetry = useCallback(() => {
    setState({ ayahId: ayah.id, status: 'loading' });
    setAttempt((count) => count + 1);
  }, [ayah.id]);

  const effectiveState: CorpusState =
    !availability.corpus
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
        <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">{labels.intro}</p>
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
          data-testid="corpus-error"
          className="space-y-3 rounded-xl border border-[#8B3A3A]/30 bg-[#8B3A3A]/5 p-4 dark:border-[#E08A8A]/30 dark:bg-[#8B3A3A]/15"
        >
          <p className="text-xs leading-relaxed text-[#7A2F2F] dark:text-[#F2C6C6]">{errorMessage}</p>
          {effectiveState.status !== 'unavailable' && (
            <button
              type="button"
              data-testid="corpus-retry"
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
        <div data-testid="corpus-annotations" className="space-y-3">
          <div className="flex items-center justify-between gap-2 border-y border-[#EAE4D4] py-2 text-xs dark:border-[#262E2A]">
            <span className="font-medium text-[#54665F] dark:text-[#9AA8A2]">
              Quranic Arabic Corpus · v0.4
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[#286652] dark:text-[#D6B981]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{labels.verified}</span>
            </span>
          </div>
          <div className="divide-y divide-[#EAE4D4] dark:divide-[#262E2A]">
            {groupCorpusWords(effectiveState.data.verse.segments).map((word) => (
              <details key={word.position} className="py-1">
                <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-1 text-sm font-semibold text-[#102C26] transition-colors hover:text-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#F7F4EB] dark:hover:text-[#D6B981] dark:focus-visible:ring-[#D6B981]">
                  <span>
                    {labels.word} <span className="tabular-nums">{word.position}</span> ·{' '}
                    <span dir="ltr" className="font-mono font-normal text-[#54665F] dark:text-[#9AA8A2]">
                      {word.segments.map((s) => s.form).join(' + ')}
                    </span>
                  </span>
                </summary>
                <div className="mt-1 mb-2 space-y-2.5 rounded-xl bg-[#F7F4EB]/80 p-3 dark:bg-[#161A18]/60">
                  {word.segments.map((s) => (
                    <div key={s.segment} className="space-y-1 text-xs text-[#3D4E48] dark:text-[#B9C5BF]">
                      <p>
                        {labels.code}: <code dir="ltr" className="font-mono text-[#102C26] dark:text-[#F7F4EB]">{s.form || labels.empty}</code>
                      </p>
                      <p>
                        {labels.tag}: <code dir="ltr" className="font-mono text-[#102C26] dark:text-[#F7F4EB]">{s.tag}</code>
                      </p>
                      <p className="break-all">
                        {labels.features}: <code dir="ltr" className="font-mono text-[#102C26] dark:text-[#F7F4EB]">{s.features}</code>
                      </p>
                    </div>
                  ))}
                </div>
              </details>
            ))}
          </div>
          <details className="border-t border-[#EAE4D4] pt-1 text-xs text-[#54665F] dark:border-[#262E2A] dark:text-[#9AA8A2]">
            <summary className="flex min-h-11 cursor-pointer items-center font-medium hover:text-[#102C26] dark:hover:text-[#F7F4EB]">
              {labels.terms}
            </summary>
            <div className="space-y-1.5 pb-2">
              <p className="break-all font-mono text-[11px]">
                {labels.packHash}: {effectiveState.data.packSha256}
              </p>
              <p className="break-all font-mono text-[11px] opacity-80">
                {labels.sourceHash}: {effectiveState.data.sourceSha256}
              </p>
              <pre className="mt-2 whitespace-pre-wrap break-words font-sans leading-relaxed">
                {effectiveState.data.verse.notice}
              </pre>
              <a
                href={CORPUS_SOURCE.license}
                target="_blank"
                rel="noreferrer"
                className="inline-block font-medium text-[#286652] underline dark:text-[#D6B981]"
              >
                GNU GPL
              </a>
            </div>
          </details>
        </div>
      )}

      <div className="space-y-2 border-t border-[#EAE4D4] pt-4 dark:border-[#262E2A]">
        <p className="px-1 text-[11px] text-[#64766F] dark:text-[#9AA8A2]">
          Quranic Arabic Corpus · Kais Dukes · v0.4
        </p>
        <StudySourceLink href={ref.corpus}>{labels.source}</StudySourceLink>
        <StudySourceLink href={ref.seraj}>{labels.dictionary}</StudySourceLink>
      </div>
    </section>
  );
}
