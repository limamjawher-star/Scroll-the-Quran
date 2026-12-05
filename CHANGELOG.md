# Changelog

## [0.12.8-phase12g1] — Phase 12G.1: Build Isolation, Startup Performance Audit & Progressive Loading Architecture
### Added
- Created `lib/build/next-dist-dir.mjs`, `scripts/build-isolated.mjs`, and `scripts/start-isolated.mjs` plus `npm run build:isolated` / `npm run start:isolated` (`AYATI_NEXT_DIST_DIR=.next-verify`) so isolated production verification builds preserve the active `.next/` development server and restore `tsconfig.json` and `next-env.d.ts`.
- Created `lib/quran/startup-metrics.ts` providing lightweight `performance.mark` and in-memory stage timing instrumentation (`fetchMs`, `hashMs`, `parseMs`, `adapterInitMs`, `snapshotHydrationMs`, `firstAyahVisibleMs`, `controlsInteractiveMs`) with zero UI telemetry.
- Added unit tests in `tests/unit/build-isolation.test.ts`.
- Created `PHASE_12G1_PERFORMANCE_ARCHITECTURE.md` documenting build isolation, measured Pixel 7 throttled cold-start baseline (`3,813 ms` median first ayah visible, `1,258 KB` compressed / `5,270 KB` raw upfront packs), progressive chapter-loading architecture, compatibility matrix, and Phase 12G.2 acceptance criteria.

### Changed
- Updated `next.config.ts`, `scripts/build-offline-manifest.mjs`, `playwright.config.ts`, and `.gitignore` to support validated `AYATI_NEXT_DIST_DIR` isolation without altering default `.next` GitHub CI behavior.
- Updated `lib/quran/load-reader-packs.ts` (fail-fast `crypto.subtle` check, shared `TextDecoder`, per-pack timings), `components/providers/ReaderBootstrap.tsx`, `components/providers/AyatiProvider.tsx`, and `components/reader/ImmersiveReader.tsx` with bounded startup stage marks.

## [0.12.7-phase12f] — Phase 12F: Premium Consumer UX/UI Refinement
### Added
- Created `PHASE_12F_PREMIUM_UX.md` documenting UI refinements, viewport checks, and test results.
- Added reusable `.ayati-input` styling and semantic CSS variables (`--ayati-panel-muted`, `--ayati-muted-ink`) in `app/globals.css`.
- Added `responsiveGrid` prop to `components/ui/SegmentedControl.tsx` (`grid-cols-2 sm:inline-flex`) and `embedded` prop to `RestoreBackupPanel.tsx` and `CloudBackupPanel.tsx`.

### Changed
- Tightened mobile bottom navigation bar (`60px` + safe area), added `text-wrap: balance` on `.ayati-editorial-heading`, expanded `prefers-reduced-motion` handling, updated Midnight dark-mode styling on `ReaderBootstrap`, and modernized stale Phase 2 copy in `lib/i18n/dictionaries.ts`.
- Polished `ImmersiveReader`, `VerseTranslation`, `ReadingPreferences` (with `aria-describedby` focus hint), `SurahPickerSheet` (with search clear button), `DeepStudyContent`, `TafsirStudy`, and `WordStudy` with consistent Emerald/Gold focus rings, hairline row separation, and `tabular-nums`.
- Reordered `DiscoverView` around prominent search, replaced literal `rounded-full` topic pills with `2×2`/`4×1` structured `rounded-xl` grid tiles, improved empty-state clear CTA, and upgraded `SourceStudyAssistant` disclosure with Lucide `ChevronDown` and a non-AI source scope callout.
- Switched `JourneyView` progress ring to `var(--ayati-accent)` for Light/Midnight parity, refined today's 7-day chart bar highlight and `ReadingPlans` states, removed duplicate `"Custom collections"` heading/label in `SavedView`, and refined `Memorization` controls.
- Consolidated `SettingsView` into 4 structured editorial sections (resolving `"Generou / s"` wrapping on 390px viewports), refined `OfflineReadiness`, and polished `PublicHeader`, `PricingComparison`, `ShareVerse`, `/about`, `/pricing`, `/quran`, `/quran/[surah]`, and `/quran/[surah]/[ayah]`.

## [0.12.6-phase12e] — Phase 12E: Local Data Persistence, Functional Certification & End-to-End Reliability
### Added
- Created `lib/storage/tombstones.ts` defining canonical deletion tombstones (`bookmarks`, `reflections`, `reviews`, `collections`), timestamp validation, and bucket sanitization helpers.
- Added isolated persistence store unit tests (`tests/unit/persistence.test.ts`), expanded tombstone merge & privacy tests (`tests/unit/restore.test.ts`), and added end-to-end persistence/failure/reset browser tests (`tests/e2e/persistence-reliability.spec.ts`).
- Added `PHASE_12E_FUNCTIONAL_CERTIFICATION.md`.

