// Anki SM-2 (SuperMemo 2) Spaced Repetition Algorithm
// Based on: https://www.supermemo.com/en/archives1990-2015/english/ol/sm2

import { Difficulty } from '@/data/neetcode150';
import { Settings } from '@/hooks/useSettings';

export interface NoteEntry {
  date: string;
  notes: string;
  score: number;
  timeSpent: number;
  timeComplexity: string;
  spaceComplexity: string;
}

export interface ReviewData {
  problemId: number;
  lastReviewed: string; // ISO date
  score: number; // 1-5 (maps to SM-2's 0-5 scale as score-1 to score)
  reviewCount: number;
  nextReview: string; // ISO date
  notes: string;
  timeComplexity: string;
  spaceComplexity: string;
  timeSpentSeconds?: number;
  totalTimeSpent?: number;
  notesHistory?: NoteEntry[];
  codeSolution?: string;
  easinessFactor?: number; // SM-2 ease factor (EF), default 2.5
  interval?: number; // Current interval in days
  retired?: boolean; // If true, problem is archived and won't appear in reviews
}

// Effort points for each difficulty (used for smart daily selection)
export const EFFORT_POINTS: Record<Difficulty, number> = {
  Easy: 1,
  Medium: 2,
  Hard: 4,
};

// SM-2 Algorithm Constants
const MIN_EASE_FACTOR = 1.3;
const DEFAULT_EASE_FACTOR = 2.5;

/**
 * SM-2 Ease Factor calculation
 * EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
 * where q is quality of response (0-5)
 * 
 * Our score is 1-5, so we map it to 0-5 by using (score - 1) for failed (1)
 * and score for others, or simply use score directly as 1-5 maps well to quality levels
 */
const calculateNewEaseFactor = (currentEF: number, quality: number): number => {
  // Map our 1-5 score to SM-2's 0-5 quality
  // 1 = complete blackout (0), 2 = incorrect but remembered (1-2), 
  // 3 = correct with difficulty (3), 4 = correct (4), 5 = perfect (5)
  const q = quality; // Using 1-5 directly, adjusting formula accordingly
  
  // Modified formula for 1-5 scale
  const newEF = currentEF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  
  return Math.max(MIN_EASE_FACTOR, newEF);
};

/**
 * Modified SM-2 Interval calculation for LeetCode practice
 * 
 * Key insight: Once you "get" a problem (score 3+), you don't need frequent reviews.
 * The goal is pattern recognition, not memorization of specific solutions.
 * 
 * ANTI-MEMORIZATION DESIGN (2x intervals):
 * - Long intervals prevent recalling the specific solution
 * - Forces you to re-derive from pattern understanding
 * - If you can solve it after 2 months, you truly understand it
 * 
 * - Score 1-2: reset to 3 days (didn't understand, but give time to digest)
 * - Score 3: understood with effort → moderate-long intervals
 * - Score 4-5: understood well → very long intervals to avoid memorization trap
 */
const calculateNextInterval = (
  quality: number,
  repetitions: number,
  previousInterval: number,
  easeFactor: number
): number => {
  // If quality is below 3 (our score 1-2), give a week to digest
  // Short intervals lead to memorization, not understanding
  if (quality < 3) {
    return 7; // Reset but with breathing room
  }
  
  // Score-based multiplier to prevent memorization trap
  // Higher scores = you understood it, don't need to see it often
  const scoreMultiplier = quality >= 5 ? 2.5 : quality >= 4 ? 2.0 : 1.5;
  
  // For successful reviews (quality >= 3)
  // 2x base intervals to force pattern recall, not solution recall
  if (repetitions <= 1) {
    // First successful review: base on how well you did
    // Score 3: 7 days, Score 4: 14 days, Score 5: 28 days
    const baseInterval = quality >= 5 ? 28 : quality >= 4 ? 14 : 7;
    return baseInterval;
  } else if (repetitions === 2) {
    // Second successful review: much longer intervals
    // Score 3: 28 days, Score 4: 45 days, Score 5: 60 days
    const baseInterval = quality >= 5 ? 60 : quality >= 4 ? 45 : 28;
    return baseInterval;
  } else {
    // Subsequent reviews: multiply by ease factor AND score multiplier
    // This ensures high-scoring problems space out very quickly
    return Math.round(previousInterval * easeFactor * scoreMultiplier);
  }
};

/**
 * Skip a problem - defer it to tomorrow without affecting score/ease
 */
export const getSkipNextReview = (): Date => {
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + 1);
  nextDate.setHours(0, 0, 0, 0);
  return nextDate;
};

