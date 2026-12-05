# AYATI — Competitive Analysis: Scroll the Bible (`scrollthebibleapp.com`)

## 1. Inspection Scope & Methodology

This analysis evaluates **Scroll the Bible** (`https://scrollthebibleapp.com/`, published by JCBSN LLC) as the primary product, UX/UI, and interaction reference for **AYATI (آياتي)**.

### What Was Directly Verified
- Live inspection of `https://scrollthebibleapp.com/` via headless Chromium on desktop (`1440×900`) and mobile (`390×844`) viewports, including full DOM accessibility tree review and rendered visual capture.
- Direct observation of the interactive hero phone preview demonstrating scrolling through John 3 and opening Deep Study on John 3:16.
- Publicly indexed Help Center documentation (`help.scrollthebibleapp.com`), App Store product listing (`id6756558351`), and public privacy/legal links.

### Inspection Limitations (Explicit Disclosure)
- The native iOS binary (`id6756558351`) and authenticated web-app account sessions behind email 6-digit login could not be directly executed inside this container environment.
- Findings regarding internal authenticated flows (such as 6-digit email sync screens, in-app subscription paywall prompts, and community Prayer Wall moderation) are synthesized from publicly indexed official Help Center pages and App Store descriptions rather than direct interactive inspection, and are labeled accordingly below.
- No proprietary source code, copyrighted assets, branding, or protected designs were copied.

---

## 2. Verified Product & UX Findings

### Core Value Proposition
- **Core Hook**: *"Turn the same restless scroll you already do into two quiet minutes a day in the Word. Tap any verse to understand it."*
- **Habit Framing**: Positions itself as *"Same scroll. Better feed."*—redirecting existing vertical-feed thumb muscle memory away from social media doomscrolling rather than asking users to invent an unfamiliar study routine.
- **Reported Public Traction (verified on landing page)**: 1,100,000+ downloads and 20,000+ App Store reviews averaging 4.9 stars.

### Immersive Vertical Reading Mechanics (Directly Observed)
1. **One-Verse-at-a-Time Vertical Feed**: Full-viewport vertical feed with generous calm negative space, eliminating dense "wall-of-text" chapter intimidation.
2. **Minimal Floating Top Utility Bar**: Compact single-row utility controls—translation selector (`NIV`), shuffle/favorites, bookmark button, and chapter dropdown (`John 3 ⌄`).
3. **Left-Edge Vertical Verse Scrubber Rail**: A quiet vertical tick/dot progress rail along the leading edge showing verse position (`1` to `N`) with the active verse highlighted, allowing effortless spatial orientation and quick navigation.
4. **Right-Edge Minimalist Action Stack**: Calm monochrome line icons stacked near the lower-right thumb zone (bookmark/like, reflect/comment, share, expand study).
5. **Tap-to-Study Focal Prompt**: Direct, low-friction prompt centered near the verse (*"Study Verse"*) that opens deep contextual tools without leaving the reading context.

### Navigation & Responsive Architecture
- **Mobile**: Compact 4-tab bottom bar anchored in the natural thumb zone (`Community`, `Discover`, `Home`, `The Bible` observed in hero preview; web docs also document `Saved` and `Settings`).
- **Tablet & Desktop** *(from official Help Center docs)*: Bottom navigation transitions cleanly into a left-edge sidebar rail (narrow icon rail on tablets, labeled sidebar on desktop).

### Deep Study Experience
From landing page copy and public App Store / Help Center descriptions:
- **Explain It Easier**: Plain-language modern explanation alongside the verse.
- **Original Language**: Word-by-word Hebrew/Aramaic/Greek breakdowns.
- **Historical Context & Deep Study**: Cultural background, context, and cross-references.
- **AI Transparency**: Public listings disclose that Scroll the Bible uses AI (OpenAI) for generated explanations while advising users to weigh them against scripture.

