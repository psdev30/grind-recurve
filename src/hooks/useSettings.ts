import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Settings {
  dailyNewProblems: number;  // How many new problems to learn per day (default: 1)
  maxReviewsPerDay: number;  // Max overdue problems to show per day (default: 5)
}

export const DEFAULT_SETTINGS: Settings = {
  dailyNewProblems: 1,
  maxReviewsPerDay: 5,
};

const SETTINGS_KEY = 'neetcode150-settings';

export const useSettings = () => {
  const { user } = useAuth();
  const [settings, setSettings] = useState<Settings>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(SETTINGS_KEY);
      if (stored) {
        try {
          return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
        } catch (e) {
          console.error('Failed to parse settings:', e);
        }
      }
    }
    return DEFAULT_SETTINGS;
  });
  const [loading, setLoading] = useState(true);

  // Load from database when user is authenticated
  useEffect(() => {
    const loadSettings = async () => {
      if (user) {
        const { data, error } = await supabase
          .from('user_settings')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) {
          console.error('Error loading settings:', error);
        } else if (data) {
          setSettings({
            dailyNewProblems: (data as any).daily_new_problems ?? DEFAULT_SETTINGS.dailyNewProblems,
            maxReviewsPerDay: (data as any).max_reviews_per_day ?? DEFAULT_SETTINGS.maxReviewsPerDay,
          });
        }
      }
      setLoading(false);
    };

    loadSettings();
  }, [user]);

  // Persist to localStorage for non-authenticated users
  useEffect(() => {
    if (!user) {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }
  }, [settings, user]);

  const updateSettings = useCallback(async (updates: Partial<Settings>) => {
    const newSettings = { ...settings, ...updates };
    setSettings(newSettings);

    if (user) {
      const { error } = await supabase
        .from('user_settings')
        .upsert({
          user_id: user.id,
          daily_new_problems: newSettings.dailyNewProblems,
          max_reviews_per_day: newSettings.maxReviewsPerDay,
        } as any, { onConflict: 'user_id' });

      if (error) {
        console.error('Error saving settings:', error);
      }
    }
  }, [settings, user]);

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
  }, [user]);

  return { settings, loading, updateSettings, resetSettings, DEFAULT_SETTINGS };
};
