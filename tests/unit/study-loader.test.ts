import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  clearStudyResourceCache,
  getStudyResourceCacheSize,
  isApprovedStudyPath,
  loadVerifiedStudyResource,
  MAX_CORPUS_CHAPTER_BYTES,
  MAX_STUDY_CACHE_ENTRIES,
  MAX_TAFSIR_CHAPTER_BYTES,
  resolveTrustedStudyEntry,
  StudyLoadError,
  type StudyChapterManifestEntry,
  type StudyPackManifest,
} from '../../lib/quran/load-study-resource';
import { CORPUS_SOURCE, parseCorpusVerse } from '../../lib/quran/study-resources';
import trustedManifest from '../../lib/quran/study-pack-manifest.json';

function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function makeTafsirPayload(surah: number, sourceSha = 'b'.repeat(64)) {
  return {
    surah,
    source: {
      key: 'arabic_moyassar' as const,
      provider: 'QuranEnc.com' as const,
      edition: {
        version: '1.0.1',
        publisher: 'King Fahd Complex for Printing the Holy Quran in Madinah',
      },
      sha256: sourceSha,
    },
    records: {
      [`${surah}:1`]: {
        translation: `Synthetic tafsir fixture ${surah}:1`,
        footnotes: `Synthetic footnote ${surah}:1`,
      },
    },
  };
}

function makeCorpusPayload(surah: number, sourceSha = 'c'.repeat(64)) {
  return {
    surah,
    source: {
      version: CORPUS_SOURCE.version,
      gitBlob: CORPUS_SOURCE.blob,
      sha256: sourceSha,
      notice: 'Synthetic fixture only: Copyright (C) 2011 Kais Dukes',
    },
    records: {
      [`${surah}:1`]: [
        { word: 1, segment: 1, form: 'TEST', tag: 'N', features: 'STEM|POS:N' },
      ],
    },
  };
}

function createSyntheticManifest(
  tafsirChapters: StudyChapterManifestEntry[],
  corpusChapters: StudyChapterManifestEntry[],
): StudyPackManifest {
  return {
    schemaVersion: 1,
    resources: {
      tafsir: {
        resourceType: 'tafsir',
        sourceId: 'arabic_moyassar',
        version: '1.0.1',
        provider: 'QuranEnc.com',
        publisher: 'King Fahd Complex for Printing the Holy Quran in Madinah',
        coverageVerses: 6236,
        chapterCount: tafsirChapters.length,
        maxChapterBytes: MAX_TAFSIR_CHAPTER_BYTES,
        chapters: tafsirChapters,
      },
      corpus: {
        resourceType: 'corpus',
        sourceId: 'quranic-corpus-v0.4',
        version: '0.4',
        provider: 'Quranic Arabic Corpus',
        author: 'Kais Dukes',
        gitBlob: CORPUS_SOURCE.blob,
        sourceSha256: 'c'.repeat(64),
        coverageVerses: 6236,
        totalSegments: 128219,
        chapterCount: corpusChapters.length,
        maxChapterBytes: MAX_CORPUS_CHAPTER_BYTES,
        chapters: corpusChapters,
      },
    },
  };
}

function makeSyntheticFixture(
  resourceType: 'tafsir' | 'corpus',
  surah: number,
  bodyOverride?: Uint8Array,
) {
  const payload =
    resourceType === 'tafsir' ? makeTafsirPayload(surah) : makeCorpusPayload(surah);
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const entry: StudyChapterManifestEntry = {
    resourceType,
    surah,
    path:
      resourceType === 'tafsir'
        ? `/data/study/tafsir/arabic_moyassar/${surah}.json`
        : `/data/study/corpus/${surah}.json`,
    bytes: bytes.length,
    sha256: sha256(bytes),
    version: resourceType === 'tafsir' ? '1.0.1' : '0.4',
    sourceId: resourceType === 'tafsir' ? 'arabic_moyassar' : 'quranic-corpus-v0.4',
    sourceSha256: resourceType === 'tafsir' ? 'b'.repeat(64) : 'c'.repeat(64),
  };
  const manifest = createSyntheticManifest(
    resourceType === 'tafsir' ? [entry] : [],
    resourceType === 'corpus' ? [entry] : [],
  );
  const responseBytes = bodyOverride ?? bytes;
  return { entry, manifest, bytes: responseBytes };
}

