# AYATI — Database & Local Persistence Design

## 1. Phase 1 Local Persistence (IndexedDB)
Phase 1 persists all user data locally on-device with zero external credentials via `lib/storage/indexeddb.ts`:
- **Database**: `ayati_local_db` (schema version `1`)
- **Object Store**: `ayati_state` -> key `snapshot_v1`
- **Resilient Fallback**: Mirrors JSON snapshot to `localStorage` (`ayati_local_snapshot_v1`) when IndexedDB is unavailable in restricted browser contexts.
- **Stored Entities (`AyatiLocalSnapshot`)**:
  - `preferences`: `locale`, `theme`, `arabicFontScale`, `showTranslation`, `focusMode`, `dailyAyahGoal`, `onboardingCompleted`, `onboardingPromptDismissed`, `updatedAt`.
  - `progress`: `lastSurahNumber`, `lastAyahNumber`, `lastAyahId`, `dailyHistory` (`Record<YYYY-MM-DD, ayahId[]>`), `visitedAyahIds`, `updatedAt`.
  - `bookmarks`: array of `{ ayahId, surahNumber, ayahNumber, collection, createdAt }`.
  - `reflections`: array of `{ id, ayahId, surahNumber, ayahNumber, body, createdAt, updatedAt }`.
  - `planEnrollments`: array of `{ planId, completedSessions, startedAt, lastSessionAt }`.

## 2. Future Cloud Database Blueprint (Supabase PostgreSQL — Phase 3+)
Defined in `lib/supabase/schema.sql` and typed in `lib/supabase/types.ts` (inactive during Phase 1):

| Table | Primary Key | Sensitivity | RLS Policy |
|---|---|---|---|
| `public.profiles` | `id (auth.users)` | Personal | `auth.uid() = id` (select/insert/update own) |
| `public.user_preferences` | `user_id` | Personal | `auth.uid() = user_id` (all own) |
| `public.reading_progress` | `user_id` | **Sensitive Religious Activity** | `auth.uid() = user_id` (all own) |
| `public.bookmarks` | `id` (unique `user_id, ayah_id`) | **Sensitive Religious Activity** | `auth.uid() = user_id` (all own) |
| `public.reflections` | `id` | **Strictly Private Journal** | `auth.uid() = user_id` (all own) |
| `public.reading_plan_enrollments` | `id` (unique `user_id, plan_id`) | Sensitive | `auth.uid() = user_id` (all own) |
| `public.subscriptions` | `user_id` | Billing Entitlement | `auth.uid() = user_id` (select-only; server webhook updates) |

## 3. Sync Architecture Contract (`lib/supabase/sync-adapter.ts`)
- Phase 1 runs `LocalOnlySyncAdapter` (zero network egress).
- Phase 3 will introduce `SupabaseSyncAdapter` using `@supabase/ssr` with user-initiated opt-in sync and timestamp-aware conflict resolution so local reading never blocks on network latency.
