# AYATI — Phase 12E: Local Data Persistence, Functional Certification & End-to-End Reliability

**Phase Status:** Completed & Verified  
**Preceding Phase:** Phase 12D.2 (`PHASE_12D2_STUDY_INTEGRITY.md`)  
**Next Recommended Phase:** Phase 12F — Premium UX/UI Refinement (`DEVELOPMENT_ROADMAP.md`)

---

## 1. Objective

Harden AYATI's local persistence lifecycle (`IndexedDB` + `localStorage` fallback), eliminate the intermittent reload race affecting `tests/e2e/library.spec.ts` and real browser reloads, add backward-compatible deletion tombstone safeguards for JSON backup merges, isolate Playwright test server ports from the workspace dev server, and certify end-to-end functionality across desktop and mobile viewports.

---

## 2. Root Cause Analysis (Persistence & E2E Flakiness)

1. **Inverted Commit Order (`IndexedDB` vs. `localStorage`)**:
   - Previously, `saveLocalSnapshot()` in `lib/storage/indexeddb.ts` wrote `localStorage.setItem('ayati_local_snapshot_v1', ...)` **synchronously before** `openDatabase()` and the IndexedDB `readwrite` transaction completed.
   - E2E specs (`library.spec.ts`, `restore.spec.ts`, `offline.spec.ts`, `certification.spec.ts`, `premium-ux.spec.ts`) polled `localStorage` and called `page.reload()` immediately. Because IndexedDB was still mid-transaction, reloading aborted the newer write while `loadLocalSnapshot()` unconditionally preferred older IndexedDB records over newer `localStorage` data.
2. **Unserialized Async Writes & Reset Race**:
   - Rapid consecutive writes could execute out of order across concurrent IndexedDB connections, and `resetLocalSnapshot()` lacked generation/in-flight coordination, allowing pending writes to resurrect wiped data.
   - `AyatiProvider` previously wrote redundantly from `useEffect([snapshot])` without a hydration guard on all mutators (`updatePreferences`, `toggleBookmark`, `updateBookmarkCollection`, `saveReflection`, `deleteReflection`, `startOrAdvancePlan`).
3. **Silent Failure & Optimistic UI**:
   - `saveLocalSnapshot()` swallowed all storage exceptions (`Promise<void>`), allowing `DeepStudyContent.tsx` and `RestoreBackupPanel.tsx` to display `"Reflection saved locally"` and `"Merge applied to the local library."` even when storage failed.

---

## 3. Implemented Architecture & Safeguards

1. **Serialized Persistence Engine (`lib/storage/indexeddb.ts`)**:
   - Implemented `createLocalPersistenceStore(deps?)` with a single-flight serialized async queue and pending-write coalescing.
   - Commits **IndexedDB FIRST** (both `snapshot_v1` and monotonic `{ seq }` metadata `snapshot_meta_v1` inside one `readwrite` transaction awaiting `tx.oncomplete`), then writes `ayati_local_meta_v1` and `ayati_local_snapshot_v1` to `localStorage` **after** IndexedDB commits (or as a fallback with the higher `seq` if IndexedDB fails).
   - `loadLocalSnapshotDetailed()` compares monotonic `seq` counters between IndexedDB and `localStorage`, selecting whichever valid snapshot is newer (breaking equal ties in favor of IndexedDB for full backward compatibility).
   - `resetLocalSnapshotDetailed()` increments an internal generation counter, supersedes queued writes, awaits any active in-flight write, and writes a fresh `schemaVersion: 2` snapshot clearing all data and tombstones.
   - Added pure, idempotent `sanitizeSnapshot` validation and structured `PersistenceWriteResult` (`ok`, `indexedDbSaved`, `localStorageSaved`, `superseded`, `error`).