function mockFetch(
  bytes: Uint8Array,
  overrides: {
    status?: number;
    redirected?: boolean;
    type?: ResponseType;
    url?: string;
    contentLength?: string | null;
    rejectWith?: Error;
  } = {},
): typeof fetch {
  return (async (input) => {
    if (overrides.rejectWith) {
      throw overrides.rejectWith;
    }
    const headers = new Headers();
    if (overrides.contentLength !== undefined) {
      if (overrides.contentLength !== null) {
        headers.set('content-length', overrides.contentLength);
      }
    } else {
      headers.set('content-length', String(bytes.byteLength));
    }

    const bodyCopy = bytes.slice().buffer;
    const response = {
      ok: (overrides.status ?? 200) >= 200 && (overrides.status ?? 200) < 300,
      status: overrides.status ?? 200,
      redirected: overrides.redirected ?? false,
      type: overrides.type ?? 'basic',
      url: overrides.url ?? `https://ayati.test${String(input)}`,
      headers,
      arrayBuffer: async () => bodyCopy,
    } as unknown as Response;
    return response;
  }) as typeof fetch;
}

test('committed manifest has complete 114 tafsir + 114 corpus coverage within size limits', () => {
  const m = trustedManifest as StudyPackManifest;
  assert.equal(m.schemaVersion, 1);
  assert.equal(m.resources.tafsir.chapters.length, 114);
  assert.equal(m.resources.corpus.chapters.length, 114);

  for (let surah = 1; surah <= 114; surah++) {
    const t = resolveTrustedStudyEntry('tafsir', surah, m);
    const c = resolveTrustedStudyEntry('corpus', surah, m);
    assert.ok(t.bytes > 0 && t.bytes <= MAX_TAFSIR_CHAPTER_BYTES);
    assert.ok(c.bytes > 0 && c.bytes <= MAX_CORPUS_CHAPTER_BYTES);
  }
});

test('loads valid tafsir and corpus chapters with SHA-256 verification and preserves attributions', async () => {
  const tafsir = makeSyntheticFixture('tafsir', 1);
  const loadedTafsir = await loadVerifiedStudyResource('tafsir', 1, {
    manifest: tafsir.manifest,
    fetchImpl: mockFetch(tafsir.bytes),
    bypassCache: true,
  });
  assert.equal(loadedTafsir.packSha256, tafsir.entry.sha256);
  assert.equal(loadedTafsir.sourceSha256, tafsir.entry.sourceSha256);
  assert.equal(loadedTafsir.data.records['1:1'].footnotes, 'Synthetic footnote 1:1');
  assert.equal(
    loadedTafsir.data.source.edition.publisher,
    'King Fahd Complex for Printing the Holy Quran in Madinah',
  );

  const corpus = makeSyntheticFixture('corpus', 1);
  const loadedCorpus = await loadVerifiedStudyResource('corpus', 1, {
    manifest: corpus.manifest,
    fetchImpl: mockFetch(corpus.bytes),
    bypassCache: true,
  });
  assert.equal(loadedCorpus.packSha256, corpus.entry.sha256);
  const parsedVerse = parseCorpusVerse(loadedCorpus.data, 1, 1);
  assert.equal(parsedVerse.segments.length, 1);
  assert.match(parsedVerse.notice, /Copyright \(C\) 2011 Kais Dukes/);
});

test('rejects invalid paths, traversal attempts, and non-canonical references', () => {
  assert.equal(isApprovedStudyPath('tafsir', 1, '/data/study/tafsir/arabic_moyassar/1.json'), true);
  assert.equal(isApprovedStudyPath('tafsir', 1, '/data/study/tafsir/arabic_moyassar/2.json'), false);
  assert.equal(isApprovedStudyPath('tafsir', 1, '/data/study/tafsir/arabic_moyassar/../1.json'), false);
  assert.equal(isApprovedStudyPath('corpus', 1, '//evil.test/1.json'), false);
  assert.equal(isApprovedStudyPath('corpus', 1, '/data/study/corpus/1.json?tamper=1'), false);
  assert.equal(isApprovedStudyPath('corpus', 1, '/data/study/corpus/1.json#frag'), false);

  assert.throws(
    () => resolveTrustedStudyEntry('tafsir', 0),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'invalid-reference',
  );
  assert.throws(
    () => resolveTrustedStudyEntry('corpus', 115),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'invalid-reference',
  );
});

