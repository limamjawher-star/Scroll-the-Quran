/**
 * Future Supabase Database Types Blueprint (Phase 3+).
 * No active network connections or credentials are used in Phase 1.
 * Mirrors lib/supabase/schema.sql and DATABASE_DESIGN.md.
 */

export interface SupabaseProfileRow {
  id: string; // uuid referencing auth.users(id)
  display_name: string | null;
  preferred_locale: 'en' | 'ar' | 'fr';
  created_at: string;
  updated_at: string;
}

export interface SupabaseUserPreferencesRow {
  user_id: string;
  theme: 'light' | 'dark' | 'system';
  arabic_font_scale: 'sm' | 'md' | 'lg' | 'xl';
  show_translation: boolean;
  focus_mode: boolean;
  daily_ayah_goal: number;
  onboarding_completed: boolean;
  updated_at: string;
}

export interface SupabaseReadingProgressRow {
  user_id: string;
  last_surah_number: number;
  last_ayah_number: number;
  daily_history_json: Record<string, string[]>;
  visited_ayah_ids: string[];
  updated_at: string;
}

export interface SupabaseBookmarkRow {
  id: string;
  user_id: string;
  ayah_id: string;
  surah_number: number;
  ayah_number: number;
  collection: 'favorites' | 'study' | 'memorize';
  created_at: string;
}

export interface SupabaseReflectionRow {
  id: string;
  user_id: string;
  ayah_id: string;
  surah_number: number;
  ayah_number: number;
  body: string;
  created_at: string;
  updated_at: string;
}

export interface SupabasePlanEnrollmentRow {
  id: string;
  user_id: string;
  plan_id: string;
  completed_sessions: number;
  started_at: string;
  last_session_at: string;
}

export interface SupabaseSubscriptionRow {
  user_id: string;
  tier: 'free' | 'plus';
  provider: 'none' | 'stripe' | 'apple' | 'google';
  provider_customer_id: string | null;
  status: 'inactive' | 'active' | 'canceled' | 'past_due';
  current_period_end: string | null;
  updated_at: string;
}
