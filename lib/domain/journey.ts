import type {
  BookmarkCollection,
  ReadingPlanEnrollment,
  ReadingProgress,
  SavedAyah,
} from '../storage/types';

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export function recordAyahRead(
  progress: ReadingProgress,
  surahNumber: number,
  ayahNumber: number,
  dateKey: string = getLocalDateKey(),
  nowIso: string = new Date().toISOString()
): ReadingProgress {
  const ayahId = `${surahNumber}:${ayahNumber}`;
  const todayList = progress.dailyHistory[dateKey] ?? [];
  const nextTodayList = todayList.includes(ayahId)
    ? todayList
    : [...todayList, ayahId];

  const nextVisited = progress.visitedAyahIds.includes(ayahId)
    ? progress.visitedAyahIds
    : [...progress.visitedAyahIds, ayahId];

  return {
    lastSurahNumber: surahNumber,
    lastAyahNumber: ayahNumber,
    lastAyahId: ayahId,
    dailyHistory: {
      ...progress.dailyHistory,
      [dateKey]: nextTodayList,
    },
    visitedAyahIds: nextVisited,
    updatedAt: nowIso,
  };
}

export function getTodayReadCount(
  progress: ReadingProgress,
  dateKey: string = getLocalDateKey()
): number {
  return (progress.dailyHistory[dateKey] ?? []).length;
}

export function calculateReadingStreak(
  dailyHistory: Record<string, string[]>,
  todayKey: string = getLocalDateKey()
): number {
  let streak = 0;
  let cursor = todayKey;

  // If user has not read today yet, allow active streak continuing from yesterday
  if ((dailyHistory[cursor]?.length ?? 0) === 0) {
    cursor = getPreviousDateKey(cursor);
  }

  while ((dailyHistory[cursor]?.length ?? 0) > 0) {
    streak += 1;
    cursor = getPreviousDateKey(cursor);
    if (streak > 3650) break;
  }

  return streak;
}

export function calculateGoalCompletionPercent(readToday: number, dailyGoal: number): number {
  if (dailyGoal <= 0) return 0;
  const raw = Math.round((readToday / dailyGoal) * 100);
  return Math.max(0, Math.min(100, raw));
}

export function calculatePlanProgressPercent(
  enrollment: ReadingPlanEnrollment | undefined,
  totalSessions: number
): number {
  if (!enrollment || totalSessions <= 0) return 0;
  const clamped = Math.min(enrollment.completedSessions, totalSessions);
  return Math.round((clamped / totalSessions) * 100);
}

export function filterBookmarksByCollection(
  bookmarks: SavedAyah[],
  collection: BookmarkCollection | 'all'
): SavedAyah[] {
  if (collection === 'all') return bookmarks;
  return bookmarks.filter((item) => item.collection === collection);
}
