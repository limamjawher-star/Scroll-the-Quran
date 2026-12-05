import { emptyLibrary, sanitizeLibrary } from '../domain/library';
import { pruneEmptyDeletions, sanitizeDeletions } from './tombstones';
import type {
  AyatiLocalSnapshot,
  PersistenceWriteResult,
  ReadingPlanEnrollment,
  ReadingProgress,
  ReflectionEntry,
  SavedAyah,
  UserPreferences,
} from './types';

const DB_NAME = 'ayati_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'ayati_state';
const SNAPSHOT_KEY = 'snapshot_v1';
const SNAPSHOT_META_KEY = 'snapshot_meta_v1';
const LOCAL_STORAGE_FALLBACK_KEY = 'ayati_local_snapshot_v1';
const LOCAL_STORAGE_META_KEY = 'ayati_local_meta_v1';

const AYAH_REF_PATTERN = /^[1-9]\d{0,2}:[1-9]\d{0,2}$/;

export interface SnapshotMeta {
  seq: number;
}

export interface LocalStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface SnapshotStoreDriver {
  read(): Promise<{ snapshot?: unknown; meta?: SnapshotMeta | null }>;
  write(snapshot: AyatiLocalSnapshot, meta: SnapshotMeta): Promise<void>;
}

export interface LocalPersistenceDeps {
  indexedDb?: SnapshotStoreDriver | null;
  localStorage?: LocalStorageLike | null;
  now?: () => string;
}

export interface PersistenceLoadResult {
  snapshot: AyatiLocalSnapshot;
  source: 'indexeddb' | 'localstorage' | 'default';
  readFailed: boolean;
  corrupted: boolean;
}

export function createDefaultSnapshot(nowIso = new Date().toISOString()): AyatiLocalSnapshot {
  const preferences: UserPreferences = {
    locale: 'en',
    theme: 'light',
    arabicFontScale: 'lg',
    showTranslation: true,
    translationLanguage: 'en',
    focusMode: false,
    dailyAyahGoal: 5,
    onboardingCompleted: false,
    onboardingPromptDismissed: false,
    updatedAt: nowIso,
  };

  const progress: ReadingProgress = {
    lastSurahNumber: 1,
    lastAyahNumber: 1,
    lastAyahId: '1:1',
    dailyHistory: {},
    visitedAyahIds: [],
    updatedAt: nowIso,
  };

  return {
    schemaVersion: 2,
    preferences,
    progress,
    bookmarks: [],
    reflections: [],
    planEnrollments: [],
    library: emptyLibrary(),
  };
}

function isRecordObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isUsableSnapshotCandidate(value: unknown): value is Record<string, unknown> {
  if (!isRecordObject(value)) return false;
  return (
    'schemaVersion' in value ||
    'preferences' in value ||
    'progress' in value ||
    'bookmarks' in value ||
    'reflections' in value
  );
}

function parseMeta(raw: unknown): number | null {
  if (!isRecordObject(raw)) return null;
  const seq = raw.seq;
  if (typeof seq === 'number' && Number.isInteger(seq) && seq >= 0) {
    return seq;
  }
  return null;
}

function sanitizeDailyHistory(raw: unknown): Record<string, string[]> {
  if (!isRecordObject(raw)) return {};
  const result: Record<string, string[]> = {};
  for (const [day, ids] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(ids)) continue;
    const cleanIds = [...new Set(ids.filter((id): id is string => typeof id === 'string' && AYAH_REF_PATTERN.test(id)))];
    result[day] = cleanIds;
  }
  return result;
}

