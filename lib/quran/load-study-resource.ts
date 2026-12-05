import defaultManifest from './study-pack-manifest.json';
import { CORPUS_SOURCE, type CorpusSegment } from './study-resources';

export type StudyResourceType = 'tafsir' | 'corpus';

export type StudyLoadErrorCode =
  | 'invalid-reference'
  | 'cancelled'
  | 'offline'
  | 'network'
  | 'http'
  | 'crypto-unavailable'
  | 'integrity';

export class StudyLoadError extends Error {
  readonly code: StudyLoadErrorCode;

  constructor(code: StudyLoadErrorCode, message: string) {
    super(message);
    this.name = 'StudyLoadError';
    this.code = code;
  }
}

export interface StudyChapterManifestEntry {
  resourceType: StudyResourceType;
  surah: number;
  path: string;
  bytes: number;
  sha256: string;
  version: string;
  sourceId: string;
  sourceSha256: string;
}

export interface StudyPackManifest {
  schemaVersion: number;
  resources: {
    tafsir: {
      resourceType: 'tafsir';
      sourceId: string;
      version: string;
      provider: string;
      publisher: string;
      coverageVerses: number;
      chapterCount: number;
      maxChapterBytes: number;
      chapters: StudyChapterManifestEntry[];
    };
    corpus: {
      resourceType: 'corpus';
      sourceId: string;
      version: string;
      provider: string;
      author: string;
      gitBlob: string;
      sourceSha256: string;
      coverageVerses: number;
      totalSegments: number;
      chapterCount: number;
      maxChapterBytes: number;
      chapters: StudyChapterManifestEntry[];
    };
  };
}

export interface TafsirVerseRecord {
  translation: string;
  footnotes: string | null;
}

export interface VerifiedTafsirChapter {
  surah: number;
  source: {
    key: 'arabic_moyassar';
    provider: 'QuranEnc.com';
    editionPage?: string;
    edition: {
      version: string;
      title?: string;
      publisher: string;
      catalogueUrl?: string;
    };
    sha256: string;
  };
  records: Record<string, TafsirVerseRecord>;
}

export interface VerifiedCorpusChapter {
  surah: number;
  source: {
    version: string;
    gitBlob: string;
    sha256: string;
    notice: string;
    [key: string]: unknown;
  };
  records: Record<string, CorpusSegment[]>;
}

export type VerifiedStudyPayload<T extends StudyResourceType> = T extends 'tafsir'
  ? VerifiedTafsirChapter
  : VerifiedCorpusChapter;

export interface VerifiedStudyResource<T extends StudyResourceType> {
  resourceType: T;
  surah: number;
  data: VerifiedStudyPayload<T>;
  packSha256: string;
  sourceSha256: string;
  bytes: number;
  version: string;
  sourceId: string;
  fromCache: boolean;
}

export interface StudyLoaderOptions {
  signal?: AbortSignal;
  manifest?: StudyPackManifest;
  fetchImpl?: typeof fetch;
  subtle?: SubtleCrypto;
  isOnline?: () => boolean;
  bypassCache?: boolean;
  useCache?: boolean;
}

export const MAX_TAFSIR_CHAPTER_BYTES = 256 * 1024;
export const MAX_CORPUS_CHAPTER_BYTES = 1280 * 1024;
export const MAX_STUDY_CACHE_ENTRIES = 12;

const SHA256_RE = /^[a-f0-9]{64}$/;
const TAFSIR_PATH_RE = /^\/data\/study\/tafsir\/arabic_moyassar\/([1-9]\d{0,2})\.json$/;
const CORPUS_PATH_RE = /^\/data\/study\/corpus\/([1-9]\d{0,2})\.json$/;

const verifiedChapterCache = new Map<string, VerifiedStudyResource<StudyResourceType>>();

export function clearStudyResourceCache(): void {
  verifiedChapterCache.clear();
}

