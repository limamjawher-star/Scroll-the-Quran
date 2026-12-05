# AYATI (آياتي) — Development Handover Status

**Baseline Commit (External GitHub Sync):** `dc01a6338fc9f1e599d360bb88474d6651ace61d` (PR #21, `main` branch)  
**Repository:** `https://github.com/limamjawher-star/Scroll-the-Quran`  
**Scope:** Lightweight handover audit of the synchronized Google AI Studio workspace through Phase 11A.

---

## 1. Workspace Status

- **Repository Synchronization:** All Phase 1 through Phase 11A source files, data packs, study packs, scripts, tests, workflows, and phase briefs are present in the workspace. Note that `.git` metadata is not exposed inside the AI Studio container, so local `git log` / `git diff` history could not be inspected directly; verification is grounded in workspace files and runnable checks.
- **Directory Structure:**
  - `app/` — Root SPA shell (`page.tsx`, `layout.tsx`), public server-rendered routes (`/about`, `/pricing`, `/quran`, `/quran/[surah]`, `/quran/[surah]/[ayah]`), `/social-card`, `robots.ts`, `sitemap.ts`.
  - `components/` — Modular client views across `reader/`, `discover/`, `journey/`, `saved/`, `settings/`, `pwa/`, `public/`, `layout/`, `providers/`, and `ui/`.
  - `lib/` — Verified Quran content loader/runtime (`lib/quran/`), IndexedDB/local snapshot & restore engine (`lib/storage/`, `lib/domain/`), i18n dictionaries (`lib/i18n/`), and staged Supabase cloud backup client/SQL (`lib/supabase/`).
  - `public/data/` — 3 immutable reader packs (`5,269,677` bytes total) + `114` Al-Muyassar tafsir files + `114` Quranic Arabic Corpus v0.4 morphology files + `sw.js`.
  - `tests/` — Content integrity tests, unit tests (`node:test`), and `16` Playwright E2E spec files (`tests/e2e/`).
- **Live Preview Availability:** Running locally on `http://127.0.0.1:3000`. HTTP `200` confirmed on `/`, `/about`, `/pricing`, `/quran`, `/quran/2/255`, `/robots.txt`, and `/sitemap.xml`. Bounded headless Chromium check on `/?autostart=1` confirmed clean rendering with `0` console errors/warnings and `0` horizontal overflow at `1440×900` and `390×844`.

---

## 2. ChatGPT Implementation Summary (Phases 1–11A)

- **Phases 1–2B (Core Reader & Verified Quran Content):** Immersive vertical ayah scrolling reader (`ImmersiveReader`), Surah/Juz/Ayah picker (`SurahPickerSheet`), reading preferences, Tanzil Uthmani v1.1 Arabic text (`114` surahs, `6,236` ayahs), and QuranEnc English (`english_rwwad`) + French (`french_rashid`) translations with source attribution.
- **Phases 2C–3 (Study Audio, Offline & UX Polish):** Preview verse recitation panel (`RecitationPanel`, gated behind `NEXT_PUBLIC_RECITATION_PREVIEW`), service worker (`public/sw.js`), offline readiness indicator, keyboard navigation, and light/Midnight dark modes.
- **Phase 4 (Deep Study):** On-demand Al-Muyassar v1.0.1 tafsir (`TafsirStudy`) and Quranic Arabic Corpus v0.4 word-by-word morphology (`WordStudy`) loaded per surah from `/data/study/`.
- **Phase 5 (Discovery):** Full-text/reference search (`DiscoverView`) with language filter (`all`/`ar`/`en`/`fr`), continue-reading & saved-item shortcuts, and 4 deterministic lexical topic filters.
- **Phase 6 (Journey & Library):** 7-day reading chart, adaptive daily goal suggestion, 4 structured reading plans (`ReadingPlans`: 7/30/60/90 days), custom collections up to 50 (`SavedView`), searchable/sortable private reflections, and spaced-repetition memorization review (`Memorization`).
- **Phases 7A–7B (Cloud Backup Foundation & Local Restore):** Staged Supabase Email OTP backup (`CloudBackupPanel`, `phase7-backups.sql`, memory-only session, strict RLS, optimistic `revision` locking, 900 KB limit, reflections opt-in excluded by default — disabled via `NEXT_PUBLIC_AYATI_CLOUD_PREVIEW`) plus local JSON export/import merge (`RestoreBackupPanel`, up to 4 MiB with conflict resolution).
- **Phases 8A–8D (Performance & Content Packs):** Split reader payload into 3 hashed immutable JSON packs (`public/data/reader/`) verified via `crypto.subtle` SHA-256 on bootstrap (`ReaderBootstrap`) and virtualized/windowed feed rendering.
- **Phase 9 (Public Web & SEO):** Server-rendered public pages (`/about`, `/quran`, `/quran/[surah]`, `/quran/[surah]/[ayah]`), dynamic `/social-card` OG image, `robots.txt`, and `sitemap.xml` (indexing disabled by default until `AYATI_PUBLIC_INDEXING=true` + HTTPS `AYATI_PUBLIC_SITE_URL`).
- **Phase 10A (Membership Presentation):** `/pricing` route and `PricingComparison` contrasting AYATI Free ($0) with planned AYATI Plus ($3.99/mo, $24.99/yr) without paywalling the Quran or enabling billing.
- **Phase 11A (Source-Grounded Study Assistant):** Deterministic lexical/canonical lookup tool (`SourceStudyAssistant`) inside Discover returning up to 8 verified matches without generative AI or LLM calls.

---

## 3. Feature Status

| Feature Area | Status | Notes |
| :--- | :--- | :--- |
| Vertical Quran Reader (114 Surahs / 6,236 Ayahs) | **Operational** | Verified packs (`5.27 MB`) + `ImmersiveReader`; clean desktop/mobile preview. |
| English & French Translations + RTL Arabic | **Operational** | QuranEnc Rowwad & Rashid; Arabic script direction preserved independently. |
| Al-Muyassar Tafsir & Corpus Word Study | **Operational (Runtime)** / **Unlicensed for Commercial SaaS** | `114` chapters / `6,236` tafsir records & `128,219` corpus segments verified against manifests; commercial permissions unresolved. |
| Search, Lexical Topics & Source Lookup | **Operational** | Deterministic client search + `SourceStudyAssistant` (no AI API). |
| Journey, Reading Plans, Bookmarks, Reflections, Memorization | **Operational (Local)** | Hardened serialized IndexedDB-first persistence with monotonic revision metadata, `localStorage` fallback, honest error states, and passing `library.spec.ts` + `persistence-reliability.spec.ts` reload recovery. |
| Recitation Audio Preview | **Gated / Partially Implemented** | Functional in UI when `NEXT_PUBLIC_RECITATION_PREVIEW=true` (hidden by default in `.env.example`), requires internet, has no offline cache, and lacks commercial audio rights clearance. |
| PWA / Offline Reader | **Partially Implemented** | Caches shell + 3 reader packs; study packs (`15 MB`), public routes, and audio are NOT cached; `ReaderBootstrap` blocks on `!crypto.subtle` over plain LAN HTTP. |
| Public SEO Routes (`/quran`, `/about`, `/pricing`, `/social-card`) | **Operational (Unindexed)** | All routes return HTTP `200`; `noindex` remains active until domain & `AYATI_PUBLIC_INDEXING=true`. |
| Supabase Cloud Backup & Auth (Phase 7A) | **Blocked / Disabled** | Code & SQL staged only; blocked by 2-free-project Supabase slot limit (occupied by Kiralis & NomadOS) and `NEXT_PUBLIC_AYATI_CLOUD_PREVIEW` off. |
| Local JSON Backup & Restore Merge (Phase 7B) | **Operational** | Up to 4 MiB merge with conflict resolution and backward-compatible deletion tombstones preventing ordinary merge resurrection; legacy backups pre-dating tombstones explicitly warned as non-exact. |
| AYATI Plus Billing, Checkout & Entitlements (Phase 10B) | **Missing (By Design)** | Presentation-only pricing table; no payment provider, webhooks, or gated entitlements. |
| AI-Assisted Study / Generative Discovery (Phase 11B) | **Missing (By Design)** | Intentionally deferred; no LLM API calls exist in the app. |

---

## 4. Outstanding Issues

### Bugs, UI/UX & Code Quality
- **Dark-Mode Contrast & Dropdown Styling (Resolved in Phase 12A — see `PHASE_12A_UI_HYGIENE.md`):**
  - `SurahPickerSheet.tsx` surah number badges now apply Midnight dark surfaces (`dark:bg-[#232B27]`) and high-contrast selected states.
  - Native `<select>` controls across `SurahPickerSheet.tsx`, `SourceStudyAssistant.tsx`, `DiscoverView.tsx`, and `SavedView.tsx` now share `.ayati-select` + `color-scheme` styling in `app/globals.css` with `44px` touch targets and dark-mode `<option>` readability.
  - **Resolved in Phase 12F (see `PHASE_12F_PREMIUM_UX.md`):** Replaced literal `rounded-full` topic pills in `DiscoverView` with structured `rounded-xl` grid selector tiles, promoted prominent search & empty-state filter reset, eliminated duplicate `"Custom collections"` heading/label in `SavedView`, fixed mobile wrapping on `Arabic Script Size` via `responsiveGrid` in `SegmentedControl`, consolidated `SettingsView` into 4 clean editorial groups with embedded backup panels, switched `JourneyView` progress ring to `var(--ayati-accent)`, standardized `.ayati-input` and `focus-visible` rings, and aligned public routes/headers with `BrandMark` and `min-h-11` targets.
- **ESLint Warnings & Next Config Masking (Resolved in Phase 12A):**
  - `SettingsView.tsx` internal links (`/about`, `/quran`, `/pricing`) were converted to Next.js `<Link>` components (`npm run lint`: `0` errors, `0` warnings).
  - `eslint.ignoreDuringBuilds: true` was removed from `next.config.ts`.
- **Startup Payload & Offline Gaps:**
  - `ReaderBootstrap` requires downloading, SHA-256 hashing, and parsing all `5.27 MB` of reader JSON packs on cold start before rendering the reader.
  - Service worker (`public/sw.js`) does not cache the `15 MB` tafsir/corpus study packs, public pages, or audio; `ReaderBootstrap` fails closed on non-localhost HTTP (`!crypto.subtle`).
- **Local Persistence, Reset Safety & Deletion Tombstones (Resolved in Phase 12E — see `PHASE_12E_FUNCTIONAL_CERTIFICATION.md`):**
  - Serialized `IndexedDB`-first commit order (`snapshot_v1` + `snapshot_meta_v1` seq before `localStorage` fallback), reset generation cancellation, pre-hydration mutator guards, honest failure alerts (`DeepStudyContent`, `RestoreBackupPanel`, `AppShell`), backward-compatible deletion tombstones (`lib/storage/tombstones.ts`), isolated `AYATI_E2E_PORT` Playwright support, and `30/31` local Playwright pass (`study-audio.spec.ts` gated by `NEXT_PUBLIC_RECITATION_PREVIEW=true`).
- **Documentation & `.env.example` Drift (Resolved in Phase 12B — see `PHASE_12B_ARCHITECTURE_HYGIENE.md`):** Reconciled `.env.example` (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_AYATI_CLOUD_PREVIEW`, `NEXT_PUBLIC_RECITATION_PREVIEW`, `AYATI_PUBLIC_SITE_URL`, `AYATI_PUBLIC_INDEXING`) and all root docs (`README.md`, `ARCHITECTURE.md`, `FEATURE_STATUS.md`, `DEVELOPMENT_ROADMAP.md`, `SECURITY.md`, `DATABASE_DESIGN.md`, `CHANGELOG.md`, `CONTENT_INTEGRITY.md`, `PRODUCT_REQUIREMENTS.md`) through Phase 12E; cataloged unused legacy Phase 1 files (`schema.sql`, `types.ts`, `sync-adapter.ts`, `.eslintrc.json`) for safe later cleanup.

### Security & Privacy Concerns
- **Dependency Vulnerabilities (Remediated in Phase 12C — see `PHASE_12C_DEPENDENCY_SECURITY.md`):** Reduced `bun audit` findings from `25` (`21` high, `4` moderate) to `4` (`2` high, `2` moderate; `2` `npm audit` entries) by upgrading `tailwindcss` & `@tailwindcss/postcss` to `4.3.5` (removing `tar`), removing unused `@tailwindcss/typography` (removing `postcss-selector-parser`), and deleting obsolete `.eslintrc.json`. Only `next@15.5.29 > postcss@8.4.31` (build-time CSS tooling, fix requires major upgrade to `next@16.x`) remains. Both `bun.lock` and `package-lock.json` are synchronized.
- **HTTP Security Headers & CSP (Implemented in Phase 12D.1 — see `PHASE_12D1_SECURITY_HEADERS.md`):** `lib/security/headers.ts` and `next.config.ts` now emit `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy` across routes, disable `X-Powered-By`, remove unused `picsum.photos` remote image patterns, harden `public/sw.js`, and gate standalone HTTPS headers (`HSTS`, `X-Frame-Options: DENY`, `frame-ancestors 'none'`) behind validated `AYATI_PUBLIC_SITE_URL` in production. *Remaining CSP trade-off:* `'unsafe-inline'` remains on `script-src`/`style-src` for Next.js 15 static/SW-cached RSC hydration and `motion/react` inline styles.
- **Cloud Backup Readiness Gaps (Before Phase 7A Activation):** No account deletion flow/RPC, no end-to-end encryption for private reflections, no account-scoped IndexedDB isolation (risking cross-account snapshot bleed on shared browsers), and no automatic multi-device outbox. Note that `buildBackup(snapshot, false)` also strips `deletions.reflections` so deleted reflection references are never uploaded when reflections are excluded.
- **Runtime Study Pack Checksum Verification (Completed in Phase 12D.2 — see `PHASE_12D2_STUDY_INTEGRITY.md`):** `scripts/build-study-manifest.mjs` generates `lib/quran/study-pack-manifest.json` (`114` tafsir + `114` corpus chapters, `14,706,206` bytes) after re-verifying all pinned raw sources, and `lib/quran/load-study-resource.ts` enforces fail-closed `crypto.subtle.digest('SHA-256', buffer)` + byte-length + strict UTF-8 + provenance validation with bounded 12-entry LRU caching and localized retry/error states in `TafsirStudy.tsx` and `WordStudy.tsx`.

### Infrastructure, Licensing & Scholarly Blockers
- **Supabase Free Tier Slot Limit:** User's 2 free Supabase projects are occupied by Kiralis and NomadOS; `phase7-backups.sql` is unapplied.
- **Commercial & Legal Clearance:** Commercial SaaS monetization clearance is unresolved for Quranic Arabic Corpus v0.4 (GNU GPL copyleft risk if distributed/derived in commercial SaaS), Al-Muyassar v1.0.1 (`verification-required`), Al Quran Cloud CDN audio (`verification-required`), and QuranEnc translation redistribution.
- **Scholarly & Production Hosting Gates:** Independent scholarly audit of Uthmani Arabic rendering/Bismillah/tafsir alignment has not been performed. Production custom domain (`AYATI_PUBLIC_SITE_URL`) and commercial-eligible hosting (Cloudflare vs. Vercel Hobby non-commercial restriction) are not yet provisioned.

---

## 5. Product Assessment

*Evidence key: **[Verified Locally]** = executed/observed directly in this workspace (`npm test`, `tsc`, `eslint`, `npm run build`, `verify-muyassar.py`, `bun audit`/`npm audit`, HTTP header & `200` probes, local Playwright E2E certification on `127.0.0.1:3099`, headless Chromium desktop/mobile checks); **[GitHub PR #21]** = reported in external CI run `47511372054`; **[Untested]** = live Supabase auth/RLS, physical iOS/Android Safari/Chrome devices, audio CDN playback, standalone HTTPS production headers.*

| Dimension | Score | Basis & Notes |
| :--- | :---: | :--- |
| **UX / UI Design** | **8.8 / 10** | Refined editorial hierarchy across Reader, Discover, Journey, Saved, Settings, and public routes; zero pill topic badges; Light/Midnight/RTL verified visually across mobile/tablet/desktop viewports **[Verified Locally]**. |
| **Quran Reading Experience** | **8.5 / 10** | Full 114 surahs / 6,236 ayahs with Uthmani text, EN/FR translations, tafsir, and word morphology **[Verified Locally]**; 5.27 MB cold-start gate and unverified scholarly audit hold it back from 9+. |
| **Mobile Experience** | **9.0 / 10** | Zero horizontal overflow at `360×800`, `390×844`, `430×932`, `768×1024`, and `1440×900`, `44px+` targets, and responsive `Arabic Script Size` grid **[Verified Locally]**; physical iOS/Android Safari/Chrome testing remains **[Untested]**. |
| **Feature Completeness** | **8.0 / 10** | Reliable local reader, study, discovery, journey, library, tombstone-safe restore merge, and SEO foundation **[Verified Locally]**; cloud sync, deletion, and billing are staged/missing. |
| **Performance** | **7.2 / 10** | Isolated production build verified (`196 kB` first-load JS, `199.3 KB` JS HTTP transfer) and instrumented (`3,813 ms` median first-ayah on 10 Mbps / 4x CPU Pixel 7 emulation) **[Verified Locally]**; cold reader bootstrap still blocks on `1.26 MB` compressed (`5.27 MB` raw) 3-pack download (targeted in Phase 12G.2). |
| **Security & Privacy** | **8.5 / 10** | Local-first privacy, strict staged SQL RLS, memory-only OTP design, 21/25 audit findings resolved in Phase 12C, HTTP security headers + enforced CSP + SW hardening in Phase 12D.1, byte-level SHA-256 verification across all 228 study packs in Phase 12D.2, and private reflection tombstone exclusion + honest storage failure handling in Phase 12E; deducted for `'unsafe-inline'` trade-off, `next > postcss@8.4.31` build-time advisory, and unisolated multi-account IndexedDB. |
| **Offline Functionality** | **6.5 / 10** | Service worker caches core shell and reader packs with passing disconnected offline Playwright certification **[Verified Locally]**; study packs (`14.7 MB`), public routes, and audio are not offline-cached yet (Phase 12H). |
| **Beta Readiness** | **8.8 / 10** | `100/100` unit+content tests, `16/16` targeted Playwright UX/functional specs passing on `127.0.0.1:3099`, `0` lint/TS errors, and refined consumer UI. Ready for cold-start optimization (12G) and offline study caching (12H). |
| **Commercial Readiness** | **4.0 / 10** | Blocked by GNU GPL / publisher licensing clearance, scholarly sign-off, dedicated Supabase project, domain/Cloudflare hosting, and Phase 10B payments/entitlements. |

---

## 6. Recommended Roadmap (Bounded Milestones — See `DEVELOPMENT_ROADMAP.md`)

- **Completed:** Phase 12A (UI corrections & accessibility), Phase 12B (Documentation & environment consistency), Phase 12C (Dependency security remediation & lockfile parity), Phase 12D.1 (HTTP security headers, CSP & service worker hardening), Phase 12D.2 (Cryptographic study content integrity & secure dataset loading), Phase 12E (Local data persistence, deletion tombstones & functional certification), Phase 12F (Premium consumer UX/UI refinement), **Phase 12G.1** (Build isolation, startup performance baseline & progressive loading architecture).
- **Next Beta Hardening Sequence:** **Phase 12G.2** (Progressive chapter loading implementation) → **Phase 12H** (Advanced offline functionality) → **Phase 12I** (Final beta certification).
- **Commercial Launch & Native Sequence:** **Phase 13A** (Content permissions & scholarly review) → **Phase 13B** (Hosted authentication, sync & legacy Supabase cleanup) → **Phase 13C** (Subscription & payment integration) → **Phase 13D** (Commercial launch & public indexing) → **Phase 14** (Native iOS and Android).
