# Phase 8A — Incremental reader startup optimization

The verified adapter previously instantiated 6236 rich verse records at construction. It now validates all original references first and materializes records only on demand, preserving stable record and chapter identities. Opening Al-Fatihah requires seven rich verse records; direct canonical lookup adds only the requested record. Full corpus search still materializes all verses, as required by its current synchronous API. Juz lookup instantiates only matching records.

Deep Study and recitation UI code load lazily. The production offline manifest continues to include all compiled chunks. No Quran source, translation, attribution, local data or security setting changes. No new dependencies.

This is an allocation and code-splitting increment, not full dataset chunking. Arabic, English and French source JSON still belong to the initial module graph; a material reduction in total transferred text bytes requires redesigning the synchronous content API, explicit offline pack readiness, and additional regression testing. Do not claim the 6236-to-7 record comparison is a measured network, memory or LCP improvement. Existing baseline: Next.js reported first-load JS around 1.43 MB. Compare actual build metrics from CI. Full long-surah virtualization, real-device performance and content-on-demand remain follow-up milestones.

Phase 8A is based on the corrected Phase 7B commit; merge the restore PR first and verify the combined application before merging this branch.
