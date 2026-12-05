import { CONTENT_SOURCE_REGISTRY } from './registry';
import type {
  AyahRecord,
  ContentSourceEntry,
  DiscoveryThemeId,
  QuranContentAdapter,
  ReadingPlanDefinition,
  SurahMetadata,
  WordAnalysisSlot,
} from './types';

function toArabicIndicDigits(value: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(value)
    .split('')
    .map((ch) => digits[Number(ch)] ?? ch)
    .join('');
}

const PHASE_1_SURAHS: SurahMetadata[] = [
  {
    number: 1,
    arabicName: 'الفاتحة',
    transliteration: 'Al-Fatihah',
    localizedName: { en: 'Al-Fatihah', ar: 'سورة الفاتحة', fr: 'Al-Fatihah' },
    revelationPlace: 'meccan',
    totalAyahCount: 7,
    phase1SlotCount: 7,
    juzStart: 1,
    themes: ['mercy', 'guidance', 'gratitude'],
  },
  {
    number: 2,
    arabicName: 'البقرة',
    transliteration: 'Al-Baqarah',
    localizedName: { en: 'Al-Baqarah', ar: 'سورة البقرة', fr: 'Al-Baqarah' },
    revelationPlace: 'medinan',
    totalAyahCount: 286,
    phase1SlotCount: 5,
    juzStart: 1,
    themes: ['guidance', 'patience', 'reflection'],
  },
  {
    number: 18,
    arabicName: 'الكهف',
    transliteration: 'Al-Kahf',
    localizedName: { en: 'Al-Kahf', ar: 'سورة الكهف', fr: 'Al-Kahf' },
    revelationPlace: 'meccan',
    totalAyahCount: 110,
    phase1SlotCount: 4,
    juzStart: 15,
    themes: ['guidance', 'patience', 'reflection'],
  },
  {
    number: 36,
    arabicName: 'يس',
    transliteration: 'Ya-Sin',
    localizedName: { en: 'Ya-Sin', ar: 'سورة يس', fr: 'Ya-Sin' },
    revelationPlace: 'meccan',
    totalAyahCount: 83,
    phase1SlotCount: 4,
    juzStart: 22,
    themes: ['mercy', 'reflection', 'guidance'],
  },
  {
    number: 55,
    arabicName: 'الرحمن',
    transliteration: 'Ar-Rahman',
    localizedName: { en: 'Ar-Rahman', ar: 'سورة الرحمن', fr: 'Ar-Rahman' },
    revelationPlace: 'medinan',
    totalAyahCount: 78,
    phase1SlotCount: 4,
    juzStart: 27,
    themes: ['mercy', 'gratitude', 'peace'],
  },
  {
    number: 67,
    arabicName: 'الملك',
    transliteration: 'Al-Mulk',
    localizedName: { en: 'Al-Mulk', ar: 'سورة الملك', fr: 'Al-Mulk' },
    revelationPlace: 'meccan',
    totalAyahCount: 30,
    phase1SlotCount: 4,
    juzStart: 29,
    themes: ['reflection', 'guidance', 'peace'],
  },
  {
    number: 94,
    arabicName: 'الشرح',
    transliteration: 'Ash-Sharh',
    localizedName: { en: 'Ash-Sharh', ar: 'سورة الشرح', fr: 'Ash-Sharh' },
    revelationPlace: 'meccan',
    totalAyahCount: 8,
    phase1SlotCount: 4,
    juzStart: 30,
    themes: ['peace', 'patience', 'gratitude'],
  },
  {
    number: 103,
    arabicName: 'العصر',
    transliteration: 'Al-Asr',
    localizedName: { en: 'Al-Asr', ar: 'سورة العصر', fr: 'Al-Asr' },
    revelationPlace: 'meccan',
    totalAyahCount: 3,
    phase1SlotCount: 3,
    juzStart: 30,
    themes: ['patience', 'reflection'],
  },
  {
    number: 112,
    arabicName: 'الإخلاص',
    transliteration: 'Al-Ikhlas',
    localizedName: { en: 'Al-Ikhlas', ar: 'سورة الإخلاص', fr: 'Al-Ikhlas' },
    revelationPlace: 'meccan',
    totalAyahCount: 4,
    phase1SlotCount: 4,
    juzStart: 30,
    themes: ['guidance', 'peace'],
  },
  {
    number: 113,
    arabicName: 'الفلق',
    transliteration: 'Al-Falaq',
    localizedName: { en: 'Al-Falaq', ar: 'سورة الفلق', fr: 'Al-Falaq' },
    revelationPlace: 'meccan',
    totalAyahCount: 5,
    phase1SlotCount: 3,
    juzStart: 30,
    themes: ['peace', 'mercy'],
  },
  {
    number: 114,
    arabicName: 'الناس',
    transliteration: 'An-Nas',
    localizedName: { en: 'An-Nas', ar: 'سورة الناس', fr: 'An-Nas' },
    revelationPlace: 'meccan',
    totalAyahCount: 6,
    phase1SlotCount: 3,
    juzStart: 30,
    themes: ['peace', 'guidance'],
  },
];

