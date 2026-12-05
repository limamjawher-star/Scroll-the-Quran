import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGoalCompletionPercent,
  calculatePlanProgressPercent,
  calculateReadingStreak,
  filterBookmarksByCollection,
  recordAyahRead,
} from '../../lib/domain/journey';
import { createDefaultSnapshot } from '../../lib/storage/indexeddb';

test('recordAyahRead tracks unique ayahs per day without duplicating counts', () => {
  const base = createDefaultSnapshot('2026-12-03T10:00:00.000Z').progress;
  const step1 = recordAyahRead(base, 1, 1, '2026-12-03');
  const step2 = recordAyahRead(step1, 1, 2, '2026-12-03');
  const duplicate = recordAyahRead(step2, 1, 2, '2026-12-03');

  assert.deepEqual(duplicate.dailyHistory['2026-12-03'], ['1:1', '1:2']);
  assert.equal(duplicate.lastAyahId, '1:2');
  assert.equal(duplicate.visitedAyahIds.length, 2);
});

test('calculateReadingStreak counts consecutive active days accurately', () => {
  const history = {
    '2026-12-01': ['1:1'],
    '2026-12-02': ['1:2'],
    '2026-12-03': ['1:3'],
  };
  assert.equal(calculateReadingStreak(history, '2026-12-03'), 3);

  // Still preserves active streak if user has not yet read today (yesterday active)
  const yesterdayHistory = {
    '2026-12-01': ['1:1'],
    '2026-12-02': ['1:2'],
  };
  assert.equal(calculateReadingStreak(yesterdayHistory, '2026-12-03'), 2);

  // Broken streak returns 0
  const brokenHistory = {
    '2026-11-28': ['1:1'],
  };
  assert.equal(calculateReadingStreak(brokenHistory, '2026-12-03'), 0);
});

test('goal and plan completion percentages clamp cleanly between 0 and 100', () => {
  assert.equal(calculateGoalCompletionPercent(0, 5), 0);
  assert.equal(calculateGoalCompletionPercent(3, 5), 60);
  assert.equal(calculateGoalCompletionPercent(12, 5), 100);
  assert.equal(calculateGoalCompletionPercent(2, 0), 0);

  assert.equal(
    calculatePlanProgressPercent(
      {
        planId: 'plan-1',
        completedSessions: 7,
        startedAt: '2026-12-01',
        lastSessionAt: '2026-12-03',
      },
      7
    ),
    100
  );
  assert.equal(calculatePlanProgressPercent(undefined, 7), 0);
});

test('filterBookmarksByCollection filters accurately', () => {
  const bookmarks = [
    { ayahId: '1:1', surahNumber: 1, ayahNumber: 1, collection: 'favorites' as const, createdAt: '2026-12-01' },
    { ayahId: '2:1', surahNumber: 2, ayahNumber: 1, collection: 'study' as const, createdAt: '2026-12-02' },
    { ayahId: '112:1', surahNumber: 112, ayahNumber: 1, collection: 'memorize' as const, createdAt: '2026-12-03' },
  ];

  assert.equal(filterBookmarksByCollection(bookmarks, 'all').length, 3);
  assert.equal(filterBookmarksByCollection(bookmarks, 'study').length, 1);
  assert.equal(filterBookmarksByCollection(bookmarks, 'study')[0]?.ayahId, '2:1');
});
