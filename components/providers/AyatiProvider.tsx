'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { applyRestorePreview, type RestorePreview } from '@/lib/domain/restore';
import { applyLibraryAction, type LibraryAction } from '@/lib/domain/library';
import { dictionaries } from '@/lib/i18n/dictionaries';
import { getDirection } from '@/lib/i18n/helpers';
import type { Dictionary, Direction, Locale } from '@/lib/i18n/types';
import type { AyahRecord, QuranContentAdapter } from '@/lib/quran/types';
import {
  calculateGoalCompletionPercent,
  calculateReadingStreak,
  getLocalDateKey,
  getTodayReadCount,
  recordAyahRead,
} from '@/lib/domain/journey';
import {
  createDefaultSnapshot,
  loadLocalSnapshot,
  resetLocalSnapshot,
  saveLocalSnapshot,
} from '@/lib/storage/indexeddb';
import type {
  ArabicFontScale,
  AyatiLocalSnapshot,
  BookmarkCollection,
  ReflectionEntry,
  ThemePreference,
} from '@/lib/storage/types';

export type AppSection = 'read' | 'discover' | 'journey' | 'saved' | 'settings';

export type StudyTabId = 'tafsir' | 'words' | 'context' | 'reflect';

interface AyatiContextValue {
  hydrated: boolean;
  libraryAction: (action: LibraryAction) => void;
  adapter: QuranContentAdapter;
  snapshot: AyatiLocalSnapshot;
  locale: Locale;
  direction: Direction;
  t: Dictionary;
  resolvedTheme: 'light' | 'dark';
  activeSection: AppSection;
  setActiveSection: (section: AppSection) => void;
  activeSurahNumber: number;
  activeAyahNumber: number;
  activeAyah: AyahRecord;
  selectSurah: (surahNumber: number, ayahNumber?: number) => void;
  setCurrentAyahInView: (surahNumber: number, ayahNumber: number) => void;
  jumpToAyah: (ayahId: string, openStudy?: boolean) => void;
  studyOpen: boolean;
  studyAyahId: string;
  studyTab: StudyTabId;
  openDeepStudy: (ayahId: string, tab?: StudyTabId) => void;
  closeDeepStudy: () => void;
  setStudyTab: (tab: StudyTabId) => void;
  onboardingOpen: boolean;
  openOnboarding: () => void;
  closeOnboarding: (markCompleted?: boolean) => void;
  dismissOnboardingPrompt: () => void;
  updatePreferences: (patch: Partial<AyatiLocalSnapshot['preferences']>) => void;
  setLocale: (locale: Locale) => void;
  setTheme: (theme: ThemePreference) => void;
  setArabicFontScale: (scale: ArabicFontScale) => void;
  toggleBookmark: (ayah: AyahRecord, collection?: BookmarkCollection) => void;
  updateBookmarkCollection: (ayahId: string, collection: BookmarkCollection) => void;
  isBookmarked: (ayahId: string) => boolean;
  saveReflection: (ayah: AyahRecord, body: string) => void;
  deleteReflection: (ayahId: string) => void;
  getReflectionForAyah: (ayahId: string) => ReflectionEntry | undefined;
  startOrAdvancePlan: (planId: string, maxSessions: number) => void;
  exportLocalDataJson: () => string;
  restorePreview: (preview: RestorePreview) => void;
  resetAllLocalData: () => Promise<void>;
  todayReadCount: number;
  dailyGoalPercent: number;
  currentStreak: number;
}

const AyatiContext = createContext<AyatiContextValue | null>(null);