function buildWordSlots(surahNumber: number, ayahNumber: number): WordAnalysisSlot[] {
  return [1, 2, 3].map((position) => ({
    position,
    arabicSlotLabel: `كلمة ${toArabicIndicDigits(position)} (${toArabicIndicDigits(surahNumber)}:${toArabicIndicDigits(ayahNumber)})`,
    transliterationSlot: `Token ${position} — verified transliteration pending`,
    meaningSlot: {
      en: `Development placeholder for word ${position} gloss (Quran.com / verified lexicon pending).`,
      ar: `خانة تطويرية مؤقتة لمعنى الكلمة ${toArabicIndicDigits(position)} بانتظار المصدر اللغوي الموثّق.`,
      fr: `Espace réservé pour le sens du mot ${position} (lexique vérifié en attente).`,
    },
    rootSlot: `Root slot #${position} (pending corpus)`,
    grammarSlot: {
      en: 'Morphology tag pending verified corpus',
      ar: 'الوسم الصرفي بانتظار المصدر الموثّق',
      fr: 'Analyse morphologique en attente',
    },
    verificationStatus: 'placeholder',
  }));
}

function buildPlaceholderAyahs(): AyahRecord[] {
  const allAyahs: AyahRecord[] = [];

  for (const surah of PHASE_1_SURAHS) {
    for (let ayahNumber = 1; ayahNumber <= surah.phase1SlotCount; ayahNumber++) {
      const id = `${surah.number}:${ayahNumber}`;
      const arabicSurahNum = toArabicIndicDigits(surah.number);
      const arabicAyahNum = toArabicIndicDigits(ayahNumber);

      const nextAyahId =
        ayahNumber < surah.phase1SlotCount
          ? `${surah.number}:${ayahNumber + 1}`
          : surah.number === 1
            ? '2:1'
            : '1:1';

      const prevOrCrossId = surah.number === 112 ? '1:1' : '112:1';

      allAyahs.push({
        id,
        surahNumber: surah.number,
        ayahNumber,
        juzNumber: surah.juzStart,
        pageNumber: Math.min(604, surah.juzStart * 20 - 19),
        // Explicitly non-scriptural Arabic placeholder text (never fabricated Quran text)
        arabicText: `موضع النص القرآني الموثّق — سورة ${surah.arabicName}، الآية ${arabicAyahNum} (${arabicSurahNum}:${arabicAyahNum}) — بانتظار دمج مصدر تنزيل العثماني المعتمد`,
        translation: {
          en: `[Development Placeholder · ${surah.transliteration} ${id}] Verified English translation from licensed QuranEnc edition will render verbatim in this slot in Phase 2.`,
          ar: `[عنصر تطويري مؤقت · ${surah.localizedName.ar} ${id}] ستظهر هنا القراءة الموثّقة والبيان المعتمد بعد ربط سجل المصادر في المرحلة الثانية.`,
          fr: `[Espace réservé · ${surah.transliteration} ${id}] La traduction française vérifiée issue d’une édition QuranEnc sous licence s’affichera intégralement ici en Phase 2.`,
        },
        translationSourceId: 'ayati-phase1-placeholder',
        translationFootnotes: { en: '', fr: '' },
        themes: surah.themes,
        tafsir: {
          sourceId: 'quran-foundation-api-v4',
          sourceName: 'Verified Tafsir Registry (Phase 2 Integration Pending)',
          excerpt: {
            en: `[Development Placeholder for ${surah.transliteration} ${id}] Established scholarly tafsir will be loaded verbatim with full edition attribution once licensing and checksum verification complete in Phase 2. No commentary is generated by AI.`,
            ar: `[عنصر تطويري مؤقت للآية ${id} من ${surah.localizedName.ar}] سيتم عرض التفسير العلمي الموثّق بنصّه الكامل مع توثيق المصدر والطبعة في المرحلة الثانية دون أي توليد آلي.`,
            fr: `[Espace réservé pour ${surah.transliteration} ${id}] Le tafsir savant vérifié sera importé intégralement avec mention de l’édition en Phase 2. Aucun commentaire n’est généré par IA.`,
          },
          verificationStatus: 'placeholder',
        },
        words: buildWordSlots(surah.number, ayahNumber),
        contextSummary: {
          en: `Structural slot for ${surah.transliteration} (${surah.arabicName}), Surah ${surah.number} of 114 · ${surah.totalAyahCount} ayahs total · Classified ${surah.revelationPlace === 'meccan' ? 'Makki' : 'Madani'}. Verified historical context notes will load in Phase 2.`,
          ar: `موضع بنيوي لسورة ${surah.arabicName} (السورة رقم ${arabicSurahNum} من ١١٤، عدد آياتها ${toArabicIndicDigits(surah.totalAyahCount)}، ${surah.revelationPlace === 'meccan' ? 'مكية' : 'مدنية'}). سيتم ربط السياق الموثّق في المرحلة الثانية.`,
          fr: `Emplacement structurel de la sourate ${surah.transliteration} (${surah.arabicName}), sourate ${surah.number} sur 114 · ${surah.totalAyahCount} versets · Révélation ${surah.revelationPlace === 'meccan' ? 'mecquoise' : 'médinoise'}. Le contexte vérifié sera intégré en Phase 2.`,
        },
        relatedAyahIds: Array.from(new Set([nextAyahId, prevOrCrossId])).filter(
          (ref) => ref !== id
        ),
        audioDurationSeconds: 0,
        verificationStatus: 'placeholder',
        placeholderNotice: {
          en: 'Development Placeholder · Awaiting Verified Tanzil & QuranEnc Source',
          ar: 'عنصر تطويري مؤقت · بانتظار المصدر الموثّق (تنزيل وموسوعة القرآن)',
          fr: 'Espace réservé · En attente des sources vérifiées Tanzil & QuranEnc',
        },
      });
    }
  }

  return allAyahs;
}

