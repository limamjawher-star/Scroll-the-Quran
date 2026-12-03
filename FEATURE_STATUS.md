# AYATI — Feature Status Matrix

Last updated: Phase 1 Verification

| Area | Feature | Status | Notes |
|---|---|---|---|
| **Branding & UI** | Original AYATI identity, Warm Ivory & Midnight themes | Verified | Deep Forest, Emerald, Muted Gold, Warm Ivory, Midnight |
| **Typography** | `Manrope`, `Lora`, `Amiri` (`dir="rtl" lang="ar"`) | Verified | Never truncates or clips Arabic lines |
| **Navigation** | Mobile bottom bar, tablet rail, desktop sidebar | Verified | `Read`, `Discover`, `Journey`, `Saved` + `Settings` |
| **Reader** | Vertical snap ayah feed & Surah selector sheet | Verified | Uses explicitly labeled Phase 1 development placeholders |
| **Reader** | Start-edge vertical Ayah Scrubber Rail & keyboard nav | Verified | Click-to-jump + `ArrowUp` / `ArrowDown` |
| **Reader** | Audio recitation player UI | Scaffolded | Interactive preview strip; verified Qari audio scheduled for Phase 2 |
| **Deep Study** | Mobile bottom sheet & desktop docked split-pane | Verified | `Tafsir`, `Word Study`, `Context`, `Reflect` tabs |
| **Reflections** | Private local reflection create/edit/delete | Verified | Persisted locally in IndexedDB; zero external transmission |
| **Discover** | Live search & thematic filter controls | Verified | Filters by Surah name, reference ID, and 6 themes |
| **Journey** | Daily progress ring, streak, goal adjuster, reading plans | Verified | Local IndexedDB persistence + transparent Free/Plus roadmap |
| **Saved** | Bookmarks with collection filters (`Favorites`, `Study`, `Memorize`) & Reflections tab | Verified | Persisted across reloads |
| **Onboarding** | Optional 3-step personalization modal | Verified | Non-blocking, skippable, `?autostart=1` bypass, replayable from Settings |
| **Localization** | English (default), Arabic (full RTL), French | Verified | 100% dictionary key parity tested via unit tests |
| **Persistence** | IndexedDB (`ayati_local_db`) + `localStorage` fallback | Verified | Export JSON & inline-confirmed Reset in Settings |
| **Quran Content** | Verified Tanzil, QuranEnc, Quran.com datasets | Pending (Phase 2) | Adapter interface & source registry active; zero fabricated scripture |
| **PWA** | Web App Manifest, 192/512/maskable/iOS PNG icons, shell SW, install UI | Verified | Production SW registration + in-app install control |
| **Cloud Sync** | Supabase Auth, PostgreSQL schema & RLS policies | Blueprint (Phase 3) | `lib/supabase/schema.sql` & `SyncAdapter` prepared; inactive in Phase 1 |
| **Payments** | AYATI Plus subscription ($3.99/mo, $24.99/yr) | Blueprint (Phase 4) | Provider-independent entitlement engine; zero active payments |
