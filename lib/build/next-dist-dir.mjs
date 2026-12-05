export const DEFAULT_NEXT_DIST_DIR = '.next';
export const ISOLATED_NEXT_DIST_DIR = '.next-verify';

const VALID_DIST_DIR_PATTERN = /^\.next(?:-[a-z0-9-]+)?$/;

/**
 * Resolves and strictly validates the Next.js build output directory.
 * Defaults to `.next` so standard `next dev` and GitHub CI workflows remain unchanged.
 */
export function resolveNextDistDir(rawValue = process.env.AYATI_NEXT_DIST_DIR) {
  if (rawValue === undefined || rawValue === null) {
    return DEFAULT_NEXT_DIST_DIR;
  }
  const trimmed = String(rawValue).trim();
  if (!trimmed) {
    return DEFAULT_NEXT_DIST_DIR;
  }
  if (!VALID_DIST_DIR_PATTERN.test(trimmed)) {
    throw new Error(
      `Invalid AYATI_NEXT_DIST_DIR "${rawValue}". Expected ".next" or ".next-<lowercase-alphanumeric-slug>".`
    );
  }
  return trimmed;
}
