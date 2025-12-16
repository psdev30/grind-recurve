// Ebbinghaus Forgetting Curve based spaced repetition
// Score 1-5: 1 = complete fail, 5 = perfect recall

import { Difficulty } from '@/data/grind75';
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
  score: number; // 1-5
  reviewCount: number;
  nextReview: string; // ISO date
  notes: string;
  timeComplexity: string;
  spaceComplexity: string;
  timeSpentSeconds?: number; // Track time spent on this problem
  totalTimeSpent?: number; // Cumulative time across all reviews
  notesHistory?: NoteEntry[]; // History of all notes
  codeSolution?: string; // User's code solution
}

// Effort points for each difficulty (used for smart daily selection)
export const EFFORT_POINTS: Record<Difficulty, number> = {
  Easy: 1,
  Medium: 2,
  Hard: 4,
};

// Intervals in days based on score and review count
// Using modified SM-2 algorithm combined with Ebbinghaus curve
const getNextInterval = (score: number, reviewCount: number): number => {
  // Base intervals (days) - MUCH longer intervals for better retention
  // Using Anki-style intervals that grow significantly
  const baseIntervals: Record<number, number> = {
    1: 1,    // Failed - review tomorrow (not same day - give time to process)
    2: 3,    // Hard - review in 3 days
    3: 7,    // Medium - review in a week (was 3 days, now longer)
    4: 14,   // Good - review in 2 weeks
    5: 30,   // Perfect - review in a month
  };

  // Multiplier based on how many times you've reviewed
  // More reviews = longer intervals (retention curve)
  // Increased from 1.5 to 2.0 for more aggressive spacing
  const multiplier = Math.pow(2.0, Math.max(0, reviewCount - 1));
  
  const baseInterval = baseIntervals[score] || 1;
  return Math.round(baseInterval * multiplier);
};

export const calculateNextReview = (score: number, reviewCount: number): Date => {
  const days = getNextInterval(score, reviewCount);
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + days);
  nextDate.setHours(0, 0, 0, 0);
  return nextDate;
};

export const isReviewDue = (nextReviewDate: string): boolean => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const reviewDate = new Date(nextReviewDate);
  reviewDate.setHours(0, 0, 0, 0);
  return reviewDate <= today;
};

export const getReviewStatus = (reviewData: ReviewData | undefined): 'new' | 'due' | 'upcoming' | 'mastered' => {
  if (!reviewData) return 'new';
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nextReview = new Date(reviewData.nextReview);
  nextReview.setHours(0, 0, 0, 0);
  
  if (nextReview <= today) return 'due';
  
  // Consider mastered if reviewed 5+ times with high scores
  if (reviewData.reviewCount >= 5 && reviewData.score >= 4) return 'mastered';
  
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

// Get retention percentage estimate based on Ebbinghaus curve
export const getRetentionEstimate = (reviewData: ReviewData | undefined): number => {
  if (!reviewData) return 0;
  
  const daysSinceReview = getDaysUntilReview(reviewData.nextReview) * -1 + getDaysUntilReview(reviewData.lastReviewed) * -1;
  
  if (daysSinceReview <= 0) return 100;
  
  // Ebbinghaus formula: R = e^(-t/S) where S is stability
  // Stability increases with score and review count
  const stability = (reviewData.score * 2) * Math.pow(1.3, reviewData.reviewCount);
  const retention = Math.exp(-daysSinceReview / stability) * 100;
  
  return Math.max(0, Math.min(100, Math.round(retention)));
};

// Calculate effort for a problem considering difficulty, past performance, and status
export const calculateProblemEffort = (
  difficulty: Difficulty,
  reviewData: ReviewData | undefined,
  status: 'new' | 'due' | 'upcoming' | 'mastered',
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
