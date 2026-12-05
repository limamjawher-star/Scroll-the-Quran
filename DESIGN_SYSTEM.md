# AYATI — Design System

## 1. Visual Philosophy
AYATI balances the frictionless, calm negative space of **Scroll the Bible** with the editorial craft of **Apple Books**, **Apple Journal**, and contemporary Islamic geometric restraint.
- Zero administrative dashboard clutter, zero static metadata pill capsules, zero thick left accent borders, zero decorative pulsing dots, and zero visual noise.
- Generous whitespace (`60-30-10` surface ratio) keeps attention anchored on the Ayah.

## 2. Color System

| Token | Hex | Light Mode Role | Dark Mode Role |
|---|---|---|---|
| **Deep Forest** | `#102C26` | Primary text, primary action fill, brand mark surface | Primary accent text on gold CTA |
| **Emerald** | `#286652` | Active icons, focus rings, progress fill, hover primary | Secondary structural accent |
| **Muted Gold** | `#D6B981` | Geometric brand star accent | Primary dark-mode CTA fill & active indicator |
| **Warm Ivory** | `#F7F4EB` | Dominant light canvas (60%) | Primary light text on dark CTA |
| **Ivory Surface** | `#EFECE1` / `#FBF9F4` | Subtle card & segmented track surfaces | — |
| **Midnight** | `#161A18` | — | Dominant dark canvas (60%) |
| **Midnight Surface** | `#1B211E` / `#1E2421` | — | Elevated dark cards, sidebar, and sheets |

- Dual-theme switching uses Tailwind v4 `@custom-variant dark (&:where(.dark, .dark *));` synced cleanly with `<html class="dark">`—never brittle `!important` overrides.

## 3. Typography
- **Interface Sans**: `Manrope` (`--font-manrope`) — crisp, calm geometric sans for navigation, controls, and metadata.
- **Editorial Serif**: `Lora` (`--font-lora`) — warm serif for translations, tafsir excerpts, and study prose.
- **Arabic / Quranic Script**: `Amiri` (`--font-amiri`, SIL Open Font License) — traditional Naskh calligraphic elegance loaded via `next/font/google`.
- **Mandatory Arabic RTL Isolation**: Every Arabic Quranic text element carries `dir="rtl" lang="ar"` and `.quran-script` (`unicode-bidi: isolate`) with generous line-height (`2.05`–`2.25`) so verses render authentically regardless of whether the UI is English, French, or Arabic, and never clip or truncate.
- **Tabular Numerals**: All Surah/Ayah references, counters, streaks, and progress figures use `tabular-nums`.

## 4. Responsive Layout Rules
- **Mobile (`360px`–`767px`)**: Compact 56px top bar + 60px bottom tab bar (under 15% aggregate sticky height on 800px+), full-height snap ayah frames, `44×44px` minimum hitboxes, rounded-t-3xl bottom sheets, and 2-column responsive segmented grids (`responsiveGrid`) for longer 4-option word labels (`Arabic Script Size`) plus `2×2` non-pill topic selector cards.
- **Tablet (`768px`–`1023px`)**: Start-edge 76px icon rail + wide vertical reader canvas + edge scrubber/action rails.
- **Desktop (`1024px`–`1920px+`)**: 236px start-edge editorial sidebar + centered vertical reader + optional 420px docked Deep Study split-pane inspector (`>=1280px`).
- **Logical RTL Spacing**: Uses CSS logical utilities (`start-*`, `end-*`, `ps-*`, `pe-*`, `border-s`, `border-e`) so switching to `العربية` mirrors layout structure cleanly without broken margins.
- **Form & Control Tokens**: Shared `.ayati-input` and `.ayati-select` utility classes in `app/globals.css` enforce `color-scheme` parity, hairline borders, and Midnight dark-mode contrast across views.

## 5. Motion & Accessibility
- Routine transitions settle within `150–220ms` using `cubic-bezier(0.16, 1, 0.3, 1)` on compositor-only properties (`transform`, `opacity`).
- Honors `prefers-reduced-motion`.
- Visible `focus-visible` rings in Emerald (light) / Muted Gold (dark).
- Zero `window.alert` or `window.confirm` dialogs; destructive local resets and reflection deletions use inline confirmation controls.
