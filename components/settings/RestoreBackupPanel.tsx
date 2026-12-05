'use client';

import { useRef, useState } from 'react';
import { useAyati } from '@/components/providers/AyatiProvider';
import {
  MAX_IMPORT_BYTES,
  parseRestoreFile,
  previewRestore,
  type RestoreData,
  type RestorePreview,
  type ConflictChoice,
} from '@/lib/domain/restore';

export function RestoreBackupPanel({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const { snapshot, adapter, locale, hydrated, restorePreview } = useAyati();
  const [incoming, setIncoming] = useState<RestoreData | null>(null);
  const [preview, setPreview] = useState<RestorePreview | null>(null);
  const [choice, setChoice] = useState<ConflictChoice>('local');
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const loading = useRef(false);

  const labels = {
    en: {
      title: 'Restore or merge a backup',
      note: 'Choose an AYATI JSON export from this or another device, including a downloaded cloud backup. Nothing is uploaded. Only choose a backup that belongs to you. Keep a copy of your current export first.',
      file: 'Backup file',
      preview: 'Preview merge',
      local: 'Keep this device’s version when records differ',
      incoming: 'Use the backup’s version when records differ',
      choice: 'Conflicting records',
      added: 'New records to add',
      bookmarks: 'Bookmarks',
      reflections: 'Reflections',
      reviews: 'Reviews',
      collections: 'Collections',
      visits: 'Visited ayahs',
      conflicts: 'Conflicts',
      warning:
        'This is a merge, not an exact restore. Deletions recorded in this version stay deleted, though backups exported before deletion tracking may re-add older items. Missing records never delete local data. Device preferences and current reading position stay unchanged. Close other AYATI tabs before merging.',
      agree: 'I reviewed the merge and want to apply it on this device.',
      apply: 'Apply merge',
      cancel: 'Cancel import',
      stale: 'Local data changed. Preview again before applying.',
      success: 'Merge applied to the local library.',
      saveError:
        'Could not save the merged library on this device. Free browser storage and try again.',
      error:
        'Invalid, unsupported or oversized backup, or collections cannot be combined. No local data was changed. Use a valid version 2 AYATI export; rename duplicate collection names or reduce the collection count first.',
    },
    fr: {
      title: 'Restaurer ou fusionner une sauvegarde',
      note: 'Choisissez un export JSON AYATI de votre appareil ou une sauvegarde cloud téléchargée. Aucun envoi. Utilisez uniquement votre propre sauvegarde. Exportez d’abord vos données actuelles.',
      file: 'Fichier de sauvegarde',
      preview: 'Aperçu de la fusion',
      local: 'Garder la version de cet appareil en cas de différence',
      incoming: 'Utiliser la version de la sauvegarde en cas de différence',
      choice: 'Enregistrements en conflit',
      added: 'Nouveaux éléments',
      bookmarks: 'Favoris',
      reflections: 'Réflexions',
      reviews: 'Révisions',
      collections: 'Collections',
      visits: 'Versets visités',
      conflicts: 'Conflits',
      warning:
        'Fusion, pas restauration exacte. Les suppressions enregistrées restent supprimées, mais les sauvegardes antérieures sans suivi des suppressions peuvent réajouter d’anciens éléments. Les éléments absents ne sont pas supprimés. Préférences et position de lecture inchangées. Fermez les autres onglets AYATI.',
      agree:
        'J’ai vérifié la fusion et souhaite l’appliquer sur cet appareil.',
      apply: 'Appliquer la fusion',
      cancel: 'Annuler',
      stale: 'Données locales modifiées. Refaire l’aperçu.',
      success: 'Fusion appliquée à la bibliothèque locale.',
      saveError:
        'Impossible d’enregistrer la bibliothèque fusionnée sur cet appareil. Libérez du stockage et réessayez.',
      error:
        'Sauvegarde invalide, trop volumineuse ou collections incompatibles. Aucune modification. Utilisez un export AYATI version 2 et vérifiez les noms et le nombre de collections.',
    },
    ar: {
      title: 'استعادة أو دمج نسخة احتياطية',
      note: 'اختر ملف JSON من آياتي أو نسخة سحابية محمّلة. لا يتم رفع أي بيانات. اختر نسختك الخاصة فقط وصدّر بياناتك الحالية أولاً.',
      file: 'ملف النسخة الاحتياطية',
      preview: 'معاينة الدمج',
      local: 'احتفظ بنسخة هذا الجهاز عند الاختلاف',
      incoming: 'استخدم النسخة الاحتياطية عند الاختلاف',
      choice: 'السجلات المتعارضة',
      added: 'عناصر جديدة',
      bookmarks: 'العلامات',
      reflections: 'التأملات',
      reviews: 'المراجعات',
      collections: 'المجموعات',
      visits: 'الآيات التي تمت زيارتها',
      conflicts: 'التعارضات',
      warning:
        'هذا دمج وليس استعادة مطابقة. تبقى العناصر المحذوفة في هذا الإصدار محذوفة، بينما قد تعيد النسخ المصدّرة قبل تتبع الحذف عناصر قديمة. غياب عنصر لا يحذفه محلياً. تبقى التفضيلات وموضع القراءة كما هي. أغلق تبويبات آياتي الأخرى.',
      agree: 'راجعت الدمج وأريد تطبيقه على هذا الجهاز.',
      apply: 'تطبيق الدمج',
      cancel: 'إلغاء',
      stale: 'تغيرت البيانات المحلية. أعد المعاينة.',
      success: 'تم دمج المكتبة المحلية.',
      saveError:
        'تعذر حفظ المكتبة المدمجة على هذا الجهاز. أفرغ مساحة تخزين وحاول مرة أخرى.',
      error:
        'نسخة غير صالحة أو كبيرة أو مجموعات متعارضة. لم تتغير البيانات. استخدم تصديراً صالحاً من الإصدار ٢ وراجع أسماء المجموعات وعددها.',
    },
  }[locale];

  const buttonClass =
    'min-h-11 rounded-xl border border-[#D8D1BE] bg-[#F7F4EB] px-4 py-2 text-xs font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:bg-[#232B27] dark:focus-visible:ring-[#D6B981]';
  const applied = submitted && preview !== null && snapshot === preview.result;
  const stale = preview !== null && snapshot !== preview.base && !applied;

  const reset = () => {
    setIncoming(null);
    setPreview(null);
    setChoice('local');
    setAccepted(false);
    setError(false);
    setSaveError(false);
    setSubmitted(false);
  };

  function prepare(data: RestoreData, mode: ConflictChoice) {
    setAccepted(false);
    setSubmitted(false);
    setError(false);
    setSaveError(false);
    try {
      setPreview(previewRestore(snapshot, data, mode));
    } catch {
      setPreview(null);
      setError(true);
    }
  }

  return (
    <section
      aria-label={labels.title}
      className={
        embedded
          ? 'space-y-4 border-t border-[#EAE4D4] pt-6 dark:border-[#262E2A]'
          : 'ayati-surface space-y-4 rounded-3xl p-5 sm:p-6'
      }
    >
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
          {labels.title}
        </h2>
        <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
          {labels.note}
        </p>
      </div>

      <label className="block text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
        {labels.file}
        <input
          type="file"
          accept=".json,application/json"
          disabled={!hydrated || busy}
          className="mt-2 block w-full text-xs text-[#41534D] file:me-3 file:min-h-11 file:cursor-pointer file:rounded-xl file:border file:border-[#D8D1BE] file:bg-[#EFECE1] file:px-3.5 file:font-semibold file:text-[#102C26] hover:file:bg-[#E5DFCE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] dark:text-[#B4C0BA] dark:file:border-[#303A34] dark:file:bg-[#232B27] dark:file:text-[#F2EFE6] dark:hover:file:bg-[#2C3631] dark:focus-visible:ring-[#D6B981]"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file || loading.current) return;
            loading.current = true;
            setBusy(true);
            reset();
            try {
              if (file.size > MAX_IMPORT_BYTES) throw Error('File too large');
              setIncoming(parseRestoreFile(await file.text(), adapter));
            } catch {
              setError(true);
            } finally {
              loading.current = false;
              setBusy(false);
            }
          }}
        />
      </label>

      {incoming && !applied && (
        <div className="space-y-3 rounded-2xl bg-[#F3EFE2] p-4 dark:bg-[#161B18]">
          <fieldset className="space-y-1 text-xs">
            <legend className="mb-1.5 font-semibold text-[#102C26] dark:text-[#F7F4EB]">
              {labels.choice}
            </legend>
            {(['local', 'incoming'] as const).map((mode) => (
              <label
                key={mode}
                className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[#3A4A44] dark:text-[#C5CFC9]"
              >
                <input
                  type="radio"
                  name="restore-conflict-choice"
                  checked={choice === mode}
                  onChange={() => {
                    setChoice(mode);
                    setPreview(null);
                    setAccepted(false);
                    setSubmitted(false);
                    setSaveError(false);
                  }}
                />
                <span>{labels[mode]}</span>
              </label>
            ))}
          </fieldset>
          <button
            type="button"
            className={buttonClass}
            disabled={!hydrated}
            onClick={() => prepare(incoming, choice)}
          >
            {labels.preview}
          </button>
        </div>
      )}

      {preview && !applied && (
        <div className="space-y-3 rounded-2xl border border-[#DDD6C3] p-4 dark:border-[#2B3430]">
          <p className="text-xs font-semibold text-[#102C26] dark:text-[#F7F4EB]">
            {labels.added}
          </p>
          <dl className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3">
            {(
              Object.keys(preview.added) as (keyof typeof preview.added)[]
            ).map((k) => (
              <div
                key={k}
                className="rounded-xl border border-[#E5DFCE] bg-[#F7F4EB] p-3 dark:border-[#28312D] dark:bg-[#161A18]"
              >
                <dt className="text-[#54665F] dark:text-[#9AA8A2]">
                  {labels[k]}
                </dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums text-[#102C26] dark:text-[#F7F4EB]">
                  {preview.added[k]}
                </dd>
              </div>
            ))}
          </dl>
          <p
            data-testid="restore-conflict-count"
            className="text-sm font-semibold tabular-nums text-[#102C26] dark:text-[#F7F4EB]"
          >
            {labels.conflicts}: {preview.conflicts.length}
          </p>
          {preview.conflicts.length > 0 && (
            <details className="text-xs text-[#455750] dark:text-[#B4C0BA]">
              <summary className="cursor-pointer py-2 font-medium text-[#102C26] dark:text-[#F7F4EB]">
                {labels.choice}
              </summary>
              <ul className="max-h-40 space-y-1 overflow-y-auto break-all">
                {preview.conflicts.map((c, i) => (
                  <li key={i}>
                    {c.kind} · {c.key}
                  </li>
                ))}
              </ul>
            </details>
          )}
          <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
            {labels.warning}
          </p>
          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#102C26] dark:text-[#F2EFE6]">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              disabled={stale || busy}
              className="mt-0.5"
            />
            <span>{labels.agree}</span>
          </label>
          {stale && (
            <p role="alert" className="text-xs text-[#8B3A3A] dark:text-[#E5A3A3]">
              {labels.stale}
            </p>
          )}
          <button
            type="button"
            className="min-h-11 rounded-xl bg-[#102C26] px-4 py-2 text-xs font-semibold text-[#F7F4EB] transition-colors hover:bg-[#286652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#D6B981] dark:text-[#102C26] dark:hover:bg-[#E2C999] dark:focus-visible:ring-[#D6B981]"
            disabled={!accepted || stale || submitted || busy || !hydrated}
            onClick={async () => {
              setBusy(true);
              setSubmitted(true);
              setSaveError(false);
              const ok = await restorePreview(preview);
              setBusy(false);
              if (!ok) {
                setSubmitted(false);
                setSaveError(true);
              }
            }}
          >
            {labels.apply}
          </button>
        </div>
      )}

      {applied && (
        <p
          role="status"
          className="text-sm font-semibold text-[#286652] dark:text-[#D6B981]"
        >
          {labels.success}
        </p>
      )}
      {saveError && (
        <p role="alert" className="text-xs text-[#8B3A3A] dark:text-[#E5A3A3]">
          {labels.saveError}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-[#8B3A3A] dark:text-[#E5A3A3]">
          {labels.error}
        </p>
      )}
      {(incoming || error || saveError) && (
        <button
          type="button"
          className={buttonClass}
          disabled={busy}
          onClick={reset}
        >
          {labels.cancel}
        </button>
      )}
    </section>
  );
}
