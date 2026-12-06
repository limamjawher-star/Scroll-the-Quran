# AYATI — Feature Status Matrix

Last independently certified: **Phase 12G.2C.3** (PR #27, 122 content/unit and 42 browser tests).

**Performance:** The opt-in chapter reader (`/?chapters=1`) passed paired mobile-emulation benchmarks: 1.354 s median interactive versus 2.580 s full mode, 21,734 versus 1,258,478 reader-resource transfer bytes at 1:1. The root build estimate is 200 kB. Chapter mode supports verified chapter navigation, independent study, paginated library/discovery and metadata-based Journey. Complete lexical/topic search, Settings and recitation still require complete datasets; the established full reader remains the default and the certified offline path. See `PHASE_12G3_PERFORMANCE_CERTIFICATION.md` for limitations and pending long-chapter/offline-fallback certification.

This matrix strictly separates verified capabilities from preview, disabled, infrastructure-blocked, and planned functionality.

## 1. Implemented & Independently Tested
- **Complete Quran Reader (`114` Surahs / `6,236` Ayahs)**: Vertical ayah scroll feed, Surah/Juz/ayah picker (`SurahPickerSheet` with search clear control), keyboard nav, dark-mode contrast fixes, consistent `focus-visible` states, and runtime SHA-256 pack integrity (`npm test` 100/100, `tsc`, `eslint` 0 errors/0 warnings, `npm run build`, targeted Playwright `16/16` across 9 UX/functional specs + headless Chromium checks at `360×800`, `390×844`, `430×932`, `768×1024`, and `1440×900`).
- **Reliable Local Persistence, Deletion Tombstones & Restore Merge (Phase 12E)**: Serialized `IndexedDB`-first commit order (`snapshot_v1` + `snapshot_meta_v1` seq before `localStorage` fallback), reset race cancellation, pre-hydration mutator guards, honest failure alerts (`DeepStudyContent`, `RestoreBackupPanel`, `AppShell`), canonical 4 MiB merge validation, and deletion tombstones preventing ordinary merge resurrection (`persistence.test.ts`, `restore.test.ts`, `library.spec.ts`, `persistence-reliability.spec.ts`).
- **Application Security Headers, CSP & SW Hardening (Phase 12D.1)**: Enforced `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, disabled `X-Powered-By`, removed unused `picsum.photos` image proxy config, gated standalone HTTPS `HSTS` / `X-Frame-Options: DENY` behind validated `AYATI_PUBLIC_SITE_URL`, and hardened `public/sw.js` allowlist/response/origin checks (`PHASE_12D1_SECURITY_HEADERS.md`).
- **Verified Runtime Quran Text & Translations**: Tanzil Uthmani v1.1 (`114` surahs / `6,236` ayahs), Tanzil Metadata v1.0, and QuranEnc `english_rwwad` v1.0.21 + `french_rashid` v1.0.3 with source attribution and footnotes (`tests/content/*.test.mjs`, `npm test`).
- **Multilingual UI & Full RTL**: English (default), Arabic (`dir="rtl"`), and French across reader, Discover, Journey, Saved, and Settings (`i18n.test.ts` + browser RTL checks).
- **Light & Midnight Dark Themes**: Warm Ivory (`#F7F4EB`) and Midnight (`#161A18`), including `.ayati-input`, `.ayati-select`, dark-mode progress rings (`var(--ayati-accent)`), consolidated 4-group `SettingsView`, and `responsiveGrid` segmented typography selector (Phase 12F).
- **Deterministic Source Lookup (`SourceStudyAssistant`)**: Reference and exact-phrase source retrieval (`source-study.test.ts`) with rotating Chevron disclosure, hairline result separation, and zero generative AI models.
- **Discovery, Journey & Reading Plans**: Search-first layout, structured non-pill topic selector grid (`discovery.test.ts`), 7-day reading chart, adaptive daily goals, and 4 reading plans (`journey.test.ts`).
- **Personal Library, Reflections & Memorization (`SavedView` / `Memorization`)**: Custom collections (`<=50`) without duplicate headings, searchable reflections journal, and spaced-repetition memorization review (`library.test.ts`, `library.spec.ts`, `persistence-reliability.spec.ts`).
- **Membership Pricing Comparison (`/pricing`)**: Free ($0) vs planned AYATI Plus ($3.99/mo, $24.99/yr) UI and integer-cent helpers (`membership.test.ts`, `subscription.test.ts`).

## 2. Implemented & Incompletely Tested
- **Deep Study Commentary & Morphology (`TafsirStudy` / `WordStudy`)**: Al-Muyassar v1.0.1 (`114` chapters / `6,236` records verified via `verify-muyassar.py`) and Quranic Arabic Corpus v0.4 (`128,219` segments) are cryptographically verified at runtime (`SHA-256` byte digest + length + UTF-8 + provenance checks via `loadVerifiedStudyResource` against `lib/quran/study-pack-manifest.json`, with fail-closed corruption rejection and retry states tested in unit, content, and browser checks); **however**, independent scholarly certification and commercial SaaS rights clearance remain incomplete until Phase 13A.
- **Offline PWA Shell & Core Reader Cache (`public/sw.js`)**: Caches root shell, static assets, and the 3 core reader packs (`5.27 MB`) with passing `offline.spec.ts` browser test; **incomplete** because `15 MB` study packs (tafsir & corpus), public `/quran` routes, and audio are not offline-cached, `ReaderBootstrap` blocks on `!crypto.subtle` over plain LAN HTTP, and physical iOS/Android Safari PWA testing is pending.
- **Public Server-Rendered Quran Pages & Social Card (`/about`, `/quran`, `/quran/[surah]/[ayah]`, `/social-card`)**: HTTP `200` and public E2E specs verified locally; full 6,236-route crawl, screen-reader audit, and production domain canonicals remain untested.

## 3. Preview Functionality
- **Audio Recitation Preview (`RecitationPanel`)**: Streams external Al Quran Cloud ayah MP3s (`ar.alafasy`, `ar.husary`) when `NEXT_PUBLIC_RECITATION_PREVIEW="true"`. **Disabled by default** in `.env.example`, requires internet, has no offline cache, and lacks commercial audio rights clearance.

## 4. Disabled Functionality
- **Public Search Engine Indexing (`robots.ts` / `public-content.ts`)**: `robots.txt` disallows crawling, `sitemap.xml` is empty, and pages emit `noindex,nofollow` by default until `AYATI_PUBLIC_INDEXING="true"` and an approved HTTPS `AYATI_PUBLIC_SITE_URL` are configured post-clearance.
- **AYATI Plus Paid Checkout & Entitlements**: Core Quran reading and current personal library tools remain permanently free. No payment provider, checkout session, webhook, or server entitlement check is active (`BILLING_ACTIVATED = false`).

## 5. Infrastructure-Blocked Functionality
- **Supabase Cloud Auth & Manual Backup (`CloudBackupPanel` / `phase7-backups.sql`)**: Staged in code (Email OTP, memory-only session, strict RLS, 900 KB limit, reflections opt-in), **disabled** (`NEXT_PUBLIC_AYATI_CLOUD_PREVIEW="false"`) and **blocked** because the operator's 2-project Supabase free-tier limit is currently occupied by Kiralis and NomadOS.

## 6. Planned Functionality
- **Automatic Cross-Device Bidirectional Sync & Account Deletion** (Phase 13B, after dedicated Supabase provisioning and account-scoped IndexedDB isolation).
- **Content Rights Clearance & Independent Scholarly Audit** (Phase 13A — mandatory gate before commercial launch).
- **Live AYATI Plus Subscriptions & Entitlements** (Phase 13C).
- **Optional Source-Grounded AI Discovery** (future post-launch evaluation; strictly non-authoritative, zero fatwa generation, zero unconsented reflection transmission).
- **Native iOS & Android Apps** (Phase 14).