### Changed
- Rebuilt `lib/storage/indexeddb.ts` around serialized single-flight writes (`createLocalPersistenceStore`), committing IndexedDB (`snapshot_v1` + `snapshot_meta_v1`) **before** updating `localStorage` (`ayati_local_snapshot_v1` + `ayati_local_meta_v1`), comparing revision sequences on load, coalescing rapid updates, and cancelling pre-reset writes cleanly on `resetLocalSnapshotDetailed()`.
- Updated `lib/domain/library.ts`, `lib/domain/restore.ts`, and `lib/supabase/backup-format.ts` to track deletions/re-creations, block resurrection of deleted records during ordinary `'local'` merges, prune collection memberships when applying `'incoming'` deletions, strip reflection tombstones when `includeReflections` is `false`, and remain compatible with legacy v2 exports.
- Updated `components/providers/AyatiProvider.tsx`, `components/reader/DeepStudyContent.tsx`, `components/settings/RestoreBackupPanel.tsx`, `components/settings/SettingsView.tsx`, and `components/layout/AppShell.tsx` to guard all mutators before hydration, return real persistence status (`Promise<boolean>`) before showing saved/merged confirmations, and render localized failure alerts when browser storage writes fail.
- Updated `playwright.config.ts` to support isolated `AYATI_E2E_PORT`, local `AYATI_E2E_BASE_URL`, `AYATI_E2E_EXTERNAL`, and `AYATI_E2E_EXECUTABLE_PATH` without changing default CI (`port 3000`) behavior.

## [0.12.5-phase12d2] — Phase 12D.2: Cryptographic Study Content Integrity & Secure Dataset Loading
### Added
- Created `scripts/build-study-manifest.mjs` and generated deterministic `lib/quran/study-pack-manifest.json` (`114` Al-Muyassar tafsir + `114` Corpus v0.4 morphology chapters, `14,706,206` bytes total) after re-verifying every pinned raw source (`arabic_moyassar` and `quranic-corpus-morphology-0.4.txt`).
- Created `lib/quran/load-study-resource.ts` implementing fail-closed same-origin path allowlists, `redirect: 'error'`, response origin/type/URL checks, `Content-Length` + byte-length bounds (`256 KiB` tafsir / `1280 KiB` corpus), `crypto.subtle.digest('SHA-256', buffer)` verification, fatal UTF-8 decoding, provenance validation, and a bounded 12-entry LRU cache.
- Added content integrity tests (`tests/content/study-packs.test.mjs`), unit loader tests (`tests/unit/study-loader.test.ts`), browser corruption/recovery E2E spec (`tests/e2e/study-integrity.spec.ts`), read-only CI workflow (`.github/workflows/verify-phase12.yml`), and `PHASE_12D2_STUDY_INTEGRITY.md`.

### Changed
- Upgraded `components/reader/TafsirStudy.tsx` and `components/reader/WordStudy.tsx` to load chapters exclusively through `loadVerifiedStudyResource` with localized EN/AR/FR loading, verified, offline, network, integrity, and retry states, plus stale-verse race guards.
- Integrated `node scripts/build-study-manifest.mjs` into `package.json` `pre*` hooks alongside `build-reader-packs.mjs`.

## [0.12.4-phase12d1] — Phase 12D.1: Advanced Security Headers & Content Security Policy
### Added
- Created `lib/security/headers.ts` to generate environment-aware HTTP security headers and enforced Content Security Policy (`default-src 'self'`, `'unsafe-eval'` strictly blocked in production, disabled integrations locked to `media-src 'none'` / `connect-src 'self'`, preview-safe `frame-ancestors`, and standalone HTTPS-only `Strict-Transport-Security` + `X-Frame-Options: DENY` + `upgrade-insecure-requests`).
- Added unit tests in `tests/unit/security-headers.test.ts` and targeted route/CSP Playwright test `tests/e2e/security-headers.spec.ts`.
- Added `PHASE_12D1_SECURITY_HEADERS.md`.

### Changed
- Updated `next.config.ts` to apply security headers on `/(.*)`, set `poweredByHeader: false`, remove unused `picsum.photos` image remote patterns, and enforce `Cache-Control: public, max-age=0, must-revalidate` on `/sw.js`.
- Hardened `public/sw.js` to reject `..`/`//` paths in the asset allowlist, require `response.type === 'basic' && !response.redirected` on install, guard `only-if-cached` fetches, and validate `event.origin` on `message` requests.

