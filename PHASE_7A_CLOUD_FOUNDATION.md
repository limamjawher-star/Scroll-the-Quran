# Phase 7A — Account and cloud backup foundation

Scope: optional email-code account preview and explicit manual upload/download/delete of an account-owned cloud backup. No automatic cross-device merging or restore into the live reader yet. Existing guest reading and device-local data remain untouched. A backup is a replacement snapshot, not a bidirectional sync protocol. A checked revision must match before update/delete; concurrent insert conflicts fail. Users must check the remote copy before writing and explicitly consent to each replacement. Reflection upload is separately opt-in and off by default. Backups are not end-to-end encrypted; provider access and infrastructure backups are outside this UI's deletion guarantees. Account deletion, validated restore, account-scoped local storage, conflict resolution, and offline outbox remain Phase 7B release gates.

## Hosting blocked, no cost
The connected account has two active projects (Kiralis and NomadOS). Supabase's free allowance is two active projects. Do not reuse another app's database, pause a project, or incur costs without explicit approval. No hosted schema applied. See https://supabase.com/docs/guides/platform/billing-faq.

When a dedicated free AYATI project is available, review and apply only lib/supabase/phase7-backups.sql (not the obsolete Phase 1 schema). This is a staged install script, not applied migration history. Confirm Data API access and RLS, test two real accounts and run security advisors before enabling any real user data. Follow https://supabase.com/docs/guides/api/securing-your-api and https://supabase.com/docs/guides/database/postgres/row-level-security. Configure both sign-up confirmation and magic-link templates for email OTP ({{ .Token }}), rate limits, expiry, and approved origins. Built-in email delivery restrictions may prevent public registration; use the free developer test scope until suitable delivery is configured. Do not activate paid SMTP. See https://supabase.com/docs/guides/auth/auth-email-passwordless.

Preview build variables:
- NEXT_PUBLIC_AYATI_CLOUD_PREVIEW=false (default; keep off until live certification)
- NEXT_PUBLIC_SUPABASE_URL=https://YOURPROJECT.supabase.co
- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
Never add secret or service-role keys to NEXT_PUBLIC variables, GitHub or browser code. Browser SDK is lazily imported on explicit interaction and sessions are memory-only. No automatic upload or auth request when guest uses the app. Cloud feature is not yet a hosted or production-certified service.

CI tests use isolated PostgreSQL with synthetic auth roles and claims, not a real Supabase Auth/PostgREST instance. They exercise owner isolation, anonymous denial, forbidden ownership reassignment, invalid payloads, stale revisions and cascade deletion. They do not prove hosted JWT, OTP delivery, or browser network auth behavior. Guest browser regression confirms disabled configuration has no Supabase requests. No Quran dataset changes.
