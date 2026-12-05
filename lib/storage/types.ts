import type { LibraryState } from '../domain/library';
import type { Locale } from '../i18n/types';

export type ThemePreference = 'light' | 'dark' | 'system';

export type ArabicFontScale = 'sm' | 'md' | 'lg' | 'xl';

export type BookmarkCollection = 'favorites' | 'study' | 'memorize';

export interface UserPreferences {
  locale: Locale;
  theme: ThemePreference;
  arabicFontScale: ArabicFontScale;
  showTranslation: boolean;
  translationLanguage: 'en' | 'fr';
  focusMode: boolean;
  dailyAyahGoal: number;
  onboardingCompleted: boolean;
  onboardingPromptDismissed: boolean;
  updatedAt: string;
}

export interface ReadingProgress {
  lastSurahNumber: number;
  lastAyahNumber: number;
  lastAyahId: string;
  /** Unique ayah IDs read on each ISO date key (YYYY-MM-DD) */
  dailyHistory: Record<string, string[]>;
  /** All unique ayah IDs visited across sessions */
  visitedAyahIds: string[];
  updatedAt: string;
}

export interface SavedAyah {
  ayahId: string;
  surahNumber: number;
  ayahNumber: number;
  collection: BookmarkCollection;
  createdAt: string;
}

export interface ReflectionEntry {
  id: string;
  ayahId: string;
  surahNumber: number;
  ayahNumber: number;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReadingPlanEnrollment {
  planId: string;
  completedSessions: number;
  startedAt: string;
  lastSessionAt: string;
}

export interface DeletionTombstones {
  bookmarks: Record<string, string>;
  reflections: Record<string, string>;
  reviews: Record<string, string>;
  collections: Record<string, string>;
}

export interface PersistenceWriteResult {
  ok: boolean;
  indexedDbSaved: boolean;
  localStorageSaved: boolean;
  superseded?: boolean;
  error?: string;
}

export interface AyatiLocalSnapshot {
  schemaVersion: number;
  library?: LibraryState;
  preferences: UserPreferences;
  progress: ReadingProgress;
  bookmarks: SavedAyah[];
  reflections: ReflectionEntry[];
  planEnrollments: ReadingPlanEnrollment[];
  deletions?: DeletionTombstones;
  /** Retained historical development progress; excluded from Quran reading totals. */
  legacyPlaceholderProgress?: ReadingProgress;
  legacyPlaceholderPlans?: ReadingPlanEnrollment[];
}
