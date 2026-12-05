# AYATI — Phase 12D.2: Cryptographic Study Content Integrity & Secure Dataset Loading

**Phase:** `12D.2`  
**Status:** Completed and locally verified  
**Scope:** Deterministic manifest generation and runtime byte-level `SHA-256` verification for all `114` Al-Muyassar tafsir and `114` Quranic Arabic Corpus v0.4 chapter packs.

---

## 1. Existing Study Loading Baseline & Gaps Resolved

Before Phase 12D.2:
- `TafsirStudy.tsx` fetched `/data/study/tafsir/arabic_moyassar/{surah}.json` directly and compared `source.sha256` inside the JSON body against `arabic_moyassar.manifest.json` rather than hashing the actual downloaded HTTP response bytes.
- `WordStudy.tsx` fetched `/data/study/corpus/{surah}.json` directly and checked `source.gitBlob` / `source.sha256` format inside parsed JSON without byte-level digest verification.
- Unmount/rapid-navigation aborts could race or surface stale loading/error states, and neither component differentiated offline, network, and integrity failures with a localized retry flow.

---

## 2. Build-Time Deterministic Study Manifest (`scripts/build-study-manifest.mjs`)

- **Pinned Source Pre-Verification:** Before computing any packaged file hash, `generateStudyPackManifest` independently verifies:
  - Every `data/quran/sources/quranenc/arabic_moyassar/{1..114}.json` byte length and `SHA-256` against `data/quran/manifests/arabic_moyassar.manifest.json` (`114` chapters / `6,236` records) and confirms every packaged `public/data/study/tafsir/arabic_moyassar/{1..114}.json` equals those pinned records verbatim.
  - `data/quran/sources/corpus/quranic-corpus-morphology-0.4.txt` byte length, `SHA-256` (`a1d12923815341face765083805d2148ed2d9f5cc3f7d6665219d887675d8c46`), Git blob SHA-1 (`b91cec6e95d5e0306550b4aedacc7380dc71152a`), `6,236` verses, `77,429` words, and `128,219` segments against `data/quran/manifests/corpus-v0.4.manifest.json`, and confirms every packaged `public/data/study/corpus/{1..114}.json` matches verbatim.
- **Measured Pack Bounds:**
  - Largest Al-Muyassar chapter: `165,656` bytes (Surah 2) → enforced limit `MAX_TAFSIR_CHAPTER_BYTES = 262,144` (`256 KiB`).
  - Largest Corpus v0.4 chapter: `920,241` bytes (Surah 2) → enforced limit `MAX_CORPUS_CHAPTER_BYTES = 1,310,720` (`1280 KiB`).
  - Total verified study pack footprint: `14,706,206` bytes across `228` chapter files.
- **Lifecycle & CI Integration:**
  - `lib/quran/study-pack-manifest.json` (`95,515` bytes, `schemaVersion: 1`) is committed and checked deterministically with `node scripts/build-study-manifest.mjs --check`.
  - Added to `package.json` `predev`, `prebuild`, `pretypecheck`, `prelint`, `pretest`, `pretest:unit`, and `pretest:content`, plus `.github/workflows/verify-phase12.yml`.

---

## 3. Fail-Closed Runtime Verification (`lib/quran/load-study-resource.ts`)

`loadVerifiedStudyResource(resourceType, surah, options)` enforces:
1. Canonical `surah` (`1..114`) and resource type (`'tafsir' | 'corpus'`) validation (`invalid-reference`).
2. Availability of Web Crypto `crypto.subtle.digest` (`crypto-unavailable` if missing).
3. Trusted manifest lookup and strict same-origin path allowlist (`/data/study/tafsir/arabic_moyassar/<n>.json` or `/data/study/corpus/<n>.json`, rejecting `..`, `//`, `?`, `#`).
4. `fetch(..., { credentials: 'same-origin', redirect: 'error', signal })`, rejecting redirected responses, opaque/cross-origin response types, and response URL pathname mismatches.
5. `Content-Length` (when present) and `buffer.byteLength` exact match against the manifest entry within resource byte limits.
6. `crypto.subtle.digest('SHA-256', buffer)` exact comparison against the manifest `sha256` **before** decoding or parsing.
7. Fatal UTF-8 decoding (`new TextDecoder('utf-8', { fatal: true })`), `JSON.parse`, chapter identity (`parsed.surah === entry.surah`), verse key prefix, and pinned `source.sha256` provenance checks.
8. Bounded 12-entry LRU memory cache (`MAX_STUDY_CACHE_ENTRIES = 12`) keyed by `${resourceType}:${surah}:${entry.sha256}` — only verified chapters are cached; failed requests never enter cache.

---

## 4. Deep Study UI Integration (`TafsirStudy.tsx` & `WordStudy.tsx`)

- Both `TafsirStudy.tsx` and `WordStudy.tsx` load chapters solely through `loadVerifiedStudyResource`, validate verse count alignment against `adapter.getSurah(surah)?.totalAyahCount`, and render verified attributions, footnotes, and morphology segments verbatim.
- **Stale-Verse & Lifecycle Protection:** Component state is keyed to `ayah.id`, `active` flags isolate unmount aborts from timeouts, and `DeepStudyContent` preserves `key={ayah.id}` so rapid verse switching never flashes stale commentary or annotations.
- **Localized States (EN / AR / FR):** Distinct `loading`, `ready` (*Cryptographically verified* badge + `<details>` displaying both verified file `SHA-256` and pinned source `SHA-256`), `offline`, `network`, `integrity`, and `unavailable` states with `44px`-tall Retry buttons (`data-testid="tafsir-retry"` / `"corpus-retry"`).
- **Offline Boundary Preserved:** `public/sw.js` does not precache `/data/study/` (`14.7 MB`), keeping core reader offline startup fast and bounded.

---

## 5. Verification Summary & Remaining Scholarly/Licensing Separation

- **Automated Checks:** `npm run typecheck`, `npm run lint` (`0` errors, `0` warnings), `npm test` (`26` content tests + `65` unit tests = `91/91`), `python3 scripts/content/verify-muyassar.py`, `node scripts/build-study-manifest.mjs --check`, `npm run build` + `node scripts/check-reader-size.mjs`, and live Chromium verification (including synthetic route-interception corruption & retry recovery for both tafsir and corpus plus rapid verse navigation).
- **Important Boundary:** Cryptographic file verification ensures runtime bytes match AYATI's pinned packages; **Phase 13A** independent scholarly sign-off and commercial SaaS license clearance (`Quranic Arabic Corpus v0.4` GNU GPL, `Al-Muyassar v1.0.1`, `QuranEnc` translations) remain open pre-commercial gates.
