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
import {isChapterContent,loadChapterReaderContent,type ReaderContent} from '@/lib/quran/chapter-reader-content';
import {referenceCatalog} from '@/lib/quran/reference-catalog';
import type {ChapterSession} from './ChapterReaderBootstrap';
import {
  calculateGoalCompletionPercent,
  calculateReadingStreak,
  getLocalDateKey,
  getTodayReadCount,
  recordAyahRead,
} from '@/lib/domain/journey';
import {
  createDefaultSnapshot,
  loadLocalSnapshotDetailed,
  resetLocalSnapshotDetailed,
  saveLocalSnapshot,
} from '@/lib/storage/indexeddb';
import { recordSnapshotHydration, safePerfNow } from '@/lib/quran/startup-metrics';
import {
  clearDeletionTombstone,
  recordDeletionTombstone,
} from '@/lib/storage/tombstones';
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
  persistenceError: boolean;
  libraryAction: (action: LibraryAction) => void;
  adapter: ReaderContent;
  studyContent: ReaderContent;
  repository?: ChapterSession['repository'];
  contentStatus: 'idle'|'loading'|'error';
  requestCompleteContent: (ready:()=>void)=>void;
  dismissContentError: ()=>void;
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
  saveReflection: (ayah: AyahRecord, body: string) => Promise<boolean>;
  deleteReflection: (ayahId: string) => void;
  getReflectionForAyah: (ayahId: string) => ReflectionEntry | undefined;
  startOrAdvancePlan: (planId: string, maxSessions: number) => void;
  exportLocalDataJson: () => string;
  restorePreview: (preview: RestorePreview) => Promise<boolean>;
  resetAllLocalData: () => Promise<void>;
  todayReadCount: number;
  dailyGoalPercent: number;
  currentStreak: number;
}

const AyatiContext = createContext<AyatiContextValue | null>(null);

