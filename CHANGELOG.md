# Changelog

## [0.1.0] — Phase 1: Competitive Analysis, Product Foundation & Premium UX/UI
### Added
- Competitive analysis of Scroll the Bible (`COMPETITIVE_ANALYSIS.md`) based on live inspection of `https://scrollthebibleapp.com/` and public product documentation.
- Original AYATI visual identity (`#102C26`, `#286652`, `#D6B981`, `#F7F4EB`, `#161A18`), geometric `BrandMark`, `Manrope` + `Lora` + `Amiri` typography, and reusable UI primitives (`SegmentedControl`, `Sheet`).
- Adaptive mobile-first `AppShell`: compact mobile bottom tab bar (`Read`, `Discover`, `Journey`, `Saved`), tablet icon rail, and desktop editorial sidebar.
- `ImmersiveReader`: full-viewport vertical scroll-snap ayah feed, Surah selector sheet, start-edge vertical Ayah Scrubber Rail, keyboard navigation, translation visibility toggle, audio recitation scaffold, and minimalist edge actions.
- `DeepStudyPanel`: mobile bottom sheet and desktop docked split-pane inspector with `Tafsir`, `Word Study`, `Context`, and local-only `Private Reflection` tabs.
- `DiscoverView`: real-time search and thematic filtering across passages with direct Reader and Deep Study links.
- `JourneyView`: daily reading progress ring, streak counter, daily ayah target selector, interactive reading plans, and transparent AYATI Free vs. AYATI Plus roadmap preview (payments inactive).
- `SavedView`: bookmarked ayahs with collection assignment (`Favorites`, `Deep Study`, `Memorize`) and private reflections journal.
- `SettingsView`: Light/Dark/System themes, English/Arabic (full RTL)/French localization, Arabic script scale, focus mode, onboarding replay, PWA install control, Content Authenticity & Source Registry viewer, JSON export, and inline-confirmed local data reset.
- Optional non-blocking 3-step `OnboardingModal` with `?autostart=1` bypass and zero registration barriers.
- Verified Quran Content Adapter architecture (`lib/quran/*`) with versioned source registry and explicitly identified Phase 1 development placeholders (zero AI-generated scripture).
- Local IndexedDB persistence (`lib/storage/indexeddb.ts`) with `localStorage` fallback.
- Future Supabase integration blueprint (`lib/supabase/schema.sql`, `types.ts`, `sync-adapter.ts`) with strict RLS policies.
- PWA compliance (`app/manifest.ts`, `public/icon.svg`, compliant 192px/512px/maskable/180px PNG icons, `public/sw.js`, `PWAInstallControl`, `OfflineBanner`).
- Automated unit and content-integrity test suite (`tests/unit/*.test.ts`) and full project documentation suite.