export function getStudyResourceCacheSize(): number {
  return verifiedChapterCache.size;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function maxBytesForResource(resourceType: StudyResourceType): number {
  return resourceType === 'tafsir' ? MAX_TAFSIR_CHAPTER_BYTES : MAX_CORPUS_CHAPTER_BYTES;
}

export function isApprovedStudyPath(
  resourceType: StudyResourceType,
  surah: number,
  path: string,
): boolean {
  if (
    typeof path !== 'string' ||
    !path.startsWith('/') ||
    path.includes('..') ||
    path.includes('//') ||
    path.includes('?') ||
    path.includes('#')
  ) {
    return false;
  }
  const match =
    resourceType === 'tafsir' ? TAFSIR_PATH_RE.exec(path) : CORPUS_PATH_RE.exec(path);
  return Boolean(match && Number(match[1]) === surah);
}

export function resolveTrustedStudyEntry(
  resourceType: StudyResourceType,
  surah: number,
  manifest: StudyPackManifest = defaultManifest as StudyPackManifest,
): StudyChapterManifestEntry {
  if (resourceType !== 'tafsir' && resourceType !== 'corpus') {
    throw new StudyLoadError('invalid-reference', 'Unsupported study resource type');
  }
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
    throw new StudyLoadError('invalid-reference', 'Invalid canonical surah reference');
  }
  if (!manifest || manifest.schemaVersion !== 1 || !manifest.resources) {
    throw new StudyLoadError('integrity', 'Invalid trusted study manifest');
  }

  const group = manifest.resources[resourceType];
  if (!group || group.resourceType !== resourceType || !Array.isArray(group.chapters)) {
    throw new StudyLoadError('integrity', 'Invalid study resource manifest group');
  }

  const matches = group.chapters.filter((entry) => entry?.surah === surah);
  if (matches.length !== 1) {
    throw new StudyLoadError('integrity', 'Study chapter missing or duplicated in manifest');
  }

  const entry = matches[0];
  const limit = maxBytesForResource(resourceType);
  if (
    entry.resourceType !== resourceType ||
    entry.surah !== surah ||
    !isApprovedStudyPath(resourceType, surah, entry.path) ||
    !Number.isInteger(entry.bytes) ||
    entry.bytes <= 0 ||
    entry.bytes > limit ||
    typeof entry.sha256 !== 'string' ||
    !SHA256_RE.test(entry.sha256) ||
    typeof entry.sourceSha256 !== 'string' ||
    !SHA256_RE.test(entry.sourceSha256) ||
    typeof entry.version !== 'string' ||
    !entry.version ||
    typeof entry.sourceId !== 'string' ||
    !entry.sourceId
  ) {
    throw new StudyLoadError('integrity', 'Invalid study manifest entry');
  }

  return entry;
}

function validateTafsirChapterSchema(
  parsed: unknown,
  entry: StudyChapterManifestEntry,
): VerifiedTafsirChapter {
  if (!isPlainObject(parsed) || parsed.surah !== entry.surah) {
    throw new StudyLoadError('integrity', 'Tafsir chapter mismatch');
  }
  const source = parsed.source;
  const records = parsed.records;
  if (!isPlainObject(source) || !isPlainObject(records)) {
    throw new StudyLoadError('integrity', 'Tafsir metadata missing');
  }
  const edition = source.edition;
  if (
    source.key !== 'arabic_moyassar' ||
    source.provider !== 'QuranEnc.com' ||
    !isPlainObject(edition) ||
    edition.version !== entry.version ||
    edition.publisher !== 'King Fahd Complex for Printing the Holy Quran in Madinah' ||
    source.sha256 !== entry.sourceSha256
  ) {
    throw new StudyLoadError('integrity', 'Tafsir source provenance mismatch');
  }

  const keys = Object.keys(records);
  if (keys.length === 0) {
    throw new StudyLoadError('integrity', 'Tafsir chapter contains no records');
  }
  for (const key of keys) {
    if (!key.startsWith(`${entry.surah}:`)) {
      throw new StudyLoadError('integrity', 'Tafsir verse reference mismatch');
    }
    const row = records[key];
    if (
      !isPlainObject(row) ||
      typeof row.translation !== 'string' ||
      !row.translation.trim() ||
      (row.footnotes !== null && row.footnotes !== undefined && typeof row.footnotes !== 'string')
    ) {
      throw new StudyLoadError('integrity', 'Invalid tafsir verse record');
    }
  }

  return parsed as unknown as VerifiedTafsirChapter;
}

