# AYATI — Development Roadmap

## Phase 1: Competitive Analysis, Product Foundation & Premium UX/UI *(Completed)*
- Competitive inspection and synthesis of `https://scrollthebibleapp.com/`.
- Original AYATI branding, color system, typography (`Manrope`, `Lora`, `Amiri`), and reusable UI primitives.
- Immersive vertical ayah reader with Surah picker, vertical scrubber rail, edge action stack, audio scaffold, and Deep Study foundation.
- `Discover`, `Journey`, `Saved`, `Settings`, and optional skippable onboarding.
- English, Arabic (full RTL), and French localization.
- Typed IndexedDB local persistence (credential-free) + PWA manifest/icons/shell worker.
- Verified Quran Content Adapter interface, versioned source registry, and explicit development placeholders.
- Future Supabase PostgreSQL + strict RLS schema blueprint and automated unit test suite.

## Phase 2: Verified Quran Content, Audio & Offline Ingestion *(Recommended Next Phase)*
- Audit and verify licenses, attribution strings, and SHA-256 checksums for:
  - Tanzil Uthmani Arabic Quran text (`tanzil.net`)
  - Licensed English & French translations (`quranenc.com`)
  - Verified tafsir editions, word-by-word morphology, and Qari audio streams (`api-docs.quran.com`)
- Implement `VerifiedQuranContentAdapter` covering all 114 Surahs and 6,236 ayahs verbatim.
- Wire real HTML5 audio recitation playback synced to active ayah frames.
- Add full-text multilingual search indexing and authorized offline Surah caching.

## Phase 3: Optional Accounts, Supabase Auth & Encrypted Cloud Sync
- Connect optional Supabase Authentication (magic link / 6-digit email code) using `@supabase/ssr` while preserving zero-login reading.
- Deploy `lib/supabase/schema.sql` with verified RLS isolation tests across multi-user fixtures.
- Implement `SupabaseSyncAdapter` with conflict-safe local-first merge for bookmarks, reading history, plans, and private reflections.

## Phase 4: Advanced Study & AYATI Plus Commercial Readiness
- Advanced memorization workflows, Arabic vocabulary spaced-repetition, custom reading plan builder, and study notebooks.
- Optional source-grounded AI discovery strictly anchored to verified tafsir citations (never an AI fatwa assistant; never transmitting private reflections without explicit consent).
- Provider-independent subscription webhooks ($3.99/mo & $24.99/yr AYATI Plus) keeping core Quran reading permanently free.
- Commercial deployment on Cloudflare-compatible / production hosting infrastructure.
