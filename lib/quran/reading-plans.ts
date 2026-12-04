import type { ReadingPlanDefinition } from './types';

export const READING_PLANS: ReadingPlanDefinition[] = [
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
      en: 'Replace late-night scrolling with Al-Mulk, Ar-Rahman, and Ash-Sharh.',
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

