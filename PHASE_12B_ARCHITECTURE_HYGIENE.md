# AYATI (آياتي) — Phase 12B: Documentation, Environment Configuration & Architecture Consistency

**Milestone Status:** Complete  
**Target Repository:** `https://github.com/limamjawher-star/Scroll-the-Quran`  
**Scope:** Full audit and reconciliation of environment variables, root documentation, staged vs. legacy Supabase architecture, feature certification matrix, and the remaining bounded roadmap (`12C` – `14`).

---

## 1. Environment Variables Audit

Every `process.env.*` reference in application, script, and build files (`app/`, `components/`, `lib/`, `scripts/`, `next.config.ts`) was inspected:

| Variable | Referenced In | Default / Safe Value | Status |
|---|---|---|---|
| `NEXT_PUBLIC_RECITATION_PREVIEW` | `lib/quran/recitation.ts` | `"false"` | Retained (disabled by default) |
| `NEXT_PUBLIC_AYATI_CLOUD_PREVIEW` | `lib/supabase/cloud-config.ts` | `"false"` | **Added to `.env.example`** (disabled by default) |
| `NEXT_PUBLIC_SUPABASE_URL` | `lib/supabase/cloud-config.ts` | `""` | Retained (empty; validated HTTPS `*.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `lib/supabase/cloud-config.ts` | `""` | **Replaced outdated `NEXT_PUBLIC_SUPABASE_ANON_KEY`** |
| `AYATI_PUBLIC_SITE_URL` | `app/robots.ts`, `lib/quran/public-content.ts` | `""` | **Added to `.env.example`** |
| `AYATI_PUBLIC_INDEXING` | `app/robots.ts`, `lib/quran/public-content.ts` | `"false"` | **Added to `.env.example`** (disabled by default) |
| `DISABLE_HMR` | `next.config.ts` | optional (`"false"`) | Documented as optional commented dev setting |

### Removed Outdated / Phantom Variables from `.env.example`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Only referenced by unused legacy `lib/supabase/sync-adapter.ts`; ignored by `lib/supabase/cloud-config.ts`.
- `NEXT_PUBLIC_APP_URL`, `APP_URL`, `NEXT_PUBLIC_QURAN_ADAPTER_MODE` — Not referenced anywhere in the codebase.
- `SUPABASE_SERVICE_ROLE_KEY`, `SUBSCRIPTION_WEBHOOK_SECRET`, `GEMINI_API_KEY` — Not referenced anywhere in the codebase (no backend webhook, service-role, or AI client exists yet). `SECURITY.md` retains the rule that any future secrets must remain server-only and never use `NEXT_PUBLIC_`.

---

## 2. Obsolete & Legacy Files Inventory

| File | Current Usage | Decision in Phase 12B | Planned Cleanup Milestone |
|---|---|---|---|
| `lib/supabase/schema.sql` | 0 imports; superseded by `lib/supabase/phase7-backups.sql` | **Retain** (explicitly documented as obsolete; do not apply) | Phase 13B |
| `lib/supabase/types.ts` | 0 runtime imports; mirrors `schema.sql` | **Retain** | Phase 13B |
| `lib/supabase/sync-adapter.ts` | 0 imports anywhere; references outdated `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Retain** (unused legacy blueprint) | Phase 13B |
| `lib/quran/placeholder-provider.ts` | Re-exported by `lib/quran/index.ts`; tested in `tests/unit/quran-adapter.test.ts` | **Retain** (active unit-test regression guard; inactive in UI) | Keep as test guard |
| `lib/domain/subscription.ts` | Imported by `lib/domain/membership.ts` | **Retain** (actively used) | — |
| `.eslintrc.json` | Superseded by ESLint 9 flat config `eslint.config.mjs` | **Retain** for safe removal audit | Phase 12C |

---

## 3. Root Documentation Files Reconciled
- `.env.example`
- `README.md`
- `ARCHITECTURE.md`
- `FEATURE_STATUS.md`
- `DEVELOPMENT_ROADMAP.md`
- `SECURITY.md`
- `DATABASE_DESIGN.md`
- `CHANGELOG.md`
- `CONTENT_INTEGRITY.md`
- `PRODUCT_REQUIREMENTS.md`
- `HANDOVER_STATUS.md`

All historical phase reports (`PHASE_2_*` through `PHASE_12A_UI_HYGIENE.md`) and historical `CHANGELOG.md` entries (`[0.1.0]`, `[0.2.0-phase2a]`) were preserved intact.

---

## 4. Verification Results
- Confirmed via workspace-wide `grep` that every enabled feature's environment variable is documented in `.env.example` and defaults to safe/disabled gating (`false` / empty), with zero real credentials.
- No application TypeScript/React source files were modified in Phase 12B (`npm run typecheck` and `npm run lint` passed cleanly at the end of Phase 12A and remain uninvalidated).
- Confirmed the local development preview (`http://127.0.0.1:3000/`) remains operational (`HTTP 200`).
- Direct `git` CLI operations remain unavailable inside the AI Studio container (no `.git` directory exposed); all changes are ready for Google AI Studio GitHub synchronization to `https://github.com/limamjawher-star/Scroll-the-Quran`.