test('rejects SHA-256 mismatch, byte-length mismatch, and Content-Length mismatch', async () => {
  const { entry, manifest, bytes } = makeSyntheticFixture('tafsir', 1);
  const tampered = bytes.slice();
  tampered[tampered.length - 5] ^= 0x01;

  await assert.rejects(
    () =>
      loadVerifiedStudyResource('tafsir', 1, {
        manifest,
        fetchImpl: mockFetch(tampered),
        bypassCache: true,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'integrity',
  );

  const shorter = bytes.slice(0, bytes.length - 1);
  await assert.rejects(
    () =>
      loadVerifiedStudyResource('tafsir', 1, {
        manifest,
        fetchImpl: mockFetch(shorter, { contentLength: String(entry.bytes) }),
        bypassCache: true,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'integrity',
  );

  await assert.rejects(
    () =>
      loadVerifiedStudyResource('tafsir', 1, {
        manifest,
        fetchImpl: mockFetch(bytes, { contentLength: String(entry.bytes + 1) }),
        bypassCache: true,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'integrity',
  );

  const oversizedManifest = createSyntheticManifest(
    [{ ...entry, bytes: MAX_TAFSIR_CHAPTER_BYTES + 1 }],
    [],
  );
  assert.throws(
    () => resolveTrustedStudyEntry('tafsir', 1, oversizedManifest),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'integrity',
  );
});

test('rejects corrupted JSON, invalid UTF-8 bytes, and wrong chapter identity even if manifest matches test bytes', async () => {
  const badUtf8 = new Uint8Array([0xff, 0xfe, 0xfd]);
  const badUtf8Entry: StudyChapterManifestEntry = {
    resourceType: 'tafsir',
    surah: 1,
    path: '/data/study/tafsir/arabic_moyassar/1.json',
    bytes: badUtf8.length,
    sha256: sha256(badUtf8),
    version: '1.0.1',
    sourceId: 'arabic_moyassar',
    sourceSha256: 'b'.repeat(64),
  };
  await assert.rejects(
    () =>
      loadVerifiedStudyResource('tafsir', 1, {
        manifest: createSyntheticManifest([badUtf8Entry], []),
        fetchImpl: mockFetch(badUtf8),
        bypassCache: true,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'integrity',
  );

  const invalidJson = new TextEncoder().encode('{"surah":1');
  const invalidJsonEntry: StudyChapterManifestEntry = {
    ...badUtf8Entry,
    bytes: invalidJson.length,
    sha256: sha256(invalidJson),
  };
  await assert.rejects(
    () =>
      loadVerifiedStudyResource('tafsir', 1, {
        manifest: createSyntheticManifest([invalidJsonEntry], []),
        fetchImpl: mockFetch(invalidJson),
        bypassCache: true,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'integrity',
  );

  const wrongChapter = new TextEncoder().encode(JSON.stringify(makeTafsirPayload(2)));
  const wrongChapterEntry: StudyChapterManifestEntry = {
    ...badUtf8Entry,
    bytes: wrongChapter.length,
    sha256: sha256(wrongChapter),
  };
  await assert.rejects(
    () =>
      loadVerifiedStudyResource('tafsir', 1, {
        manifest: createSyntheticManifest([wrongChapterEntry], []),
        fetchImpl: mockFetch(wrongChapter),
        bypassCache: true,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'integrity',
  );
});

test('rejects redirects, opaque responses, and response pathname mismatches', async () => {
  const { manifest, bytes } = makeSyntheticFixture('corpus', 1);

  await assert.rejects(
    () =>
      loadVerifiedStudyResource('corpus', 1, {
        manifest,
        fetchImpl: mockFetch(bytes, { redirected: true }),
        bypassCache: true,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'integrity',
  );

  await assert.rejects(
    () =>
      loadVerifiedStudyResource('corpus', 1, {
        manifest,
        fetchImpl: mockFetch(bytes, { type: 'opaque' }),
        bypassCache: true,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'integrity',
  );

  await assert.rejects(
    () =>
      loadVerifiedStudyResource('corpus', 1, {
        manifest,
        fetchImpl: mockFetch(bytes, { url: 'https://ayati.test/data/study/corpus/2.json' }),
        bypassCache: true,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'integrity',
  );
});

test('handles cancelled requests, offline errors, and unavailable crypto.subtle fail-closed', async () => {
  const { manifest, bytes } = makeSyntheticFixture('tafsir', 1);
  const preAborted = new AbortController();
  preAborted.abort();

  await assert.rejects(
    () =>
      loadVerifiedStudyResource('tafsir', 1, {
        manifest,
        signal: preAborted.signal,
        fetchImpl: mockFetch(bytes),
        bypassCache: true,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'cancelled',
  );

  const abortErr = new Error('Aborted');
  abortErr.name = 'AbortError';
  await assert.rejects(
    () =>
      loadVerifiedStudyResource('tafsir', 1, {
        manifest,
        fetchImpl: mockFetch(bytes, { rejectWith: abortErr }),
        bypassCache: true,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'cancelled',
  );

  await assert.rejects(
    () =>
      loadVerifiedStudyResource('tafsir', 1, {
        manifest,
        fetchImpl: mockFetch(bytes, { rejectWith: new TypeError('Failed to fetch') }),
        isOnline: () => false,
        bypassCache: true,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'offline',
  );

  await assert.rejects(
    () =>
      loadVerifiedStudyResource('tafsir', 1, {
        manifest,
        subtle: {} as SubtleCrypto,
        fetchImpl: mockFetch(bytes),
        bypassCache: true,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'crypto-unavailable',
  );
});

test('caches verified chapters in bounded 12-entry LRU cache and never caches failed verifications', async () => {
  clearStudyResourceCache();
  assert.equal(getStudyResourceCacheSize(), 0);

  const chapters: StudyChapterManifestEntry[] = [];
  const payloads = new Map<string, Uint8Array>();

  for (let surah = 1; surah <= MAX_STUDY_CACHE_ENTRIES + 1; surah++) {
    const bytes = new TextEncoder().encode(JSON.stringify(makeTafsirPayload(surah)));
    const entry: StudyChapterManifestEntry = {
      resourceType: 'tafsir',
      surah,
      path: `/data/study/tafsir/arabic_moyassar/${surah}.json`,
      bytes: bytes.length,
      sha256: sha256(bytes),
      version: '1.0.1',
      sourceId: 'arabic_moyassar',
      sourceSha256: 'b'.repeat(64),
    };
    chapters.push(entry);
    payloads.set(entry.path, bytes);
  }
  const manifest = createSyntheticManifest(chapters, []);

  // Failed verification must never enter cache
  let failedCalls = 0;
  const corrupted = payloads.get('/data/study/tafsir/arabic_moyassar/1.json')!.slice();
  corrupted[0] = 0x78;
  await assert.rejects(
    () =>
      loadVerifiedStudyResource('tafsir', 1, {
        manifest,
        useCache: true,
        fetchImpl: (async () => {
          failedCalls++;
          return await mockFetch(corrupted)('/data/study/tafsir/arabic_moyassar/1.json');
        }) as typeof fetch,
      }),
    (err: unknown) => err instanceof StudyLoadError && err.code === 'integrity',
  );
  assert.equal(failedCalls, 1);
  assert.equal(getStudyResourceCacheSize(), 0);

  let fetchCalls = 0;
  const cachedFetcher: typeof fetch = (async (input) => {
    fetchCalls++;
    const bytes = payloads.get(String(input))!;
    return await mockFetch(bytes)(input);
  }) as typeof fetch;

  // First load fetches & hashes; second load serves from cache without refetching
  const first = await loadVerifiedStudyResource('tafsir', 1, {
    manifest,
    useCache: true,
    fetchImpl: cachedFetcher,
  });
  assert.equal(first.fromCache, false);
  assert.equal(fetchCalls, 1);

  const hit = await loadVerifiedStudyResource('tafsir', 1, {
    manifest,
    useCache: true,
    fetchImpl: cachedFetcher,
  });
  assert.equal(hit.fromCache, true);
  assert.equal(fetchCalls, 1);

  // Fill remaining 11 slots (2..12), touch 1 again to keep it hot, then load 13 -> evicts 2
  for (let surah = 2; surah <= MAX_STUDY_CACHE_ENTRIES; surah++) {
    await loadVerifiedStudyResource('tafsir', surah, {
      manifest,
      useCache: true,
      fetchImpl: cachedFetcher,
    });
  }
  assert.equal(getStudyResourceCacheSize(), MAX_STUDY_CACHE_ENTRIES);

  await loadVerifiedStudyResource('tafsir', 1, {
    manifest,
    useCache: true,
    fetchImpl: cachedFetcher,
  });
  const callsBefore13 = fetchCalls;
  await loadVerifiedStudyResource('tafsir', 13, {
    manifest,
    useCache: true,
    fetchImpl: cachedFetcher,
  });
  assert.equal(getStudyResourceCacheSize(), MAX_STUDY_CACHE_ENTRIES);
  assert.equal(fetchCalls, callsBefore13 + 1);

  // Surah 1 stayed cached; Surah 2 was evicted and must re-fetch
  const stillHot = await loadVerifiedStudyResource('tafsir', 1, {
    manifest,
    useCache: true,
    fetchImpl: cachedFetcher,
  });
  assert.equal(stillHot.fromCache, true);
  assert.equal(fetchCalls, callsBefore13 + 1);

  const evicted = await loadVerifiedStudyResource('tafsir', 2, {
    manifest,
    useCache: true,
    fetchImpl: cachedFetcher,
  });
  assert.equal(evicted.fromCache, false);
  assert.equal(fetchCalls, callsBefore13 + 2);

  clearStudyResourceCache();
  assert.equal(getStudyResourceCacheSize(), 0);
});
