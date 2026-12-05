import type { ContentSourceEntry } from './types';

export const TANZIL_UTHMANI_SHA256 =
  '6933e133dd56db778c801bf738848454e43648105a151e8d84d86a7cae39ec5f';
export const TANZIL_METADATA_SHA256 =
  '8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a';

/**
 * Versioned Content Source Registry for AYATI.
 * Tracks primary script, metadata, translation, tafsir, and audio registries
 * strictly conforming to ContentSourceEntry.
 */
export const CONTENT_SOURCE_REGISTRY: ContentSourceEntry[] = [
  {
    id: 'ayati-phase1-placeholder',
    name: 'AYATI Phase 1 Development Placeholder Registry',
    providerUrl: 'https://tanzil.net/',
    contentType: 'arabic-script',
    version: '1.0.0-placeholder',
    licenseNotes:
      'Non-scriptural development placeholders only. Explicitly replaced in production by verified Tanzil and QuranEnc bundles.',
    commercialPermissionStatus: 'verified-compatible',
    attributionRequired: 'Non-scriptural placeholder notice.',
    offlineCachingPolicy: 'Development scaffold only.',
    integrationPhase: 'Phase 1 (Inactive in Production)',
    activeInPhase1: true,
  },
  {
    id: 'tanzil-uthmani-v1.1',
    name: 'Tanzil Project — Quran Text (Uthmani, Version 1.1)',
    providerUrl: 'https://tanzil.net/',
    contentType: 'arabic-script',
    version: '1.1 (numbered text txt-2)',
    licenseNotes:
      'Creative Commons Attribution 3.0 (CC BY 3.0). Verbatim distribution permitted with attribution to Tanzil Project, link to tanzil.net, and unmodified copyright notice.',
    commercialPermissionStatus: 'verified-compatible',
    attributionRequired:
      'Tanzil Quran Text (Uthmani, Version 1.1) — Copyright (C) 2007-2026 Tanzil Project, CC BY 3.0 — https://tanzil.net/',
    offlineCachingPolicy:
      'Permitted verbatim with preserved copyright notice, attribution link, and SHA-256 verification.',
    integrationPhase: 'Phase 2 (Active)',
    activeInPhase1: false,
  },
  {
    id: 'tanzil-metadata-v1.0',
    name: 'Tanzil Project — Quran Structural Metadata XML (Version 1.0)',
    providerUrl: 'https://tanzil.net/docs/quran_metadata',
    contentType: 'arabic-script',
    version: '1.0 (quran-data.xml)',
    licenseNotes:
      'Creative Commons Attribution (cc-by). Provides verified surah names, revelation order, 30 juz, 240 hizb quarters, 556 rukus, 604 Medina Mushaf pages, and 15 sajdas.',
    commercialPermissionStatus: 'verified-compatible',
    attributionRequired:
      'Tanzil Quran Metadata v1.0 (CC BY) — https://tanzil.net/docs/quran_metadata',
    offlineCachingPolicy: 'Permitted verbatim with attribution and checksum validation.',
    integrationPhase: 'Phase 2 (Active)',
    activeInPhase1: false,
  },
  {
    id: 'quranenc-translations-v1',
    name: 'QuranEnc — Encyclopedia of the Noble Quran (Translations)',
    providerUrl: 'https://quranenc.com/en/home/about/conditions',
    contentType: 'translation',
    version: 'english_rwwad v1.0.21 · french_rashid v1.0.3',
    licenseNotes:
      'Published by QuranEnc for free use in applications with verbatim preservation of translations and footnotes, clear source attribution, and update links.',
    commercialPermissionStatus: 'verified-compatible',
    attributionRequired: 'Rowwad Translation Center & Rachid Maach via QuranEnc.com',
    offlineCachingPolicy: 'Verbatim copies subject to QuranEnc publication conditions.',
    integrationPhase: 'Phase 2 (Active)',
    activeInPhase1: false,
  },
  {
    id: 'quran-foundation-api-v4',
    name: 'Quran.com / Quran Foundation API v4 (Word Study & Context)',
    providerUrl: 'https://api-docs.quran.com/',
    contentType: 'morphology',
    version: 'Scheduled (Unavailable in current release)',
    licenseNotes:
      'Covers authorized word-by-word morphology and study metadata. Requires developer terms verification and authorized API credentials before activation.',
    commercialPermissionStatus: 'verification-required',
    attributionRequired: 'Quran.com / Quran Foundation and original scholars.',
    offlineCachingPolicy: 'Pending developer terms and Content Sync review.',
    integrationPhase: 'Scheduled',
    activeInPhase1: false,
  },
];
