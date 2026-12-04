import { VerifiedQuranContentAdapter } from './verified-provider';
import type { QuranContentAdapter } from './types';

let activeAdapter: QuranContentAdapter | null = null;

/**
 * Returns the active QuranContentAdapter.
 * Uses the complete, checksum-validated Tanzil and QuranEnc bundles.
 */
export function getQuranContentAdapter(): QuranContentAdapter {
  if (!activeAdapter) {
    activeAdapter = new VerifiedQuranContentAdapter();
  }
  return activeAdapter;
}

export * from './types';
export { CONTENT_SOURCE_REGISTRY } from './registry';
export { Phase1PlaceholderQuranAdapter } from './placeholder-provider';

export { VerifiedQuranContentAdapter } from './verified-provider';
