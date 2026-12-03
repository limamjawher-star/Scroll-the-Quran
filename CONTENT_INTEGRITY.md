# AYATI — Content Integrity & Quran Authenticity Policy

## 1. Non-Negotiable Principles
1. **Zero AI-Generated Scripture**: Artificial intelligence must NEVER generate, reconstruct, paraphrase, or modify Quranic Arabic text.
2. **Zero Fabricated Scholarship**: Translations, tafsir, hadith, and historical attributions must NEVER be invented to make an interface look complete.
3. **Verbatim Preservation**: Once integrated in Phase 2, original Arabic Quran text will be stored verbatim with SHA-256 checksum validation against the published source release.
4. **Clear Layer Separation**: The UI visually and structurally separates:
   - Quranic Arabic script (`dir="rtl" lang="ar"`)
   - Translated meaning (with translator/edition attribution)
   - Established tafsir (with source attribution)
   - Private user reflections (strictly personal and local)
5. **No AI Fatwa Assistant**: AYATI never presents an AI model as an authoritative religious scholar.

## 2. Phase 1 Content Status (Explicit Disclosure)
During Phase 1, **no verified external Quran text dataset is bundled or fetched yet**. Every Surah and Ayah slot rendered in the application comes from `Phase1PlaceholderQuranAdapter` (`lib/quran/placeholder-provider.ts`) and carries:
- `verificationStatus: 'placeholder'` (enforced by automated unit test `tests/unit/quran-adapter.test.ts`)
- Explicit placeholder labeling in Arabic (`موضع النص القرآني الموثّق ... بانتظار دمج مصدر تنزيل العثماني المعتمد`), English (`Development Placeholder`), and French (`Espace réservé`).
- Structural Surah navigation metadata (Surah numbers, names, Makki/Madani classification, Juz start, ayah counts) so all UI, RTL, typography, and persistence mechanics can be rigorously verified without fabricating scripture.

## 3. Versioned Content Source Registry (`lib/quran/registry.ts`)

| Registry ID | Candidate Source | Content Type | License & Verification Gate | Phase |
|---|---|---|---|---|
| `tanzil-uthmani-v1.1` | [Tanzil Project](https://tanzil.net/) | Uthmani Arabic Script | CC BY 3.0; requires verbatim preservation, attribution, and SHA-256 verification | Phase 2 |
| `quranenc-translations-v1` | [QuranEnc](https://quranenc.com/en) | EN & FR Translations | Edition-by-edition commercial & redistribution audit required before bundling | Phase 2 |
| `quran-foundation-api-v4` | [Quran.com API v4](https://api-docs.quran.com/) | Tafsir, Word-by-Word, Recitations | Confirm API terms, rate limits, attribution, and offline caching restrictions | Phase 2 / 3 |
| `ayati-phase1-placeholder` | Internal Scaffold | Non-scriptural placeholders | Development scaffold only — zero Quranic text | Phase 1 (Active) |

## 4. Phase 2 Verification Checklist Before Going Live
- Download official Tanzil release and compare SHA-256 digest against published checksums.
- Audit every selected English and French translation edition for commercial and offline caching permissions.
- Confirm diacritics (*tashkeel*), waqf marks, and verse boundaries render accurately in `Amiri` / Quranic fonts across iOS, Android, macOS, Windows, and Linux without clipping or broken ligatures.
- Add automated regression tests asserting exact ayah count (6,236) and checksum integrity on every build.
