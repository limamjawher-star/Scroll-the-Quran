import type { ContentSourceEntry } from './types';

/**
 * Versioned Content Source Registry for AYATI.
 * Tracks candidate primary sources, attribution duties, commercial review gates,
 * and offline caching policies prior to Phase 2 verified ingestion.
 */
export const CONTENT_SOURCE_REGISTRY: ContentSourceEntry[] = [
  {
    id: 'tanzil-uthmani-v1.1',
    name: 'Tanzil Project — Quran Uthmani Text',
    providerUrl: 'https://tanzil.net/',
    contentType: 'arabic-script',
    version: '1.1 (pending SHA-256 verification)',
    licenseNotes:
      'Creative Commons Attribution 3.0 Unported (CC BY 3.0); verbatim preservation required without alteration.',
    commercialPermissionStatus: 'verified-compatible',
    attributionRequired: 'Quran text provided by Tanzil.net (CC BY 3.0).',
    offlineCachingPolicy:
      'Permitted when text is stored verbatim with attribution and checksum integrity validation.',
    integrationPhase: 'Phase 2',
    activeInPhase1: false,
  },
  {
    id: 'quranenc-translations-v1',
    name: 'QuranEnc — Verified Multilingual Translations',
    providerUrl: 'https://quranenc.com/en',
    contentType: 'translation',
    version: 'Pending per-translation edition audit',
    licenseNotes:
      'Each English and French translation edition carries its own license and attribution terms; verify edition-by-edition prior to commercial distribution.',
    commercialPermissionStatus: 'verification-required',
    attributionRequired:
      'Per-edition translator credit and QuranEnc source attribution required.',
    offlineCachingPolicy:
      'Verify per-translation redistribution and offline storage permissions before caching.',
    integrationPhase: 'Phase 2',
    activeInPhase1: false,
  },
  {
    id: 'quran-foundation-api-v4',
    name: 'Quran.com / Quran Foundation API v4',
    providerUrl: 'https://api-docs.quran.com/',
    contentType: 'tafsir',
    version: 'v4 (pending API terms & commercial license confirmation)',
    licenseNotes:
      'Covers tafsir editions, word-by-word linguistic data, and audio recitations; verify API terms, rate limits, and commercial redistribution permissions.',
    commercialPermissionStatus: 'verification-required',
    attributionRequired:
      'Quran.com / Quran Foundation and original tafsir/reciter attribution.',
    offlineCachingPolicy:
      'Follow provider API terms; do not bulk-cache restricted audio or tafsir editions without explicit permission.',
    integrationPhase: 'Phase 2 / Phase 3',
    activeInPhase1: false,
  },
  {
    id: 'ayati-phase1-placeholder',
    name: 'AYATI Phase 1 Development Placeholder Adapter',
    providerUrl: 'https://tanzil.net/',
    contentType: 'arabic-script',
    version: '1.0.0-placeholder',
    licenseNotes:
      'Internal non-scriptural development placeholders only. Contains zero AI-generated or reconstructed Quranic text.',
    commercialPermissionStatus: 'verified-compatible',
    attributionRequired: 'Explicitly labeled development placeholder.',
    offlineCachingPolicy: 'Local development scaffold only.',
    integrationPhase: 'Phase 1 (Active)',
    activeInPhase1: true,
  },
];
