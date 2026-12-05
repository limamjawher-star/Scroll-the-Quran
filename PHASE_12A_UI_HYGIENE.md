# AYATI (آياتي) — Phase 12A: UI Corrections, Accessibility & Code Hygiene

**Milestone Status:** Complete  
**Target Repository:** `https://github.com/limamjawher-star/Scroll-the-Quran`  
**Scope:** Targeted UI defect fixes, native `<select>` light/dark styling, Next.js internal navigation hygiene, build lint enforcement, and bounded accessibility verification across light/Midnight dark themes and EN/AR/FR locales.

---

## 1. Issues Identified

1. **`SurahPickerSheet.tsx` Dark-Mode Badge Contrast:** Surah number badges used a light `bg-[#EFECE1]` background without a `dark:bg-*` override alongside `dark:text-[#D6B981]`, producing low-contrast gold-on-ivory badges in Midnight dark mode.
2. **Transparent `<select>` Controls in Dark Mode:** Native `<select>` controls in `SurahPickerSheet.tsx`, `SourceStudyAssistant.tsx`, `DiscoverView.tsx`, and `SavedView.tsx` used `bg-transparent` without theme-aware `<option>` or `color-scheme` rules, risking unreadable dropdown menus in dark mode. One bookmark collection `<select>` in `SavedView.tsx` was also `36px` tall (`min-h-[36px]`), below the `44px` mobile touch target baseline.
3. **`SettingsView.tsx` ESLint Navigation Warnings:** Internal links to `/about`, `/quran`, and `/pricing` used standard `<a>` tags instead of Next.js `<Link>`, triggering `@next/next/no-html-link-for-pages` lint warnings.
4. **Silent Build Lint Suppression (`next.config.ts`):** `eslint.ignoreDuringBuilds: true` suppressed ESLint errors during `next build`.
5. **Affected-Component Accessibility Gaps:** Several buttons and icon actions in `DiscoverView.tsx`, `SourceStudyAssistant.tsx`, and `SavedView.tsx` lacked `focus-visible` rings, used `36px`/`40px` hit areas (`h-9 w-9` / `h-10 w-10`) on delete/clear/bookmark icon buttons, or relied on raw `opacity-80` and unthemed `bg-transparent` inputs.

---

## 2. Corrections Applied

- **`app/globals.css`:** Added `color-scheme: light` on `html` and `color-scheme: dark` on `html.dark`, plus a reusable `.ayati-select` CSS utility (covering light/Midnight backgrounds, borders, text, `:hover`, `:focus-visible`, `:disabled`, `<option>`, and `option:disabled`, with `text-align: start` for RTL/LTR parity).
- **`components/reader/SurahPickerSheet.tsx`:** Updated surah number badges to use crisp theme-aware surfaces (`border-[#DDD6C3] bg-[#EFECE1] text-[#286652]` in light mode; `dark:border-[#34403A] dark:bg-[#232B27] dark:text-[#D6B981]` in Midnight dark mode) and high-contrast selected states (`#286652`/`#F7F4EB` light; `#D6B981`/`#102C26` dark). Applied `.ayati-select` and `aria-label` to the Juz selector, and added focus rings and `44px` min height to the ayah jump button.
- **`components/discover/SourceStudyAssistant.tsx`:** Applied `.ayati-select` to the source language selector, replaced `bg-transparent` input styling with themed ivory/Midnight surfaces and focus rings, and unified active `aria-pressed` mode buttons and expand/collapse focus states.
- **`components/discover/DiscoverView.tsx`:** Applied `.ayati-select` to the search language selector, enlarged clear-search and bookmark icon buttons to `44×44px` (`h-11 w-11`), improved contrast on secondary text and topic controls, and added `focus-visible` rings and disabled styling on pagination buttons.
- **`components/saved/SavedView.tsx`:** Applied `.ayati-select` and `min-h-11` (`44px`) to the custom collection selector, bookmark collection selector, and reflections sort order selector; enlarged bookmark/reflection delete buttons to `44×44px`; themed collection inputs, membership toggles, and delete confirmation controls with dark-mode contrast and `focus-visible` rings.
- **`components/settings/SettingsView.tsx`:** Imported `Link` from `next/link` and converted `/about`, `/quran`, and `/pricing` anchors to Next.js `<Link>` components with `min-h-11` (`44px`) touch targets and `focus-visible` rings.
- **`next.config.ts`:** Removed `eslint: { ignoreDuringBuilds: true }` so builds do not silently bypass ESLint checks.

---

## 3. Verification Results

- **TypeScript (`npm run typecheck`):** Passed (`tsc --noEmit`, `0` errors).
- **ESLint (`npm run lint`):** Passed (`eslint .`, `0` errors, `0` warnings — both previous `SettingsView.tsx` warnings resolved).
- **Bounded Headless Browser Verification (`playwright-cli` on `http://127.0.0.1:3000/?autostart=1`):**
  - **Viewports tested:** `390×844` (mobile) and `1440×900` (desktop).
  - **Themes tested:** Light (`#F7F4EB`) and Midnight Dark (`#161A18`, `color-scheme: dark`).
  - **Locales tested:** English (`dir="ltr"`), Arabic (`dir="rtl"`, `lang="ar"`), and French (`dir="ltr"`, `lang="fr"`).
  - **Verified measurements:**
    - Surah badges (Light): selected `rgb(40, 102, 82)` bg / `rgb(247, 244, 235)` text; unselected `rgb(239, 236, 225)` bg / `rgb(40, 102, 82)` text.
    - Surah badges (Dark): selected `rgb(214, 185, 129)` bg / `rgb(16, 44, 38)` text; unselected `rgb(35, 43, 39)` bg / `rgb(214, 185, 129)` text.
    - Native `.ayati-select` controls across `SurahPickerSheet`, `DiscoverView`, `SourceStudyAssistant`, and `SavedView`: `44px` height, `rgb(251, 249, 244)` / `rgb(16, 44, 38)` in light mode, `rgb(27, 33, 30)` / `rgb(242, 239, 230)` (including `<option>`) in dark mode, and `direction: rtl; text-align: start` in Arabic.
    - `SettingsView` `<Link>` elements (`/about`, `/quran`, `/pricing`): `44px` height, localized EN/AR/FR labels verified.
    - Keyboard `Escape` dismissal on `SurahPickerSheet` verified; `0` horizontal overflow (`scrollWidth <= innerWidth`) across all tested views; `0` console errors and `0` console warnings.

---

## 4. Synchronization Status

- Direct `git` CLI operations are unavailable in this AI Studio container (no `.git` directory exposed). All Phase 12A edits are saved cleanly in the workspace for Google AI Studio GitHub synchronization to `https://github.com/limamjawher-star/Scroll-the-Quran`.
