# AYATI — Security & Privacy Architecture

## 1. Core Privacy Stance
Religious reading habits, bookmarks, collections, memorization progress, and personal reflections are **sensitive personal information**. AYATI is architected as a privacy-first consumer application:
- **Zero Ad Trackers**: No Meta Pixel, no ad networks, and no invasive third-party analytics SDKs.
- **Zero Mandatory Accounts**: Users read, search, bookmark, and reflect without creating an account or providing an email address.
- **Private Reflections Stay Local by Default**: Reflections stored in IndexedDB (`ayati_local_db`) never leave the device. Even in the staged Phase 7A cloud backup UI (`CloudBackupPanel`), reflection upload is explicitly unchecked and opt-in per manual upload.
- **User Data Ownership & Backup Privacy**: Settings provides one-click local JSON export, validated JSON restore merge (`RestoreBackupPanel`), and inline-confirmed local data reset without browser `alert()`/`confirm()` popups. When `buildBackup(snapshot, false)` excludes private reflections, it also strips `deletions.reflections` so deleted private reflection ayah references are never exported or uploaded, and `isBackupEnvelope()` rejects envelopes containing reflection tombstones when `includesReflections` is `false`.

## 2. Credential & Secret Hygiene
- Zero hardcoded API keys, database credentials, or service-role tokens exist anywhere in the codebase.
- `.env.example` documents only verified environment variables actually referenced in source code, with gated previews (`NEXT_PUBLIC_AYATI_CLOUD_PREVIEW`, `NEXT_PUBLIC_RECITATION_PREVIEW`, `AYATI_PUBLIC_INDEXING`) disabled (`"false"`) by default.
- Any future server-side secrets (such as Supabase service-role keys, subscription webhook secrets, or optional server-side AI keys) must **never** be prefixed with `NEXT_PUBLIC_` or exposed in browser bundles.
- `lib/supabase/cloud-config.ts` strictly validates `NEXT_PUBLIC_SUPABASE_URL` (`https://<project>.supabase.co` only, no custom ports/paths/queries) and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_*` format only).

## 3. Input Validation & Rendering Safety
- All React rendering uses safe declarative JSX bindings; `dangerouslySetInnerHTML` is never used.
- `sanitizeSnapshot` (`lib/storage/indexeddb.ts`), `lib/storage/tombstones.ts`, and `lib/domain/restore.ts` strictly validate schema versions, canonical ayah/surah references (`1..114`), timestamp formats, deletion tombstone buckets, collection bounds, and 4 MiB import limits before merging local backups.
- Client reader packs (`public/data/reader/*.json`) are checked on load for byte length, SHA-256 digest (`crypto.subtle.digest`), UTF-8 validity, and canonical `114`/`6,236` alignment before mounting the reader.
- On-demand Deep Study packs (`public/data/study/tafsir/arabic_moyassar/{1..114}.json` and `public/data/study/corpus/{1..114}.json`) are verified at runtime by `lib/quran/load-study-resource.ts` against the build-time generated `lib/quran/study-pack-manifest.json` (`redirect: 'error'`, same-origin path allowlist, `Content-Length` + exact byte length bounds, fail-closed `crypto.subtle.digest('SHA-256', buffer)`, strict fatal UTF-8 decoding, schema/provenance matching, and bounded 12-entry LRU caching) before rendering in `TafsirStudy.tsx` or `WordStudy.tsx`.

## 4. Staged Cloud Backup Security (`lib/supabase/phase7-backups.sql`)
*(Inactive and unhosted until Phase 13B; do **not** apply the obsolete Phase 1 `lib/supabase/schema.sql`.)*
- `public.ayati_private_backups` enables and forces PostgreSQL Row Level Security (`FORCE ROW LEVEL SECURITY`), revokes `public` and `anon` access, and enforces `auth.uid() = user_id` plus explicit non-anonymous JWT rejection (`auth.jwt()->>'is_anonymous' is distinct from 'true'`).
- Server-side `CHECK` constraints enforce `ayati-backup-v1` envelope structure, `schemaVersion = '2'`, and a `1 MiB` (`1,048,576` bytes) maximum payload (`900 KB` client guard).
- Updates and deletes enforce optimistic concurrency via `revision` UUID matching, and client Supabase sessions run strictly memory-only (`persistSession: false`, `autoRefreshToken: false`, `detectSessionInUrl: false`).

## 5. HTTP Security Headers, CSP & Service Worker Controls (Phase 12D.1)
- `lib/security/headers.ts` and `next.config.ts` configure `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` across all routes, disable `X-Powered-By`, remove unused `picsum.photos` image remote patterns, and set `must-revalidate` cache control on `/sw.js`.
- **Environment Separation**: Development permits `'unsafe-eval'` (dev overlays) and local HMR websockets only when `NODE_ENV !== 'production'`. Both dev and AI Studio embedded preview omit `X-Frame-Options` and `Strict-Transport-Security` while scoping `frame-ancestors` to `'self'` and Google AI Studio preview origins. Standalone HTTPS production (`NODE_ENV === 'production'` + validated HTTPS `AYATI_PUBLIC_SITE_URL`) adds `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, and `upgrade-insecure-requests`.
- **Disabled Integration Enforcement**: Default CSP sets `media-src 'none'` and `connect-src 'self'`, widening only to `https://cdn.islamic.network` when `NEXT_PUBLIC_RECITATION_PREVIEW="true"` or a validated `https://<project>.supabase.co` origin when `NEXT_PUBLIC_AYATI_CLOUD_PREVIEW="true"`.
- **Service Worker (`public/sw.js`)**: Rejects path traversal (`..`, `//`), requires `response.type === 'basic' && !response.redirected` during `install`, verifies reader pack SHA-256 digests, never precaches `/data/study/` or cross-origin/auth/private/runtime responses, validates `event.origin` on status messages, and cleans only AYATI-owned caches.

## 6. Known Security Gaps & Hardening Schedule
1. **Build-Tooling Dependency Advisories (Remediated in Phase 12C — see `PHASE_12C_DEPENDENCY_SECURITY.md`)**: Eliminated `21` of `25` `bun audit` findings (`tar` via `@tailwindcss/postcss`/`tailwindcss` `4.1.11` → `4.3.5`, and `postcss-selector-parser` via removing unused `@tailwindcss/typography`). `4` build-time advisories (`2` high, `2` moderate in `bun audit`; `2` summary entries in `npm audit`) remain in `next@15.5.29 > postcss@8.4.31` (fix requires breaking major upgrade to `next@16.x`; zero untrusted CSS compilation in AYATI).
2. **CSP `'unsafe-inline'` Trade-Off (Phase 12D.1)**: `script-src` and `style-src` currently allow `'unsafe-inline'` to preserve Next.js 15 static `/` RSC hydration, `public/sw.js` offline `/` caching, and `motion/react` animations without forcing dynamic rendering everywhere. Runtime byte-level study verification was completed in **Phase 12D.2** (`PHASE_12D2_STUDY_INTEGRITY.md`).
3. **Pre-Cloud Account Isolation & Deletion Gates (Scheduled: Phase 13B)**: Before activating hosted Supabase accounts, AYATI requires account-scoped IndexedDB isolation (preventing cross-account snapshot bleed on shared browsers), an account deletion flow/RPC, and evaluation of end-to-end encryption for private reflections.
