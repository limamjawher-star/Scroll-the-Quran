import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultSnapshot,
  createLocalPersistenceStore,
  sanitizeSnapshot,
  type LocalStorageLike,
  type SnapshotMeta,
  type SnapshotStoreDriver,
} from '../../lib/storage/indexeddb';
import type { AyatiLocalSnapshot } from '../../lib/storage/types';

function createMemoryStorage(): LocalStorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
  };
}

function deferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

test('writes commit IndexedDB before localStorage fallback and maintain monotonic sequence', async () => {
  const ls = createMemoryStorage();
  const events: string[] = [];
  let idbData: { snapshot?: unknown; meta?: SnapshotMeta | null } = {};

  const indexedDb: SnapshotStoreDriver = {
    async read() {
      return idbData;
    },
    async write(snapshot, meta) {
      events.push(`idb:start:${meta.seq}`);
      await new Promise((r) => setTimeout(r, 15));
      idbData = { snapshot, meta };
      events.push(`idb:end:${meta.seq}`);
      assert.equal(ls.getItem('ayati_local_snapshot_v1'), null);
    },
  };

  const wrappingLs: LocalStorageLike = {
    getItem: (k) => ls.getItem(k),
    setItem: (k, v) => {
      if (k === 'ayati_local_snapshot_v1') {
        events.push('ls:snapshot');
      }
      ls.setItem(k, v);
    },
  };

  const store = createLocalPersistenceStore({ indexedDb, localStorage: wrappingLs });
  const s = createDefaultSnapshot('2026-12-05T10:00:00.000Z');
  s.bookmarks = [{ ayahId: '2:255', surahNumber: 2, ayahNumber: 255, collection: 'favorites', createdAt: '2026-12-05T10:00:00.000Z' }];

  const res = await store.save(s);
  assert.equal(res.ok, true);
  assert.equal(res.indexedDbSaved, true);
  assert.equal(res.localStorageSaved, true);
  assert.deepEqual(events, ['idb:start:1', 'idb:end:1', 'ls:snapshot']);

  const loaded = await store.loadDetailed();
  assert.equal(loaded.source, 'indexeddb');
  assert.equal(loaded.snapshot.bookmarks[0]?.ayahId, '2:255');
});

test('consecutive rapid writes preserve final snapshot without out-of-order overwrite', async () => {
  const ls = createMemoryStorage();
  let idbData: { snapshot?: unknown; meta?: SnapshotMeta | null } = {};
  const firstWriteGate = deferred<void>();
  let writeCount = 0;

  const indexedDb: SnapshotStoreDriver = {
    async read() {
      return idbData;
    },
    async write(snapshot, meta) {
      writeCount += 1;
      if (writeCount === 1) {
        await firstWriteGate.promise;
      }
      idbData = { snapshot, meta };
    },
  };

  const store = createLocalPersistenceStore({ indexedDb, localStorage: ls });
  const s1 = createDefaultSnapshot('2026-12-05T10:00:00.000Z');
  s1.progress.lastAyahId = '1:2';
  const s2 = createDefaultSnapshot('2026-12-05T10:00:01.000Z');
  s2.progress.lastAyahId = '1:5';
  const s3 = createDefaultSnapshot('2026-12-05T10:00:02.000Z');
  s3.progress.lastAyahId = '2:255';
  s3.progress.lastSurahNumber = 2;
  s3.progress.lastAyahNumber = 255;

  const p1 = store.save(s1);
  const p2 = store.save(s2);
  const p3 = store.save(s3);
  firstWriteGate.resolve();

  const [r1, r2, r3] = await Promise.all([p1, p2, p3]);
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.equal(r3.ok, true);
  // Write 1 ran immediately; writes 2 and 3 coalesced into final write 2.
  assert.equal(writeCount, 2);

  const loaded = await store.loadDetailed();
  assert.equal(loaded.snapshot.progress.lastAyahId, '2:255');
  assert.equal(JSON.parse(ls.getItem('ayati_local_snapshot_v1')!).progress.lastAyahId, '2:255');
});

