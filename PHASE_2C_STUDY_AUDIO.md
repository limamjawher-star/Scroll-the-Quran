# Phase 2C: Study and recitation preview

## Scope
Arabic Quran and translations are unchanged. Native HTML audio provides user-initiated streaming, seek/pause, reciter selection, speed, repeat and sequential reading. The provider documents 1-based global ayah numbering and the two selected 128 kbps editions: https://alquran.cloud/cdn. Source terms: https://alquran.cloud/terms-and-conditions. Recording rights remain with reciters; the current implementation is intended for free educational preview only. Do not activate commercially without rights review. No audio downloads, server mirroring, offline audio caching, or simulated playback. No external AI calls or account data.

Build with NEXT_PUBLIC_RECITATION_PREVIEW=true for an authorized noncommercial preview (the default is disabled). This is a public feature flag, not a secret. The commercial release gate remains open until rights are confirmed. Direct browser streaming discloses the requested recording and IP address to the provider.

## Tafsir
QuranEnc publishes Arabic Al-Mukhtasar and Al-Muyassar on its site. The tested official edition catalogue did not return the required Arabic edition metadata, so the local import remains blocked. Do not assume a version from a mirror. The Deep Study tab provides exact verse-specific publisher links without copying any unverified commentary. Word study and historical context remain unavailable pending licensed sources.
 
## Testing and limitations
Unit tests verify canonical URL generation and sequence boundaries. Browser tests exercise UI and media source switching; live endpoint checks sample eight recordings and validate the provider's canonical identifiers and media responses. These checks do not independently authenticate or listen to every recording. Full audio playback, commercial permission, and complete embedded tafsir are separate release gates.