export function sanitizeSnapshot(raw: unknown): AyatiLocalSnapshot {
  const fallback = createDefaultSnapshot();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fallback;
  }

  const candidate = raw as Partial<AyatiLocalSnapshot>;
  const isLegacy = candidate.schemaVersion !== 2;

  const rawPrefs = isRecordObject(candidate.preferences) ? (candidate.preferences as Partial<UserPreferences>) : {};
  const locale = rawPrefs.locale === 'ar' || rawPrefs.locale === 'fr' ? rawPrefs.locale : 'en';
  const theme = rawPrefs.theme === 'dark' || rawPrefs.theme === 'system' ? rawPrefs.theme : 'light';
  const arabicFontScale =
    rawPrefs.arabicFontScale === 'sm' ||
    rawPrefs.arabicFontScale === 'md' ||
    rawPrefs.arabicFontScale === 'xl'
      ? rawPrefs.arabicFontScale
      : 'lg';
  const dailyAyahGoal =
    typeof rawPrefs.dailyAyahGoal === 'number' &&
    Number.isFinite(rawPrefs.dailyAyahGoal) &&
    rawPrefs.dailyAyahGoal > 0
      ? Math.min(6236, Math.round(rawPrefs.dailyAyahGoal))
      : fallback.preferences.dailyAyahGoal;

  const rawProgress = isRecordObject(candidate.progress) ? (candidate.progress as Partial<ReadingProgress>) : {};
  const lastAyahId =
    typeof rawProgress.lastAyahId === 'string' && AYAH_REF_PATTERN.test(rawProgress.lastAyahId)
      ? rawProgress.lastAyahId
      : fallback.progress.lastAyahId;
  const lastSurahNumber =
    typeof rawProgress.lastSurahNumber === 'number' &&
    Number.isInteger(rawProgress.lastSurahNumber) &&
    rawProgress.lastSurahNumber >= 1 &&
    rawProgress.lastSurahNumber <= 114
      ? rawProgress.lastSurahNumber
      : fallback.progress.lastSurahNumber;
  const lastAyahNumber =
    typeof rawProgress.lastAyahNumber === 'number' &&
    Number.isInteger(rawProgress.lastAyahNumber) &&
    rawProgress.lastAyahNumber >= 1 &&
    rawProgress.lastAyahNumber <= 286
      ? rawProgress.lastAyahNumber
      : fallback.progress.lastAyahNumber;

  const bookmarks: SavedAyah[] = Array.isArray(candidate.bookmarks)
    ? (candidate.bookmarks as unknown[])
        .filter((b): b is SavedAyah => {
          if (!isRecordObject(b)) return false;
          return (
            typeof b.ayahId === 'string' &&
            AYAH_REF_PATTERN.test(b.ayahId) &&
            typeof b.surahNumber === 'number' &&
            typeof b.ayahNumber === 'number' &&
            (b.collection === 'favorites' || b.collection === 'study' || b.collection === 'memorize') &&
            typeof b.createdAt === 'string'
          );
        })
        .filter((b, idx, arr) => arr.findIndex((x) => x.ayahId === b.ayahId) === idx)
    : [];

  const reflections: ReflectionEntry[] = Array.isArray(candidate.reflections)
    ? (candidate.reflections as unknown[])
        .filter((r): r is ReflectionEntry => {
          if (!isRecordObject(r)) return false;
          return (
            typeof r.id === 'string' &&
            r.id.length > 0 &&
            typeof r.ayahId === 'string' &&
            AYAH_REF_PATTERN.test(r.ayahId) &&
            typeof r.surahNumber === 'number' &&
            typeof r.ayahNumber === 'number' &&
            typeof r.body === 'string' &&
            typeof r.createdAt === 'string' &&
            typeof r.updatedAt === 'string'
          );
        })
        .filter((r, idx, arr) => arr.findIndex((x) => x.ayahId === r.ayahId) === idx)
    : [];

  const planEnrollments: ReadingPlanEnrollment[] =
    !isLegacy && Array.isArray(candidate.planEnrollments)
      ? (candidate.planEnrollments as unknown[]).filter((p): p is ReadingPlanEnrollment => {
          if (!isRecordObject(p)) return false;
          return (
            typeof p.planId === 'string' &&
            p.planId.length > 0 &&
            typeof p.completedSessions === 'number' &&
            typeof p.startedAt === 'string' &&
            typeof p.lastSessionAt === 'string'
          );
        })
      : [];

  const deletions = pruneEmptyDeletions(
    candidate.deletions ? sanitizeDeletions(candidate.deletions) : undefined
  );

  return {
    schemaVersion: 2,
    library: sanitizeLibrary(candidate.library),
    preferences: {
      ...fallback.preferences,
      ...rawPrefs,
      locale,
      theme,
      arabicFontScale,
      showTranslation: typeof rawPrefs.showTranslation === 'boolean' ? rawPrefs.showTranslation : fallback.preferences.showTranslation,
      focusMode: typeof rawPrefs.focusMode === 'boolean' ? rawPrefs.focusMode : fallback.preferences.focusMode,
      dailyAyahGoal,
      onboardingCompleted: typeof rawPrefs.onboardingCompleted === 'boolean' ? rawPrefs.onboardingCompleted : fallback.preferences.onboardingCompleted,
      onboardingPromptDismissed: typeof rawPrefs.onboardingPromptDismissed === 'boolean' ? rawPrefs.onboardingPromptDismissed : fallback.preferences.onboardingPromptDismissed,
      updatedAt: typeof rawPrefs.updatedAt === 'string' ? rawPrefs.updatedAt : fallback.preferences.updatedAt,
      translationLanguage:
        rawPrefs.translationLanguage === 'fr' || (isLegacy && rawPrefs.locale === 'fr') ? 'fr' : 'en',
    },
    progress: {
      ...fallback.progress,
      ...rawProgress,
      lastSurahNumber,
      lastAyahNumber,
      lastAyahId,
      updatedAt: typeof rawProgress.updatedAt === 'string' ? rawProgress.updatedAt : fallback.progress.updatedAt,
      dailyHistory: isLegacy ? {} : sanitizeDailyHistory(rawProgress.dailyHistory),
      visitedAyahIds:
        !isLegacy && Array.isArray(rawProgress.visitedAyahIds)
          ? [...new Set(rawProgress.visitedAyahIds.filter((id): id is string => typeof id === 'string' && AYAH_REF_PATTERN.test(id)))]
          : fallback.progress.visitedAyahIds,
    },
    bookmarks,
    reflections,
    ...(deletions ? { deletions } : {}),
    legacyPlaceholderProgress: isLegacy ? candidate.progress : candidate.legacyPlaceholderProgress,
    legacyPlaceholderPlans: isLegacy ? candidate.planEnrollments : candidate.legacyPlaceholderPlans,
    planEnrollments,
  };
}

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openBrowserDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function createBrowserIndexedDbDriver(): SnapshotStoreDriver | null {
  if (!isIndexedDbAvailable()) return null;

  return {
    async read() {
      const db = await openBrowserDatabase();
      try {
        return await new Promise<{ snapshot?: unknown; meta?: SnapshotMeta | null }>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const snapReq = store.get(SNAPSHOT_KEY);
          const metaReq = store.get(SNAPSHOT_META_KEY);
          let snapshot: unknown;
          let meta: SnapshotMeta | null = null;

          snapReq.onsuccess = () => {
            snapshot = snapReq.result;
          };
          metaReq.onsuccess = () => {
            meta = isRecordObject(metaReq.result) ? (metaReq.result as unknown as SnapshotMeta) : null;
          };
          tx.oncomplete = () => resolve({ snapshot, meta });
          tx.onerror = () => reject(tx.error ?? new Error('IndexedDB read failed'));
          tx.onabort = () => reject(tx.error ?? new Error('IndexedDB read aborted'));
        });
      } finally {
        db.close();
      }
    },

    async write(snapshot, meta) {
      const db = await openBrowserDatabase();
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          store.put(snapshot, SNAPSHOT_KEY);
          store.put(meta, SNAPSHOT_META_KEY);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
          tx.onabort = () => reject(tx.error ?? new Error('IndexedDB write aborted'));
        });
      } finally {
        db.close();
      }
    },
  };
}

