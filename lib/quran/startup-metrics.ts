export interface PackLoadTiming {
  key: 'arabic' | 'english' | 'french';
  bytes: number;
  fetchMs: number;
  hashMs: number;
  parseMs: number;
  totalMs: number;
}

export interface AyatiStartupMetrics {
  bootstrapStartedAtMs?: number;
  packs: Partial<Record<'arabic' | 'english' | 'french', PackLoadTiming>>;
  adapterInitMs?: number;
  totalPackLoadMs?: number;
  snapshotHydrationMs?: number;
  earlyPassagePaintOpportunityMs?: number;
  firstAyahVisibleMs?: number;
  controlsInteractiveMs?: number;
}

declare global {
  var __AYATI_STARTUP_METRICS__: AyatiStartupMetrics | undefined;
}

function roundMs(value: number): number {
  return Math.round(value * 100) / 100;
}

function ensureStore(): AyatiStartupMetrics {
  if (!globalThis.__AYATI_STARTUP_METRICS__) {
    globalThis.__AYATI_STARTUP_METRICS__ = { packs: {} };
  }
  return globalThis.__AYATI_STARTUP_METRICS__;
}

export function safePerfNow(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export function safePerfMark(name: string): void {
  if (typeof performance !== 'undefined' && typeof performance.mark === 'function') {
    try {
      performance.mark(name);
    } catch {
      // Ignore environments without user-timing support.
    }
  }
}

export function resetStartupMetrics(): void {
  globalThis.__AYATI_STARTUP_METRICS__ = { packs: {} };
}

export function recordBootstrapStart(): void {
  const store = ensureStore();
  store.bootstrapStartedAtMs = roundMs(safePerfNow());
  safePerfMark('ayati:bootstrap:start');
}

export function recordPackTiming(timing: PackLoadTiming): void {
  const store = ensureStore();
  store.packs[timing.key] = {
    ...timing,
    fetchMs: roundMs(timing.fetchMs),
    hashMs: roundMs(timing.hashMs),
    parseMs: roundMs(timing.parseMs),
    totalMs: roundMs(timing.totalMs),
  };
  safePerfMark(`ayati:pack:${timing.key}:verified`);
}

export function recordAdapterTiming(adapterInitMs: number, totalPackLoadMs: number): void {
  const store = ensureStore();
  store.adapterInitMs = roundMs(adapterInitMs);
  store.totalPackLoadMs = roundMs(totalPackLoadMs);
  safePerfMark('ayati:adapter:ready');
}

export function recordSnapshotHydration(snapshotHydrationMs: number): void {
  const store = ensureStore();
  store.snapshotHydrationMs = roundMs(snapshotHydrationMs);
  safePerfMark('ayati:snapshot:hydrated');
}

export function recordEarlyPassageVisible(): void {
  const store = ensureStore();
  if (store.earlyPassagePaintOpportunityMs === undefined) {
    store.earlyPassagePaintOpportunityMs = roundMs(safePerfNow());
    safePerfMark('ayati:early-passage:paint-opportunity');
  }
}

export function recordFirstAyahVisible(): void {
  const store = ensureStore();
  if (store.firstAyahVisibleMs === undefined) {
    store.firstAyahVisibleMs = roundMs(safePerfNow());
    safePerfMark('ayati:first-ayah:visible');
  }
}

export function recordControlsInteractive(): void {
  const store = ensureStore();
  if (store.controlsInteractiveMs === undefined) {
    store.controlsInteractiveMs = roundMs(safePerfNow());
    safePerfMark('ayati:controls:interactive');
  }
}

export function getStartupMetrics(): AyatiStartupMetrics {
  return ensureStore();
}
