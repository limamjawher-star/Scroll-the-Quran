# AYATI — Product Requirements Document (PRD)

## 1. Product Identity
- **Name**: AYATI (آياتي)
- **Tagline**: Read. Understand. Reflect.
- **Category**: Global B2C micro-SaaS, mobile-first Quran reading, study, and habit-building PWA.
- **Mission**: Help Muslims replace mindless social media scrolling with meaningful Quran reading, understanding, and reflection.

## 2. Target Audience & Core Principles
- Everyday Muslim readers seeking a calm, low-friction daily Quran habit (2–15 minutes/day).
- Readers who want authentic Arabic script alongside clear translations, structured tafsir, and word-by-word exploration without cluttered super-app interfaces.
- **Zero-Barrier Reading**: Registration is never required before reading the Quran.
- **Zero-Paywall Scripture**: Complete Quran reading, basic translations, essential tafsir, recitations, bookmarks, progress, and basic reading plans remain permanently free.
- **Scholarly Integrity**: Zero AI-generated or reconstructed Quranic text, translations, or fabricated tafsir.

## 3. Navigation Architecture
Primary destinations (4 tabs on mobile bottom bar; rail on tablet; sidebar on desktop):
1. **Read** — Primary full-viewport vertical ayah reader + Surah picker + Deep Study.
2. **Discover** — Instant search and theme-based passage exploration (`Mercy`, `Guidance`, `Patience`, `Gratitude`, `Reflection`, `Tranquility`).
3. **Journey** — Daily reading ring, streak tracking, daily ayah target adjuster, guided reading plans, and transparent Free/Plus comparison.
4. **Saved** — Bookmarked ayahs with collection organization (`Favorites`, `Deep Study`, `Memorize`) and private reflections journal.
- **Settings** — Accessible from reader header (mobile) and sidebar utility footer (tablet/desktop): theme, language (`EN`/`AR`/`FR`), Arabic scale, display toggles, onboarding replay, PWA install, source registry, and local data export/reset.

## 4. Functional Requirements (Phase 1 vs. Upcoming Phases)

| Capability | Phase 1 Status | Target Phase |
|---|---|---|
| Vertical snap ayah reader & scrubber rail | Implemented (placeholder corpus) | Phase 2 (verified Tanzil text) |
| Surah directory & quick switcher | Implemented (11 structural surahs) | Phase 2 (all 114 surahs) |
| Deep Study (Tafsir, Words, Context, Reflect) | Implemented (placeholders + real local reflections) | Phase 2 (verified tafsir & morphology) |
| Audio recitation player | Interactive UI scaffold (pending verified audio) | Phase 2 |
| Discover search & thematic filtering | Implemented | Phase 2 (full-text verified index) |
| Journey goals, streaks, and reading plans | Implemented & persisted locally | Phase 3 (cloud sync) |
| Saved ayahs, collections & private reflections | Implemented & persisted in IndexedDB | Phase 3 (optional encrypted/RLS sync) |
| Optional 3-step onboarding | Implemented (non-blocking, skippable) | Complete |
| EN / AR / FR localization + full RTL | Implemented | Expandable to additional locales |
| Light / Dark / System themes | Implemented | Complete |
| PWA manifest, icons & shell service worker | Implemented | Phase 2 (authorized offline caching) |
| Optional Supabase Auth & Sync | Schema & adapter blueprint only | Phase 3 |
| Provider-independent AYATI Plus billing | Entitlement engine & transparent preview only | Phase 4+ |

## 5. Non-Functional Requirements
- **Responsive Viewports**: Verified across `360×800`, `390×844`, `430×932`, `768×1024`, `1024×768`, `1440×900`, and `1920×1080`.
- **Accessibility**: Minimum `44×44px` touch targets on mobile, semantic landmarks, keyboard navigation (`ArrowUp`/`ArrowDown`, `Escape`), WCAG AA contrast, and `prefers-reduced-motion` support.
- **Zero Clipping**: Arabic Quranic text never truncates or clips across any font scale or viewport.
- **Zero Budget**: Runs locally with zero paid services or external API credentials.