export const calculateNextReview = (
  score: number, 
  reviewCount: number,
  previousInterval: number = 1,
  currentEaseFactor: number = DEFAULT_EASE_FACTOR,
  intervalMultiplier: number = 1.0
): { nextDate: Date; newEaseFactor: number; newInterval: number } => {
  
  // Calculate new ease factor
  const newEaseFactor = calculateNewEaseFactor(currentEaseFactor, score);
  
  // Determine effective repetitions (reset if failed)
  const effectiveRepetitions = score < 3 ? 1 : reviewCount;
  
  // Calculate new interval
  let newInterval = calculateNextInterval(
    score,
    effectiveRepetitions,
    previousInterval,
    newEaseFactor
  );
  
  // Apply the user's interval multiplier preference
  // This allows users to customize how spaced out their reviews are
  newInterval = Math.round(newInterval * intervalMultiplier);
  
  // Ensure minimum of 1 day
  newInterval = Math.max(1, newInterval);
  
  // Calculate next review date
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + newInterval);
  nextDate.setHours(0, 0, 0, 0);
  
  return { nextDate, newEaseFactor, newInterval };
};

// Legacy function signature for backward compatibility
export const calculateNextReviewLegacy = (score: number, reviewCount: number): Date => {
  const { nextDate } = calculateNextReview(score, reviewCount);
  return nextDate;
};

export const isReviewDue = (nextReviewDate: string): boolean => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const reviewDate = new Date(nextReviewDate);
  reviewDate.setHours(0, 0, 0, 0);
  return reviewDate <= today;
};

export const getReviewStatus = (reviewData: ReviewData | undefined): 'new' | 'due' | 'upcoming' | 'mastered' | 'retired' => {
  if (!reviewData) return 'new';
  
  // Check if retired first
  if (reviewData.retired) return 'retired';
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nextReview = new Date(reviewData.nextReview);
  nextReview.setHours(0, 0, 0, 0);
  
  if (nextReview <= today) return 'due';
  
  // Consider mastered if reviewed 5+ times with high scores and long interval
  const interval = reviewData.interval || 1;
  if (reviewData.reviewCount >= 5 && reviewData.score >= 4 && interval >= 30) {
    return 'mastered';
  }
  
  return 'upcoming';
};

export const getDaysUntilReview = (nextReviewDate: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const reviewDate = new Date(nextReviewDate);
  reviewDate.setHours(0, 0, 0, 0);
  
  const diffTime = reviewDate.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// Get retention percentage estimate based on SM-2 model
export const getRetentionEstimate = (reviewData: ReviewData | undefined): number => {
  if (!reviewData) return 0;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastReview = new Date(reviewData.lastReviewed);
  lastReview.setHours(0, 0, 0, 0);
  
  const daysSinceReview = Math.floor(
    (today.getTime() - lastReview.getTime()) / (1000 * 60 * 60 * 24)
  );
  
  if (daysSinceReview <= 0) return 100;
  
  // Use ease factor as a stability measure
  // Higher EF = better retention over time
  const ef = reviewData.easinessFactor || DEFAULT_EASE_FACTOR;
  const interval = reviewData.interval || 1;
  
  // Retention decay model: R = e^(-t/S)
  // where S (stability) is based on interval and ease factor
  const stability = interval * (ef / 2.5);
  const retention = Math.exp(-daysSinceReview / stability) * 100;
  
  return Math.max(0, Math.min(100, Math.round(retention)));
};

// Calculate effort for a problem considering difficulty, past performance, and status
export const calculateProblemEffort = (
  difficulty: Difficulty,
  reviewData: ReviewData | undefined,
  status: 'new' | 'due' | 'upcoming' | 'mastered' | 'retired',
  settings?: Settings
): number => {
  const baseEffort = EFFORT_POINTS[difficulty];
  const newMultiplier = settings?.newProblemMultiplier ?? 1.5;
  const lowScoreMultiplier = settings?.lowScoreMultiplier ?? 1.3;
  
  // New problems take more effort
  if (status === 'new') {
    return baseEffort * newMultiplier;
  }
  
  // If previously struggled (low score), it takes more effort
  if (reviewData && reviewData.score <= 2) {
    return baseEffort * lowScoreMultiplier;
  }
  
  // If did well before, slightly less effort
  if (reviewData && reviewData.score >= 4) {
    return baseEffort * 0.8;
  }
  
  return baseEffort;
};

// Format seconds to MM:SS or HH:MM:SS
export const formatTime = (seconds: number): string => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Export default ease factor for use elsewhere
export const DEFAULT_EASE = DEFAULT_EASE_FACTOR;
