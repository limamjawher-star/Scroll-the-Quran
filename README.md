# AYATI (آياتي) — Read. Understand. Reflect.

AYATI is a mobile-first Quran reading, study, and daily habit-building web application designed to help Muslims replace mindless social media scrolling with calm, meaningful Quran reading, understanding, and private reflection.

## Phase 1 Foundation Scope
- **Immersive Vertical Ayah Reader**: Full-viewport scroll-snap vertical feed with Surah selector, start-edge vertical Ayah Scrubber Rail, keyboard navigation, translation toggle, audio recitation scaffold, and minimalist edge actions.
- **Deep Study Foundation**: Responsive mobile bottom sheet and desktop docked side-inspector featuring **Tafsir**, **Word Study**, **Context**, and **Private Reflection** tabs.
- **Core Destinations**: `Read`, `Discover`, `Journey`, `Saved`, and `Settings`, plus an optional skippable 3-step personalization walkthrough.
- **Multilingual & Full RTL**: English (`en`), Arabic (`ar`, full RTL layout), and French (`fr`), with Quranic Arabic script always isolated in `dir="rtl" lang="ar"`.
- **Light & Dark Themes**: Warm Ivory (`#F7F4EB`) and Midnight (`#161A18`) anchored by Deep Forest (`#102C26`), Emerald (`#286652`), and Muted Gold (`#D6B981`).
- **Local-First Persistence**: Typed IndexedDB persistence (`ayati_local_db`) with graceful `localStorage` fallback, JSON export, and local reset—requiring **zero external credentials** in Phase 1.
- **Verified Quran Content Adapter Architecture**: Explicitly labeled Phase 1 development placeholders with zero AI-generated or fabricated Quranic text, ready for Phase 2 verified Tanzil, QuranEnc, and Quran.com integration.
- **Future-Ready Foundations**: Web App Manifest + service worker shell (PWA) and PostgreSQL + strict Row Level Security blueprint for future optional Supabase synchronization.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Append `?autostart=1` to bypass the first-visit personalization prompt strip immediately.

## Verification Commands

```bash
npm run typecheck   # Strict TypeScript check
npm run lint        # ESLint check
npm test            # Unit & content-integrity test suite
npm run build       # Production Next.js build
```

## Project Documentation
- `COMPETITIVE_ANALYSIS.md` — Analysis of Scroll the Bible (`scrollthebibleapp.com`)
- `PRODUCT_REQUIREMENTS.md` — Functional and non-functional requirements
- `ARCHITECTURE.md` — System, adapter, persistence, and sync architecture
- `DESIGN_SYSTEM.md` — Color tokens, typography, spacing, and component rules
- `DEVELOPMENT_ROADMAP.md` — Phased roadmap from Phase 1 to commercial scale
- `CONTENT_INTEGRITY.md` — Quran authenticity policy and source registry
- `DATABASE_DESIGN.md` — Local IndexedDB model & future Supabase RLS schema
- `SECURITY.md` — Privacy, security controls, and threat mitigations
- `FEATURE_STATUS.md` — Accurate per-feature status matrix
- `CHANGELOG.md` — Versioned release log
