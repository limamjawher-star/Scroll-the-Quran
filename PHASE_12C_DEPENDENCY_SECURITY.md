# AYATI (آياتي) — Phase 12C: Dependency Security Remediation & Build Stability

**Milestone Status:** Complete  
**Target Repository:** `https://github.com/limamjawher-star/Scroll-the-Quran`  
**Runtime Tooling Verified:** Node.js `v22.23.5`, npm `10.9.9`, Bun `1.4.5`, ESLint `v9.39.1`

---

## 1. Lockfile & CI Parity Audit

- **AI Studio Workspace Baseline:** Uses `bun.lock` (`1.4.5`); `package-lock.json` was missing (`npm audit` returned `ENOLOCK`).
- **GitHub Actions Workflows (`.github/workflows/verify-phase11a.yml`, etc.):** Use `npm ci --no-audit --no-fund`, which requires `package-lock.json`.
- **Parity Resolution:** Retained and updated `bun.lock` via `bun install`, and generated a synchronized `package-lock.json` via `npm install --package-lock-only --ignore-scripts --no-audit --no-fund` so AI Studio and GitHub CI resolve identical dependency trees.

---

## 2. Vulnerability Summary (Before vs. After)

| Severity | Before (`bun audit`) | After (`bun audit`) | After (`npm audit` summary) | Exposure |
|---|---:|---:|---:|---|
| Critical | 0 | 0 | 0 | — |
| High | 21 | 2 | 1 | Build-time only (`next > postcss@8.4.31`) |
| Moderate | 4 | 2 | 1 | Build-time only (`next > postcss@8.4.31`) |
| Low | 0 | 0 | 0 | — |
| **Total** | **25** | **4** | **2** | **0 production runtime findings** |

*(Note: `bun audit` counts each individual GitHub Advisory ID separately [4 GHSAs on `postcss@8.4.31`], whereas `npm audit` groups them into 2 report entries [`postcss` + `next`].)*

---

## 3. Distinct Advisory & Remediation Table

| Advisory ID | Package (Before → After) | Severity | Dependency Chain & Scope | Status & Action Taken |
|---|---|---|---|---|
| `GHSA-25mm-r35j-6hgm`, `GHSA-wpwg-r92p-fjjh`, `GHSA-rgjp-p5j7-w36x`, `GHSA-qv2w-fc3h-pm27`, `GHSA-p96f-8xj2-g85p`, `GHSA-mpg7-vg3p-wc3m`, `GHSA-mhqm-9wj8-w7r4`, `GHSA-jmj2-9c5q-vw73`, `GHSA-hqgx-p3r3-2cfg`, `GHSA-gvrf-jx37-rjv5`, `GHSA-6wwr-g865-f46r`, `GHSA-4pf9-5fpx-xmr6`, `GHSA-3wwj-8j6r-q339`, `GHSA-98v3-7xjr-fg83`, `GHSA-ffhw-4r4q-5cwv`, `GHSA-7c32-79xj-j3jp`, `GHSA-72fp-85cc-g945`, `GHSA-xm6h-2993-3ch9`, `GHSA-9hmx-4f52-v64x`, `GHSA-9239-v992-p74f` *(20 advisories)* | `tar@7.5.24` → **removed** | 19 High, 1 Moderate | Dev/build transitive: `@tailwindcss/postcss > @tailwindcss/oxide > tar` | **Resolved.** Upgraded `tailwindcss` & `@tailwindcss/postcss` (`4.1.11` → `4.3.5`); `@tailwindcss/oxide@4.3.5` drops `tar` completely. |
| `GHSA-rj75-hqrm-r3gf` | `postcss-selector-parser@6.0.10` → **removed** | 1 Moderate | Dev/build transitive: `@tailwindcss/typography@0.5.20 > postcss-selector-parser@6.0.10` | **Resolved.** Removed unused `@tailwindcss/typography` (`^0.5.19`) after verifying zero imports or `prose` usage in codebase. |
| `GHSA-6g55-p6wh-862q` (`<=8.5.11`), `GHSA-r28c-9q8g-f849` (`<=8.5.17`), `GHSA-fxqj-rqcc-2cmp` (`<=8.5.22`), `GHSA-qx2v-qp2m-jg93` (`<8.5.10`) | `postcss@8.5.34` (top-level, patched) + `postcss@8.4.31` (nested inside `next@15.5.29`) | 2 High, 2 Moderate | Build-time transitive: `next@15.5.29 > postcss@8.4.31` (exact pin in Next 15) | **Deferred (Mitigated).** Upgrading `postcss` inside `next` requires a breaking major upgrade (`next@16.5.0`). Not forced to preserve Next 15 stability. |

---

## 4. Remaining Vulnerabilities & Policy

- **Affected Package:** `postcss@8.4.31` nested at `node_modules/next/node_modules/postcss` (pinned exactly by `next@15.5.29`). Top-level `postcss` is already `8.5.34` (patched).
- **Actual Exposure:** Build-time CSS tooling only. AYATI compiles only its own static trusted `app/globals.css`; untrusted third-party or user CSS is never parsed by PostCSS at build time or runtime.
- **Why Not Remediated Here:** Upstream fix requires breaking major upgrade to `next@16.5.0` (which changes Next.js App Router/React tooling compatibility and requires dedicated major-upgrade validation). `npm audit fix --force` was intentionally avoided.
- **Release Blocker Assessment:** Does **not** block non-commercial beta (Phase 12I) or commercial web launch provided untrusted CSS is never fed into Next's CSS compiler; schedule Next 16 compatibility evaluation as a standalone future upgrade task.

---

## 5. Legacy Cleanup & Verification Results

- **Removed Obsolete Config:** Deleted `.eslintrc.json` (superseded by ESLint `v9.39.1` flat config `eslint.config.mjs`).
- **`npm run typecheck`:** Passed (`0` errors).
- **`npm run lint`:** Passed (`0` errors, `0` warnings).
- **`npm test`:** `73 / 73` passed (`22 / 22` content tests via `npm run test:content` + `51 / 51` unit tests via `npm run test:unit`).
- **Production Build (`npm run build` via `compile_applet`):** Succeeded.
- **Browser Smoke Test (`playwright-cli` on restarted dev server `http://127.0.0.1:3000`):** Verified Quran reader startup (`/?autostart=1`), Discover, Saved, Settings, and public verse page `/quran/2/255` (`title: "Al-Baqara 2:255 — Quran | AYATI"`, `h1: "Al-Baqara — 2:255"`, `overflowX: false`, `0` console errors/warnings).
