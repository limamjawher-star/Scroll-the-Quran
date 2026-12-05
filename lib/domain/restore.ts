import {referenceCatalog,type ReferenceSource} from '../quran/reference-catalog';
import type {
  AyatiLocalSnapshot,
  DeletionTombstones,
  SavedAyah,
  ReflectionEntry,
  ReadingPlanEnrollment,
} from '../storage/types';
import {
  emptyDeletions,
  pickLaterStamp,
  pruneEmptyDeletions,
  sanitizeDeletions,
} from '../storage/tombstones';
import { emptyLibrary, PLAN_IDS, type PlanId, type LibraryState } from './library';

export const MAX_IMPORT_BYTES = 4 * 1024 * 1024;
export type ConflictChoice = 'local' | 'incoming';
export type RestoreData = Pick<
  AyatiLocalSnapshot,
  'progress' | 'bookmarks' | 'reflections' | 'planEnrollments'
> & { library: LibraryState; deletions?: DeletionTombstones };
export type RestoreConflict = {
  kind: 'bookmark' | 'reflection' | 'plan' | 'review' | 'collection' | 'legacy-plan';
  key: string;
};
export type RestorePreview = {
  base: AyatiLocalSnapshot;
  result: AyatiLocalSnapshot;
  conflicts: RestoreConflict[];
  added: {
    bookmarks: number;
    reflections: number;
    reviews: number;
    collections: number;
    visits: number;
  };
};

const fail = (): never => {
  throw new Error('Invalid or unsupported AYATI backup');
};

function object(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return fail();
  return v as Record<string, unknown>;
}

function str(v: unknown, max: number): string {
  if (typeof v !== 'string' || !v.length || v.length > max) return fail();
  return v;
}

function int(v: unknown, max: number, min = 0): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) return fail();
  return v;
}

function date(v: unknown): string {
  const s = str(v, 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(s) ||
    !Number.isFinite(Date.parse(s)) ||
    new Date(s).toISOString().slice(0, 10) !== s
  ) {
    return fail();
  }
  return s;
}

function stamp(v: unknown): string {
  const s = str(v, 40);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return date(s);
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(s) ||
    !Number.isFinite(Date.parse(s))
  ) {
    return fail();
  }
  date(s.slice(0, 10));
  return s;
}

function arr(v: unknown, max: number): unknown[] {
  if (!Array.isArray(v) || v.length > max) return fail();
  return v;
}

function unique<T>(items: T[], key: (v: T) => string): T[] {
  if (new Set(items.map(key)).size !== items.length) return fail();
  return items;
}

function union<T>(a: T[], b: T[]): T[] {
  return [...new Set([...a, ...b])];
}

