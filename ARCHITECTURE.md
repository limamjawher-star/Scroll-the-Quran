# AYATI — System Architecture

## 1. High-Level Architectural Goals
- **Modular & Decoupled**: Pure domain logic (`lib/domain/*`), content adapters (`lib/quran/*`), localization (`lib/i18n/*`), local persistence (`lib/storage/*`), and future sync contracts (`lib/supabase/*`) are cleanly separated from React UI components.
- **Local-First & Credential-Free**: Phase 1 runs completely offline-capable in the browser via IndexedDB with zero required environment secrets.
- **Cloudflare & Vercel Compatible**: Standard Next.js App Router architecture with no proprietary lock-in or heavy Node-only dependencies on the request path.

## 2. Directory Structure

```text
app/
  globals.css                # Tailwind v4 tokens, @custom-variant dark, .quran-script RTL rules
  layout.tsx                 # Server root layout loading Manrope, Lora, Amiri fonts & PWA metadata
  manifest.ts                # Native Next.js Web App Manifest
  page.tsx                   # Entry page mounting AyatiProvider + AppShell
components/
  discover/DiscoverView.tsx  # Search & thematic discovery feed
  journey/JourneyView.tsx    # Daily goal ring, streak, reading plans, Free/Plus overview
  layout/AppShell.tsx        # Adaptive mobile bottom bar / tablet rail / desktop sidebar
  onboarding/OnboardingModal.tsx
  providers/AyatiProvider.tsx # Client state, IndexedDB hydration, theme/RTL DOM sync
  pwa/                       # PWAInstallControl & OfflineBanner
  reader/                    # ImmersiveReader, SurahPickerSheet, DeepStudyPanel, DeepStudyContent
  saved/SavedView.tsx        # Bookmarks, collections, private reflections journal
  settings/SettingsView.tsx  # Theme, locale, typography, registry, privacy controls
  ui/                        # Reusable BrandMark, SegmentedControl, Sheet
hooks/
  use-pwa-install.ts         # beforeinstallprompt + standalone + iOS detection
  use-online-status.ts       # Network connectivity listener
lib/
  domain/                    # Pure testable logic: journey.ts, subscription.ts
  i18n/                      # Locale types, helpers, EN/AR/FR dictionaries
  quran/                     # QuranContentAdapter interface, source registry, Phase 1 placeholder provider
  storage/                   # Typed IndexedDB persistence + localStorage fallback
  supabase/                  # Future PostgreSQL schema with RLS, row types, SyncAdapter blueprint
public/
  icon.svg, pwa-*.png, apple-touch-icon.png, sw.js
tests/
  unit/                      # node:test automated unit & content-integrity tests
```

## 3. Verified Quran Content Adapter Pattern
UI components never import raw text files or call third-party APIs directly. All scripture metadata, ayahs, translations, tafsir, word analysis, and reading plans flow through the `QuranContentAdapter` interface (`lib/quran/types.ts`):
- **Phase 1**: `Phase1PlaceholderQuranAdapter` returns explicitly labeled development placeholders with `verificationStatus: 'placeholder'`.
- **Phase 2**: A `VerifiedQuranContentAdapter` backed by checksum-verified Tanzil Uthmani script and licensed QuranEnc/Quran.com editions will plug into `getQuranContentAdapter()` without altering UI components.

## 4. Persistence & Future Sync Flow
1. **Local Source of Truth**: `lib/storage/indexeddb.ts` stores `AyatiLocalSnapshot` in IndexedDB (`ayati_local_db`) with synchronous `localStorage` fallback.
2. **Future Optional Sync**: `lib/supabase/sync-adapter.ts` defines `SyncAdapter`. In Phase 1, `LocalOnlySyncAdapter` is active. In Phase 3+, authenticated users may opt into `SupabaseSyncAdapter` backed by `lib/supabase/schema.sql` with strict Row Level Security (`auth.uid() = user_id`).

## 5. Progressive Web App (PWA) Architecture
- `app/manifest.ts` serves a compliant Web App Manifest (`id`, `start_url`, `scope`, `display: 'standalone'`, `short_name: 'AYATI'`, `192x192`, `512x512`, and padded `maskable` 512x512 icons).
- `public/sw.js` provides a lightweight shell caching service worker registered only in production mode (`NODE_ENV === 'production'`), keeping development clean and respecting Quran content caching licenses.
- `PWAInstallControl` provides in-app install triggers for Chromium browsers and guided Safari instructions for iOS devices.