function getBrowserLocalStorage(): LocalStorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

interface PendingBatch {
  snapshot: AyatiLocalSnapshot;
  gen: number;
  resolvers: Array<(res: PersistenceWriteResult) => void>;
}

export function createLocalPersistenceStore(deps?: LocalPersistenceDeps) {
  let generation = 0;
  let sequenceCounter = 0;
  let pendingSave: PendingBatch | null = null;
  let activeWorker: Promise<void> | null = null;
  let lastWriteResult: PersistenceWriteResult | null = null;

  const getNow = () => (deps?.now ? deps.now() : new Date().toISOString());
  const resolveIdbDriver = (): SnapshotStoreDriver | null =>
    deps && 'indexedDb' in deps ? (deps.indexedDb ?? null) : createBrowserIndexedDbDriver();
  const resolveLocalStorage = (): LocalStorageLike | null =>
    deps && 'localStorage' in deps ? (deps.localStorage ?? null) : getBrowserLocalStorage();

  async function executeBatch(batch: PendingBatch): Promise<PersistenceWriteResult> {
    if (batch.gen !== generation) {
      return { ok: true, indexedDbSaved: false, localStorageSaved: false, superseded: true };
    }

    const idbDriver = resolveIdbDriver();
    const storage = resolveLocalStorage();
    if (!idbDriver && !storage) {
      return {
        ok: false,
        indexedDbSaved: false,
        localStorageSaved: false,
        error: 'No browser storage backend available',
      };
    }

    const seq = ++sequenceCounter;
    let indexedDbSaved = false;
    let localStorageSaved = false;
    const errors: string[] = [];

    if (idbDriver) {
      try {
        await idbDriver.write(batch.snapshot, { seq });
        indexedDbSaved = true;
      } catch (error) {
        errors.push(error instanceof Error ? error.message : 'IndexedDB write failed');
      }
    }

    if (batch.gen !== generation) {
      return { ok: true, indexedDbSaved: false, localStorageSaved: false, superseded: true };
    }

    if (storage) {
      try {
        storage.setItem(LOCAL_STORAGE_META_KEY, JSON.stringify({ seq }));
        storage.setItem(LOCAL_STORAGE_FALLBACK_KEY, JSON.stringify(batch.snapshot));
        localStorageSaved = true;
      } catch (error) {
        errors.push(error instanceof Error ? error.message : 'localStorage write failed');
      }
    }

    const ok = indexedDbSaved || localStorageSaved;
    const result: PersistenceWriteResult = {
      ok,
      indexedDbSaved,
      localStorageSaved,
      ...(errors.length > 0 && !ok ? { error: errors.join('; ') } : {}),
    };
    lastWriteResult = result;
    return result;
  }

  function ensureWorker(): void {
    if (activeWorker) return;
    activeWorker = (async () => {
      while (pendingSave) {
        const batch = pendingSave;
        pendingSave = null;
        const result = await executeBatch(batch);
        for (const resolve of batch.resolvers) {
          resolve(result);
        }
      }
    })().finally(() => {
      activeWorker = null;
      if (pendingSave) {
        ensureWorker();
      }
    });
  }

  function save(snapshot: AyatiLocalSnapshot): Promise<PersistenceWriteResult> {
    return new Promise<PersistenceWriteResult>((resolve) => {
      if (pendingSave && pendingSave.gen === generation) {
        pendingSave.snapshot = snapshot;
        pendingSave.resolvers.push(resolve);
      } else {
        if (pendingSave) {
          for (const staleResolve of pendingSave.resolvers) {
            staleResolve({
              ok: true,
              indexedDbSaved: false,
              localStorageSaved: false,
              superseded: true,
            });
          }
        }
        pendingSave = { snapshot, gen: generation, resolvers: [resolve] };
      }
      ensureWorker();
    });
  }

  async function flush(): Promise<PersistenceWriteResult | null> {
    while (activeWorker || pendingSave) {
      if (activeWorker) {
        await activeWorker;
      } else {
        ensureWorker();
      }
    }
    return lastWriteResult;
  }

  async function loadDetailed(): Promise<PersistenceLoadResult> {
    await flush();

    const idbDriver = resolveIdbDriver();
    const storage = resolveLocalStorage();

    if (!idbDriver && !storage) {
      return {
        snapshot: createDefaultSnapshot(getNow()),
        source: 'default',
        readFailed: false,
        corrupted: false,
      };
    }

    let idbRaw: unknown;
    let idbMetaSeq: number | null = null;
    let idbFailed = false;
    let idbCorrupted = false;

    if (idbDriver) {
      try {
        const record = await idbDriver.read();
        if (record.snapshot !== undefined && record.snapshot !== null) {
          if (isUsableSnapshotCandidate(record.snapshot)) {
            idbRaw = record.snapshot;
            idbMetaSeq = parseMeta(record.meta);
          } else {
            idbCorrupted = true;
          }
        }
      } catch {
        idbFailed = true;
      }
    } else {
      idbFailed = true;
    }

    let lsRaw: unknown;
    let lsMetaSeq: number | null = null;
    let lsFailed = false;
    let lsCorrupted = false;

    if (storage) {
      try {
        const rawText = storage.getItem(LOCAL_STORAGE_FALLBACK_KEY);
        if (rawText) {
          const parsed = JSON.parse(rawText) as unknown;
          if (isUsableSnapshotCandidate(parsed)) {
            lsRaw = parsed;
            const metaText = storage.getItem(LOCAL_STORAGE_META_KEY);
            if (metaText) {
              lsMetaSeq = parseMeta(JSON.parse(metaText));
            }
          } else {
            lsCorrupted = true;
          }
        }
      } catch {
        // Distinguish JSON corruption from storage read exception when possible
        try {
          const probe = storage.getItem(LOCAL_STORAGE_FALLBACK_KEY);
          if (probe !== null) lsCorrupted = true;
        } catch {
          lsFailed = true;
        }
      }
    } else {
      lsFailed = true;
    }

    const idbSeq = idbRaw !== undefined ? (idbMetaSeq ?? 0) : -1;
    const lsSeq = lsRaw !== undefined ? (lsMetaSeq ?? 0) : -1;
    sequenceCounter = Math.max(sequenceCounter, idbSeq, lsSeq, 0);

    if (idbRaw !== undefined && lsRaw !== undefined) {
      if (lsSeq > idbSeq) {
        return {
          snapshot: sanitizeSnapshot(lsRaw),
          source: 'localstorage',
          readFailed: false,
          corrupted: idbCorrupted,
        };
      }
      return {
        snapshot: sanitizeSnapshot(idbRaw),
        source: 'indexeddb',
        readFailed: false,
        corrupted: lsCorrupted,
      };
    }

    if (idbRaw !== undefined) {
      return {
        snapshot: sanitizeSnapshot(idbRaw),
        source: 'indexeddb',
        readFailed: false,
        corrupted: lsCorrupted,
      };
    }

    if (lsRaw !== undefined) {
      return {
        snapshot: sanitizeSnapshot(lsRaw),
        source: 'localstorage',
        readFailed: false,
        corrupted: idbCorrupted,
      };
    }

    return {
      snapshot: createDefaultSnapshot(getNow()),
      source: 'default',
      readFailed: idbFailed && lsFailed,
      corrupted: idbCorrupted || lsCorrupted,
    };
  }

  async function reset(): Promise<{ snapshot: AyatiLocalSnapshot; writeResult: PersistenceWriteResult }> {
    generation += 1;
    if (pendingSave) {
      const dropped = pendingSave;
      pendingSave = null;
      for (const resolve of dropped.resolvers) {
        resolve({
          ok: true,
          indexedDbSaved: false,
          localStorageSaved: false,
          superseded: true,
        });
      }
    }
    if (activeWorker) {
      await activeWorker;
    }
    const fresh = createDefaultSnapshot(getNow());
    const writeResult = await save(fresh);
    return { snapshot: fresh, writeResult };
  }

  return {
    save,
    flush,
    loadDetailed,
    load: async () => (await loadDetailed()).snapshot,
    reset,
  };
}