export function parseRestoreFile(text: string, adapter: ReferenceSource): RestoreData {
  if (new TextEncoder().encode(text).byteLength > MAX_IMPORT_BYTES) return fail();
  const root = object(JSON.parse(text));
  const wrapped = root.format === 'ayati-backup-v1';
  const raw = wrapped ? object(root.snapshot) : root;
  if (
    raw.schemaVersion !== 2 ||
    !raw.preferences ||
    typeof raw.preferences !== 'object' ||
    Array.isArray(raw.preferences)
  ) {
    return fail();
  }
  if (wrapped && typeof root.includesReflections !== 'boolean') return fail();

  const refs = referenceCatalog(adapter);
  const reference = (v: unknown) => {
    const id = str(v, 8);
    const a = refs.getReference(id);
    if (!a) return fail();
    return a;
  };
  const refList = (v: unknown) => unique(arr(v, 6236).map((x) => reference(x).id), (x) => x);
  const rowRef = (r: Record<string, unknown>) => {
    const a = reference(r.ayahId);
    if (r.surahNumber !== a.surahNumber || r.ayahNumber !== a.ayahNumber) return fail();
    return { ayahId: a.id, surahNumber: a.surahNumber, ayahNumber: a.ayahNumber };
  };

  const p = object(raw.progress);
  const position = reference(p.lastAyahId);
  if (p.lastSurahNumber !== position.surahNumber || p.lastAyahNumber !== position.ayahNumber) {
    return fail();
  }
  const daily = Object.entries(object(p.dailyHistory));
  if (daily.length > 10000) return fail();

  const progress = {
    lastAyahId: position.id,
    lastSurahNumber: position.surahNumber,
    lastAyahNumber: position.ayahNumber,
    updatedAt: stamp(p.updatedAt),
    dailyHistory: Object.fromEntries(daily.map(([d, v]) => [date(d), refList(v)])),
    visitedAyahIds: refList(p.visitedAyahIds),
  };

  const bookmarks = unique(
    arr(raw.bookmarks, 6236).map((v) => {
      const r = object(v);
      const collection = r.collection;
      if (collection !== 'favorites' && collection !== 'study' && collection !== 'memorize') {
        return fail();
      }
      return { ...rowRef(r), collection, createdAt: stamp(r.createdAt) } satisfies SavedAyah;
    }),
    (r) => r.ayahId
  );

  const reflections = unique(
    arr(raw.reflections, 6236).map((v) => {
      const r = object(v);
      return {
        ...rowRef(r),
        id: str(r.id, 160),
        body: str(r.body, 100000),
        createdAt: stamp(r.createdAt),
        updatedAt: stamp(r.updatedAt),
      } satisfies ReflectionEntry;
    }),
    (r) => r.ayahId
  );
  unique(reflections, (r) => r.id);
  if (wrapped && root.includesReflections === false && reflections.length) return fail();

  const planEnrollments = unique(
    arr(raw.planEnrollments, 100).map((v) => {
      const r = object(v);
      return {
        planId: str(r.planId, 120),
        completedSessions: int(r.completedSessions, 10000),
        startedAt: stamp(r.startedAt),
        lastSessionAt: stamp(r.lastSessionAt),
      } satisfies ReadingPlanEnrollment;
    }),
    (r) => r.planId
  );

  const library = raw.library === undefined ? emptyLibrary() : object(raw.library);
  const plans = unique(
    arr(library.plans, 4).map((v) => {
      const r = object(v);
      const id = r.id as PlanId;
      if (!PLAN_IDS.includes(id)) return fail();
      const max = Number(id.split('-')[1]);
      const completed = int(r.completed, max);
      if (r.opened !== null && (r.opened !== completed || completed === max)) return fail();
      return { id, completed, opened: r.opened === null ? null : completed };
    }),
    (r) => r.id
  );

  const reviews = unique(
    arr(library.reviews, 6236).map((v) => {
      const r = object(v);
      return {
        ayahId: reference(r.ayahId).id,
        due: date(r.due),
        stage: int(r.stage, 5),
        reviews: int(r.reviews, 1000000),
      };
    }),
    (r) => r.ayahId
  );

  const bookmarked = new Set(bookmarks.map((r) => r.ayahId));
  const collections = unique(
    arr(library.collections, 50).map((v) => {
      const r = object(v);
      const id = str(r.id, 87);
      const name = str(r.name, 60);
      if (!/^custom-[a-zA-Z0-9-]{1,80}$/.test(id) || !name.trim() || name !== name.trim()) {
        return fail();
      }
      const ayahIds = refList(r.ayahIds);
      if (ayahIds.some((a) => !bookmarked.has(a))) return fail();
      return { id, name, ayahIds };
    }),
    (r) => r.id
  );
  unique(collections, (r) => r.name.toLowerCase());

  let deletions: DeletionTombstones | undefined;
  if (raw.deletions !== undefined) {
    const rawDel = object(raw.deletions);
    const parseAyahBucket = (v: unknown): Record<string, string> => {
      if (v === undefined) return {};
      const entries = Object.entries(object(v));
      if (entries.length > 6236) return fail();
      return Object.fromEntries(entries.map(([k, ts]) => [reference(k).id, stamp(ts)]));
    };
    const parseCollectionBucket = (v: unknown): Record<string, string> => {
      if (v === undefined) return {};
      const entries = Object.entries(object(v));
      if (entries.length > 1000) return fail();
      return Object.fromEntries(
        entries.map(([k, ts]) => {
          const id = str(k, 87);
          if (!/^custom-[a-zA-Z0-9-]{1,80}$/.test(id)) return fail();
          return [id, stamp(ts)];
        })
      );
    };
    const parsed: DeletionTombstones = {
      bookmarks: parseAyahBucket(rawDel.bookmarks),
      reflections: parseAyahBucket(rawDel.reflections),
      reviews: parseAyahBucket(rawDel.reviews),
      collections: parseCollectionBucket(rawDel.collections),
    };
    if (wrapped && root.includesReflections === false && Object.keys(parsed.reflections).length > 0) {
      return fail();
    }
    deletions = pruneEmptyDeletions(parsed);
  }

  return {
    progress,
    bookmarks,
    reflections,
    planEnrollments,
    library: { plans, reviews, collections },
    ...(deletions ? { deletions } : {}),
  };
}

