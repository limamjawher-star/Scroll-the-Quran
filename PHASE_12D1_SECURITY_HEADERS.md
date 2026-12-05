# AYATI (آياتي) — Phase 12D.1: Advanced Security Headers & Content Security Policy

**Milestone Status:** Complete (within bounded verification scope; standalone HTTPS headers verified via unit tests and documented for production domain deployment)  
**Target Repository:** `https://github.com/limamjawher-star/Scroll-the-Quran`  
**Baseline Framework:** Next.js `15.5.29` (App Router, `output: 'standalone'`), React `19.3.1`

---

## 1. Security Configuration Assessment

Inspected `next.config.ts`, `app/layout.tsx`, `public/sw.js`, `scripts/build-offline-manifest.mjs`, `components/providers/ReaderBootstrap.tsx`, `lib/quran/load-reader-packs.ts`, public Quran routes (`/about`, `/pricing`, `/quran`, `/quran/[surah]`, `/quran/[surah]/[ayah]`), `/social-card`, `lib/quran/recitation.ts`, `lib/supabase/cloud-config.ts`, and `.env.example`.

### Weaknesses Identified Before Phase 12D.1
1. **Missing HTTP Security Headers:** `next.config.ts` only emitted `Cache-Control` on `/data/reader/:pack` and emitted zero `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, or production framing/HSTS controls.
2. **Information Exposure & Legacy Template Proxy Config:** `X-Powered-By: Next.js` was exposed on HTML responses, and `next.config.ts` still permitted `https://picsum.photos` in `images.remotePatterns` despite zero usage in AYATI.
3. **Service Worker Edge-Case Gaps (`public/sw.js`):**
   - `/_next/static/*` allowlist regex did not explicitly reject `..` or `//` segments.
   - Install check rejected `response.type === 'opaque'` rather than strictly requiring `response.type === 'basic' && !response.redirected`.
   - `fetch` lacked an `only-if-cached` + non-`same-origin` guard, and `message` lacked an explicit `event.origin` check.
4. **SW Cache-Control Revalidation:** `/sw.js` had no explicit `must-revalidate` header in `next.config.ts`.

### Actual Resource & Origin Inventory
- **Fonts:** Self-hosted by `next/font/google` (`Manrope`, `Lora`, `Amiri`) under `/_next/static/media/*.woff2` -> `font-src 'self'`.
- **Scripts:** Same-origin chunks (`/_next/static/chunks/*`) plus Next.js 15 App Router RSC inline hydration `<script>` payloads (`self.__next_f.push(...)` — 16 inline scripts observed on `/` and 27 on `/quran/2/255`).
- **Styles:** Same-origin compiled CSS (`/_next/static/css/*`) plus React inline `style` attributes used by `motion/react` and progress indicators (`JourneyView`, `ReadingPlans`, `ImmersiveReader`).
- **Images:** Local icons (`/icon.svg`, `/pwa-*.png`, `/apple-touch-icon.png`) and `/social-card` (`img-src 'self' data:`).
- **Workers & Manifest:** `/sw.js` + `importScripts('/offline-assets.js')`, `/manifest.webmanifest` -> `worker-src 'self'`, `manifest-src 'self'`.
- **Gated External Origins (Disabled by Default):**
  - `https://cdn.islamic.network` in `media-src` only when `NEXT_PUBLIC_RECITATION_PREVIEW="true"`.
  - Validated `https://<project>.supabase.co` in `connect-src` only when `NEXT_PUBLIC_AYATI_CLOUD_PREVIEW="true"` and `resolveCloudConfig(...)` accepts `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

---

## 2. HTTP Security Headers Implemented (`lib/security/headers.ts` & `next.config.ts`)

Applied across `source: '/(.*)'` (plus `poweredByHeader: false` and explicit `Cache-Control: public, max-age=0, must-revalidate` on `/sw.js`):

| Header | Value (Dev / Embedded Preview) | Value (Standalone HTTPS Production*) | Purpose |
|---|---|---|---|
| `Content-Security-Policy` | Enforced (see §3; allows dev `'unsafe-eval'` only when `NODE_ENV !== 'production'`, preview `frame-ancestors`) | Enforced (zero `'unsafe-eval'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`) | Restricts script, style, font, media, worker, and network origins |
| `X-Content-Type-Options` | `nosniff` | `nosniff` | Prevents MIME-type sniffing on HTML, JSON packs, JS, and `/sw.js` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | `strict-origin-when-cross-origin` | Prevents leaking query/verse paths (`/?ayah=...`, `/quran/...`) to external links |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=(), browsing-topics=()` | Same | Disables unnecessary hardware/tracking APIs while preserving clipboard write, Web Share, and user-initiated audio |
| `X-Frame-Options` | *Omitted* | `DENY` | Prevents clickjacking in standalone production without breaking AI Studio iframe preview |
| `Strict-Transport-Security` | *Omitted* | `max-age=31536000; includeSubDomains` | Enforces HTTPS only in standalone HTTPS production; never sent on local HTTP dev |

