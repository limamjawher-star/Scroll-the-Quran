# Phase 12G.2A — verified chapter foundation

Implemented from synchronized Phase 12G.1 baseline fd204373. Google AI Studio's interrupted local edits were not present in GitHub and are not claimed recovered.

The deterministic generator creates 342 content-addressed chapter resources (114 each Arabic, English, French) and one compact canonical metadata resource. Original Tanzil text and metadata and QuranEnc SQLite sources are checked against independently pinned hashes. Canonical generated bundles are pinned to the hashes certified by PR #21. The original build validators also run in CI. Chapter records preserve every source field, including original ordinal, Arabic text, translation, source IDs and footnotes, without Unicode normalization. Attribution and source identity live in metadata; every chapter identifies its certified source.

Generated artifacts are ignored, recreated during build and checked for byte equality. No additional religious content is committed. The isolated loader verifies exact content-addressed paths, size-limited streaming body, SHA-256, UTF-8, JSON, canonical chapter and record identity. Compressed HTTP Content-Length is not assumed to equal decoded size. No runtime integration yet: the existing monolithic reader, service worker, search, persistence and UI remain unchanged. No startup performance gain is claimed. The new metadata utilities prepare reference, ordinal and partition operations without text downloads.

Next: integrate progressive startup behind a default-off preview, resolve async consumers (cross-surah bookmarks, reading plans, restore, full-corpus search), ensure complete offline support before switching defaults. Shared public/offline-assets.js remains a production-build concurrency limitation; do not run simultaneous production builds. Independent scholarly review and commercial permissions remain pending. No services or dependencies added.

The existing security E2E test is corrected to assert the precise media-src directive for the configured recitation preview rather than assume it is always disabled. This does not change CSP itself. CI must verify all changes before merge.