function validateCorpusChapterSchema(
  parsed: unknown,
  entry: StudyChapterManifestEntry,
): VerifiedCorpusChapter {
  if (!isPlainObject(parsed) || parsed.surah !== entry.surah) {
    throw new StudyLoadError('integrity', 'Corpus chapter mismatch');
  }
  const source = parsed.source;
  const records = parsed.records;
  if (!isPlainObject(source) || !isPlainObject(records)) {
    throw new StudyLoadError('integrity', 'Corpus metadata missing');
  }
  if (
    source.version !== CORPUS_SOURCE.version ||
    source.version !== entry.version ||
    source.gitBlob !== CORPUS_SOURCE.blob ||
    source.sha256 !== entry.sourceSha256 ||
    typeof source.notice !== 'string' ||
    !source.notice.includes('Copyright (C) 2011 Kais Dukes')
  ) {
    throw new StudyLoadError('integrity', 'Corpus source provenance mismatch');
  }

  const keys = Object.keys(records);
  if (keys.length === 0) {
    throw new StudyLoadError('integrity', 'Corpus chapter contains no records');
  }
  for (const key of keys) {
    if (!key.startsWith(`${entry.surah}:`)) {
      throw new StudyLoadError('integrity', 'Corpus verse reference mismatch');
    }
    const rows = records[key];
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new StudyLoadError('integrity', 'Invalid corpus verse annotation list');
    }
  }

  return parsed as unknown as VerifiedCorpusChapter;
}

function toAbortError(reason?: unknown): StudyLoadError {
  if (reason instanceof StudyLoadError) return reason;
  return new StudyLoadError('cancelled', 'Study resource request cancelled');
}

function readCachedEntry<T extends StudyResourceType>(
  cacheKey: string,
): VerifiedStudyResource<T> | null {
  const hit = verifiedChapterCache.get(cacheKey);
  if (!hit) return null;
  verifiedChapterCache.delete(cacheKey);
  verifiedChapterCache.set(cacheKey, hit);
  return {
    ...(hit as VerifiedStudyResource<T>),
    fromCache: true,
  };
}

function writeCachedEntry<T extends StudyResourceType>(
  cacheKey: string,
  value: VerifiedStudyResource<T>,
): void {
  if (verifiedChapterCache.has(cacheKey)) {
    verifiedChapterCache.delete(cacheKey);
  } else if (verifiedChapterCache.size >= MAX_STUDY_CACHE_ENTRIES) {
    const oldest = verifiedChapterCache.keys().next().value;
    if (oldest) {
      verifiedChapterCache.delete(oldest);
    }
  }
  verifiedChapterCache.set(cacheKey, { ...value, fromCache: false });
}