// Object property insertion order is not a semantic change in a JSON backup.
function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
    const row = v as Record<string, unknown>;
    return Object.fromEntries(Object.keys(row).sort().map((k) => [k, row[k]]));
  });
}

function mergeWithTombstones<T>(opts: {
  local: T[];
  remote: T[];
  localTombstones: Record<string, string>;
  remoteTombstones: Record<string, string>;
  key: (r: T) => string;
  timestampOf?: (r: T) => string;
  kind: RestoreConflict['kind'];
  choice: ConflictChoice;
  conflicts: RestoreConflict[];
}): { rows: T[]; tombstones: Record<string, string>; addedCount: number } {
  const {
    local,
    remote,
    localTombstones,
    remoteTombstones,
    key,
    timestampOf,
    kind,
    choice,
    conflicts,
  } = opts;

  const localMap = new Map(local.map((r) => [key(r), r]));
  const remoteMap = new Map(remote.map((r) => [key(r), r]));
  const allKeys = new Set<string>([
    ...localMap.keys(),
    ...remoteMap.keys(),
    ...Object.keys(localTombstones),
    ...Object.keys(remoteTombstones),
  ]);

  const resultMap = new Map<string, T>();
  const tombstones: Record<string, string> = {};
  let addedCount = 0;

  for (const id of allKeys) {
    const localRow = localMap.get(id);
    const remoteRow = remoteMap.get(id);
    const localDel = localTombstones[id];
    const remoteDel = remoteTombstones[id];

    if (localRow !== undefined && remoteRow !== undefined) {
      if (canonicalJson(localRow) === canonicalJson(remoteRow)) {
        resultMap.set(id, localRow);
      } else {
        conflicts.push({ kind, key: id });
        resultMap.set(id, choice === 'incoming' ? remoteRow : localRow);
      }
      continue;
    }

    if (localRow !== undefined && remoteRow === undefined) {
      if (remoteDel !== undefined) {
        const localTs = timestampOf ? timestampOf(localRow) : undefined;
        if (localTs && Date.parse(localTs) > Date.parse(remoteDel)) {
          // Local record was created/updated strictly after the remote deletion.
          resultMap.set(id, localRow);
        } else {
          conflicts.push({ kind, key: id });
          if (choice === 'incoming') {
            tombstones[id] = remoteDel;
          } else {
            resultMap.set(id, localRow);
          }
        }
      } else {
        resultMap.set(id, localRow);
      }
      continue;
    }

    if (localRow === undefined && remoteRow !== undefined) {
      if (localDel !== undefined) {
        const remoteTs = timestampOf ? timestampOf(remoteRow) : undefined;
        if (remoteTs && Date.parse(remoteTs) > Date.parse(localDel)) {
          // Incoming record was created/updated strictly after this device deleted it.
          resultMap.set(id, remoteRow);
          addedCount += 1;
        } else {
          // Ordinary 'local' merge suppresses resurrection of deleted records.
          conflicts.push({ kind, key: id });
          if (choice === 'incoming') {
            resultMap.set(id, remoteRow);
            addedCount += 1;
          } else {
            tombstones[id] = localDel;
          }
        }
      } else {
        resultMap.set(id, remoteRow);
        addedCount += 1;
      }
      continue;
    }

    // Deleted on at least one side, absent live on both sides.
    if (localDel !== undefined && remoteDel !== undefined) {
      tombstones[id] = pickLaterStamp(localDel, remoteDel);
    } else if (localDel !== undefined) {
      tombstones[id] = localDel;
    } else if (remoteDel !== undefined) {
      tombstones[id] = remoteDel;
    }
  }

  return { rows: [...resultMap.values()], tombstones, addedCount };
}

