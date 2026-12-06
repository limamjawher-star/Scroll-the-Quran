# Phase 12G.3 — Performance certification and default-reader readiness

## Certified preceding baseline
PR #27 merged to main at 99f2b64494231827fe0784926b4a35fda3680f73. GitHub Actions run 47629215767 passed 28 content tests, 94 unit tests, TypeScript, ESLint, production build and 42 browser tests. The root first-load JavaScript build estimate was 200 kB.

## Measured comparative startup
Source: https://github.com/limamjawher-star/Scroll-the-Quran/actions/runs/47629215767/job/146017608261 (AYATI_COMPARATIVE_STARTUP).
Pixel 7 Chromium emulation, 4x CPU throttle, 10 Mbps down / 2 Mbps up, 100 ms latency, HTTP cache disabled, service workers blocked. Forced reference 1:1, same local profile, alternating modes. Three runs per mode.

| Metric | Full mode median | Chapter mode median | Reduction |
|---|---:|---:|---:|
| Interactive | 2580 ms | 1354 ms | 47.5% |
| First ayah | 2491 ms | 1344 ms | 46.0% |
| Resource transfer | 1767206 bytes | 557797 bytes | 68.4% |
| Reader resources | 1258478 bytes | 21734 bytes | 98.3% |

Full interactive samples: 2695, 2580, 2448 ms. Chapter interactive samples: 1364, 1354, 1349 ms. Full first-ayah samples: 2653, 2491, 2414 ms. Chapter first-ayah samples: 1354, 1344, 1340 ms. Chapter startup fetched zero monolithic packs; full fetched three. Resource transfer counts PerformanceResourceTiming entries, not the initial HTML navigation response or all protocol overhead. Timings are application instrumentation, not independently measured field Core Web Vitals or physical-device results.

## This increment
- Extend the paired benchmark to Al-Baqara 2:255, with fresh Playwright contexts per reference and three runs per mode; assert the requested reference and successful content retrieval, not a brittle timing threshold.
- Tighten the root first-load JS build budget from 600 kB to 230 kB (15% headroom on the certified 200 kB estimate). This is not a cap on total network transfer or all lazily loaded chunks.
- Verify corrupt initial chapter rejection and explicit recovery to the full reader. Recovery removes both experimental query flags but retains canonical direct reference and other parameters.
- Extend the established offline browser test to exercise an experimental chapter deep link while disconnected and recovery to the independently verified, already cached full reader, preserving bookmarks. This does not make chapter packs available offline.
- Record the preceding actual certification and reconcile feature status and roadmap.

## Default decision
Keep the existing default full reader and the opt-in chapter mode (/?chapters=1). The measured short-surah gain is substantial, but the chapter-specific offline installation/update architecture, long-surah measurements and physical iOS/Android verification remain necessary. Full lexical/topic search, Settings and recitation still use the complete adapter; both translations are loaded for each chapter. Do not enable experimental mode automatically based on online/offline events, since remounting the provider could interrupt an in-progress local edit.

Next: Phase 12H, secure versioned offline chapter coverage and explicit user-controlled study caching only for resources with confirmed redistribution permissions. Keep offline audio excluded, existing verified offline reader working, and never claim coverage before all required resources are verified. No new dependencies, paid services or source-content changes. New tests and build require CI certification before merge.