export async function loadVerifiedStudyResource<T extends StudyResourceType>(
  resourceType: T,
  surah: number,
  options: StudyLoaderOptions = {},
): Promise<VerifiedStudyResource<T>> {
  if (options.signal?.aborted) {
    throw toAbortError(options.signal.reason);
  }

  const subtle =
    options.subtle ??
    (typeof globalThis !== 'undefined' ? globalThis.crypto?.subtle : undefined);
  if (!subtle || typeof subtle.digest !== 'function') {
    throw new StudyLoadError(
      'crypto-unavailable',
      'Cryptographic verification unavailable in this browser context',
    );
  }

  const manifest = options.manifest ?? (defaultManifest as StudyPackManifest);
  const entry = resolveTrustedStudyEntry(resourceType, surah, manifest);
  const useDefaultCache =
    !options.bypassCache &&
    (options.useCache === true || (!options.manifest && !options.fetchImpl && !options.subtle));
  const cacheKey = `${resourceType}:${surah}:${entry.sha256}`;

  if (useDefaultCache) {
    const cached = readCachedEntry<T>(cacheKey);
    if (cached) return cached;
  }

  const fetcher =
    options.fetchImpl ??
    (typeof globalThis !== 'undefined' && typeof globalThis.fetch === 'function'
      ? globalThis.fetch.bind(globalThis)
      : null);
  if (!fetcher) {
    throw new StudyLoadError('network', 'Network fetch unavailable');
  }

  const checkOnline =
    options.isOnline ??
    (() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));

  let response: Response;
  try {
    response = await fetcher(entry.path, {
      signal: options.signal,
      credentials: 'same-origin',
      redirect: 'error',
    });
  } catch (error) {
    if (options.signal?.aborted || (error instanceof Error && error.name === 'AbortError')) {
      throw toAbortError(error);
    }
    throw new StudyLoadError(
      checkOnline() ? 'network' : 'offline',
      checkOnline() ? 'Unable to download study resource' : 'Study resource unavailable offline',
    );
  }

  if (response.redirected) {
    throw new StudyLoadError('integrity', 'Unexpected redirect for study resource');
  }
  if (response.type && response.type !== 'basic' && response.type !== 'default') {
    throw new StudyLoadError('integrity', 'Unexpected cross-origin or opaque study response');
  }
  if (response.url) {
    try {
      const resolved = new URL(response.url, 'https://ayati.invalid');
      if (resolved.pathname !== entry.path) {
        throw new StudyLoadError('integrity', 'Response path mismatch for study resource');
      }
    } catch (error) {
      if (error instanceof StudyLoadError) throw error;
      throw new StudyLoadError('integrity', 'Invalid response URL for study resource');
    }
  }
  if (!response.ok) {
    throw new StudyLoadError('http', `Study resource HTTP error (${response.status})`);
  }

  const limit = maxBytesForResource(resourceType);
  const contentLengthHeader = response.headers?.get?.('content-length');
  if (contentLengthHeader !== null && contentLengthHeader !== undefined && contentLengthHeader.trim() !== '') {
    const declaredLength = Number(contentLengthHeader);
    if (!Number.isInteger(declaredLength) || declaredLength > limit || declaredLength !== entry.bytes) {
      throw new StudyLoadError('integrity', 'Study resource size mismatch');
    }
  }

  let buffer: ArrayBuffer;
  try {
    buffer = await response.arrayBuffer();
  } catch (error) {
    if (options.signal?.aborted || (error instanceof Error && error.name === 'AbortError')) {
      throw toAbortError(error);
    }
    throw new StudyLoadError('network', 'Interrupted while reading study resource');
  }

  if (options.signal?.aborted) {
    throw toAbortError(options.signal.reason);
  }

  if (buffer.byteLength > limit || buffer.byteLength !== entry.bytes) {
    throw new StudyLoadError('integrity', 'Study resource byte length mismatch');
  }

  const digest = await subtle.digest('SHA-256', buffer);
  const actualSha256 = Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
  if (actualSha256 !== entry.sha256) {
    throw new StudyLoadError('integrity', 'Study resource SHA-256 checksum mismatch');
  }

  let decoded: string;
  try {
    decoded = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    throw new StudyLoadError('integrity', 'Study resource is not valid UTF-8');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decoded);
  } catch {
    throw new StudyLoadError('integrity', 'Study resource JSON could not be parsed');
  }

  const validated = (
    resourceType === 'tafsir'
      ? validateTafsirChapterSchema(parsed, entry)
      : validateCorpusChapterSchema(parsed, entry)
  ) as VerifiedStudyPayload<T>;

  const verified: VerifiedStudyResource<T> = {
    resourceType,
    surah,
    data: validated,
    packSha256: actualSha256,
    sourceSha256: entry.sourceSha256,
    bytes: buffer.byteLength,
    version: entry.version,
    sourceId: entry.sourceId,
    fromCache: false,
  };

  if (useDefaultCache) {
    writeCachedEntry(cacheKey, verified);
  }

  return verified;
}
