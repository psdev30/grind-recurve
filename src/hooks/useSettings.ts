import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Settings {
  dailyEffortBudget: number;
  maxHardPerDay: number;
  maxMediumPerDay: number;
  newProblemMultiplier: number;
  lowScoreMultiplier: number;
  minNewProblemsPerDay: number; // Guarantee at least this many new problems daily
  intervalMultiplier: number; // Multiplier for all spaced repetition intervals (1.0 = default, 2.0 = double spacing)
}

export const DEFAULT_SETTINGS: Settings = {
  dailyEffortBudget: 8,
  maxHardPerDay: 1,
  maxMediumPerDay: 3,
  newProblemMultiplier: 1.5,
  lowScoreMultiplier: 1.3,
  minNewProblemsPerDay: 1, // Always introduce at least 1 new problem per day
  intervalMultiplier: 1.0, // Default: no extra spacing
};

const SETTINGS_KEY = 'grind75-settings';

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
            dailyEffortBudget: data.daily_effort_budget ?? DEFAULT_SETTINGS.dailyEffortBudget,
            maxHardPerDay: data.max_hard_per_day ?? DEFAULT_SETTINGS.maxHardPerDay,
            maxMediumPerDay: data.max_medium_per_day ?? DEFAULT_SETTINGS.maxMediumPerDay,
            newProblemMultiplier: Number(data.new_problem_multiplier) ?? DEFAULT_SETTINGS.newProblemMultiplier,
            lowScoreMultiplier: Number(data.low_score_multiplier) ?? DEFAULT_SETTINGS.lowScoreMultiplier,
            minNewProblemsPerDay: DEFAULT_SETTINGS.minNewProblemsPerDay, // Not stored in DB yet
            intervalMultiplier: Number((data as any).interval_multiplier) ?? DEFAULT_SETTINGS.intervalMultiplier,
          });
        }
      }
      setLoading(false);
    };

    loadSettings();
  }, [user]);

  // Save to localStorage for non-authenticated users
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
          daily_effort_budget: newSettings.dailyEffortBudget,
          max_hard_per_day: newSettings.maxHardPerDay,
          max_medium_per_day: newSettings.maxMediumPerDay,
          new_problem_multiplier: newSettings.newProblemMultiplier,
          low_score_multiplier: newSettings.lowScoreMultiplier,
          interval_multiplier: newSettings.intervalMultiplier,
        } as any, {
          onConflict: 'user_id',
        });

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
