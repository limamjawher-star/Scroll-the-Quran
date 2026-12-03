# AYATI — Security & Privacy Architecture

## 1. Core Privacy Stance
Religious reading habits, bookmarks, and personal reflections are **sensitive personal information**. AYATI is architected as a privacy-first consumer application:
- **Zero Ad Trackers**: No Meta Pixel, no ad networks, no invasive third-party analytics SDKs.
- **Zero Mandatory Accounts**: Users read and study freely without providing an email address or identity.
- **Private Reflections Stay Local**: Reflections written in Deep Study are stored solely in local browser IndexedDB (`ayati_local_db`) and are never transmitted to any external AI or analytics service.
- **User Data Ownership**: Settings provides one-click local JSON export and confirmed local data reset without browser `alert()`/`confirm()` popups.

## 2. Credential & Secret Hygiene
- Zero hardcoded API keys, database credentials, or tokens anywhere in the codebase.
- `.env.example` documents future environment variables with empty placeholder values only.
- Future secret keys (`SUPABASE_SERVICE_ROLE_KEY`, `SUBSCRIPTION_WEBHOOK_SECRET`, `GEMINI_API_KEY`) are strictly server-only and never prefixed with `NEXT_PUBLIC_`.

## 3. Input Validation & Rendering Safety
- All React rendering uses safe declarative JSX bindings; `dangerouslySetInnerHTML` is never used anywhere in the application.
- Local storage hydration (`sanitizeSnapshot` in `lib/storage/indexeddb.ts`) defensively validates and merges malformed or partial persisted state against strict defaults.
- Reflection inputs trim whitespace and reject empty submissions cleanly.

## 4. Future Supabase Security Controls (`lib/supabase/schema.sql`)
- Every user-owned table enables PostgreSQL Row Level Security (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`).
- Policies enforce strict per-user isolation (`auth.uid() = user_id`).
- `public.subscriptions` grants `SELECT` only to the authenticated owner; entitlement mutations are restricted to verified server-side webhook handlers.
- Input constraints (`CHECK` clauses for locale, theme, surah bounds `1..114`, reflection length limits) enforce integrity at the database layer.

## 5. Dependency & Runtime Hygiene
- Minimal, stable dependency footprint using official Next.js, React, Tailwind CSS, Motion, and Lucide packages.
- No Firebase, no MongoDB, no unmaintained `next-pwa` package.
- Run `npm audit` and strict TypeScript/ESLint checks prior to every phase milestone.