## [0.12.3-phase12c] — Phase 12C: Dependency Security Remediation & Build Stability
### Changed
- Upgraded `tailwindcss` and `@tailwindcss/postcss` (`4.1.11` → `4.3.5`) to drop transitive `tar@7.5.24` (`20` advisories eliminated).
- Removed unused `@tailwindcss/typography` (`^0.5.19`) to eliminate transitive `postcss-selector-parser@6.0.10` (`1` moderate advisory eliminated).
- Deleted obsolete ESLint 8 `.eslintrc.json` (confirmed superseded by ESLint 9 `eslint.config.mjs`).
- Updated `bun.lock` and generated synchronized `package-lock.json` for AI Studio and GitHub CI (`npm ci`) parity (`bun audit`: `25` → `4` build-time advisories in `next@15.5.29 > postcss@8.4.31`).
- Added `PHASE_12C_DEPENDENCY_SECURITY.md`.

## [0.12.2-phase12b] — Phase 12B: Documentation, Environment Configuration & Architecture Consistency
### Changed
- Audited all `process.env` references across source files and reconciled `.env.example` (`NEXT_PUBLIC_RECITATION_PREVIEW`, `NEXT_PUBLIC_AYATI_CLOUD_PREVIEW`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `AYATI_PUBLIC_SITE_URL`, `AYATI_PUBLIC_INDEXING`, optional `DISABLE_HMR`), removing phantom/legacy variables (`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_QURAN_ADAPTER_MODE`, `NEXT_PUBLIC_APP_URL`, `APP_URL`, and unimplemented future secret placeholders).
- Reconciled `README.md`, `ARCHITECTURE.md`, `FEATURE_STATUS.md`, `DEVELOPMENT_ROADMAP.md`, `SECURITY.md`, `DATABASE_DESIGN.md`, `CONTENT_INTEGRITY.md`, `PRODUCT_REQUIREMENTS.md`, and `HANDOVER_STATUS.md` through Phase 12A/12B.
- Documented the dedicated Supabase installation procedure for `lib/supabase/phase7-backups.sql` and cataloged legacy Phase 1 files (`schema.sql`, `types.ts`, `sync-adapter.ts`, `.eslintrc.json`, `placeholder-provider.ts`) with retention/cleanup guidance.
- Added `PHASE_12B_ARCHITECTURE_HYGIENE.md`.

## [0.12.1-phase12a] — Phase 12A: UI Corrections, Accessibility & Code Hygiene
### Fixed
- Fixed Midnight dark-mode contrast and selected states on `SurahPickerSheet` surah number badges.
- Added `color-scheme` and reusable `.ayati-select` styling in `app/globals.css`, applied across `SurahPickerSheet`, `SourceStudyAssistant`, `DiscoverView`, and `SavedView` (`44px` height, readable dark `<option>` menus, RTL alignment).
- Upgraded icon buttons, inputs, and action controls in affected views to `44×44px` touch targets and consistent `focus-visible` rings.
- Replaced internal `<a>` links (`/about`, `/quran`, `/pricing`) in `SettingsView.tsx` with Next.js `<Link>`, resolving both ESLint warnings.
- Removed `eslint.ignoreDuringBuilds: true` from `next.config.ts`.
- Added `PHASE_12A_UI_HYGIENE.md`.

## [0.11.0-phases2b-11a] — Phases 2B – 11A: Verified Quran Reader, Study, Library, Packs, SEO & Cloud/Restore Foundations *(External GitHub Milestones)*
### Added
- **Phases 2B – 2E**: Switched live reader to verified Tanzil Uthmani v1.1 (`114` surahs / `6,236` ayahs) and QuranEnc English (`english_rwwad`) + French (`french_rashid`) translations; added gated Al Quran Cloud recitation preview (`NEXT_PUBLIC_RECITATION_PREVIEW`), offline readiness UI, reading preferences, and certification checks.
- **Phases 3 – 4**: Premium UX refinements and on-demand per-surah Deep Study integrating Al-Muyassar v1.0.1 (`6,236` tafsir records) and Quranic Arabic Corpus v0.4 (`128,219` word morphology segments).
- **Phases 5 – 6**: Multilingual discovery search with literal lexical topic filters, 7-day reading chart, adaptive daily goals, 4 structured reading plans (`7`, `30`, `60`, `90` days), custom collections (`<=50`), searchable reflections, and spaced-repetition memorization (`schemaVersion: 2`).
- **Phases 7A – 7B**: Staged Email OTP cloud backup foundation (`lib/supabase/phase7-backups.sql`, `cloud-config.ts`, `cloud-backup.ts`, `CloudBackupPanel`, disabled via `NEXT_PUBLIC_AYATI_CLOUD_PREVIEW`) and local JSON backup/merge (`RestoreBackupPanel`).
- **Phases 8A – 8D**: Split client reader data into three SHA-256 verified immutable packs (`public/data/reader/`, `5,269,677` bytes total) via `ReaderBootstrap` + `RuntimeQuranContentAdapter`, and added native `content-visibility` feed windowing.
- **Phases 9 – 11A**: Server-rendered public routes (`/about`, `/quran`, `/quran/[surah]`, `/quran/[surah]/[ayah]`, `/pricing`, `/social-card`, `robots.txt`, `sitemap.xml` with `noindex` default), Free vs. planned AYATI Plus membership comparison (payments inactive), and deterministic `SourceStudyAssistant` (zero generative AI).

