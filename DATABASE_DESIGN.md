# AYATI — Database & Local Persistence Design

## 1. Active Local Persistence (IndexedDB — `schemaVersion: 2`)
AYATI persists all user reading state locally on-device with zero required external credentials via `lib/storage/indexeddb.ts`:
- **Database**: `ayati_local_db` (IndexedDB version `1`)
- **Object Store**: `ayati_state` -> key `snapshot_v1`
- **Resilient Fallback**: Mirrors JSON snapshot to `localStorage` (`ayati_local_snapshot_v1`) when IndexedDB is unavailable.
- **Stored Entities (`AyatiLocalSnapshot`, `schemaVersion: 2`)**:
  - `preferences`: `locale`, `theme`, `arabicFontScale`, `showTranslation`, `translationLanguage` (`en` | `fr`), `focusMode`, `dailyAyahGoal`, `onboardingCompleted`, `onboardingPromptDismissed`, `updatedAt`.
  - `progress`: `lastSurahNumber`, `lastAyahNumber`, `lastAyahId`, `dailyHistory` (`Record<YYYY-MM-DD, ayahId[]>`), `visitedAyahIds`, `updatedAt`.
  - `bookmarks`: array of `{ ayahId, surahNumber, ayahNumber, collection, createdAt }`.
  - `reflections`: array of `{ id, ayahId, surahNumber, ayahNumber, body, createdAt, updatedAt }`.
  - `planEnrollments`: array of `{ planId, completedSessions, startedAt, lastSessionAt }`.
  - `library` (`LibraryState`): `plans` (`PlanState[]`), `reviews` (spaced-repetition `ReviewCard[]`), and `collections` (up to `50` user-defined `CustomCollection[]`).
  - `legacyPlaceholderProgress` / `legacyPlaceholderPlans`: optional archived Phase 1 placeholder progress kept separate from verified Quran totals.

## 2. Local JSON Export & Restore Merge (`lib/domain/restore.ts`)
- Supports v2 exports and `ayati-backup-v1` backup envelopes up to `4 MiB` with canonical ayah reference validation (`1..114`), stale-preview checks, and explicit local vs. incoming conflict resolution.
- **Limitation**: Snapshots do not track deletion tombstones yet, so items previously deleted locally can reappear when merging an older backup file.

## 3. Staged Cloud Backup Database (`lib/supabase/phase7-backups.sql`)
*(Inactive and unhosted; blocked by the operator's 2-free-project Supabase limit currently occupied by Kiralis and NomadOS.)*
- **Table**: `public.ayati_private_backups`
  - `user_id` (`uuid primary key references auth.users(id) on delete cascade`)
  - `revision` (`uuid not null default gen_random_uuid()`, optimistic locking)
  - `payload` (`jsonb not null`, constrained to `format = 'ayati-backup-v1'`, `snapshot.schemaVersion = '2'`, and `<= 1,048,576` bytes)
  - `updated_at` (`timestamptz`, stamped by trigger `ayati_backup_stamp()`)
- **Security Controls**: `FORCE ROW LEVEL SECURITY`, all privileges revoked from `public` and `anon`, `SELECT`/`INSERT`/`UPDATE`/`DELETE` granted strictly to `authenticated` when `(select auth.uid()) = user_id` and `(select auth.jwt()->>'is_anonymous') is distinct from 'true'`.
- **Important**: Do **not** apply the obsolete Phase 1 blueprint `lib/supabase/schema.sql`.

## 4. Dedicated AYATI Supabase Installation Procedure (Phase 13B Gate)
Do not deploy onto an existing unrelated Supabase project or activate paid tiers prematurely. When a dedicated free-tier AYATI project is available:
1. Create a fresh dedicated Supabase project for AYATI and enable only Email OTP authentication (confirm `{{ .Token }}` templates for both sign-up confirmation and magic-link, configure rate limits, expiry, and approved origins; keep built-in developer email scope until suitable delivery is configured).
2. Review and execute **`lib/supabase/phase7-backups.sql`** in the Supabase SQL Editor (never run `lib/supabase/schema.sql`).
3. Verify Data API access, `FORCE ROW LEVEL SECURITY` policies, and Supabase Security Advisors.
4. Test with two distinct real authenticated accounts + anonymous denial checks, and complete pre-cloud release gates (account-scoped IndexedDB isolation, account deletion flow/RPC, and reflection privacy review).
5. Only then set `NEXT_PUBLIC_AYATI_CLOUD_PREVIEW="true"`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`) in the target environment.

## 5. Legacy Phase 1 Database Blueprint (Retained, Unused)
- `lib/supabase/schema.sql` (7-table Phase 1 schema), `lib/supabase/types.ts`, and `lib/supabase/sync-adapter.ts` (`LocalOnlySyncAdapter` checking `NEXT_PUBLIC_SUPABASE_ANON_KEY`) have **zero runtime references** and are retained solely for historical reference until safe removal/consolidation in Phase 13B.