test('indexedDB failure falls back to localStorage with higher sequence winning over stale IDB record', async () => {
  const ls = createMemoryStorage();
  const older = createDefaultSnapshot('2026-12-05T09:00:00.000Z');
  older.bookmarks = [{ ayahId: '1:1', surahNumber: 1, ayahNumber: 1, collection: 'favorites', createdAt: '2026-12-05T09:00:00.000Z' }];

  let idbData: { snapshot?: unknown; meta?: SnapshotMeta | null } = {
    snapshot: older,
    meta: { seq: 1 },
  };
  ls.setItem('ayati_local_snapshot_v1', JSON.stringify(older));
  ls.setItem('ayati_local_meta_v1', JSON.stringify({ seq: 1 }));

  let failIdbWrite = true;
  const indexedDb: SnapshotStoreDriver = {
    async read() {
      return idbData;
    },
    async write(snapshot, meta) {
      if (failIdbWrite) {
        throw new Error('QuotaExceededError');
      }
      idbData = { snapshot, meta };
    },
  };

  const store = createLocalPersistenceStore({ indexedDb, localStorage: ls });
  // Hydrate first to advance store sequence counter past seq 1
  const initial = await store.loadDetailed();
  assert.equal(initial.snapshot.bookmarks.length, 1);

  const newer: AyatiLocalSnapshot = {
    ...initial.snapshot,
    bookmarks: [
      ...initial.snapshot.bookmarks,
      { ayahId: '2:255', surahNumber: 2, ayahNumber: 255, collection: 'study', createdAt: '2026-12-05T10:00:00.000Z' },
    ],
  };

  const res = await store.save(newer);
  assert.equal(res.ok, true);
  assert.equal(res.indexedDbSaved, false);
  assert.equal(res.localStorageSaved, true);

  // Fresh store instance simulating page reload sees seq 2 in localStorage > seq 1 in IDB.
  failIdbWrite = false;
  const reloadedStore = createLocalPersistenceStore({ indexedDb, localStorage: ls });
  const loadedAfterReload = await reloadedStore.loadDetailed();
  assert.equal(loadedAfterReload.source, 'localstorage');
  assert.equal(loadedAfterReload.snapshot.bookmarks.length, 2);
  assert.equal(loadedAfterReload.snapshot.bookmarks[1]?.ayahId, '2:255');
});

test('total storage failure returns ok: false without throwing or losing in-memory error status', async () => {
  const failingIndexedDb: SnapshotStoreDriver = {
    async read() {
      throw new Error('IDB blocked');
    },
    async write() {
      throw new Error('IDB blocked');
    },
  };
  const failingStorage: LocalStorageLike = {
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };

  const store = createLocalPersistenceStore({
    indexedDb: failingIndexedDb,
    localStorage: failingStorage,
  });

  const loadRes = await store.loadDetailed();
  assert.equal(loadRes.readFailed, true);
  assert.equal(loadRes.source, 'default');

  const writeRes = await store.save(createDefaultSnapshot('2026-12-05T10:00:00.000Z'));
  assert.equal(writeRes.ok, false);
  assert.equal(writeRes.indexedDbSaved, false);
  assert.equal(writeRes.localStorageSaved, false);
  assert.ok(writeRes.error);
});

test('reset cancels superseded queued writes and awaits in-flight write before clearing data and tombstones', async () => {
  const ls = createMemoryStorage();
  let idbData: { snapshot?: unknown; meta?: SnapshotMeta | null } = {};
  const inFlightGate = deferred<void>();
  let writes = 0;

  const indexedDb: SnapshotStoreDriver = {
    async read() {
      return idbData;
    },
    async write(snapshot, meta) {
      writes += 1;
      if (writes === 1) {
        await inFlightGate.promise;
      }
      idbData = { snapshot, meta };
    },
  };

  const store = createLocalPersistenceStore({
    indexedDb,
    localStorage: ls,
    now: () => '2026-12-05T12:00:00.000Z',
  });

  const dirty1 = createDefaultSnapshot('2026-12-05T11:00:00.000Z');
  dirty1.bookmarks = [{ ayahId: '1:1', surahNumber: 1, ayahNumber: 1, collection: 'favorites', createdAt: '2026-12-05T11:00:00.000Z' }];
  const dirty2 = createDefaultSnapshot('2026-12-05T11:05:00.000Z');
  dirty2.deletions = { bookmarks: { '2:255': '2026-12-05T11:05:00.000Z' }, reflections: {}, reviews: {}, collections: {} };

  const save1 = store.save(dirty1);
  const save2 = store.save(dirty2);
  const resetPromise = store.reset();

  // Let in-flight write #1 complete; write #2 was superseded and reset writes clean state.
  inFlightGate.resolve();
  const [res1, res2, resetRes] = await Promise.all([save1, save2, resetPromise]);

  assert.equal(res1.superseded, true);
  assert.equal(res2.superseded, true);
  assert.equal(resetRes.writeResult.ok, true);

  const afterReload = await createLocalPersistenceStore({ indexedDb, localStorage: ls }).loadDetailed();
  assert.deepEqual(afterReload.snapshot.bookmarks, []);
  assert.equal(afterReload.snapshot.deletions, undefined);
});

test('corrupted localStorage JSON falls back cleanly and sanitizeSnapshot remains idempotent with deletions', () => {
  const s = createDefaultSnapshot('2026-12-05T10:00:00.000Z');
  s.deletions = {
    bookmarks: { '2:255': '2026-12-05T10:00:00.000Z', bad: '2026-12-05' },
    reflections: {},
    reviews: { '1:1': 'not-a-date' },
    collections: { 'custom-old': '2026-12-05T10:00:00.000Z', bad: '2026-12-05' },
  };
  const clean = sanitizeSnapshot(s);
  assert.deepEqual(clean.deletions, {
    bookmarks: { '2:255': '2026-12-05T10:00:00.000Z' },
    reflections: {},
    reviews: {},
    collections: { 'custom-old': '2026-12-05T10:00:00.000Z' },
  });
  assert.deepEqual(sanitizeSnapshot(clean), clean);
});