*\*Standalone HTTPS Production is active only when `NODE_ENV === 'production'` AND `publicSiteOrigin(process.env.AYATI_PUBLIC_SITE_URL)` validates an HTTPS domain.*

---

## 3. Exact Content Security Policy

### Enforced Directives (Default Configuration: Gated Integrations Disabled)
- **Production (`NODE_ENV === 'production'`, `AYATI_PUBLIC_SITE_URL=""` — Preview/CI):**
  ```text
  default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; media-src 'none'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-src 'none'; frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com https://*.usercontent.goog
  ```
- **Standalone HTTPS Production (`NODE_ENV === 'production'`, valid HTTPS `AYATI_PUBLIC_SITE_URL`):**
  Same as above, except `frame-ancestors 'none'` and appends `; upgrade-insecure-requests`.
- **Development (`NODE_ENV !== 'production'`):**
  Adds `'unsafe-eval'` to `script-src` for Next.js development tooling, and `ws://localhost:* ws://127.0.0.1:* wss://localhost:*` to `connect-src` only when `DISABLE_HMR !== 'true'`.

### Enforced vs. Report-Only Status & Justification for Exceptions
- **Enforced Now:** All structural (`object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-src 'none'`), resource (`default-src 'self'`, `font-src 'self'`, `worker-src 'self'`, `manifest-src 'self'`, `img-src 'self' data:`), origin (`connect-src 'self'`, `media-src 'none'`), and production `'unsafe-eval'` restrictions are **enforced** via `Content-Security-Policy`.
- **Report-Only:** Not emitted to external collectors (zero third-party monitoring services exist).
- **Exceptions & Trade-Offs:**
  - `script-src 'unsafe-inline'`: Next.js 15 App Router emits inline RSC hydration `<script>` payloads (`self.__next_f.push(...)`) on static (`/`, `/pricing`) and dynamic pages. Moving to per-request nonces via `middleware.ts` would force dynamic SSR on `/` and conflict with `public/sw.js` pre-cached offline `/` HTML. Eliminating `'unsafe-inline'` via hash/SRI or SW-aware nonce architecture remains a future hardening goal.
  - `style-src 'unsafe-inline'`: Required by `motion/react` animations and dynamic percentage width/height `style` attributes.
  - `script-src 'unsafe-eval'` (dev only): Required by Next.js dev overlays/source maps; strictly absent in `NODE_ENV === 'production'`.
  - Preview `frame-ancestors`: Allows Google AI Studio embedded preview frames when `AYATI_PUBLIC_SITE_URL` is unset; locks down to `frame-ancestors 'none'` + `X-Frame-Options: DENY` when `AYATI_PUBLIC_SITE_URL` is set in production.

---

## 4. Service Worker Security Review (`public/sw.js`)
- **Asset Allowlist:** Strictly confined to `/`, `/manifest.webmanifest`, known PNG/SVG icons, SHA-256 verified `/data/reader/*.json` packs, and `/_next/static/*` (excluding public route chunks in `scripts/build-offline-manifest.mjs`); updated to explicitly reject `..` and `//` path segments.
- **No Dynamic Response Caching:** `fetch` handler never writes responses into Cache Storage (`cache.put` runs only inside `install` for allowlisted same-origin assets).
- **Auth, Reflections & Cross-Origin Isolation:** Non-GET requests and cross-origin requests (`url.origin !== self.location.origin`, including Supabase and audio CDN) exit immediately and are never cached; private reflections remain exclusively in IndexedDB.
- **Response Type Validation:** Updated `install` to require `response.ok && response.type === 'basic' && !response.redirected`, plus SHA-256 `crypto.subtle.digest` verification on all 3 reader packs.
- **Cache Cleanup & Messaging:** `activate` deletes only `'ayati-shell-v1'` and `'ayati-offline-v2-*'`; `message` handler now checks `event.origin === self.location.origin` when origin is present.

---

## 5. Disabled Integrations & Remaining Risks
- **Verified Disabled by Default:** `NEXT_PUBLIC_AYATI_CLOUD_PREVIEW="false"`, `NEXT_PUBLIC_RECITATION_PREVIEW="false"`, `AYATI_PUBLIC_INDEXING="false"`, zero payment providers, and zero generative AI calls.
- **Remaining Security Risks:**
  1. `script-src` and `style-src` retain `'unsafe-inline'` in Next.js 15 static/PWA mode until a static hash/SRI or SW-compatible nonce pipeline is adopted.
  2. `next@15.5.29 > postcss@8.4.31` build-time advisory remains deferred from Phase 12C until a dedicated Next 16 upgrade evaluation.
  3. `TafsirStudy.tsx` / `WordStudy.tsx` runtime byte-level SHA-256 verification is scheduled next in **Phase 12D.2**.
  4. Standalone HTTPS headers (`Strict-Transport-Security`, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `upgrade-insecure-requests`) cannot be observed live on AI Studio HTTP localhost and are verified via unit tests + GitHub CI / production HTTPS deployment checks.
