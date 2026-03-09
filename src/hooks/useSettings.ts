/**
 * useSettings.ts
 *
 * React hook that manages user-configurable settings for the spaced-repetition
 * scheduler. Settings are persisted to the `user_settings` Supabase table and
 * kept in sync with local React state so the UI reflects changes instantly
 * without waiting for a network round-trip.
 *
 * Settings controlled here:
 *   - `dailyNewProblems`  — how many unseen problems to introduce each day
 *   - `maxReviewsPerDay`  — cap on overdue reviews shown in the daily queue
 *
 * Design decisions:
 *   - Optimistic updates: `setSettings` is called before the Supabase write so
 *     the UI responds immediately. Errors are logged but do not roll back state
 *     (acceptable for low-stakes settings).
 *   - Upsert on write: Supabase `upsert` with `onConflict: 'user_id'` means
 *     we never need to check whether a settings row exists — it is created on
 *     first save and updated on subsequent saves.
 *   - Delete on reset: Deleting the row (rather than writing defaults) is
 *     intentional — a missing row is treated as "use defaults" on next load.
 *
 * The hook is designed to be called at most once in the component tree (inside
 * a parent that reads from the returned values), but it is safe to call in
 * multiple components because React state is isolated per hook instance.
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * The shape of user-configurable settings.
 *
 * Column mapping (Supabase ↔ TypeScript):
 *   daily_new_problems  ↔  dailyNewProblems
 *   max_reviews_per_day ↔  maxReviewsPerDay
 */
export interface Settings {
  /** How many new (never-attempted) problems to surface per day. Default: 1. */
  dailyNewProblems: number;
  /** Maximum number of overdue problems to show in the today queue. Default: 5. */
  maxReviewsPerDay: number;
}

/**
 * Fallback settings used when:
 *   a) The user has no settings row in the database (first-time user), or
 *   b) The user explicitly resets their settings.
 *
 * These are intentionally conservative: 1 new problem + 5 reviews keeps the
 * daily workload manageable for most people.
 */
export const DEFAULT_SETTINGS: Settings = {
  dailyNewProblems: 1,
  maxReviewsPerDay: 5,
};

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * Manage user settings with Supabase persistence.
 *
 * @returns An object containing:
 *   - `settings`         Current settings (may be defaults if not yet loaded).
 *   - `loading`          True while the initial fetch from Supabase is in progress.
 *   - `updateSettings`   Partially update settings (merges with current values).
 *   - `resetSettings`    Restore all settings to DEFAULT_SETTINGS and delete DB row.
 *   - `DEFAULT_SETTINGS` Exported for convenience so callers don't need a
 *                        separate import.
 */
export const useSettings = () => {
  // Read the currently authenticated user from AuthContext. `user` is null
  // when logged out, which causes the load effect to skip the DB fetch.
  const { user } = useAuth();

  // Local state initialised to DEFAULT_SETTINGS so the UI has sensible values
  // before the async load completes.
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  // `loading` prevents rendering UI that depends on settings before we know
  // whether the user has customised them.
  const [loading, setLoading] = useState(true);

  // ---------------------------------------------------------------------------
  // Load settings from Supabase when the user logs in (or on mount if already
  // logged in). Re-runs whenever `user` changes (login/logout).
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const loadSettings = async () => {
      if (user) {
        // `maybeSingle()` returns null (not an error) when no row exists,
        // unlike `.single()` which throws on zero rows. This cleanly handles
        // first-time users who have no settings row yet.
        const { data, error } = await supabase
          .from('user_settings')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) {
          console.error('Error loading settings:', error);
          // Fall through — keep DEFAULT_SETTINGS in state and mark loading done.
        } else if (data) {
          // `data` is typed as `any` because the generated Supabase types may
          // not include the `user_settings` table. The `?? DEFAULT_SETTINGS.*`
          // fallback ensures we get sensible values even if a column is null.
          setSettings({
            dailyNewProblems: (data as any).daily_new_problems ?? DEFAULT_SETTINGS.dailyNewProblems,
            maxReviewsPerDay: (data as any).max_reviews_per_day ?? DEFAULT_SETTINGS.maxReviewsPerDay,
          });
        }
        // If data is null (no row) we keep the DEFAULT_SETTINGS already in state.
      }
      // Always mark loading as done — covers both the authenticated and
      // unauthenticated cases.
      setLoading(false);
    };

    loadSettings();
  }, [user]); // Re-run when user changes (login/logout cycle)


  /**
   * Partially update settings.
   *
   * Accepts a subset of Settings (e.g., just `{ dailyNewProblems: 2 }`) and
   * merges it with the current values. State is updated immediately (optimistic)
   * and the change is then persisted to Supabase asynchronously.
   *
   * Uses `upsert` with `onConflict: 'user_id'` so this works for both first-
   * time writes (insert) and subsequent edits (update) without any conditional
   * logic.
   *
   * If the user is not logged in the state update still happens (affects the
   * current session only), but no DB write is attempted.
   *
   * @param updates Partial settings object — only provided keys are changed.
   */
  const updateSettings = useCallback(async (updates: Partial<Settings>) => {
    // Merge updates over current settings to produce the new full settings object.
    const newSettings = { ...settings, ...updates };

    // Update local state immediately so the UI responds without waiting for DB.
    setSettings(newSettings);

    if (user) {
      const { error } = await supabase
        .from('user_settings')
        .upsert({
          user_id: user.id,
          daily_new_problems: newSettings.dailyNewProblems,
          max_reviews_per_day: newSettings.maxReviewsPerDay,
        } as any, { onConflict: 'user_id' }); // `as any` because types may lag the schema

      if (error) {
        console.error('Error saving settings:', error);
        // Not rolling back optimistic state — settings errors are non-critical
        // and a rollback would cause confusing UI flicker.
      }
    }
  }, [settings, user]); // Must depend on `settings` so the merge sees the latest values

  /**
   * Reset all settings to their defaults.
   *
   * Locally: sets state back to DEFAULT_SETTINGS.
   * In DB: deletes the row entirely. On next load, the absence of a row
   * causes DEFAULT_SETTINGS to be used — effectively the same result but
   * cleaner than storing a row of default values.
   *
   * Safe to call when logged out (no DB operation is attempted).
   */
  const resetSettings = useCallback(async () => {
    setSettings(DEFAULT_SETTINGS);

    if (user) {
      const { error } = await supabase
        .from('user_settings')
        .delete()
        .eq('user_id', user.id);

      if (error) {
        console.error('Error resetting settings:', error);
      }
    }
  }, [user]); // Only depends on `user` — DEFAULT_SETTINGS is a module-level constant

  return { settings, loading, updateSettings, resetSettings, DEFAULT_SETTINGS };
};
