import type { Locale } from '../i18n/types';

export type VerificationStatus = 'placeholder' | 'verified';

export type RevelationPlace = 'meccan' | 'medinan';

export type DiscoveryThemeId =
  | 'mercy'
  | 'guidance'
  | 'patience'
  | 'gratitude'
  | 'reflection'
  | 'peace';

export interface ContentSourceEntry {
  id: string;
  name: string;
  providerUrl: string;
  contentType: 'arabic-script' | 'translation' | 'tafsir' | 'audio' | 'morphology';
  version: string;
  licenseNotes: string;
  commercialPermissionStatus: 'verification-required' | 'verified-compatible';
  attributionRequired: string;
  offlineCachingPolicy: string;
  integrationPhase: string;
  activeInPhase1: boolean;
}

export interface SurahMetadata {
  number: number;
  arabicName: string;
  transliteration: string;
  localizedName: Record<Locale, string>;
  revelationPlace: RevelationPlace;
  totalAyahCount: number;
  phase1SlotCount: number;
  juzStart: number;
  themes: DiscoveryThemeId[];
}

export interface WordAnalysisSlot {
  position: number;
  arabicSlotLabel: string;
  transliterationSlot: string;
  meaningSlot: Record<Locale, string>;
  rootSlot: string;
  grammarSlot: Record<Locale, string>;
  verificationStatus: VerificationStatus;
}

export interface TafsirSlot {
  sourceId: string;
  sourceName: string;
  excerpt: Record<Locale, string>;
  verificationStatus: VerificationStatus;
}

export interface AyahRecord {
  id: string; // e.g. "1:1"
  surahNumber: number;
  ayahNumber: number;
  juzNumber: number;
  pageNumber: number;
  /**
   * In Phase 1, contains an explicitly labeled Arabic development placeholder.
   * Never AI-generated or reconstructed Quranic text.
   */
  arabicText: string;
  translation: Record<Locale, string>;
  translationFootnotes?: Record<'en' | 'fr', string | null>;
  translationSourceId: string;
  themes: DiscoveryThemeId[];
  tafsir: TafsirSlot;
  words: WordAnalysisSlot[];
  contextSummary: Record<Locale, string>;
  relatedAyahIds: string[];
  audioDurationSeconds: number;
  verificationStatus: VerificationStatus;
  placeholderNotice: Record<Locale, string>;
}

export interface ReadingPlanDefinition {
  id: string;
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  totalSessions: number;
  estimatedMinutesPerDay: number;
  surahNumbers: number[];
  tier: 'free' | 'plus';
}

export interface QuranContentAdapter {
  readonly adapterId: string;
  readonly verificationStatus: VerificationStatus;
  getSourceRegistry(): ContentSourceEntry[];
  listSurahs(): SurahMetadata[];
  getSurah(surahNumber: number): SurahMetadata | undefined;
  getAyahsBySurah(surahNumber: number): AyahRecord[];
  getAyahById(ayahId: string): AyahRecord | undefined;
  getAllAyahs(): AyahRecord[];
  searchAyahs(query: string, theme?: DiscoveryThemeId | 'all'): AyahRecord[];
  listReadingPlans(): ReadingPlanDefinition[];
}