export function AyatiProvider({ children, adapter: initialAdapter, chapterSession }: { children: React.ReactNode; adapter: ReaderContent; chapterSession?:ChapterSession }) {
  const [adapter,setAdapter]=useState<ReaderContent>(initialAdapter);
  const [studyContent,setStudyContent]=useState<ReaderContent>();
  const [contentStatus,setContentStatus]=useState<'idle'|'loading'|'error'>('idle');
  const pendingContent=useRef<AbortController|null>(null);
  const cancelContent=useCallback(()=>{
    pendingContent.current?.abort();
    pendingContent.current=null;
    setContentStatus('idle');
  },[]);
  useEffect(()=>()=>{pendingContent.current?.abort();pendingContent.current=null;},[]);
  const runContentRequest=useCallback((load:(signal:AbortSignal)=>Promise<ReaderContent>,ready:()=>void,install:(content:ReaderContent)=>void=setAdapter)=>{
    pendingContent.current?.abort();
    const controller=new AbortController();
    pendingContent.current=controller;
    setContentStatus('loading');
    const timer=window.setTimeout(()=>{
      if(pendingContent.current===controller){pendingContent.current=null;controller.abort();setContentStatus('error');}
    },30000);
    void load(controller.signal).then(next=>{
      if(pendingContent.current!==controller||controller.signal.aborted)return;
      pendingContent.current=null;
      install(next);
      setContentStatus('idle');
      ready();
    }).catch(()=>{
      if(pendingContent.current!==controller)return;
      pendingContent.current=null;
      setContentStatus('error');
    }).finally(()=>window.clearTimeout(timer));
  },[]);
  const requestCompleteContent=useCallback((ready:()=>void)=>{
    if(!isChapterContent(adapter)){cancelContent();ready();return;}
    if(!chapterSession){setContentStatus('error');return;}
    runContentRequest(signal=>chapterSession.repository.getCompleteAdapter(signal),ready);
  },[adapter,chapterSession,cancelContent,runContentRequest]);
  const references=useMemo(()=>referenceCatalog(adapter),[adapter]);
  const [snapshot, setSnapshot] = useState<AyatiLocalSnapshot>(() =>
    chapterSession?.load.snapshot??createDefaultSnapshot()
  );
  const [hydrated, setHydrated] = useState(false);
  const [persistenceError, setPersistenceError] = useState(false);
  const [activeSection, setActiveSectionState] = useState<AppSection>('read');
  const [activeSurahNumber, setActiveSurahNumber] = useState<number>(chapterSession?Number(chapterSession.id.split(':')[0]):1);
  const [activeAyahNumber, setActiveAyahNumber] = useState<number>(chapterSession?Number(chapterSession.id.split(':')[1]):1);
  const [studyOpen, setStudyOpen] = useState(false);
  const [studyAyahId, setStudyAyahId] = useState<string>('1:1');
  const [studyTab, setStudyTab] = useState<StudyTabId>('tafsir');
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const hasHydratedRef = useRef(false);
  const latestSnapshotRef = useRef<AyatiLocalSnapshot>(snapshot);

  const commitSnapshot = useCallback(
    (updater: (prev: AyatiLocalSnapshot) => AyatiLocalSnapshot): Promise<boolean> => {
      if (!hasHydratedRef.current) {
        return Promise.resolve(false);
      }
      const prev = latestSnapshotRef.current;
      const next = updater(prev);
      if (next === prev) {
        return Promise.resolve(true);
      }
      latestSnapshotRef.current = next;
      setSnapshot(next);
      return saveLocalSnapshot(next).then((res) => {
        if (!res.superseded) {
          setPersistenceError(!res.ok);
        }
        return res.ok;
      });
    },
    []
  );

  const setActiveSection = useCallback((section: AppSection) => {
    const ready=()=>{setStudyOpen(false);setActiveSectionState(section);};
    if(section==='settings'){requestCompleteContent(ready);}else{cancelContent();ready();}
  }, [cancelContent,requestCompleteContent]);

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

    const hydrateStart = safePerfNow();
    void (chapterSession?Promise.resolve(chapterSession.load):loadLocalSnapshotDetailed()).then((loadResult) => {
      if (!active) return;
      recordSnapshotHydration(safePerfNow() - hydrateStart);
      const loaded = loadResult.snapshot;
      const shouldSetAutostart = autoStart && !loaded.preferences.onboardingPromptDismissed;
      const nextLoaded: AyatiLocalSnapshot = shouldSetAutostart
        ? {
            ...loaded,
            preferences: {
              ...loaded.preferences,
              onboardingPromptDismissed: true,
            },
          }
        : loaded;

      const requested = params.get('ayah');
      const initialReferences=referenceCatalog(initialAdapter);
      const shared =
        requested && /^[1-9]\d{0,2}:[1-9]\d{0,2}$/.test(requested)
          ? initialReferences.getReference(requested)
          : undefined;
      const position =
        shared ??
        initialReferences.getReference(nextLoaded.progress.lastAyahId) ??
        initialReferences.getReference('1:1')!;

      const positionChanged =
        position.surahNumber !== nextLoaded.progress.lastSurahNumber ||
        position.ayahNumber !== nextLoaded.progress.lastAyahNumber ||
        position.id !== nextLoaded.progress.lastAyahId;

      const initialSnapshot: AyatiLocalSnapshot = positionChanged
        ? {
            ...nextLoaded,
            progress: {
              ...nextLoaded.progress,
              lastSurahNumber: position.surahNumber,
              lastAyahNumber: position.ayahNumber,
              lastAyahId: position.id,
            },
          }
        : nextLoaded;

      latestSnapshotRef.current = initialSnapshot;
      setSnapshot(initialSnapshot);
      setActiveSurahNumber(position.surahNumber);
      setActiveAyahNumber(position.ayahNumber);
      setStudyAyahId(position.id);
      hasHydratedRef.current = true;
      setHydrated(true);

      if (loadResult.readFailed) {
        setPersistenceError(true);
      } else if (shouldSetAutostart || (shared && positionChanged)) {
        void saveLocalSnapshot(initialSnapshot).then((res) => {
          if (!res.superseded && active) {
            setPersistenceError(!res.ok);
          }
        });
      }
    });

    return () => {
      active = false;
    };
  }, [initialAdapter,chapterSession]);

  // Chapter mode must not trigger the full offline pack in the background.
  // Existing installed workers are left alone; normal registration resumes
  // when the complete adapter is explicitly requested.
  const completeContent=!isChapterContent(adapter);
  useEffect(()=>{
    if(completeContent&&process.env.NODE_ENV==='production'&&'serviceWorker' in navigator){
      navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>undefined);
    }
  },[completeContent]);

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
      if (!hasHydratedRef.current) return;
      void commitSnapshot((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          ...patch,
          updatedAt: new Date().toISOString(),
        },
      }));
    },
    [commitSnapshot]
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
      if (!hasHydratedRef.current || pendingContent.current || !adapter.getAyahById(`${surahNumber}:${ayahNumber}`)) return;
      setActiveSurahNumber(surahNumber);
      setActiveAyahNumber(ayahNumber);
      const ayahId = `${surahNumber}:${ayahNumber}`;
      setStudyAyahId((current) => (studyOpen ? current : ayahId));
      void commitSnapshot((prev) => ({
        ...prev,
        progress: recordAyahRead(prev.progress, surahNumber, ayahNumber),
      }));
    },
    [adapter, commitSnapshot, studyOpen]
  );

  const navigateTo=useCallback((surahNumber:number,ayahNumber:number,openStudy=false)=>{
    if(!hasHydratedRef.current)return;
    const id=surahNumber+':'+ayahNumber;
    if(!references.getReference(id))return;
    const ready=()=>{
      setActiveSurahNumber(surahNumber);
      setActiveAyahNumber(ayahNumber);
      setStudyAyahId(id);
      setStudyContent(undefined);
      setActiveSectionState('read');
      setStudyOpen(openStudy);
      void commitSnapshot(prev=>({...prev,progress:recordAyahRead(prev.progress,surahNumber,ayahNumber)}));
    };
    if(adapter.getAyahById(id)){cancelContent();ready();return;}
    if(chapterSession&&isChapterContent(adapter)){
      runContentRequest(signal=>loadChapterReaderContent(chapterSession.repository,surahNumber,signal),ready);
    }
  },[adapter,references,chapterSession,commitSnapshot,cancelContent,runContentRequest]);

  const selectSurah=useCallback((surahNumber:number,ayahNumber=1)=>navigateTo(surahNumber,ayahNumber),[navigateTo]);

  const jumpToAyah=useCallback((ayahId:string,openStudy=false)=>{
    const target=references.getReference(ayahId);
    if(target)navigateTo(target.surahNumber,target.ayahNumber,openStudy);
  },[references,navigateTo]);

  const openDeepStudy=useCallback((ayahId:string,tab:StudyTabId='tafsir')=>{
    if(!references.getReference(ayahId))return;
    const ready=()=>{setStudyAyahId(ayahId);setStudyTab(tab);setStudyOpen(true);};
    if(adapter.getAyahById(ayahId)){cancelContent();setStudyContent(undefined);ready();return;}
    if(studyContent?.getAyahById(ayahId)){cancelContent();ready();return;}
    if(chapterSession){
      runContentRequest(signal=>loadChapterReaderContent(chapterSession.repository,Number(ayahId.split(':')[0]),signal),ready,setStudyContent);
    }
  },[adapter,references,studyContent,chapterSession,cancelContent,runContentRequest]);

  const closeDeepStudy = useCallback(() => {
    cancelContent();setStudyOpen(false);setStudyContent(undefined);
  }, [cancelContent]);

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

  const bookmarkedIds = useMemo(
    () => new Set(snapshot.bookmarks.map((item) => item.ayahId)),
    [snapshot.bookmarks]
  );
  const isBookmarked = useCallback(
    (ayahId: string) => bookmarkedIds.has(ayahId),
    [bookmarkedIds]
  );

  const toggleBookmark = useCallback(
    (ayah: AyahRecord, collection: BookmarkCollection = 'favorites') => {
      if (!hasHydratedRef.current) return;
      const now = new Date().toISOString();
      void commitSnapshot((prev) => {
        const exists = prev.bookmarks.some((b) => b.ayahId === ayah.id);
        if (exists) {
          const nextDeletions = recordDeletionTombstone(
            prev.deletions,
            'bookmarks',
            ayah.id,
            now
          );
          return {
            ...prev,
            bookmarks: prev.bookmarks.filter((b) => b.ayahId !== ayah.id),
            library: prev.library
              ? {
                  ...prev.library,
                  collections: prev.library.collections.map((c) => ({
                    ...c,
                    ayahIds: c.ayahIds.filter((id) => id !== ayah.id),
                  })),
                }
              : undefined,
            deletions: nextDeletions,
          };
        }
        const nextDeletions = clearDeletionTombstone(prev.deletions, 'bookmarks', ayah.id);
        const out: AyatiLocalSnapshot = {
          ...prev,
          bookmarks: [
            {
              ayahId: ayah.id,
              surahNumber: ayah.surahNumber,
              ayahNumber: ayah.ayahNumber,
              collection,
              createdAt: now,
            },
            ...prev.bookmarks,
          ],
        };
        if (nextDeletions) out.deletions = nextDeletions;
        else delete out.deletions;
        return out;
      });
    },
    [commitSnapshot]
  );

  const updateBookmarkCollection = useCallback(
    (ayahId: string, collection: BookmarkCollection) => {
      if (!hasHydratedRef.current) return;
      void commitSnapshot((prev) => {
        if (!prev.bookmarks.some((b) => b.ayahId === ayahId && b.collection !== collection)) {
          return prev;
        }
        return {
          ...prev,
          bookmarks: prev.bookmarks.map((b) =>
            b.ayahId === ayahId ? { ...b, collection } : b
          ),
        };
      });
    },
    [commitSnapshot]
  );

  const saveReflection = useCallback(
    async (ayah: AyahRecord, body: string): Promise<boolean> => {
      if (!hasHydratedRef.current) return false;
      const trimmed = body.trim();
      if (!trimmed) return false;
      const now = new Date().toISOString();

      return commitSnapshot((prev) => {
        const existing = prev.reflections.find((r) => r.ayahId === ayah.id);
        const nextDeletions = clearDeletionTombstone(prev.deletions, 'reflections', ayah.id);
        const out: AyatiLocalSnapshot = existing
          ? {
              ...prev,
              reflections: prev.reflections.map((r) =>
                r.ayahId === ayah.id ? { ...r, body: trimmed, updatedAt: now } : r
              ),
            }
          : {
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
        if (nextDeletions) out.deletions = nextDeletions;
        else delete out.deletions;
        return out;
      });
    },
    [commitSnapshot]
  );

  const deleteReflection = useCallback(
    (ayahId: string) => {
      if (!hasHydratedRef.current) return;
      const now = new Date().toISOString();
      void commitSnapshot((prev) => {
        if (!prev.reflections.some((r) => r.ayahId === ayahId)) return prev;
        return {
          ...prev,
          reflections: prev.reflections.filter((r) => r.ayahId !== ayahId),
          deletions: recordDeletionTombstone(prev.deletions, 'reflections', ayahId, now),
        };
      });
    },
    [commitSnapshot]
  );

  const reflectionIndex = useMemo(
    () => new Map(snapshot.reflections.map((r) => [r.ayahId, r])),
    [snapshot.reflections]
  );
  const getReflectionForAyah = useCallback(
    (ayahId: string) => reflectionIndex.get(ayahId),
    [reflectionIndex]
  );

  const startOrAdvancePlan = useCallback(
    (planId: string, maxSessions: number) => {
      if (!hasHydratedRef.current) return;
      const now = new Date().toISOString();
      void commitSnapshot((prev) => {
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
    [commitSnapshot]
  );

  const libraryAction = useCallback(
    (action: LibraryAction) => {
      if (!hasHydratedRef.current) return;
      const now = new Date();
      void commitSnapshot((prev) => applyLibraryAction(prev, adapter, action, now));
    },
    [adapter, commitSnapshot]
  );

  const restorePreview = useCallback(
    async (preview: RestorePreview): Promise<boolean> => {
      if (!hasHydratedRef.current) return false;
      const baseSnapshot = latestSnapshotRef.current;
      const next = applyRestorePreview(baseSnapshot, preview);
      if (next === baseSnapshot) return false;
      const ok = await commitSnapshot(() => next);
      if (!ok && latestSnapshotRef.current === next) {
        latestSnapshotRef.current = baseSnapshot;
        setSnapshot(baseSnapshot);
      }
      return ok;
    },
    [commitSnapshot]
  );

  const exportLocalDataJson = useCallback(() => {
    return JSON.stringify(snapshot, null, 2);
  }, [snapshot]);

  const resetAllLocalData = useCallback(async () => {
    const { snapshot: fresh, writeResult } = await resetLocalSnapshotDetailed();
    latestSnapshotRef.current = fresh;
    setSnapshot(fresh);
    setPersistenceError(!writeResult.ok);
    setActiveSurahNumber(1);
    setActiveAyahNumber(1);
    setStudyAyahId('1:1');
    setStudyOpen(false);
  }, []);

  const activeAyah = useMemo(() => {
    return (
      adapter.getAyahById(`${activeSurahNumber}:${activeAyahNumber}`) ??
      adapter.getAyahsBySurah(isChapterContent(adapter)?adapter.surahNumber:1)[0]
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
    persistenceError,
    libraryAction,
    adapter,
    studyContent:studyContent??adapter,
    repository:chapterSession?.repository,
    contentStatus,
    requestCompleteContent,
    dismissContentError:cancelContent,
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

export function useReaderAyati(): AyatiContextValue {
  const ctx = useContext(AyatiContext);
  if (!ctx) {
    throw new Error('useAyati must be used within an AyatiProvider');
  }
  return ctx;
}

/** Whole-Quran consumers mount only after the explicit complete-content transition. */
export function useAyati(): Omit<AyatiContextValue,'adapter'>&{adapter:QuranContentAdapter}{
 const ctx=useReaderAyati();
 if(isChapterContent(ctx.adapter))throw Error('Complete Quran content required for this feature');
 return {...ctx,adapter:ctx.adapter};
}
