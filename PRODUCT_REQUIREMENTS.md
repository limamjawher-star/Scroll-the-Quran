# AYATI — Product Requirements Document (PRD)

## 1. Product Identity
- **Name**: AYATI (آياتي)
- **Tagline**: Read. Understand. Reflect.
- **Category**: Global B2C mobile-first Quran reading, study, and habit-building PWA.
- **Mission**: Help Muslims replace mindless social media scrolling with calm, meaningful Quran reading, understanding, and reflection.

## 2. Core Principles
- **Zero-Barrier Reading**: Registration is never required to read, search, bookmark, or reflect.
- **Zero-Paywall Scripture**: Complete Quran reading (`114` surahs / `6,236` ayahs), English/French translations, essential Al-Muyassar tafsir, bookmarks, collections, reading progress, reading plans, and local memorization review remain free regardless of future billing status.
- **Scholarly Integrity**: Zero AI-generated Quranic text, translations, or fabricated religious commentary. `SourceStudyAssistant` uses deterministic canonical/phrase lookup only.

## 3. Navigation Architecture
Primary destinations (mobile bottom bar, tablet rail, desktop sidebar):
1. **Read** — Full-viewport vertical ayah scroll feed (`ImmersiveReader`), Surah/Juz/ayah picker (`SurahPickerSheet`), reading preferences, gated recitation preview, and Deep Study panel (`Tafsir`, `Word Study`, `Context`, `Reflect`).
2. **Discover** — Multilingual full-text/reference search (`all`/`ar`/`en`/`fr`), literal lexical topic filters, continue-reading/bookmark shortcuts, and deterministic `SourceStudyAssistant`.
3. **Journey** — 7-day reading bar chart, adaptive daily goal suggestions, and 4 structured reading plans (`7`, `30`, `60`, `90` days).
4. **Saved** — Bookmarks with standard & up to `50` custom collections, searchable/sortable private reflections journal, and self-assessed spaced-repetition memorization (`Memorization`).
- **Settings** — Theme (`Light`, `Midnight`, `System`), language (`EN`/`AR` RTL/`FR`), Arabic font scale, translation language/toggle, focus mode, onboarding replay, PWA install & offline readiness, source registry, local JSON export/restore merge (`RestoreBackupPanel`), staged/disabled cloud backup panel (`CloudBackupPanel`), and links to `/about`, `/quran`, and `/pricing`.

## 4. Functional Status Summary (Through Phase 12A)

| Capability | Current Status | Notes |
|---|---|---|
| Vertical ayah reader, Surah/Juz picker & keyboard nav | Implemented & Tested | `114` surahs, `6,236` ayahs; verified Tanzil + QuranEnc packs |
| Deep Study (`Al-Muyassar` tafsir & `Corpus v0.4` morphology) | Implemented (Pending Clearance) | Works on-demand; commercial rights & scholarly audit pending (Phase 13A) |
| Audio recitation preview | Preview (Disabled by Default) | External Al Quran Cloud CDN via `NEXT_PUBLIC_RECITATION_PREVIEW` |
| Discover search & deterministic `SourceStudyAssistant` | Implemented & Tested | Zero generative AI; literal source retrieval only |
| Journey charts, adaptive goals & 4 reading plans | Implemented & Tested | Local persistence (`IndexedDB` v2 + `localStorage`) |
| Saved collections, reflections & spaced repetition | Implemented (E2E timing polish pending) | Works locally; `library.spec.ts` persistence timing in Phase 12E |
| Multilingual EN / AR (RTL) / FR + Light / Midnight themes | Implemented & Tested | Dark-mode `<select>` & badge contrast fixed in Phase 12A |
| Offline PWA core reader cache | Partial | Core shell + `5.27 MB` packs cached; `15 MB` study packs & audio uncached |
| Local JSON export & restore merge | Implemented & Tested | Up to `4 MiB` merge; lacks deletion tombstones |
| Public web routes (`/about`, `/quran`, `/quran/[surah]/[ayah]`, `/social-card`) | Implemented (`noindex`) | Crawling & indexing disabled until Phase 13D launch |
| Supabase Cloud Auth & Backup (`phase7-backups.sql`) | Staged / Blocked | Disabled (`NEXT_PUBLIC_AYATI_CLOUD_PREVIEW="false"`); awaiting Supabase slot |
| AYATI Plus checkout & entitlements ($3.99/mo, $24.99/yr) | Planned / Inactive | `/pricing` informational comparison only (`BILLING_ACTIVATED = false`) |

## 5. Non-Functional Requirements
- **Responsive Viewports**: Tested across mobile (`360×800`, `390×844`, `430×932`), tablet (`768×1024`, `1024×768`), and desktop (`1440×900`, `1920×1080`) with zero horizontal overflow.
- **Accessibility**: `>=44×44px` touch targets, visible focus rings, `color-scheme` + `.ayati-select` dark/light option contrast, keyboard navigation (`ArrowUp`/`ArrowDown`, `Escape`), and `prefers-reduced-motion` support.
- **Zero Budget**: Runs locally and in non-commercial previews at USD 0 with zero paid APIs or active billing.
