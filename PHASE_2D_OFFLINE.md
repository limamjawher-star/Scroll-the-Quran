# AYATI Phase 2D — build-versioned offline reading

The production build generates public/offline-assets.js from compiled Next.js assets and the service worker. The original Tanzil and QuranEnc data remain unchanged and are already included in the compiled reader. The service worker installs the entire same-origin public reader shell, scripts, styles and fonts; readiness is reported only after all listed cache entries are present. No external audio, study pages, API responses, or local user records are cached by the worker.

A new worker waits for all old clients to close before activation, so a new build cannot silently combine old HTML with new hashed JavaScript. The cache is immutable for the active build. Only AYATI-owned old shell/offline caches are removed. A failed installation deletes its own incomplete cache and does not replace the previous active version. Reopen AYATI after closing all tabs to activate an update.

Use npm run build (not bare next build) to produce the manifest. For a Next.js standalone deployment, copy public and .next/static into the standalone server's expected locations after the build. Offline installation requires HTTPS or localhost and a successful initial online visit. Browser eviction, private browsing restrictions and storage clearing can remove offline assets. Offline audio and externally hosted tafsir are excluded. The user may need to reopen the app online to restore evicted assets. No paid services are required.

Testing: real production Chromium offline reload, direct ayah navigation, translations, local bookmark persistence, cache allowlist and unrelated-cache preservation. Device-specific iOS/Android install testing and real service-worker upgrade across two separately deployed builds remain release gates.
