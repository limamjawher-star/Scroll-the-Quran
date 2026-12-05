# AYATI — Content Integrity & Quran Authenticity Policy

## 1. Non-Negotiable Principles
1. **Zero AI-Generated Scripture**: Artificial intelligence must NEVER generate, reconstruct, paraphrase, or modify Quranic Arabic text.
2. **Zero Fabricated Scholarship**: Translations, tafsir, hadith, and historical attributions must NEVER be invented.
3. **Verbatim Preservation**: Original Quranic Arabic text and translations are preserved verbatim and verified against pinned SHA-256 manifests.
4. **Clear Layer Separation**: The UI visually and structurally separates Quranic Arabic script (`dir="rtl" lang="ar"`), translated meaning (with edition/publisher attribution), established scholarly study resources, and strictly personal local reflections.
5. **Deterministic Source Retrieval Only**: `SourceStudyAssistant` (`components/discover/SourceStudyAssistant.tsx`) performs exact reference and lexical source retrieval (`lib/domain/source-study.ts`). AYATI uses **no generative AI model** and never presents itself as an AI mufti/scholar.

## 2. Active Runtime Content Status (Through Phase 12D.2)
- **Client Reader (`ReaderBootstrap` -> `RuntimeQuranContentAdapter`)**: Loads three SHA-256 verified immutable packs from `public/data/reader/` (`5,269,677` bytes total) covering all `114` surahs and `6,236` ayahs:
  - **Arabic Script**: Official Tanzil Quran Text (Uthmani v1.1, numbered `txt-2`, SHA-256 `6933e133dd56db778c801bf738848454e43648105a151e8d84d86a7cae39ec5f`) and Tanzil Metadata XML v1.0 (SHA-256 `8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a`).
  - **English Translation**: QuranEnc `english_rwwad` (v1.0.21, Rowwad Translation Center) with verbatim footnotes.
  - **French Translation**: QuranEnc `french_rashid` (v1.0.3, Rachid Maach) with verbatim footnotes.
- **Server-Side Public Routes (`VerifiedQuranContentAdapter` via `lib/quran/index.ts`)**: Serves `/quran`, `/quran/[surah]`, and `/quran/[surah]/[ayah]` from the same verified corpus.
- **On-Demand Deep Study Packs (`public/data/study/`)**:
  - **Al-Muyassar (`arabic_moyassar` v1.0.1)**: `114` per-surah files / `6,236` Arabic commentary records (`verify-muyassar.py` verified).
  - **Quranic Arabic Corpus (`v0.4`)**: `114` per-surah files (`128,219` morphological segments across `77,429` word positions).
  - **Cryptographic Runtime Integrity (`Phase 12D.2`)**: `scripts/build-study-manifest.mjs` re-verifies pinned raw sources and emits `lib/quran/study-pack-manifest.json` (`114` tafsir + `114` corpus entries). `loadVerifiedStudyResource` (`lib/quran/load-study-resource.ts`) enforces same-origin path validation, `redirect: 'error'`, exact byte-length bounds, fail-closed `crypto.subtle.digest('SHA-256', buffer)`, strict UTF-8 decoding, and schema provenance checks before `TafsirStudy.tsx` or `WordStudy.tsx` renders any chapter. *(Note: Cryptographic file integrity guarantees byte authenticity against pinned packages; it is distinct from Phase 13A independent scholarly certification and commercial SaaS license clearance.)*
- **Audio Recitation Preview (`lib/quran/recitation.ts`)**: Optional Al Quran Cloud CDN streaming (`ar.alafasy`, `ar.husary`) gated behind `NEXT_PUBLIC_RECITATION_PREVIEW="true"` (disabled by default; streaming only, no offline audio caching).
- **Legacy Placeholder Scaffold (`Phase1PlaceholderQuranAdapter`)**: Inactive in UI; retained in `lib/quran/placeholder-provider.ts` solely as a regression guard in `tests/unit/quran-adapter.test.ts`.

## 3. Content Source Registry (`lib/quran/registry.ts` & `lib/quran/runtime-provider.ts`)
*Note: `registry.ts` stores static base entries (including the Phase 1 placeholder marker for legacy unit tests), while `runtime-provider.ts` constructs the live runtime registry with active Phase 2–4 metadata.*

| Source ID | Source | Content Type | Commercial Permission Status | Runtime Status |
|---|---|---|---|---|
| `tanzil-uthmani-v1.1` | Tanzil Project (`tanzil.net`) | Uthmani Arabic Script (`v1.1`) | `verified-compatible` (CC BY 3.0) | Active (Client packs + Server) |
| `tanzil-metadata-v1.0` | Tanzil Metadata (`tanzil.net`) | Structural Metadata (`v1.0`) | `verified-compatible` (CC BY) | Active (Client packs + Server) |
| `english_rwwad` / `french_rashid` | QuranEnc (`quranenc.com`) | EN (`v1.0.21`) & FR (`v1.0.3`) Translations | `verified-compatible` (recheck commercial SaaS terms in 13A) | Active (Client packs + Server) |
| `quranenc-muyassar-v1.0.1` | King Fahd Complex / QuranEnc | Al-Muyassar Arabic Tafsir (`v1.0.1`) | `verification-required` | Active on-demand (`/data/study/tafsir/`) |
| `quranic-corpus-v0.4` | Quranic Arabic Corpus (`corpus.quran.com`) | Word Morphology (`v0.4`, GNU GPL) | `verification-required` (GNU GPL copyleft review) | Active on-demand (`/data/study/corpus/`) |
| `alqurancloud-stream-preview` | Al Quran Cloud (`alquran.cloud`) | Audio Streaming (`128kbps` MP3) | `verification-required` | Preview only (disabled by default) |

## 4. Outstanding Certification Gates (Required Before Commercial Launch — Phase 13A)
- [x] Acquire and checksum-pin Tanzil Uthmani v1.1 (`114` surahs / `6,236` ayahs), Metadata v1.0, QuranEnc EN/FR (`6,236` records each), Al-Muyassar (`6,236` records), and Corpus v0.4 (`128,219` segments).
- [ ] **Independent Scholarly Certification**: Formal review of Uthmani Arabic rendering, 112 Bismillah prefixes, diacritics across iOS/Android/desktop fonts, and Al-Muyassar/Corpus text alignment.
- [ ] **Commercial SaaS Legal Clearance**: Resolve GNU GPL obligations/separation for Quranic Arabic Corpus v0.4, confirm commercial SaaS permissions for Al-Muyassar v1.0.1, QuranEnc translations, and Al Quran Cloud CDN audio (or substitute cleared sources).
- [x] **Byte-Level Study Verification (Phase 12D.2)**: Enforce runtime SHA-256 byte hashing on fetched tafsir/corpus packs via `lib/quran/study-pack-manifest.json` and `lib/quran/load-study-resource.ts`.
