import { useState, useEffect, useCallback } from 'react';

export interface Settings {
  dailyEffortBudget: number;
  maxHardPerDay: number;
  maxMediumPerDay: number;
  newProblemMultiplier: number;
  lowScoreMultiplier: number;
}

const DEFAULT_SETTINGS: Settings = {
  dailyEffortBudget: 8,
  maxHardPerDay: 1,
  maxMediumPerDay: 3,
  newProblemMultiplier: 1.5,
  lowScoreMultiplier: 1.3,
};

const SETTINGS_KEY = 'grind75-settings';

export const useSettings = () => {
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

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  const updateSettings = useCallback((updates: Partial<Settings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return { settings, updateSettings, resetSettings, DEFAULT_SETTINGS };
};
