import { Phase1PlaceholderQuranAdapter } from './placeholder-provider';
import type { QuranContentAdapter } from './types';

let activeAdapter: QuranContentAdapter | null = null;

/**
 * Returns the active QuranContentAdapter.
 * Phase 1 always instantiates the explicitly labeled Development Placeholder adapter.
 * Phase 2 will register a checksum-verified Tanzil + QuranEnc adapter behind this exact interface.
 */
export function getQuranContentAdapter(): QuranContentAdapter {
  if (!activeAdapter) {
    activeAdapter = new Phase1PlaceholderQuranAdapter();
  }
  return activeAdapter;
}

export * from './types';
export { CONTENT_SOURCE_REGISTRY } from './registry';
export { Phase1PlaceholderQuranAdapter } from './placeholder-provider';
