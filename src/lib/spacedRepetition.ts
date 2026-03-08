/**
 * Spread-Out SM-2 Algorithm for LeetCode Practice
 *
 * Philosophy: LeetCode is about pattern intuition, not memorization. Reviews
 * should be infrequent enough that you actually have to re-derive the approach
 * from first principles — not just recall what you typed last time.
 *
 * Intervals by score (1-5):
 *   1-2 (fail):        14 days  — time to study before retrying
 *   3   (struggled):  21 → 45 → grows with EF (min 30d after rep 2)
 *   4   (solid):      45 → 120 → grows with EF (min 45d after rep 2)
 *   5   (perfect):    90 → 240 → grows with EF (min 90d after rep 2)
 *
 * A problem solved perfectly every time: 90 → 240 → ~620 → ~1600 days.
 * That's a review schedule measured in years, not days.
 */

export interface NoteEntry {
  date: string;
  notes: string;
  score: number;
  timeSpent: number;
  timeComplexity: string;
  spaceComplexity: string;
  scratchNotes?: string;
}

export interface ReviewData {
  problemId: number;
  lastReviewed: string;       // ISO date
  score: number;              // 1-5
  reviewCount: number;        // total reviews (including failures)
  successCount: number;       // reviews where score >= 3
  nextReview: string;         // ISO date
  notes: string;
  timeComplexity: string;
  spaceComplexity: string;
  timeSpentSeconds?: number;
  totalTimeSpent?: number;
  notesHistory?: NoteEntry[];
  codeSolution?: string;
  easinessFactor: number;     // SM-2 EF, starts at 2.5
  interval: number;           // current interval in days
  retired: boolean;
}

// SM-2 constants
const MIN_EASE_FACTOR = 1.3;
const DEFAULT_EASE_FACTOR = 2.5;

/**
 * SM-2 ease factor update.
 * EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
 * Using our 1-5 scale directly (it maps well to SM-2's 1-5 quality range).
 */
const updateEaseFactor = (ef: number, score: number): number => {
  const delta = 0.1 - (5 - score) * (0.08 + (5 - score) * 0.02);
  return Math.max(MIN_EASE_FACTOR, ef + delta);
};

/**
 * Calculate the next interval in days.
 * successCount = number of past reviews where score >= 3 (not counting the current one).
 */
const calcInterval = (
  score: number,
  successCount: number,
  prevInterval: number,
  easeFactor: number,
): number => {
  // Failure: reset to 14 days regardless of history
  if (score < 3) return 14;

  // First successful review ever (or after a reset)
  if (successCount === 0) {
    if (score === 5) return 90;
    if (score === 4) return 45;
    return 21; // score 3
  }

  // Second successful review
  if (successCount === 1) {
    if (score === 5) return 240;
    if (score === 4) return 120;
    return 45; // score 3
  }

  // Subsequent reviews: multiply by EF with a score-based boost
  const scoreBoost = score === 5 ? 1.3 : score === 4 ? 1.0 : 0.8;
  const raw = Math.round(prevInterval * easeFactor * scoreBoost);

  // Hard floor to keep things meaningfully spread out
  const minInterval = score === 5 ? 90 : score === 4 ? 45 : 30;
  return Math.max(minInterval, raw);
};

export const calculateNextReview = (
  score: number,
  reviewCount: number,
  successCount: number,
  prevInterval: number = 0,
  currentEF: number = DEFAULT_EASE_FACTOR,
): { nextDate: Date; newEaseFactor: number; newInterval: number; newSuccessCount: number } => {
  const newEF = updateEaseFactor(currentEF, score);
  const newSuccessCount = score >= 3 ? successCount + 1 : 0; // reset success streak on fail
  const prevEffectiveInterval = prevInterval > 0 ? prevInterval : 0;

  const newInterval = calcInterval(score, successCount, prevEffectiveInterval, newEF);

  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + newInterval);
  nextDate.setHours(0, 0, 0, 0);

  return { nextDate, newEaseFactor: newEF, newInterval, newSuccessCount };
};

/** Push a problem to tomorrow without touching score/EF/interval. */
export const getSkipNextReview = (): Date => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const isReviewDue = (nextReviewDate: string): boolean => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const reviewDate = new Date(nextReviewDate);
  reviewDate.setHours(0, 0, 0, 0);
  return reviewDate <= today;
};

export const getReviewStatus = (
  reviewData: ReviewData | undefined,
): 'new' | 'due' | 'upcoming' | 'mastered' | 'retired' => {
  if (!reviewData) return 'new';
  if (reviewData.retired) return 'retired';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nextReview = new Date(reviewData.nextReview);
  nextReview.setHours(0, 0, 0, 0);

  if (nextReview <= today) return 'due';

  // Mastered: at least 3 successful reviews, last score good, interval long
  if (
    reviewData.successCount >= 3 &&
    reviewData.score >= 4 &&
    reviewData.interval >= 60
  ) {
    return 'mastered';
  }

  return 'upcoming';
};

export const getDaysUntilReview = (nextReviewDate: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const reviewDate = new Date(nextReviewDate);
  reviewDate.setHours(0, 0, 0, 0);
  return Math.ceil((reviewDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

/** Estimated retention using exponential decay: R = e^(-t/S) */
export const getRetentionEstimate = (reviewData: ReviewData | undefined): number => {
  if (!reviewData?.lastReviewed) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastReview = new Date(reviewData.lastReviewed);
  lastReview.setHours(0, 0, 0, 0);

  const daysSince = Math.floor((today.getTime() - lastReview.getTime()) / (1000 * 60 * 60 * 24));
  if (daysSince <= 0) return 100;

  const stability = reviewData.interval * (reviewData.easinessFactor / 2.5);
  const retention = Math.exp(-daysSince / stability) * 100;
  return Math.max(0, Math.min(100, Math.round(retention)));
};

export const DEFAULT_EASE = DEFAULT_EASE_FACTOR;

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
