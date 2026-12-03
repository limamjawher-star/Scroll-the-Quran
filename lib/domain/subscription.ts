export type SubscriptionTier = 'free' | 'plus';

export type AyatiFeatureKey =
  | 'complete_quran_reading'
  | 'basic_translations'
  | 'essential_tafsir'
  | 'audio_recitations'
  | 'bookmarks'
  | 'reading_progress'
  | 'basic_reading_plans'
  | 'private_reflections'
  | 'advanced_learning_journeys'
  | 'advanced_memorization'
  | 'arabic_vocabulary_revision'
  | 'personalized_study_plans'
  | 'advanced_study_notebooks'
  | 'enhanced_personalization'
  | 'advanced_reading_insights'
  | 'source_grounded_ai_discovery';

export interface SubscriptionPlanSpec {
  tier: SubscriptionTier;
  monthlyUsd: number;
  annualUsd: number;
  paymentsEnabled: boolean;
  includedFeatures: AyatiFeatureKey[];
}

export const CORE_FREE_FEATURES: readonly AyatiFeatureKey[] = [
  'complete_quran_reading',
  'basic_translations',
  'essential_tafsir',
  'audio_recitations',
  'bookmarks',
  'reading_progress',
  'basic_reading_plans',
  'private_reflections',
] as const;

export const PLUS_ADDITIONAL_FEATURES: readonly AyatiFeatureKey[] = [
  'advanced_learning_journeys',
  'advanced_memorization',
  'arabic_vocabulary_revision',
  'personalized_study_plans',
  'advanced_study_notebooks',
  'enhanced_personalization',
  'advanced_reading_insights',
  'source_grounded_ai_discovery',
] as const;

export const SUBSCRIPTION_PLANS: Record<SubscriptionTier, SubscriptionPlanSpec> = {
  free: {
    tier: 'free',
    monthlyUsd: 0,
    annualUsd: 0,
    paymentsEnabled: false,
    includedFeatures: [...CORE_FREE_FEATURES],
  },
  plus: {
    tier: 'plus',
    monthlyUsd: 3.99,
    annualUsd: 24.99,
    // Payments are strictly disabled during Phase 1
    paymentsEnabled: false,
    includedFeatures: [...CORE_FREE_FEATURES, ...PLUS_ADDITIONAL_FEATURES],
  },
};

/**
 * Provider-independent entitlement check.
 * Core Quran access is ALWAYS granted regardless of tier.
 */
export function hasFeatureAccess(
  tier: SubscriptionTier,
  feature: AyatiFeatureKey
): boolean {
  if ((CORE_FREE_FEATURES as readonly string[]).includes(feature)) {
    return true;
  }
  return SUBSCRIPTION_PLANS[tier].includedFeatures.includes(feature);
}