const PHASE_1_READING_PLANS: ReadingPlanDefinition[] = [
  {
    id: 'plan-short-surahs-7d',
    title: {
      en: '7-Day Quiet Return',
      ar: 'عودة هادئة في ٧ أيام',
      fr: 'Retour apaisé en 7 jours',
    },
    description: {
      en: 'Begin with Al-Fatihah and short closing surahs in two unhurried minutes each day.',
      ar: 'ابدأ بسورة الفاتحة وقصار السور في دقيقتين هادئتين يومياً.',
      fr: 'Commencez par Al-Fatihah et de courtes sourates en deux minutes sereines par jour.',
    },
    totalSessions: 7,
    estimatedMinutesPerDay: 2,
    surahNumbers: [1, 103, 112, 113, 114],
    tier: 'free',
  },
  {
    id: 'plan-evening-reflection-14d',
    title: {
      en: '14-Day Evening Reflection',
      ar: 'تأملات المساء في ١٤ يوماً',
      fr: 'Méditation du soir en 14 jours',
    },
    description: {
      en: 'Replace late-night scrolling with Al-Mulk, Ar-Rahman, and Ash-Sharh slots.',
      ar: 'استبدل التصفح الليلي بسور الملك والرحمن والشرح بتأنٍ وهدوء.',
      fr: 'Remplacez le défilement nocturne par Al-Mulk, Ar-Rahman et Ash-Sharh.',
    },
    totalSessions: 14,
    estimatedMinutesPerDay: 5,
    surahNumbers: [67, 55, 94],
    tier: 'free',
  },
  {
    id: 'plan-core-chapters-30d',
    title: {
      en: '30-Day Core Chapters Path',
      ar: 'مسار السور الجامعة في ٣٠ يوماً',
      fr: 'Parcours des sourates clés en 30 jours',
    },
    description: {
      en: 'A structured monthly cadence across Al-Baqarah, Al-Kahf, and Ya-Sin.',
      ar: 'مسار شهري منظّم يمر بسور البقرة والكهف ويس بوتيرة متوازنة.',
      fr: 'Une cadence mensuelle guidée à travers Al-Baqarah, Al-Kahf et Ya-Sin.',
    },
    totalSessions: 30,
    estimatedMinutesPerDay: 8,
    surahNumbers: [2, 18, 36],
    tier: 'free',
  },
];