const defaultStore = createLocalPersistenceStore();

export async function loadLocalSnapshotDetailed(): Promise<PersistenceLoadResult> {
  if (typeof window === 'undefined') {
    return {
      snapshot: createDefaultSnapshot(),
      source: 'default',
      readFailed: false,
      corrupted: false,
    };
  }
  return defaultStore.loadDetailed();
}

export async function loadLocalSnapshot(): Promise<AyatiLocalSnapshot> {
  const result = await loadLocalSnapshotDetailed();
  return result.snapshot;
}

export async function saveLocalSnapshot(snapshot: AyatiLocalSnapshot): Promise<PersistenceWriteResult> {
  if (typeof window === 'undefined') {
    return { ok: true, indexedDbSaved: false, localStorageSaved: false };
  }
  return defaultStore.save(snapshot);
}

export async function flushPendingPersistence(): Promise<PersistenceWriteResult | null> {
  if (typeof window === 'undefined') return null;
  return defaultStore.flush();
}

export async function resetLocalSnapshotDetailed(): Promise<{
  snapshot: AyatiLocalSnapshot;
  writeResult: PersistenceWriteResult;
}> {
  if (typeof window === 'undefined') {
    return {
      snapshot: createDefaultSnapshot(),
      writeResult: { ok: true, indexedDbSaved: false, localStorageSaved: false },
    };
  }
  return defaultStore.reset();
}

export async function resetLocalSnapshot(): Promise<AyatiLocalSnapshot> {
  const result = await resetLocalSnapshotDetailed();
  return result.snapshot;
}