2. **Backward-Compatible Deletion Tombstones (`lib/storage/tombstones.ts`, `lib/domain/library.ts`, `lib/domain/restore.ts`, `lib/supabase/backup-format.ts`)**:
   - Added optional `deletions?: DeletionTombstones` (`bookmarks`, `reflections`, `reviews`, `collections`) on `AyatiLocalSnapshot` (`schemaVersion: 2`), omitted cleanly when empty.
   - Recorded tombstones on bookmark deletion, reflection deletion, review removal, and custom collection removal; cleared tombstones if the same key is explicitly recreated later.
   - Updated `previewRestore()` to prevent ordinary `'local'` merges from resurrecting locally deleted items when merging older backups, surface live-vs-tombstone divergences transparently as `conflicts`, preserve strictly newer remote recreations (`createdAt`/`updatedAt > deletedAt`), prune deleted bookmark IDs from collections when `'incoming'` applies a deletion, and handle legacy v2 backups lacking `deletions` gracefully.
   - Updated `buildBackup(snapshot, false)` and `isBackupEnvelope()` so excluded private reflections also strip `deletions.reflections`.
3. **Honest Provider & UI Error Handling (`components/providers/AyatiProvider.tsx`, `DeepStudyContent.tsx`, `RestoreBackupPanel.tsx`, `AppShell.tsx`, `SettingsView.tsx`)**:
   - Guarded all mutators with `hasHydratedRef.current` and unified writes through `commitSnapshot()` tracking `latestSnapshotRef.current`.
   - Updated `saveReflection()` and `restorePreview()` to return `Promise<boolean>` resolved only after persistence finishes. Both `DeepStudyContent.tsx` and `RestoreBackupPanel.tsx` surface localized EN/AR/FR error alerts on failure instead of false confirmation messages.
   - Added a localized `role="alert"` storage banner in `AppShell.tsx` shown **only** when `persistenceError` is `true` (never rendered during normal operation).
   - Updated `RestoreBackupPanel.tsx` warning copy across EN, FR, and AR to explain tombstone protection and the unavoidable ambiguity of backups exported before deletion tracking.
4. **Isolated Playwright Configuration (`playwright.config.ts`)**:
   - Added validated `AYATI_E2E_PORT` (`1024..65535`, default `3000`), local-only `AYATI_E2E_BASE_URL`, opt-in `AYATI_E2E_EXTERNAL`, and optional `AYATI_E2E_EXECUTABLE_PATH`, preserving default GitHub CI behavior (`port 3000`, `reuseExistingServer: false`) while enabling isolated local container certification on `127.0.0.1:3099`.

---

## 4. Verification Results

- **TypeScript (`npm run typecheck`):** Passed (`0` errors).
- **ESLint (`npm run lint`):** Passed (`0` errors, `0` warnings).
- **Content & Unit Suite (`npm test`):** Passed `100/100` (`26/26` content integrity tests + `74/74` unit tests including new `tests/unit/persistence.test.ts` and expanded `tests/unit/restore.test.ts`).
- **Production Build (`NODE_ENV=production npm run build`):** Passed (`195 kB` First-load JS).
- **Playwright E2E Suite (`AYATI_E2E_PORT=3099 npx playwright test`):** `30/31` passed across `17` specs including `library.spec.ts` (`2/2`), `persistence-reliability.spec.ts` (`2/2`), `restore.spec.ts`, `offline.spec.ts`, `certification.spec.ts`, `security-headers.spec.ts`, `reader.spec.ts` (7 viewports), `reader-virtualization.spec.ts`, `study-integrity.spec.ts`, and `mobile-benchmark.spec.ts`. The `1` remaining spec (`study-audio.spec.ts`) failed only because `NEXT_PUBLIC_RECITATION_PREVIEW` is `false` in the default production build (verified gated by `security-headers.spec.ts` asserting `media-src 'none'`; `.github/workflows/verify-study-audio.yml` passes `NEXT_PUBLIC_RECITATION_PREVIEW='true'`).
- **Live Browser & Responsive Verification (`http://localhost:3000/?autostart=1`):** Verified via headless Chromium across `390×844`, `768×1024`, and `1440×900` in Light/EN and Midnight Dark/AR RTL (`scrollWidth === innerWidth`, `0` console errors/warnings, `0` unintended alert banners).
