# AYATI — Development Roadmap

## Completed & Current Foundation (Phases 1 – 12F)
- **Phases 1 – 2B *(Completed)***: Brand system, vertical ayah reader, Tanzil Uthmani v1.1 (`114` surahs / `6,236` ayahs), Tanzil metadata v1.0, and QuranEnc EN/FR translations.
- **Phases 2C – 6 *(Completed)***: Recitation streaming preview, production SW shell, Deep Study (`Al-Muyassar` tafsir & `Corpus v0.4` morphology), multilingual Discovery, Journey adaptive goals/plans, custom collections, reflections, and spaced-repetition memorization.
- **Phases 7A – 11A *(Completed / Staged)***: Staged Email OTP cloud backup (`phase7-backups.sql`, inactive), local JSON restore/merge (`v2` / `ayati-backup-v1`), hashed `5.27 MB` immutable reader packs, windowed feed rendering, `noindex` public Quran pages (`/about`, `/quran`, `/social-card`), `/pricing` Free vs Plus comparison (payments inactive), and deterministic `SourceStudyAssistant`.
- **Phase 12A — UI Corrections and Accessibility *(Completed)***: Fixed Midnight dark-mode `SurahPickerSheet` badge contrast, standardized native `<select>` styling via `.ayati-select` + `color-scheme`, replaced `SettingsView` internal `<a>` links with Next.js `<Link>`, removed `eslint.ignoreDuringBuilds`, and verified `44px` touch targets and RTL/LTR layout across `390×844` and `1440×900`.
- **Phase 12B — Documentation and Environment Consistency *(Completed)***: Reconciled `.env.example`, root documentation, staged vs legacy Supabase schema references, and this roadmap through Phase 14.
- **Phase 12C — Dependency Vulnerability Remediation *(Completed)***: Upgraded `tailwindcss` & `@tailwindcss/postcss` (`4.1.11` → `4.3.5`), removed unused `@tailwindcss/typography` and obsolete `.eslintrc.json`, synchronized `bun.lock` + `package-lock.json`, and reduced `bun audit` findings from `25` to `4` (`next@15.5.29 > postcss@8.4.31`).
- **Phase 12D.1 — Advanced Security Headers and Content Security Policy *(Completed)***: Added `lib/security/headers.ts` + `next.config.ts` security headers (`Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, conditional production HSTS and `X-Frame-Options: DENY`), disabled `X-Powered-By`, removed unused `picsum.photos` image remote pattern, hardened `public/sw.js` allowlist/response/origin checks, and added security unit + E2E specs (`PHASE_12D1_SECURITY_HEADERS.md`).
- **Phase 12D.2 — Cryptographic Study Content Integrity and Secure Dataset Loading *(Completed)***: Added `scripts/build-study-manifest.mjs`, deterministic `lib/quran/study-pack-manifest.json` (`114` tafsir + `114` corpus chapters re-verified against pinned raw sources), `lib/quran/load-study-resource.ts` (fail-closed `crypto.subtle.digest('SHA-256')`, strict byte/UTF-8/provenance validation, bounded 12-entry LRU cache), updated `TafsirStudy.tsx` & `WordStudy.tsx` with localized error/retry states and stale-verse protection, and added content, unit, and Playwright corruption/recovery tests (`PHASE_12D2_STUDY_INTEGRITY.md`).
- **Phase 12E — Local Persistence and Functional Certification *(Completed)***: Hardened IndexedDB/`localStorage` persistence with single-flight serialized writes, IndexedDB-first commits with monotonic `seq` reconciliation, race-safe reset cancellation, pre-hydration mutation guards, backward-compatible deletion tombstones (`bookmarks`, `reflections`, `reviews`, `collections`), truthful storage-failure UI states, privacy-preserving reflection tombstone stripping, flexible `AYATI_E2E_PORT` Playwright harness, `100/100` passing unit + content tests, and `30/31` default Playwright specs passing (`study-audio.spec.ts` remains gated behind `NEXT_PUBLIC_RECITATION_PREVIEW=true`) (`PHASE_12E_FUNCTIONAL_CERTIFICATION.md`).
- **Phase 12F — Premium Consumer UX/UI Refinement *(Completed)***: Unified `.ayati-input` and semantic CSS variables, refined `SegmentedControl` (`responsiveGrid` fixing mobile wrapping), tightened mobile bottom bar (`60px`), replaced `DiscoverView` pill topic buttons with structured grid selector tiles, eliminated duplicate collection headers in `SavedView`, consolidated `SettingsView` into 4 editorial groups with embedded backup panels, switched `JourneyView` progress ring to `var(--ayati-accent)`, polished `TafsirStudy`/`WordStudy`/`DeepStudyContent`/`ReadingPreferences`/`SurahPickerSheet` and public routes (`/about`, `/pricing`, `/quran*`), passing `100/100` unit+content tests, `16/16` targeted Playwright UX/functional specs, and multi-viewport Light/Dark/RTL visual checks (`PHASE_12F_PREMIUM_UX.md`).

---

## Remaining Bounded Milestones

### Phase 12G.1 — Build Isolation, Startup Audit & Progressive Loading Architecture *(Completed)*
- **Dependencies:** Phase 12F.
- **Scope:** Isolated local production verification builds (`.next-verify` via `AYATI_NEXT_DIST_DIR`, `build:isolated`, `start:isolated`), bounded `performance.mark` startup instrumentation, 3-run Pixel 7 throttled mobile baseline (`3,813 ms` median first ayah visible, `1.26 MB` compressed / `5.27 MB` uncompressed upfront packs), and progressive chapter-loading architecture specification (`PHASE_12G1_PERFORMANCE_ARCHITECTURE.md`).

### Phase 12G.2 — Progressive Quran content loading *(Certified, opt-in)*
- PRs #22–27: 342 independently verified chapter packs, canonical metadata, progressive preview and startup bridge, interactive chapter-scoped immersive reader, independent Deep Study and Saved, metadata-based Journey, bounded Discovery browsing and complete lexical/topic search.
- Latest certified baseline: 122 content/unit tests, 42 browser tests, 200 kB first-load JS. No source-content or storage-schema changes.

### Phase 12G.3 — Performance certification and default-reader readiness *(Implementation under verification)*
- Certified same-build 1:1 measurements: 2.580 s → 1.354 s interactive, 1,258,478 → 21,734 reader-resource transfer bytes. See PHASE_12G3_PERFORMANCE_CERTIFICATION.md.
- Extend paired benchmarking to 2:255, enforce 230 kB root first-load build budget and certify explicit online/offline recovery.
- Keep chapter mode opt-in until Phase 12H offline coverage and beta/device certification. Complete search remains exhaustive, not a partial index.

### Phase 12H — Advanced Offline Functionality
- **Dependencies:** Phase 12G.
- **Scope:** Add opt-in user-triggered offline caching for licensed study resources (within license terms), graceful fallback messaging when offline on uncached `/quran` routes, and clear handling for non-secure LAN HTTP dev contexts.
- **Release Blockers:** `15 MB` study packs and uncached routes failing silently offline.
- **Completion Criteria:** Offline Playwright tests verify core reading + opted-in study packs offline without caching prohibited external audio streams.

### Phase 12I — Final Beta Certification
- **Dependencies:** Phases 12A–12H.
- **Scope:** End-to-end QA across physical mobile browsers (iOS Safari, Android Chrome), PWA installability, accessibility, backup/restore, and security sanity check for a free, non-commercial closed/open beta.
- **Release Blockers:** Any unresolved P0/P1 functional, RTL, or mobile viewport defect.
- **Completion Criteria:** Signed beta readiness checklist; zero paid infrastructure or commercial billing active.

---

### Phase 13A — Content Permissions and Scholarly Review
- **Dependencies:** Phase 12I.
- **Scope:** Secure written/verified commercial SaaS permissions for Quranic Arabic Corpus v0.4 (addressing GNU GPL copyleft separation or substitution), Al-Muyassar v1.0.1, QuranEnc translations, and Al Quran Cloud audio (or replace with commercially cleared editions); complete independent scholarly review of Uthmani Arabic rendering, 112 Bismillah prefixes, and tafsir alignment.
- **Release Blockers:** `verification-required` status on Corpus v0.4, Al-Muyassar, and CDN audio; pending scholarly sign-off.
- **Completion Criteria:** Documented commercial license clearance and scholarly certification report.

### Phase 13B — Hosted Authentication and Synchronization
- **Dependencies:** Phase 13A.
- **Scope:** Provision a dedicated AYATI Supabase project (resolving the 2-free-project slot limit), apply `lib/supabase/phase7-backups.sql`, configure Email OTP templates and rate limits, implement account-scoped IndexedDB isolation, account deletion RPC/UI, optional E2E encryption for private reflections, bidirectional conflict-safe sync, and retire legacy `lib/supabase/schema.sql`, `types.ts`, and `sync-adapter.ts`.
- **Release Blockers:** Supabase free-tier slot availability, cross-account IndexedDB bleed risk, and missing account deletion flow.
- **Completion Criteria:** Two-account live RLS/OTP isolation tests, account deletion verification, and `NEXT_PUBLIC_AYATI_CLOUD_PREVIEW` certification.

### Phase 13C — Subscription and Payment Integration
- **Dependencies:** Phase 13B.
- **Scope:** Verify merchant eligibility, tax/invoicing, and refund policy; implement server-side checkout sessions, signed idempotent webhooks, account-owned entitlement persistence, and renewal/cancellation management for AYATI Plus ($3.99/mo, $24.99/yr) while keeping complete Quran reading permanently free.
- **Release Blockers:** Merchant/legal compliance, live auth dependency, and payment webhook security.
- **Completion Criteria:** End-to-end sandbox/live test transactions, webhook replay/idempotency tests, and strict zero-paywall regression checks.

### Phase 13D — Commercial Launch
- **Dependencies:** Phases 13A–13C.
- **Scope:** Provision commercial-eligible hosting (Cloudflare-compatible production deployment rather than Vercel Hobby non-commercial tier), custom HTTPS domain (`AYATI_PUBLIC_SITE_URL`), and enable `AYATI_PUBLIC_INDEXING="true"` for the 6,352 public URLs after final launch approval.
- **Release Blockers:** Commercial hosting migration, domain DNS/TLS, and final launch sign-off.
- **Completion Criteria:** Production smoke tests, live `sitemap.xml` / canonical verification, and monitoring free of invasive ad trackers.

### Phase 14 — Native iOS and Android
- **Dependencies:** Phase 13D.
- **Scope:** Package and deliver native iOS and Android experiences (Apple App Store & Google Play guidelines, StoreKit / Play Billing entitlement sync with the provider-independent backend, offline audio/study storage, and native widgets/reminders).
- **Release Blockers:** Stable commercial web/API baseline and mobile store review compliance.
- **Completion Criteria:** App Store and Google Play production releases synchronized with AYATI accounts.
