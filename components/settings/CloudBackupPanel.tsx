'use client';

import { useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useAyati } from '@/components/providers/AyatiProvider';
import { cloudConfig } from '@/lib/supabase/cloud-config';
import { buildBackup } from '@/lib/supabase/backup-format';
import type { BackupHead } from '@/lib/supabase/cloud-backup';

export function CloudBackupPanel({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const { snapshot, locale, hydrated } = useAyati();
  const client = useRef<SupabaseClient | null>(null);
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [signedIn, setSignedIn] = useState(false);
  const [head, setHead] = useState<BackupHead | null | undefined>(undefined);
  const [consent, setConsent] = useState(false);
  const [notes, setNotes] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [status, setStatus] = useState('');
  const [failed, setFailed] = useState(false);

  const labels = {
    en: {
      title: 'Optional cloud backup',
      off: 'Cloud backup is not enabled. Your reading and private library stay on this device.',
      note: 'Sign in only when you want to manage a backup. This preview does not automatically sync or restore local data. Sessions are kept in memory while this screen is open.',
      email: 'Email address',
      send: 'Create account or send sign-in code',
      code: 'Email verification code',
      verify: 'Verify code',
      sent: 'Check your email for the verification code.',
      ready: 'Signed in for this session',
      check: 'Check cloud copy',
      empty: 'No cloud copy',
      existing: 'Cloud copy checked',
      consent:
        'I agree to upload and replace the entire cloud backup of my reading activity and library. This may reveal religious activity to the cloud provider.',
      notes:
        'Also include my private reflections (not end-to-end encrypted). If unchecked, reflections are omitted from the replacement backup.',
      upload: 'Upload or replace cloud backup',
      download: 'Download cloud backup',
      delete: 'Delete cloud backup',
      confirm: 'Confirm cloud backup deletion',
      cancel: 'Cancel',
      signout: 'Sign out',
      saved: 'Cloud backup saved.',
      downloaded: 'Backup file prepared.',
      deleted: 'Cloud copy deleted; local data is unchanged.',
      error:
        'Could not complete the request. Check your connection and sign in again if necessary. Recheck the cloud copy before writing.',
      signedout: 'Signed out. Local data is unchanged.',
    },
    fr: {
      title: 'Sauvegarde cloud facultative',
      off: 'La sauvegarde cloud est désactivée. Votre bibliothèque reste sur cet appareil.',
      note: 'Connectez-vous pour gérer une sauvegarde. Pas de synchronisation ni restauration automatique. Session en mémoire sur cet écran.',
      email: 'Adresse e-mail',
      send: 'Créer un compte ou envoyer un code',
      code: 'Code de vérification',
      verify: 'Vérifier le code',
      sent: 'Consultez votre e-mail pour le code.',
      ready: 'Connecté pour cette session',
      check: 'Vérifier la copie cloud',
      empty: 'Aucune copie cloud',
      existing: 'Copie cloud vérifiée',
      consent:
        'J’accepte d’envoyer et de remplacer la sauvegarde complète de mon activité de lecture et de ma bibliothèque. Le fournisseur peut connaître mon activité religieuse.',
      notes:
        'Inclure mes réflexions privées (sans chiffrement de bout en bout). Sinon elles sont exclues de la nouvelle copie.',
      upload: 'Envoyer ou remplacer la sauvegarde',
      download: 'Télécharger la sauvegarde',
      delete: 'Supprimer la copie cloud',
      confirm: 'Confirmer la suppression cloud',
      cancel: 'Annuler',
      signout: 'Se déconnecter',
      saved: 'Sauvegarde enregistrée.',
      downloaded: 'Fichier de sauvegarde préparé.',
      deleted: 'Copie cloud supprimée ; données locales inchangées.',
      error:
        'Requête impossible. Vérifiez votre connexion, reconnectez-vous si nécessaire et vérifiez la copie avant écriture.',
      signedout: 'Déconnecté. Données locales inchangées.',
    },
    ar: {
      title: 'نسخ احتياطي سحابي اختياري',
      off: 'النسخ السحابي غير مفعّل. تبقى قراءتك ومكتبتك على هذا الجهاز.',
      note: 'سجّل الدخول لإدارة نسخة احتياطية. لا مزامنة أو استعادة تلقائية. الجلسة في ذاكرة هذه الشاشة.',
      email: 'البريد الإلكتروني',
      send: 'إنشاء حساب أو إرسال رمز الدخول',
      code: 'رمز التحقق',
      verify: 'تحقق من الرمز',
      sent: 'تحقق من بريدك للحصول على الرمز.',
      ready: 'تم تسجيل الدخول لهذه الجلسة',
      check: 'تحقق من النسخة السحابية',
      empty: 'لا توجد نسخة سحابية',
      existing: 'تم التحقق من النسخة',
      consent:
        'أوافق على رفع واستبدال النسخة الكاملة لنشاط القراءة والمكتبة. قد يطلع مزود الخدمة على نشاطي الديني.',
      notes:
        'أدرج تأملاتي الخاصة أيضاً (دون تشفير من طرف إلى طرف). عند عدم الاختيار تُستبعد من النسخة البديلة.',
      upload: 'رفع أو استبدال النسخة',
      download: 'تنزيل النسخة الاحتياطية',
      delete: 'حذف النسخة السحابية',
      confirm: 'تأكيد حذف النسخة السحابية',
      cancel: 'إلغاء',
      signout: 'تسجيل الخروج',
      saved: 'تم حفظ النسخة.',
      downloaded: 'تم تجهيز ملف النسخة.',
      deleted: 'حُذفت النسخة السحابية ولم تتغير البيانات المحلية.',
      error:
        'تعذر إتمام الطلب. تحقق من الاتصال وأعد الدخول عند الحاجة وتحقق من النسخة قبل الكتابة.',
      signedout: 'تم تسجيل الخروج. البيانات المحلية دون تغيير.',
    },
  }[locale];

  const configured = Boolean(cloudConfig());

  async function perform(work: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setFailed(false);
    setStatus('');
    try {
      await work();
    } catch {
      setFailed(true);
      setStatus(labels.error);
      setHead(undefined);
      setConsent(false);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function getClient() {
    if (!client.current) {
      client.current = (
        await import('@/lib/supabase/cloud-backup')
      ).createCloudClient();
    }
    return client.current;
  }

  const buttonClass =
    'min-h-11 rounded-xl border border-[#D8D1BE] bg-[#F7F4EB] px-4 py-2 text-xs font-semibold text-[#102C26] transition-colors hover:bg-[#EFECE1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#286652] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#303A34] dark:bg-[#161A18] dark:text-[#F2EFE6] dark:hover:bg-[#232B27] dark:focus-visible:ring-[#D6B981]';
  const fieldClass = 'ayati-input mt-1 block min-h-11 w-full rounded-xl border px-3 text-sm';

  return (
    <section
      aria-label={labels.title}
      className={
        embedded
          ? 'space-y-4 border-t border-[#EAE4D4] pt-6 dark:border-[#262E2A]'
          : 'ayati-surface space-y-4 rounded-3xl p-5 sm:p-6'
      }
    >
      <h2 className="text-sm font-semibold text-[#102C26] dark:text-[#F7F4EB]">
        {labels.title}
      </h2>

      {!configured ? (
        <p
          data-testid="cloud-backup-disabled"
          className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]"
        >
          {labels.off}
        </p>
      ) : (
        <>
          <p className="text-xs leading-relaxed text-[#54665F] dark:text-[#9AA8A2]">
            {labels.note}
          </p>
          {!signedIn ? (
            <div className="space-y-3">
              <form
                className="space-y-2.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  void perform(async () => {
                    const address = email.trim();
                    const c = await getClient();
                    const { error } = await c.auth.signInWithOtp({
                      email: address,
                      options: { shouldCreateUser: true },
                    });
                    if (error) throw error;
                    setSentTo(address);
                    setCode('');
                    setStatus(labels.sent);
                  });
                }}
              >
                <label className="block text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
                  {labels.email}
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setSentTo('');
                      setCode('');
                    }}
                    className={fieldClass}
                    disabled={busy}
                  />
                </label>
                <button type="submit" disabled={busy} className={buttonClass}>
                  {labels.send}
                </button>
              </form>

              {sentTo && (
                <form
                  className="space-y-2.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void perform(async () => {
                      const c = await getClient();
                      const { data, error } = await c.auth.verifyOtp({
                        email: sentTo,
                        token: code.trim(),
                        type: 'email',
                      });
                      if (
                        error ||
                        !data.session ||
                        !data.user ||
                        data.user.is_anonymous
                      ) {
                        throw Error('Sign-in failed');
                      }
                      setSignedIn(true);
                      setHead(undefined);
                      setCode('');
                      setEmail('');
                      setSentTo('');
                      setConsent(false);
                      setNotes(false);
                      setStatus(labels.ready);
                    });
                  }}
                >
                  <label className="block text-xs font-medium text-[#54665F] dark:text-[#9AA8A2]">
                    {labels.code}
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      pattern="[0-9]{6,8}"
                      maxLength={8}
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      className={fieldClass}
                      disabled={busy}
                    />
                  </label>
                  <button type="submit" disabled={busy} className={buttonClass}>
                    {labels.verify}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#286652] dark:text-[#D6B981]">
                {labels.ready}
              </p>
              <button
                type="button"
                className={buttonClass}
                disabled={busy}
                onClick={() =>
                  void perform(async () => {
                    const { readHead } = await import(
                      '@/lib/supabase/cloud-backup'
                    );
                    setHead(await readHead(await getClient()));
                    setConsent(false);
                    setConfirmDelete(false);
                  })
                }
              >
                {labels.check}
              </button>

              {head !== undefined && (
                <>
                  <p className="text-xs text-[#455750] dark:text-[#B4C0BA]">
                    {head
                      ? `${labels.existing} · ${new Date(head.updated_at).toLocaleString(locale)}`
                      : labels.empty}
                  </p>
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#455750] dark:text-[#B4C0BA]">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      disabled={busy}
                      className="mt-0.5"
                    />
                    <span>{labels.consent}</span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#455750] dark:text-[#B4C0BA]">
                    <input
                      type="checkbox"
                      checked={notes}
                      onChange={(e) => setNotes(e.target.checked)}
                      disabled={busy}
                      className="mt-0.5"
                    />
                    <span>{labels.notes}</span>
                  </label>
                  <button
                    type="button"
                    disabled={busy || !consent || !hydrated}
                    className={buttonClass}
                    onClick={() =>
                      void perform(async () => {
                        const payload = buildBackup(snapshot, notes);
                        const { writeBackup } = await import(
                          '@/lib/supabase/cloud-backup'
                        );
                        setHead(
                          await writeBackup(
                            await getClient(),
                            head?.revision ?? null,
                            payload
                          )
                        );
                        setConsent(false);
                        setNotes(false);
                        setStatus(labels.saved);
                      })
                    }
                  >
                    {labels.upload}
                  </button>
                  {head && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        className={buttonClass}
                        onClick={() =>
                          void perform(async () => {
                            const { downloadBackup } = await import(
                              '@/lib/supabase/cloud-backup'
                            );
                            const payload = await downloadBackup(
                              await getClient(),
                              head.revision
                            );
                            const url = URL.createObjectURL(
                              new Blob([JSON.stringify(payload, null, 2)], {
                                type: 'application/json',
                              })
                            );
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'ayati-cloud-backup.json';
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            window.setTimeout(
                              () => URL.revokeObjectURL(url),
                              1000
                            );
                            setStatus(labels.downloaded);
                          })
                        }
                      >
                        {labels.download}
                      </button>
                      {!confirmDelete ? (
                        <button
                          type="button"
                          disabled={busy}
                          className={buttonClass}
                          onClick={() => setConfirmDelete(true)}
                        >
                          {labels.delete}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            className={buttonClass}
                            onClick={() =>
                              void perform(async () => {
                                const { deleteBackup } = await import(
                                  '@/lib/supabase/cloud-backup'
                                );
                                await deleteBackup(
                                  await getClient(),
                                  head.revision
                                );
                                setHead(null);
                                setConfirmDelete(false);
                                setConsent(false);
                                setStatus(labels.deleted);
                              })
                            }
                          >
                            {labels.confirm}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            className={buttonClass}
                            onClick={() => setConfirmDelete(false)}
                          >
                            {labels.cancel}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </>
              )}
              <button
                type="button"
                disabled={busy}
                className={buttonClass}
                onClick={() =>
                  void perform(async () => {
                    const c = client.current;
                    client.current = null;
                    setSignedIn(false);
                    setHead(undefined);
                    setConsent(false);
                    setNotes(false);
                    setConfirmDelete(false);
                    if (c) {
                      const { error } = await c.auth.signOut({
                        scope: 'local',
                      });
                      if (error) throw error;
                    }
                    setStatus(labels.signedout);
                  })
                }
              >
                {labels.signout}
              </button>
            </div>
          )}

          {status && (
            <p
              role={failed ? 'alert' : 'status'}
              className="text-xs leading-relaxed text-[#455750] dark:text-[#B4C0BA]"
            >
              {status}
            </p>
          )}
        </>
      )}
    </section>
  );
}
