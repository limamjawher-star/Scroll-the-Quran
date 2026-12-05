import type { AyatiLocalSnapshot } from '../storage/types';

export type SyncMode = 'local-only' | 'supabase-authenticated';

export interface SyncStatus {
  mode: SyncMode;
  configured: boolean;
  lastSyncedAt: string | null;
}

export interface SyncAdapter {
  getStatus(): SyncStatus;
  pullSnapshot(): Promise<AyatiLocalSnapshot | null>;
  pushSnapshot(snapshot: AyatiLocalSnapshot): Promise<void>;
}

/**
 * Active Phase 1 SyncAdapter: strictly local-only.
 * Guarantees zero external credentials, zero telemetry, and full offline privacy.
 */
export class LocalOnlySyncAdapter implements SyncAdapter {
  getStatus(): SyncStatus {
    return {
      mode: 'local-only',
      configured: false,
      lastSyncedAt: null,
    };
  }

  async pullSnapshot(): Promise<AyatiLocalSnapshot | null> {
    return null;
  }

  async pushSnapshot(_snapshot: AyatiLocalSnapshot): Promise<void> {
    // Intentionally a no-op in Phase 1; persistence is handled locally by IndexedDB.
  }
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function createSyncAdapter(): SyncAdapter {
  return new LocalOnlySyncAdapter();
}