export function previewRestore(
  base: AyatiLocalSnapshot,
  incoming: RestoreData,
  choice: ConflictChoice
): RestorePreview {
  const conflicts: RestoreConflict[] = [];
  const mergePlain = <T>(
    local: T[],
    remote: T[],
    key: (r: T) => string,
    kind: RestoreConflict['kind']
  ): T[] => {
    const map = new Map(local.map((r) => [key(r), r]));
    for (const row of remote) {
      const id = key(row);
      const old = map.get(id);
      if (old === undefined) map.set(id, row);
      else if (canonicalJson(old) !== canonicalJson(row)) {
        conflicts.push({ kind, key: id });
        if (choice === 'incoming') map.set(id, row);
      }
    }
    return [...map.values()];
  };

  const l = base.library ?? emptyLibrary();
  const r = incoming.library;
  const localDel = base.deletions ? sanitizeDeletions(base.deletions) : emptyDeletions();
  const remoteDel = incoming.deletions ? sanitizeDeletions(incoming.deletions) : emptyDeletions();

  const bookmarkMerge = mergeWithTombstones({
    local: base.bookmarks,
    remote: incoming.bookmarks,
    localTombstones: localDel.bookmarks,
    remoteTombstones: remoteDel.bookmarks,
    key: (x) => x.ayahId,
    timestampOf: (x) => x.createdAt,
    kind: 'bookmark',
    choice,
    conflicts,
  });

  const reflectionMerge = mergeWithTombstones({
    local: base.reflections,
    remote: incoming.reflections,
    localTombstones: localDel.reflections,
    remoteTombstones: remoteDel.reflections,
    key: (x) => x.ayahId,
    timestampOf: (x) => x.updatedAt,
    kind: 'reflection',
    choice,
    conflicts,
  });
  unique(reflectionMerge.rows, (x) => x.id);

  const plans = mergePlain(l.plans, r.plans, (x) => x.id, 'plan');

  const reviewMerge = mergeWithTombstones({
    local: l.reviews,
    remote: r.reviews,
    localTombstones: localDel.reviews,
    remoteTombstones: remoteDel.reviews,
    key: (x) => x.ayahId,
    kind: 'review',
    choice,
    conflicts,
  });

  const collectionMerge = mergeWithTombstones({
    local: l.collections,
    remote: r.collections,
    localTombstones: localDel.collections,
    remoteTombstones: remoteDel.collections,
    key: (x) => x.id,
    kind: 'collection',
    choice,
    conflicts,
  });

  const bookmarkedIds = new Set(bookmarkMerge.rows.map((b) => b.ayahId));
  const collections = collectionMerge.rows.map((c) => ({
    ...c,
    ayahIds: c.ayahIds.filter((id) => bookmarkedIds.has(id)),
  }));

  // Different collection IDs with the same display name are ambiguous. Stop rather than silently rename or drop.
  if (
    collections.length > 50 ||
    new Set(collections.map((c) => c.name.toLowerCase())).size !== collections.length
  ) {
    throw Error('Collection name conflict or limit exceeded');
  }

  const dayHistory = { ...base.progress.dailyHistory };
  for (const [day, ids] of Object.entries(incoming.progress.dailyHistory)) {
    dayHistory[day] = union(dayHistory[day] ?? [], ids);
  }
  const visitedAyahIds = union(base.progress.visitedAyahIds, incoming.progress.visitedAyahIds);

  const mergedDeletions = pruneEmptyDeletions({
    bookmarks: bookmarkMerge.tombstones,
    reflections: reflectionMerge.tombstones,
    reviews: reviewMerge.tombstones,
    collections: collectionMerge.tombstones,
  });

  const result: AyatiLocalSnapshot = {
    ...base,
    bookmarks: bookmarkMerge.rows,
    reflections: reflectionMerge.rows,
    progress: { ...base.progress, dailyHistory: dayHistory, visitedAyahIds },
    planEnrollments: mergePlain(
      base.planEnrollments,
      incoming.planEnrollments,
      (x) => x.planId,
      'legacy-plan'
    ),
    library: { plans, reviews: reviewMerge.rows, collections },
  };
  if (mergedDeletions) {
    result.deletions = mergedDeletions;
  } else {
    delete result.deletions;
  }

  return {
    base,
    result,
    conflicts,
    added: {
      bookmarks: bookmarkMerge.addedCount,
      reflections: reflectionMerge.addedCount,
      reviews: reviewMerge.addedCount,
      collections: collectionMerge.addedCount,
      visits: visitedAyahIds.length - base.progress.visitedAyahIds.length,
    },
  };
}

export function applyRestorePreview(
  current: AyatiLocalSnapshot,
  preview: RestorePreview
): AyatiLocalSnapshot {
  return current === preview.base ? preview.result : current;
}