## [0.2.0-phase2a] — Phase 2A: Official Quran Dataset Acquisition & Verification
### Added
- Imported Phase 2A content verification gate artifacts from `phase-2-content-integrity` (`PHASE_2_CONTENT_GATE.md`, `scripts/content/validate-tanzil.mjs`, `tests/content/validate-tanzil.test.mjs`).
- Acquired official verbatim **Tanzil Quran Text (Uthmani, Version 1.1, numbered `txt-2`)** (`data/quran/sources/tanzil/quran-uthmani.txt`, `1,396,087` bytes, SHA-256 `6933e133dd56db778c801bf738848454e43648105a151e8d84d86a7cae39ec5f`) and generated immutable manifest `data/quran/manifests/tanzil-uthmani-v1.1.manifest.json`.
- Acquired official verbatim **Tanzil Quran Metadata XML (Version 1.0)** (`data/quran/sources/tanzil/quran-data.xml`, `77,234` bytes, SHA-256 `8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a`) and generated immutable manifest `data/quran/manifests/tanzil-metadata-v1.0.manifest.json`.
- Added metadata structural validator `scripts/content/validate-tanzil-metadata.mjs` and regression test suite `tests/content/validate-tanzil-metadata.test.mjs`.
- Added pure TypeScript staging parser (`lib/quran/tanzil-parser.ts`) and fail-closed `QuranContentAdapter` preparation scaffold (`lib/quran/tanzil-adapter-scaffold.ts`) with unit/integrity tests (`tests/unit/tanzil-staging.test.ts`).
- Updated `lib/quran/registry.ts` with verified SHA-256 checksums while keeping the live production reader strictly on `Phase1PlaceholderQuranAdapter` until Phase 2B.

## [0.1.0] — Phase 1: Competitive Analysis, Product Foundation & Premium UX/UI
### Added
- Competitive analysis of Scroll the Bible (`COMPETITIVE_ANALYSIS.md`) based on live inspection of `https://scrollthebibleapp.com/` and public product documentation.
- Original AYATI visual identity (`#102C26`, `#286652`, `#D6B981`, `#F7F4EB`, `#161A18`), geometric `BrandMark`, `Manrope` + `Lora` + `Amiri` typography, and reusable UI primitives (`SegmentedControl`, `Sheet`).
- Adaptive mobile-first `AppShell`: compact mobile bottom tab bar (`Read`, `Discover`, `Journey`, `Saved`), tablet icon rail, and desktop editorial sidebar.
- `ImmersiveReader`: full-viewport vertical scroll-snap ayah feed, Surah selector sheet, start-edge vertical Ayah Scrubber Rail, keyboard navigation, translation visibility toggle, audio recitation scaffold, and minimalist edge actions.
- `DeepStudyPanel`: mobile bottom sheet and desktop docked split-pane inspector with `Tafsir`, `Word Study`, `Context`, and local-only `Private Reflection` tabs.
- `DiscoverView`: real-time search and thematic filtering across passages with direct Reader and Deep Study links.
- `JourneyView`: daily reading progress ring, streak counter, daily ayah target selector, interactive reading plans, and transparent Free/Plus roadmap preview (payments inactive).
- `SavedView`: bookmarked ayahs with collection assignment (`Favorites`, `Deep Study`, `Memorize`) and private reflections journal.
- `SettingsView`: Light/Dark/System themes, English/Arabic (full RTL)/French localization, Arabic script scale, focus mode, onboarding replay, PWA install control, Content Authenticity & Source Registry viewer, JSON export, and inline-confirmed local data reset.
- Optional non-blocking 3-step `OnboardingModal` with `?autostart=1` bypass and zero registration barriers.
- Verified Quran Content Adapter architecture (`lib/quran/*`) with versioned source registry and explicitly identified Phase 1 development placeholders (zero AI-generated scripture).
- Local IndexedDB persistence (`lib/storage/indexeddb.ts`) with `localStorage` fallback.
- Future Supabase integration blueprint (`lib/supabase/schema.sql`, `types.ts`, `sync-adapter.ts`) with strict RLS policies.
- PWA compliance (`app/manifest.ts`, `public/icon.svg`, compliant 192px/512px/maskable/180px PNG icons, `public/sw.js`, `PWAInstallControl`, `OfflineBanner`).
- Automated unit and content-integrity test suite (`tests/unit/*.test.ts`) and full project documentation suite.
