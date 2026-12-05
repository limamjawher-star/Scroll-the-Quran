# AYATI Phase 2A — Content verification gate (in progress)

## Current state
The Phase 1 application remains unchanged. The new validator is not a runtime content provider and no Quran dataset has been imported. The phase must not be marked complete. Seven core parser checks were executed in a separate JavaScript runtime using non-scriptural synthetic fixtures; the repository Node test suite and full application build have not been executed in that runtime.

## Official Arabic source
Download Uthmani v1.1 from https://tanzil.net/download/ with the **text with aya numbers** option. Retain the official copyright and edition notice and do not add separately generated Bismillah rows. See https://tanzil.net/docs/Text_License and https://tanzil.net/docs/quran_metadata. Inspect the actual download options, edition and source before approving it. Preserve the raw file exactly; never normalize displayed text.

1. Download from the official HTTPS source in a network-enabled development environment.
2. Inspect its origin, edition, notice and source metadata. Compare to a separately obtained official artifact or published checksum when available.
3. Record SHA-256 (e.g. `sha256sum path/to/file` on Linux); a locally calculated hash alone does not authenticate the Quran.
4. Run `node scripts/content/validate-tanzil.mjs path/to/file REVIEWED_SHA256 path/to/new-manifest.json`.
5. Run `node --test tests/content/validate-tanzil.test.mjs`. These tests use synthetic tokens, not scripture.
6. Cross-check all per-surah counts and juz/page boundaries against the official metadata XML before the reader integration.
7. Preserve required source attribution and the entire notice in copies and derived data files. Review Bismillah treatment against source edition and verify presentation before release.

The validator rejects malformed, missing, extra, duplicated or out-of-order canonical references, invalid UTF-8, missing edition/notice and checksum mismatches. It writes a new manifest only, never alters source bytes, and does not certify religious authenticity. Do not use test fixture data as production content. If official format differs, update the parser with source-based tests instead of modifying the source file.

## Translations
https://quranenc.com/en/home/api documents chapter responses including translation and footnotes. Candidate edition keys: english_rwwad and french_rashid. Fetch edition metadata and verify publication conditions per edition before ingesting. Preserve text and footnotes verbatim, edition, publisher, attribution, and update policy; verify every canonical reference and report missing records. Translation audio is distinct from Arabic recitation.

## Audio, tafsir and offline
https://api-docs.quran.foundation/ and https://api-docs.quran.foundation/legal/developer-terms/ govern authorized resource access. Do not assume public CDN URLs grant redistribution rights. Obtain required access, verify reciter/ayah mapping, and test actual playback. Follow applicable caching limits and official Content Sync rules for eligible resources. Do not cache private data or restricted content. No real audio or study data integrated yet.

## Remaining phase 2 work
- Official Arabic and metadata acquisition, verification, immutable data packaging, source attribution.
- Production adapter and reader integration, long-ayah navigation, real cross-surah navigation, safe migration and non-fabricated reading statistics.
- Licensed translations and local search with a separate normalized index.
- Authorized recitation and study integrations, no simulated audio.
- Offline shell and authorized content, service-worker upgrade tests.
- Full regression suite and independent visual, security and performance verification.

Keep the existing AYATI design and Phase 1 baseline. No paid services, database changes or production deployment are required for this checkpoint.