export function AyatiProvider({ children, adapter }: { children: React.ReactNode; adapter: QuranContentAdapter }) {
  const [snapshot, setSnapshot] = useState<AyatiLocalSnapshot>(() =>
    createDefaultSnapshot()
  );
  const [hydrated, setHydrated] = useState(false);
  const [activeSection, setActiveSection] = useState<AppSection>('read');
  const [activeSurahNumber, setActiveSurahNumber] = useState<number>(1);
  const [activeAyahNumber, setActiveAyahNumber] = useState<number>(1);
  const [studyOpen, setStudyOpen] = useState(false);
  const [studyAyahId, setStudyAyahId] = useState<string>('1:1');
  const [studyTab, setStudyTab] = useState<StudyTabId>('tafsir');
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const hasHydratedRef = useRef(false);

  const systemPrefersDark = useSyncExternalStore(
    useCallback((callback: () => void) => {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      mql.addEventListener('change', callback);
      return () => mql.removeEventListener('change', callback);
    }, []),
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
    () => false
  );

  // Hydrate persisted IndexedDB / localStorage snapshot on mount
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const autoStart = params.get('autostart') === '1';

    void loadLocalSnapshot().then((loaded) => {
      if (!active) return;
      const nextLoaded: AyatiLocalSnapshot = autoStart
        ? {
            ...loaded,
            preferences: {
              ...loaded.preferences,
              onboardingPromptDismissed: true,
            },
          }
        : loaded;

      const requested=params.get('ayah');
      const shared=requested&&/^[1-9]\d{0,2}:[1-9]\d{0,2}$/.test(requested)?adapter.getAyahById(requested):undefined;
      const position = shared ?? adapter.getAyahById(nextLoaded.progress.lastAyahId) ?? adapter.getAyahsBySurah(1)[0];
      setSnapshot({ ...nextLoaded, progress: { ...nextLoaded.progress, lastSurahNumber: position.surahNumber, lastAyahNumber: position.ayahNumber, lastAyahId: position.id } });
      setActiveSurahNumber(position.surahNumber);
      setActiveAyahNumber(position.ayahNumber);
      setStudyAyahId(position.id);
      hasHydratedRef.current = true;
      setHydrated(true);
    });

    // Register lightweight PWA service worker in production builds
    if (
      process.env.NODE_ENV === 'production' &&
      'serviceWorker' in navigator
    ) {
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => undefined);
    }

    return () => {
      active = false;
    };
  }, [adapter]);

  // Persist snapshot changes once hydrated
  useEffect(() => {
    if (!hasHydratedRef.current) return;
    void saveLocalSnapshot(snapshot);
  }, [snapshot]);

  const locale = snapshot.preferences.locale;
  const direction = getDirection(locale);
  const t = dictionaries[locale];

  const resolvedTheme: 'light' | 'dark' =
    snapshot.preferences.theme === 'system'
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : snapshot.preferences.theme;

  // Keep <html lang dir class="dark"> strictly synchronized
  useEffect(() => {
    const root = document.documentElement;
    root.lang = locale;
    root.dir = direction;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [locale, direction, resolvedTheme]);

  const updatePreferences = useCallback(
    (patch: Partial<AyatiLocalSnapshot['preferences']>) => {
      setSnapshot((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          ...patch,
          updatedAt: new Date().toISOString(),
        },
      }));
    },
    []
  );

  const setLocale = useCallback(
    (nextLocale: Locale) => {
      updatePreferences({ locale: nextLocale });
    },
    [updatePreferences]
  );

  const setTheme = useCallback(
    (nextTheme: ThemePreference) => {
      updatePreferences({ theme: nextTheme });
    },
    [updatePreferences]
  );

  const setArabicFontScale = useCallback(
    (scale: ArabicFontScale) => {
      updatePreferences({ arabicFontScale: scale });
    },
    [updatePreferences]
  );

  const setCurrentAyahInView = useCallback(
    (surahNumber: number, ayahNumber: number) => {
      if (!hasHydratedRef.current || !adapter.getAyahById(`${surahNumber}:${ayahNumber}`)) return;
      setActiveSurahNumber(surahNumber);
      setActiveAyahNumber(ayahNumber);
      const ayahId = `${surahNumber}:${ayahNumber}`;
      setStudyAyahId((current) => (studyOpen ? current : ayahId));
      setSnapshot((prev) => ({
        ...prev,
        progress: recordAyahRead(prev.progress, surahNumber, ayahNumber),
      }));
    },
    [adapter, studyOpen]
  );

  const selectSurah = useCallback(
    (surahNumber: number, ayahNumber = 1) => {
      if (!adapter.getAyahById(`${surahNumber}:${ayahNumber}`)) return;
      setActiveSurahNumber(surahNumber);
      setActiveAyahNumber(ayahNumber);
      setStudyAyahId(`${surahNumber}:${ayahNumber}`);
      setActiveSection('read');
      setSnapshot((prev) => ({
        ...prev,
        progress: recordAyahRead(prev.progress, surahNumber, ayahNumber),
      }));
    },
    [adapter]
  );

  const jumpToAyah = useCallback(
    (ayahId: string, openStudy = false) => {
      const target = adapter.getAyahById(ayahId);
      if (!target) return;
      setActiveSurahNumber(target.surahNumber);
      setActiveAyahNumber(target.ayahNumber);
      setStudyAyahId(target.id);
      setActiveSection('read');
      setSnapshot((prev) => ({
        ...prev,
        progress: recordAyahRead(
          prev.progress,
          target.surahNumber,
          target.ayahNumber
        ),
      }));
      if (openStudy) {
        setStudyOpen(true);
      }
    },
    [adapter]
  );

  const openDeepStudy = useCallback((ayahId: string, tab: StudyTabId = 'tafsir') => {
    setStudyAyahId(ayahId);
    setStudyTab(tab);
    setStudyOpen(true);
  }, []);

  const closeDeepStudy = useCallback(() => {
    setStudyOpen(false);
  }, []);

  const openOnboarding = useCallback(() => {
    setOnboardingOpen(true);
  }, []);

  const closeOnboarding = useCallback(
    (markCompleted = false) => {
      setOnboardingOpen(false);
      updatePreferences({
        onboardingCompleted: markCompleted
          ? true
          : snapshot.preferences.onboardingCompleted,
        onboardingPromptDismissed: true,
      });
    },
    [snapshot.preferences.onboardingCompleted, updatePreferences]
  );

  const dismissOnboardingPrompt = useCallback(() => {
    updatePreferences({ onboardingPromptDismissed: true });
  }, [updatePreferences]);

  const bookmarkedIds=useMemo(()=>new Set(snapshot.bookmarks.map(item=>item.ayahId)),[snapshot.bookmarks]);
  const isBookmarked=useCallback((ayahId:string)=>bookmarkedIds.has(ayahId),[bookmarkedIds]);

  const toggleBookmark = useCallback(
    (ayah: AyahRecord, collection: BookmarkCollection = 'favorites') => {
      setSnapshot((prev) => {
        const exists = prev.bookmarks.some((b) => b.ayahId === ayah.id);
        if (exists) {
          return {
            ...prev,
            bookmarks: prev.bookmarks.filter((b) => b.ayahId !== ayah.id),
            library: prev.library ? {...prev.library,collections:prev.library.collections.map(c=>({...c,ayahIds:c.ayahIds.filter(id=>id!==ayah.id)}))}:undefined,
          };
        }
        return {
          ...prev,
          bookmarks: [
            {
              ayahId: ayah.id,
              surahNumber: ayah.surahNumber,
              ayahNumber: ayah.ayahNumber,
              collection,
              createdAt: new Date().toISOString(),
            },
            ...prev.bookmarks,
          ],
        };
      });
    },
    []
  );

  const updateBookmarkCollection = useCallback(
    (ayahId: string, collection: BookmarkCollection) => {
      setSnapshot((prev) => ({
        ...prev,
        bookmarks: prev.bookmarks.map((b) =>
          b.ayahId === ayahId ? { ...b, collection } : b
        ),
      }));
    },
    []
  );

  const saveReflection = useCallback((ayah: AyahRecord, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();

    setSnapshot((prev) => {
      const existing = prev.reflections.find((r) => r.ayahId === ayah.id);
      if (existing) {
        return {
          ...prev,
          reflections: prev.reflections.map((r) =>
            r.ayahId === ayah.id ? { ...r, body: trimmed, updatedAt: now } : r
          ),
        };
      }
      return {
        ...prev,
        reflections: [
          {
            id: `ref-${ayah.id}-${Date.now()}`,
            ayahId: ayah.id,
            surahNumber: ayah.surahNumber,
            ayahNumber: ayah.ayahNumber,
            body: trimmed,
            createdAt: now,
            updatedAt: now,
          },
          ...prev.reflections,
        ],
      };
    });
  }, []);

  const deleteReflection = useCallback((ayahId: string) => {
    setSnapshot((prev) => ({
      ...prev,
      reflections: prev.reflections.filter((r) => r.ayahId !== ayahId),
    }));
  }, []);

  const reflectionIndex=useMemo(()=>new Map(snapshot.reflections.map(r=>[r.ayahId,r])),[snapshot.reflections]);
  const getReflectionForAyah=useCallback((ayahId:string)=>reflectionIndex.get(ayahId),[reflectionIndex]);

  const startOrAdvancePlan = useCallback(
    (planId: string, maxSessions: number) => {
      const now = new Date().toISOString();
      setSnapshot((prev) => {
        const existing = prev.planEnrollments.find((p) => p.planId === planId);
        if (!existing) {
          return {
            ...prev,
            planEnrollments: [
              ...prev.planEnrollments,
              {
                planId,
                completedSessions: 1,
                startedAt: now,
                lastSessionAt: now,
              },
            ],
          };
        }
        return {
          ...prev,
          planEnrollments: prev.planEnrollments.map((p) =>
            p.planId === planId
              ? {
                  ...p,
                  completedSessions: Math.min(maxSessions, p.completedSessions + 1),
                  lastSessionAt: now,
                }
              : p
          ),
        };
      });
    },
    []
  );

  const libraryAction=useCallback((action:LibraryAction)=>{if(!hasHydratedRef.current)return;const now=new Date();setSnapshot(prev=>applyLibraryAction(prev,adapter,action,now));},[adapter]);

  const restorePreview=useCallback((preview:RestorePreview)=>{
    if(!hasHydratedRef.current)return;
    setSnapshot(current=>applyRestorePreview(current,preview));
  },[]);

  const exportLocalDataJson = useCallback(() => {
    return JSON.stringify(snapshot, null, 2);
  }, [snapshot]);

  const resetAllLocalData = useCallback(async () => {
    const fresh = await resetLocalSnapshot();
    setSnapshot(fresh);
    setActiveSurahNumber(1);
    setActiveAyahNumber(1);
    setStudyAyahId('1:1');
    setStudyOpen(false);
  }, []);

  const activeAyah = useMemo(() => {
    return (
      adapter.getAyahById(`${activeSurahNumber}:${activeAyahNumber}`) ??
      adapter.getAyahsBySurah(1)[0]
    );
  }, [adapter, activeSurahNumber, activeAyahNumber]);

  const todayKey = getLocalDateKey();
  const todayReadCount = getTodayReadCount(snapshot.progress, todayKey);
  const dailyGoalPercent = calculateGoalCompletionPercent(
    todayReadCount,
    snapshot.preferences.dailyAyahGoal
  );
  const currentStreak = calculateReadingStreak(
    snapshot.progress.dailyHistory,
    todayKey
  );

  const value: AyatiContextValue = {
    hydrated,
    libraryAction,
    adapter,
    snapshot,
    locale,
    direction,
    t,
    resolvedTheme,
    activeSection,
    setActiveSection,
    activeSurahNumber,
    activeAyahNumber,
    activeAyah,
    selectSurah,
    setCurrentAyahInView,
    jumpToAyah,
    studyOpen,
    studyAyahId,
    studyTab,
    openDeepStudy,
    closeDeepStudy,
    setStudyTab,
    onboardingOpen,
    openOnboarding,
    closeOnboarding,
    dismissOnboardingPrompt,
    updatePreferences,
    setLocale,
    setTheme,
    setArabicFontScale,
    toggleBookmark,
    updateBookmarkCollection,
    isBookmarked,
    saveReflection,
    deleteReflection,
    getReflectionForAyah,
    startOrAdvancePlan,
    exportLocalDataJson,
    restorePreview,
    resetAllLocalData,
    todayReadCount,
    dailyGoalPercent,
    currentStreak,
  };

  return <AyatiContext.Provider value={value}>{children}</AyatiContext.Provider>;
}

export function useAyati(): AyatiContextValue {
  const ctx = useContext(AyatiContext);
  if (!ctx) {
    throw new Error('useAyati must be used within an AyatiProvider');
  }
  return ctx;
}
