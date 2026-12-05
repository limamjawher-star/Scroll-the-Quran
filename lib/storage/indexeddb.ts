import { emptyLibrary, sanitizeLibrary } from '../domain/library';
import type {
  AyatiLocalSnapshot,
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
const LOCAL_STORAGE_FALLBACK_KEY = 'ayati_local_snapshot_v1';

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

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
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

export function sanitizeSnapshot(raw: unknown): AyatiLocalSnapshot {
  const fallback = createDefaultSnapshot();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const candidate = raw as Partial<AyatiLocalSnapshot>;
  const isLegacy = candidate.schemaVersion !== 2;

  return {
    schemaVersion: 2,
    library: sanitizeLibrary(candidate.library),
    preferences: {
      ...fallback.preferences,
      ...(candidate.preferences ?? {}),
      translationLanguage: candidate.preferences?.translationLanguage === 'fr' || (isLegacy && candidate.preferences?.locale === 'fr') ? 'fr' : 'en',
    },
    progress: {
      ...fallback.progress,
      ...(candidate.progress ?? {}),
      dailyHistory: isLegacy ? {} : candidate.progress?.dailyHistory ?? {},
      visitedAyahIds: !isLegacy && Array.isArray(candidate.progress?.visitedAyahIds)
        ? candidate.progress.visitedAyahIds
        : fallback.progress.visitedAyahIds,
    },
    bookmarks: Array.isArray(candidate.bookmarks)
      ? (candidate.bookmarks as SavedAyah[])
      : [],
    reflections: Array.isArray(candidate.reflections)
      ? (candidate.reflections as ReflectionEntry[])
      : [],
    legacyPlaceholderProgress: isLegacy ? candidate.progress : candidate.legacyPlaceholderProgress,
    legacyPlaceholderPlans: isLegacy ? candidate.planEnrollments : candidate.legacyPlaceholderPlans,
    planEnrollments: !isLegacy && Array.isArray(candidate.planEnrollments)
      ? (candidate.planEnrollments as ReadingPlanEnrollment[])
      : [],
  };
}

export async function loadLocalSnapshot(): Promise<AyatiLocalSnapshot> {
  if (typeof window === 'undefined') {
    return createDefaultSnapshot();
  }

  if (isIndexedDbAvailable()) {
    try {
      const db = await openDatabase();
      const result = await new Promise<unknown>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(SNAPSHOT_KEY);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      db.close();

      if (result) {
        return sanitizeSnapshot(result);
      }
    } catch {
      // Fall through to localStorage fallback gracefully
    }
  }

  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_FALLBACK_KEY);
    if (raw) {
      return sanitizeSnapshot(JSON.parse(raw));
    }
  } catch {
    // Ignore storage read errors in restricted browsing contexts
  }

  return createDefaultSnapshot();
}

export async function saveLocalSnapshot(snapshot: AyatiLocalSnapshot): Promise<void> {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(LOCAL_STORAGE_FALLBACK_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota/privacy errors
  }

  if (isIndexedDbAvailable()) {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(snapshot, SNAPSHOT_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      // localStorage already persisted as fallback
    }
  }
}

export async function resetLocalSnapshot(): Promise<AyatiLocalSnapshot> {
  const fresh = createDefaultSnapshot();
  await saveLocalSnapshot(fresh);
  return fresh;
}
