# AYATI (آياتي) — Read. Understand. Reflect.

AYATI is a mobile-first Quran reading, study, and habit-building Progressive Web Application designed to replace mindless social media scrolling with calm, meaningful Quran reading, understanding, and private reflection.

## Current Implementation (Through Phase 12A)

- **Complete Quran Reader (`114` Surahs / `6,236` Ayahs)**: Immersive vertical ayah scrolling (`ImmersiveReader`), Surah/Juz/ayah picker (`SurahPickerSheet`), keyboard navigation (`ArrowUp`/`ArrowDown`/`Escape`), translation visibility/language toggle, and minimalist edge actions.
- **Verified Runtime Content Packs**: Client reader loads three SHA-256 verified immutable packs (`5,269,677` bytes total) combining **Tanzil Uthmani v1.1** Arabic script, **Tanzil Metadata v1.0**, and **QuranEnc** English (`english_rwwad` v1.0.21) & French (`french_rashid` v1.0.3) translations.
- **Deep Study (`Tafsir` & `Word Study` & `Reflect`)**: On-demand per-surah **Al-Muyassar v1.0.1** Arabic tafsir (`6,236` records) and **Quranic Arabic Corpus v0.4** word-by-word morphology (`128,219` segments), alongside strictly local private reflections. *(Independent scholarly review and commercial SaaS permissions remain pending before commercial launch.)*
- **Discovery & Source Lookup**: Full-text/reference search across Arabic, English, and French (`DiscoverView`), literal word topics, and deterministic canonical lookup (`SourceStudyAssistant`) with **zero generative AI models**.
- **Journey, Library & Restore**: 7-day reading chart, adaptive daily goals, 4 structured reading plans (`7`, `30`, `60`, `90` days), custom collections (up to `50`), spaced-repetition memorization review (`Memorization`), and local JSON backup export/import merge (`RestoreBackupPanel`).
- **Multilingual & Full RTL**: English (`en`), Arabic (`ar`, full RTL UI), and French (`fr`), with Quranic Arabic script always isolated in `dir="rtl" lang="ar"`.
- **Light & Midnight Dark Themes**: Warm Ivory (`#F7F4EB`) and Midnight (`#161A18`) anchored by Deep Forest (`#102C26`), Emerald (`#286652`), and Muted Gold (`#D6B981`).
- **Local-First & Zero Required Credentials**: Typed IndexedDB persistence (`ayati_local_db`, `schemaVersion: 2`) with `localStorage` fallback. Core Quran reading and local library tools are free and require zero registration.
- **Staged / Gated Capabilities (Inactive by Default)**:
  - **Cloud Backup (`NEXT_PUBLIC_AYATI_CLOUD_PREVIEW`)**: Staged Email OTP backup against `lib/supabase/phase7-backups.sql`; currently disabled and blocked on provisioning a dedicated Supabase project.
  - **Audio Recitation Preview (`NEXT_PUBLIC_RECITATION_PREVIEW`)**: External Al Quran Cloud CDN streaming preview; disabled by default in `.env.example`.
  - **Public Quran Directory & SEO (`AYATI_PUBLIC_INDEXING`)**: Server-rendered `/about`, `/quran`, `/quran/[surah]`, `/quran/[surah]/[ayah]`, `/pricing`, and `/social-card` routes serve `noindex` until domain and launch approval.
  - **AYATI Plus Pricing (`/pricing`)**: Informational comparison ($3.99/mo, $24.99/yr) only; checkout and paid entitlements are inactive.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Append `?autostart=1` to bypass the first-visit personalization prompt immediately.

## Verification Commands

```bash
npm run typecheck   # Builds reader packs + strict TypeScript check (tsc --noEmit)
npm run lint        # Builds reader packs + ESLint flat config check (eslint .)
npm test            # Content integrity tests (node --test) + unit tests (tsx --test)
npm run build       # Production Next.js build + offline manifest generation
```

## Project Documentation

- `COMPETITIVE_ANALYSIS.md` — Analysis of Scroll the Bible (`scrollthebibleapp.com`)
- `PRODUCT_REQUIREMENTS.md` — Functional and non-functional requirements
- `ARCHITECTURE.md` — System, reader pack, persistence, and staged sync architecture
- `DESIGN_SYSTEM.md` — Color tokens, typography, spacing, and component rules
- `DEVELOPMENT_ROADMAP.md` — Completed Phases 1–12B and bounded milestones through Phase 14
- `CONTENT_INTEGRITY.md` — Quran authenticity policy, dataset digests, and licensing gates
- `DATABASE_DESIGN.md` — Local IndexedDB model (`v2`) & staged Supabase backup schema (`phase7-backups.sql`)
- `SECURITY.md` — Privacy controls, secret hygiene, and outstanding hardening milestones
- `FEATURE_STATUS.md` — Accurate feature certification & gating matrix
- `CHANGELOG.md` — Chronological release log across Phases 1–12B
- `HANDOVER_STATUS.md` — Current engineering handover audit and outstanding blockers
- `PHASE_12A_UI_HYGIENE.md`, `PHASE_12B_ARCHITECTURE_HYGIENE.md` & `PHASE_*` — Detailed phase implementation reports
