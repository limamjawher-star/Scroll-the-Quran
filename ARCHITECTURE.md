# AYATI — System Architecture

## 1. High-Level Architectural Goals
- **Modular & Decoupled**: Pure domain logic (`lib/domain/*`), content adapters & loaders (`lib/quran/*`), localization (`lib/i18n/*`), local persistence (`lib/storage/*`), and staged cloud backup contracts (`lib/supabase/*`) are separated from UI components.
- **Local-First & Credential-Free Core**: Reading, search, study, library management, and JSON backup/restore operate locally in the browser via IndexedDB + `localStorage` fallback with zero required external credentials.
- **Cloudflare & Vercel Compatible**: Standard Next.js App Router (`output: 'standalone'`) with static JSON content/study packs in `public/data/` and zero server-side runtime secrets required for core reading.

## 2. Directory Structure

```text
app/
  globals.css                # Tailwind v4 tokens, color-scheme, .ayati-select, .quran-script RTL rules
  layout.tsx                 # Root layout loading Manrope, Lora, Amiri fonts & PWA metadata
  manifest.ts                # Native Next.js Web App Manifest
  page.tsx                   # Client entry mounting ReaderBootstrap -> AyatiProvider + AppShell
  about/page.tsx             # Server-rendered public product overview
  pricing/page.tsx           # Server-rendered Free vs planned AYATI Plus comparison (noindex)
  quran/                     # Server-rendered public directory (/quran, /quran/[surah], /quran/[surah]/[ayah])
  social-card/route.tsx      # Dynamic 1200x630 brand-only OpenGraph PNG route
  robots.ts, sitemap.ts      # Public SEO routes gated by AYATI_PUBLIC_SITE_URL & AYATI_PUBLIC_INDEXING
components/
  discover/                  # DiscoverView (search, topics) & SourceStudyAssistant (deterministic lookup)
  journey/                   # JourneyView (7-day chart, adaptive goals) & ReadingPlans (7/30/60/90-day plans)
  layout/AppShell.tsx        # Adaptive mobile bottom bar / tablet rail / desktop sidebar
  onboarding/OnboardingModal.tsx
  providers/                 # ReaderBootstrap (pack fetch + SHA-256 gate) & AyatiProvider (state & IndexedDB)
  public/                    # PublicNavigation, ShareVerse, PricingComparison
  pwa/                       # PWAInstallControl, OfflineBanner, OfflineReadiness
  reader/                    # ImmersiveReader, SurahPickerSheet, DeepStudyPanel, DeepStudyContent,
                             # TafsirStudy, WordStudy, ReadingPreferences, RecitationPanel, VerseTranslation
  saved/                     # SavedView (bookmarks, custom collections, reflections) & Memorization
  settings/                  # SettingsView, RestoreBackupPanel, CloudBackupPanel
  ui/                        # BrandMark, SegmentedControl, Sheet
hooks/
  use-pwa-install.ts         # beforeinstallprompt + standalone + iOS detection
  use-online-status.ts       # Browser online/offline status
lib/
  build/                     # next-dist-dir.mjs (validated AYATI_NEXT_DIST_DIR resolver)
  domain/                    # Pure domain logic: discovery.ts, journey.ts, library.ts,
                             # membership.ts, restore.ts, source-study.ts, subscription.ts
  i18n/                      # Locale types, helpers, EN/AR/FR dictionaries
  quran/                     # QuranContentAdapter, RuntimeQuranContentAdapter, VerifiedQuranContentAdapter,
                             # load-reader-packs.ts, startup-metrics.ts, study-resources.ts, recitation.ts,
                             # public-content.ts, public-links.ts, source-info.ts, registry.ts, placeholder-provider.ts (test guard)
  storage/                   # Serialized IndexedDB (ayati_local_db v1 + seq metadata) + localStorage fallback & tombstones
  supabase/                  # Phase 7A staged cloud backup (cloud-config.ts, cloud-backup.ts,
                             # backup-format.ts, phase7-backups.sql) + retained legacy schema.sql/sync-adapter.ts
data/quran/                  # Pinned verbatim Tanzil, QuranEnc, Al-Muyassar, Corpus v0.4 sources,
                             # generated JSON, and SHA-256 manifests
public/
  data/reader/               # 3 hashed immutable JSON packs (arabic, english, french; 5,269,677 bytes)
  data/study/                # On-demand per-surah JSON: tafsir/arabic_moyassar/{1..114}.json & corpus/{1..114}.json
  sw.js, icon.svg, pwa-*.png, apple-touch-icon.png
scripts/                     # build-reader-packs.mjs, build-study-manifest.mjs, build-offline-manifest.mjs,
                             # build-isolated.mjs, start-isolated.mjs, content/* validators
tests/                       # content/ (node --test), unit/ (tsx --test), e2e/ (Playwright specs)
```