### Onboarding & Frictionless Entry
- Zero registration barrier to begin scrolling scripture.
- Optional lightweight email sync (6-digit verification code) to synchronize bookmarks, notes, themes, and plans across iOS and web browsers.
- Addresses user skepticism transparently with direct, plain-language FAQs (*"Is it really free?"*, *"I don't have time"*, *"Is it the real Bible?"*).

### Monetization Model
- **Free Tier**: Complete vertical scripture scrolling, translation switching, basic reading plans, and streaks are free.
- **Paid Membership**: Optional recurring subscription (publicly reported around $4.99–$9.99/month with trial offers depending on tier/platform) unlocking unlimited deep study tools.

### Visual Identity & Aesthetics
- Extreme typographic restraint: clean white/paper light mode and deep dark mode, refined serif scripture paired with modern sans-serif UI controls, generous whitespace, and near-zero decorative clutter.

---

## 3. Strategic Adaptation for AYATI (آياتي)

| Product Dimension | Scroll the Bible Pattern | AYATI Adaptation (Quran-Native & Original) |
|---|---|---|
| **Core Loop** | Vertical one-verse-at-a-time snap feed replacing doomscrolling | Vertical one-ayah-at-a-time snap feed (`ImmersiveReader`) honoring unhurried Quranic contemplation (*tadabbur*) |
| **Spatial Orientation** | Left-edge vertical verse scrubber rail | RTL-aware start-edge vertical Ayah Scrubber Rail with keyboard ArrowUp/ArrowDown and click-to-jump |
| **Deep Study** | Tap verse -> plain explanation, Greek/Hebrew, cross-references (AI-assisted) | Tap ayah -> **Deep Study** (mobile bottom sheet / desktop docked split-pane) with **Verified Tafsir**, **Arabic Word-by-Word Morphology**, **Revelation Context**, and **Private Local Reflection** — strictly forbidding AI-generated Quran text or fabricated tafsir |
| **Navigation** | 4-tab mobile bottom bar -> tablet icon rail -> desktop sidebar | Primary 4 destinations: **Read**, **Discover**, **Journey**, **Saved** + accessible **Settings**; full logical CSS RTL mirroring |
| **Social vs. Contemplation** | Includes public comments & Prayer Wall | Deliberately omits public social feeds to keep AYATI serene, reverent, distraction-free, and privacy-first |
| **Typography & Palette** | Monochrome crisp paper + editorial serif | Original contemporary Islamic palette: Deep Forest (`#102C26`), Emerald (`#286652`), Muted Gold (`#D6B981`), Warm Ivory (`#F7F4EB`), Midnight (`#161A18`); `Amiri` Arabic script (always `dir="rtl"`) + `Lora` serif + `Manrope` sans |
| **Multilingual & RTL** | Primarily English/Spanish LTR | English (default), Arabic (`العربية` full RTL), and French (`Français`) from Phase 1, with isolated `dir="rtl" lang="ar"` Quranic script blocks |
| **Privacy & Analytics** | Uses Firebase Analytics and Meta Pixel on marketing site | Zero ad trackers, zero Meta Pixel, zero invasive telemetry; private reflections stay local-only in IndexedDB |
| **Monetization** | Free scripture + ~$4.99–$9.99/mo deep study | **AYATI Free** (complete Quran, translations, essential tafsir, recitations, bookmarks, progress, basic plans) + **AYATI Plus** roadmap ($3.99/mo or $24.99/yr, inactive in Phase 1) |

---

## 4. Key Takeaways Guiding Phase 1
1. **Reader First, Always**: Open directly into the calm vertical ayah reader without login walls or popups.
2. **Never Wall-of-Text**: One ayah per viewport snap frame with generous breathing room prevents cognitive overload and makes two-minute sessions feel restorative.
3. **Desktop Must Be Intentional**: Pair the desktop sidebar with a dockable Deep Study split-pane inspector rather than stretching a phone layout.
4. **Scholarly Authenticity Over Speed**: Unlike AI-generated study summaries, AYATI enforces a strict verified content adapter and versioned source registry—using explicitly labeled development placeholders until Tanzil, QuranEnc, and licensed tafsir datasets are checksum-verified in Phase 2.