export class Phase1PlaceholderQuranAdapter implements QuranContentAdapter {
  readonly adapterId = 'ayati-phase1-placeholder-v1';
  readonly verificationStatus = 'placeholder' as const;
  readonly arabicEdition = 'phase1-placeholder';

  private readonly ayahs: AyahRecord[];
  private readonly ayahMap: Map<string, AyahRecord>;
  private readonly surahMap: Map<number, SurahMetadata>;

  constructor() {
    this.ayahs = buildPlaceholderAyahs();
    this.ayahMap = new Map(this.ayahs.map((ayah) => [ayah.id, ayah]));
    this.surahMap = new Map(PHASE_1_SURAHS.map((surah) => [surah.number, surah]));
  }

  getSourceRegistry(): ContentSourceEntry[] {
    return CONTENT_SOURCE_REGISTRY;
  }

  getTranslationEditions() {
    return [];
  }

  listSurahs(): SurahMetadata[] {
    return PHASE_1_SURAHS;
  }

  listJuzs() {
    return [{ index: 1, surahNumber: 1, ayahNumber: 1, reference: '1:1' }];
  }

  getSurah(surahNumber: number): SurahMetadata | undefined {
    return this.surahMap.get(surahNumber);
  }

  getAyahsBySurah(surahNumber: number): AyahRecord[] {
    return this.ayahs.filter((ayah) => ayah.surahNumber === surahNumber);
  }

  getAyahById(ayahId: string): AyahRecord | undefined {
    return this.ayahMap.get(ayahId);
  }

  getAllAyahs(): AyahRecord[] {
    return this.ayahs;
  }

  getNextAyahId(ayahId: string): string | null {
    const idx = this.ayahs.findIndex((a) => a.id === ayahId);
    if (idx < 0 || idx >= this.ayahs.length - 1) return null;
    return this.ayahs[idx + 1].id;
  }

  getPreviousAyahId(ayahId: string): string | null {
    const idx = this.ayahs.findIndex((a) => a.id === ayahId);
    if (idx <= 0) return null;
    return this.ayahs[idx - 1].id;
  }

  searchAyahs(query: string, theme: DiscoveryThemeId | 'all' = 'all'): AyahRecord[] {
    const normalized = query.trim().toLowerCase();

    return this.ayahs.filter((ayah) => {
      if (theme !== 'all' && !ayah.themes.includes(theme)) {
        return false;
      }

      if (!normalized) {
        return true;
      }

      const surah = this.surahMap.get(ayah.surahNumber);
      const haystack = [
        ayah.id,
        String(ayah.surahNumber),
        surah?.transliteration ?? '',
        surah?.arabicName ?? '',
        surah?.localizedName.en ?? '',
        surah?.localizedName.ar ?? '',
        surah?.localizedName.fr ?? '',
        ayah.themes.join(' '),
        ayah.translation.en,
        ayah.translation.fr,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(normalized);
    });
  }

  searchQuran(query: string, limit = 50) {
    return this.searchAyahs(query)
      .slice(0, limit)
      .map((ayah) => ({
        ayah,
        matchKind: 'english-translation' as const,
      }));
  }

  listReadingPlans(): ReadingPlanDefinition[] {
    return PHASE_1_READING_PLANS;
  }

  isFullCorpusLoaded(): boolean {
    return true;
  }

  isTranslationLoaded(): boolean {
    return false;
  }

  async ensureCorpusLoaded(): Promise<void> {
    // No-op for synchronous Phase 1 placeholder scaffold
  }

  async ensureTranslationLoaded(): Promise<void> {
    // No-op for synchronous Phase 1 placeholder scaffold
  }

  subscribe(): () => void {
    return () => {};
  }
}
