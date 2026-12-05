import type { DeletionTombstones } from './types';

export type TombstoneBucket = keyof DeletionTombstones;

const AYAH_REF_PATTERN = /^[1-9]\d{0,2}:[1-9]\d{0,2}$/;
const COLLECTION_ID_PATTERN = /^custom-[a-zA-Z0-9-]{1,80}$/;

export function emptyDeletions(): DeletionTombstones {
  return {
    bookmarks: {},
    reflections: {},
    reviews: {},
    collections: {},
  };
}

export function isValidTimestampStamp(value: unknown): value is string {
  if (typeof value !== 'string' || !value.length || value.length > 40) return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === value;
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) {
    return false;
  }
  return Number.isFinite(Date.parse(value));
}

function sanitizeBucket(
  raw: unknown,
  keyPattern: RegExp,
  maxEntries: number
): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  let count = 0;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= maxEntries) break;
    if (keyPattern.test(key) && isValidTimestampStamp(value)) {
      out[key] = value;
      count += 1;
    }
  }
  return out;
}

export function sanitizeDeletions(raw: unknown): DeletionTombstones {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return emptyDeletions();
  }
  const candidate = raw as Partial<DeletionTombstones>;
  return {
    bookmarks: sanitizeBucket(candidate.bookmarks, AYAH_REF_PATTERN, 6236),
    reflections: sanitizeBucket(candidate.reflections, AYAH_REF_PATTERN, 6236),
    reviews: sanitizeBucket(candidate.reviews, AYAH_REF_PATTERN, 6236),
    collections: sanitizeBucket(candidate.collections, COLLECTION_ID_PATTERN, 1000),
  };
}

export function hasAnyDeletions(deletions: DeletionTombstones | undefined): boolean {
  if (!deletions) return false;
  return (
    Object.keys(deletions.bookmarks).length > 0 ||
    Object.keys(deletions.reflections).length > 0 ||
    Object.keys(deletions.reviews).length > 0 ||
    Object.keys(deletions.collections).length > 0
  );
}

export function pruneEmptyDeletions(
  deletions: DeletionTombstones | undefined
): DeletionTombstones | undefined {
  if (!deletions) return undefined;
  const clean = sanitizeDeletions(deletions);
  return hasAnyDeletions(clean) ? clean : undefined;
}

export function recordDeletionTombstone(
  deletions: DeletionTombstones | undefined,
  bucket: TombstoneBucket,
  key: string,
  deletedAt: string
): DeletionTombstones {
  const base = sanitizeDeletions(deletions);
  base[bucket][key] = deletedAt;
  return base;
}

export function clearDeletionTombstone(
  deletions: DeletionTombstones | undefined,
  bucket: TombstoneBucket,
  key: string
): DeletionTombstones | undefined {
  if (!deletions) return undefined;
  const base = sanitizeDeletions(deletions);
  if (!(key in base[bucket])) {
    return hasAnyDeletions(base) ? base : undefined;
  }
  delete base[bucket][key];
  return hasAnyDeletions(base) ? base : undefined;
}

export function pickLaterStamp(a: string, b: string): string {
  return Date.parse(a) >= Date.parse(b) ? a : b;
}