## 3. Quran Content & Study Loading Pipeline
- **Client Reader Bootstrap (`ReaderBootstrap` + `load-reader-packs.ts`)**: Fails fast if `!crypto.subtle`, fetches the 3 hashed immutable JSON files from `public/data/reader/` (`arabic`, `english`, `french`), verifies byte lengths, SHA-256 checksums (`crypto.subtle.digest`, requiring a secure HTTPS/localhost context), and UTF-8 validity, records stage timings via `startup-metrics.ts`, then instantiates `RuntimeQuranContentAdapter` covering all 114 surahs and 6,236 ayahs. (Progressive chapter-based loading is designed in `PHASE_12G1_PERFORMANCE_ARCHITECTURE.md` for Phase 12G.2.)
- **Isolated Production Verification Builds (`next.config.ts`, `lib/build/next-dist-dir.mjs`)**: Setting `AYATI_NEXT_DIST_DIR=.next-verify` (via `npm run build:isolated` / `npm run start:isolated`) isolates local production verification builds from `.next/` used by `next dev` while preserving default `.next/` behavior for GitHub CI.
- **Server-Side Public Routes (`VerifiedQuranContentAdapter` via `lib/quran/index.ts`)**: Used directly by `/quran`, `/quran/[surah]`, and `/quran/[surah]/[ayah]` without shipping client reader bundles.
- **On-Demand Deep Study (`TafsirStudy.tsx` & `WordStudy.tsx`)**: Fetches `/data/study/tafsir/arabic_moyassar/{surah}.json` and `/data/study/corpus/{surah}.json` only when requested per surah through `loadVerifiedStudyResource` with manifest SHA-256 verification.
- **Deterministic Source Lookup (`SourceStudyAssistant.tsx`)**: Queries `RuntimeQuranContentAdapter` directly (`retrieveStudySources`); zero LLM or generative AI calls exist in the codebase.
- **Legacy Placeholder Adapter (`lib/quran/placeholder-provider.ts`)**: `Phase1PlaceholderQuranAdapter` is no longer used in the UI; it is retained solely for regression tests in `tests/unit/quran-adapter.test.ts`.

## 4. Persistence, Restore & Staged Cloud Backup
1. **Local Source of Truth**: `lib/storage/indexeddb.ts` (`createLocalPersistenceStore`) serializes writes for `AyatiLocalSnapshot` (`schemaVersion: 2`), committing IndexedDB (`ayati_local_db` `snapshot_v1` + monotonic `snapshot_meta_v1` sequence) **before** updating `localStorage` (`ayati_local_snapshot_v1` + `ayati_local_meta_v1`). On reload, `loadLocalSnapshotDetailed()` picks whichever valid snapshot has the newer revision sequence.
2. **Local JSON Backup, Deletion Tombstones & Merge (`lib/domain/restore.ts`, `lib/storage/tombstones.ts`)**: Supports v2 exports and `ayati-backup-v1` envelopes up to 4 MiB with canonical ayah validation, backward-compatible deletion tombstones preventing ordinary merge resurrection, and explicit conflict resolution.
3. **Staged Phase 7A Cloud Backup (`lib/supabase/cloud-backup.ts`)**: Uses `cloud-config.ts` (`NEXT_PUBLIC_AYATI_CLOUD_PREVIEW`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`), Email OTP (`persistSession: false`), optimistic `revision` locking, and `phase7-backups.sql` (`ayati_private_backups`). Currently **disabled and unhosted** pending a dedicated free Supabase project.
4. **Legacy Phase 1 Sync Blueprint**: `lib/supabase/schema.sql`, `lib/supabase/types.ts`, and `lib/supabase/sync-adapter.ts` (`LocalOnlySyncAdapter` checking `NEXT_PUBLIC_SUPABASE_ANON_KEY`) are **unused in runtime code** and retained for cleanup in Phase 13B.

## 5. Progressive Web App (PWA) Architecture
- `app/manifest.ts` serves the Web App Manifest (`display: 'standalone'`, `192x192`, `512x512`, `maskable`, and Apple touch icon).
- `public/sw.js` (registered in production only) caches the root shell, static Next assets, icons, and the 3 core reader packs. On-demand study packs (`~15 MB`), public routes (`/about`, `/quran/...`), and external CDN audio streams are **not** offline-cached in the current release.
