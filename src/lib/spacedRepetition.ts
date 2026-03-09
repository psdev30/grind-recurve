/**
 * spacedRepetition.ts
 *
 * Core spaced-repetition algorithm for the grind-recurve LeetCode tracker.
 *
 * This file implements a *spread-out* variant of the SM-2 algorithm (the same
 * algorithm used by Anki and SuperMemo). It has been deliberately tuned for
 * LeetCode / algorithm-interview practice, where the goal is *pattern intuition*
 * rather than raw memorisation. Intervals are intentionally much longer than
 * traditional flashcard SM-2 so that when a review arrives you genuinely have
 * to re-derive the solution from scratch — not just recall muscle memory from a
 * session two days ago.
 *
 * Interval schedule at a glance (by score on a 1–5 scale):
 *   1–2 (fail):       14 days  — enough time to study the topic before retrying
 *   3   (struggled):  21 → 45 → grows with Ease Factor (min 30d after rep 2)
 *   4   (solid):      45 → 120 → grows with Ease Factor (min 45d after rep 2)
 *   5   (perfect):    90 → 240 → grows with Ease Factor (min 90d after rep 2)
 *
 * A problem aced every time: 90 → 240 → ~620 → ~1600 days — effectively years.
 */

// ---------------------------------------------------------------------------
// Interfaces / data shapes
// ---------------------------------------------------------------------------

/**
 * A single historical review entry stored inside `ReviewData.notesHistory`.
 * Each completed review appends one NoteEntry so that a user can look back at
 * every attempt, score, and notes they wrote on that date.
 */
export interface NoteEntry {
  /** ISO-8601 date-time string of when this review was completed. */
  date: string;
  /** Free-text notes the user typed during this review session. */
  notes: string;
  /** Score the user self-rated for this review (1 = blackout, 5 = perfect). */
  score: number;
  /** How many seconds the user spent on the problem in this session. */
  timeSpent: number;
  /** Big-O time complexity the user recorded, e.g. "O(n log n)". */
  timeComplexity: string;
  /** Big-O space complexity the user recorded, e.g. "O(n)". */
  spaceComplexity: string;
  /** Optional ephemeral whiteboard-style notes taken during the attempt. */
  scratchNotes?: string;
}

/**
 * The full spaced-repetition state for a single problem.
 * This is both the in-memory representation and (mapped from snake_case) the
 * shape that comes back from the `problem_progress` Supabase table.
 */
export interface ReviewData {
  /** Numeric ID that matches the problem's `id` field in the problems list. */
  problemId: number;
  /** ISO-8601 date-time of the most recent completed review. */
  lastReviewed: string;
  /** Score from the most recent review (1–5). */
  score: number;
  /**
   * Total number of reviews ever attempted, including failures (score < 3).
   * Used for display ("reviewed 7 times") but NOT used by the interval formula
   * — that uses `successCount` instead.
   */
  reviewCount: number;
  /**
   * Number of reviews where score >= 3 (i.e., successful attempts).
   * This is the counter that drives the interval tier progression in SM-2.
   * It resets to 0 on a failure so the user works back up from the first-
   * success tier after forgetting a problem.
   */
  successCount: number;
  /** ISO-8601 date-time of when this problem is scheduled for next review. */
  nextReview: string;
  /** Most recent free-text notes (also stored in notesHistory). */
  notes: string;
  /** Most recent time-complexity annotation. */
  timeComplexity: string;
  /** Most recent space-complexity annotation. */
  spaceComplexity: string;
  /** Duration of the most recent session in seconds. */
  timeSpentSeconds?: number;
  /** Cumulative seconds spent on this problem across all sessions. */
  totalTimeSpent?: number;
  /**
   * Ordered list of past review entries, newest first.
   * Capped at 50 entries in `useCustomProblems` and `useProblemsStore` to
   * keep the JSON payload manageable.
   */
  notesHistory?: NoteEntry[];
  /** User's saved code solution for this problem. */
  codeSolution?: string;
  /**
   * SM-2 Ease Factor — a floating-point multiplier that controls how fast
   * intervals grow. Starts at 2.5 (DEFAULT_EASE_FACTOR). Drops toward
   * MIN_EASE_FACTOR (1.3) on poor scores, rises above 2.5 on perfect scores.
   * A higher EF means longer intervals; a lower EF keeps reviews more frequent.
   */
  easinessFactor: number;
  /**
   * The interval (in days) that was scheduled after the most recent review.
   * Stored so the next review can use it as `prevInterval` to grow the series.
   */
  interval: number;
  /**
   * When true this problem is excluded from all scheduling — the user has
   * manually marked it as "retired" (mastered beyond needing further review).
   */
  retired: boolean;
}

// ---------------------------------------------------------------------------
// SM-2 constants
// ---------------------------------------------------------------------------

/**
 * The floor for the Ease Factor. SM-2 mandates a minimum of 1.3 to prevent
 * intervals from collapsing to near-zero for very hard problems.
 */
const MIN_EASE_FACTOR = 1.3;

/**
 * Starting Ease Factor for a brand-new problem.
 * 2.5 is the traditional SM-2 default. Problems that the user finds easy will
 * drift upward from here; hard problems will drop toward MIN_EASE_FACTOR.
 */
const DEFAULT_EASE_FACTOR = 2.5;

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Update the SM-2 Ease Factor after a review.
 *
 * Formula (straight from the original SM-2 paper):
 *   EF' = EF + (0.1 − (5 − q) × (0.08 + (5 − q) × 0.02))
 *
 * Where `q` is the quality score (1–5 on our scale).
 *
 * Intuition:
 *   - score 5: EF increases by +0.10  → intervals grow faster next time
 *   - score 4: EF increases by +0.00  → intervals stay at the same growth rate
 *   - score 3: EF decreases by -0.14  → intervals grow slightly slower
 *   - score 2: EF decreases by -0.32  → significant slowdown
 *   - score 1: EF decreases by -0.54  → heavy slowdown (but clamped to 1.3)
 *
 * The result is clamped to MIN_EASE_FACTOR so EF never goes below 1.3.
 */
const updateEaseFactor = (ef: number, score: number): number => {
  const delta = 0.1 - (5 - score) * (0.08 + (5 - score) * 0.02);
  return Math.max(MIN_EASE_FACTOR, ef + delta);
};

/**
 * Calculate the next review interval in days based on current performance.
 *
 * The algorithm uses a tiered approach instead of plain multiplicative SM-2:
 *
 * Tier 0 (successCount === 0, first ever success):
 *   Fixed "bootstrap" intervals so the very first review isn't too far away.
 *   Score 5 → 90d, score 4 → 45d, score 3 → 21d.
 *
 * Tier 1 (successCount === 1, second success):
 *   Larger fixed intervals. Score 5 → 240d, score 4 → 120d, score 3 → 45d.
 *
 * Tier 2+ (successCount >= 2, subsequent successes):
 *   Full multiplicative SM-2: interval × EF × scoreBoost, floored at a
 *   score-specific minimum to keep reviews meaningfully spaced.
 *
 * Failure (score < 3):
 *   Hard reset to 14 days regardless of history, giving the user time to re-
 *   study before the next attempt. successCount is also reset to 0 in
 *   `calculateNextReview` so the problem re-enters tier 0 on next success.
 *
 * @param score        Self-assessed quality of recall (1–5).
 * @param successCount Number of past *successful* (score >= 3) reviews BEFORE
 *                     this one. This is how we pick the tier.
 * @param prevInterval The interval (days) scheduled by the previous review.
 *                     0 if there was no previous successful review.
 * @param easeFactor   The Ease Factor *after* it has already been updated by
 *                     `updateEaseFactor` for this review.
 */
const calcInterval = (
  score: number,
  successCount: number,
  prevInterval: number,
  easeFactor: number,
): number => {
  // Failure: always reset to 14 days. The successCount reset (done in
  // calculateNextReview) ensures the next success restarts from tier 0.
  if (score < 3) return 14;

  // ---- Tier 0: first ever successful review ----
  // These fixed values represent the minimum meaningful gap before a second
  // look. Shorter than later tiers because the problem is still fresh.
  if (successCount === 0) {
    if (score === 5) return 90;
    if (score === 4) return 45;
    return 21; // score === 3
  }

  // ---- Tier 1: second successful review ----
  // Larger jumps because the user has now seen it twice successfully and it's
  // starting to consolidate in long-term memory.
  if (successCount === 1) {
    if (score === 5) return 240;
    if (score === 4) return 120;
    return 45; // score === 3
  }

  // ---- Tier 2+: full multiplicative SM-2 ----
  // scoreBoost amplifies or dampens the EF multiplication:
  //   score 5 (+30%) → very fast growth, rewarding near-perfect recall
  //   score 4 (×1.0) → standard growth via EF alone
  //   score 3 (−20%) → slower growth for uncertain recall
  const scoreBoost = score === 5 ? 1.3 : score === 4 ? 1.0 : 0.8;
  const raw = Math.round(prevInterval * easeFactor * scoreBoost);

  // Floor prevents the interval from compressing below a "meaningful" gap even
  // if EF or prevInterval is very small.
  const minInterval = score === 5 ? 90 : score === 4 ? 45 : 30;
  return Math.max(minInterval, raw);
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Compute everything needed to persist a completed review.
 *
 * This is the main entry point called by `useProblemsStore` and
 * `useCustomProblems` after the user submits a score.
 *
 * @param score           Self-assessed recall quality (1–5).
 * @param reviewCount     Total completed reviews (informational, not used in
 *                        the scheduling math — kept for display purposes).
 * @param successCount    Number of past successful (score >= 3) reviews BEFORE
 *                        this one. Drives the interval tier selection.
 * @param prevInterval    The interval in days that was set by the previous
 *                        review. Defaults to 0 (no history).
 * @param currentEF       The current Ease Factor before this review.
 *                        Defaults to DEFAULT_EASE_FACTOR (2.5).
 *
 * @returns An object containing:
 *   - `nextDate`        The Date object for the next scheduled review (time
 *                       is zeroed to midnight so day comparisons are stable).
 *   - `newEaseFactor`   The updated Ease Factor to persist.
 *   - `newInterval`     The interval in days to persist.
 *   - `newSuccessCount` The updated success streak count to persist:
 *                       incremented on success, reset to 0 on failure.
 */
export const calculateNextReview = (
  score: number,
  reviewCount: number,
  successCount: number,
  prevInterval: number = 0,
  currentEF: number = DEFAULT_EASE_FACTOR,
): { nextDate: Date; newEaseFactor: number; newInterval: number; newSuccessCount: number } => {
  // Update EF first — calcInterval receives the *new* EF so interval growth
  // reflects the just-submitted performance immediately.
  const newEF = updateEaseFactor(currentEF, score);

  // On failure reset success streak so the next success starts at tier 0.
  // On success increment by 1 — this becomes the `successCount` stored in DB.
  const newSuccessCount = score >= 3 ? successCount + 1 : 0;

  // Guard: if prevInterval is somehow negative treat it as zero.
  const prevEffectiveInterval = prevInterval > 0 ? prevInterval : 0;

  // Calculate interval using the *pre-update* successCount (the count of
  // successes BEFORE this review) so tier selection is consistent.
  const newInterval = calcInterval(score, successCount, prevEffectiveInterval, newEF);

  // Build the next-review Date, zeroed to midnight local time for stable
  // day-boundary comparisons in `isReviewDue` and `getDaysUntilReview`.
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + newInterval);
  nextDate.setHours(0, 0, 0, 0);

  return { nextDate, newEaseFactor: newEF, newInterval, newSuccessCount };
};

/**
 * Return a Date for "tomorrow at midnight", used when a user skips a problem.
 *
 * Skipping does NOT change the score, EF, or interval — it simply defers the
 * problem to the next day so it doesn't keep appearing in today's queue. The
 * caller is responsible for persisting only the `nextReview` date and leaving
 * all other fields unchanged.
 */
export const getSkipNextReview = (): Date => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(0, 0, 0, 0);
  return d;
};

/**
 * Returns true if a problem's scheduled review date is today or in the past.
 *
 * Both dates are zeroed to midnight before comparison so "today" includes any
 * time-of-day (a review due at 2026-03-08T23:59:59 is still due on 2026-03-08).
 *
 * @param nextReviewDate ISO-8601 date string from `ReviewData.nextReview`.
 */
export const isReviewDue = (nextReviewDate: string): boolean => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const reviewDate = new Date(nextReviewDate);
  reviewDate.setHours(0, 0, 0, 0);
  // <= means: due today OR overdue (past date)
  return reviewDate <= today;
};

/**
 * Determine the display status of a problem for the UI.
 *
 * Status values and their meaning:
 *   'new'      — No review data exists yet; the problem has never been attempted.
 *   'due'      — The scheduled review date is today or in the past (overdue).
 *   'mastered' — The user has reviewed it >= 3 times successfully with a recent
 *                score >= 4 and a current interval of 60+ days. Not yet due.
 *   'upcoming' — Scheduled for a future date, but not yet mastered.
 *   'retired'  — Explicitly marked retired by the user; excluded from scheduling.
 *
 * Note: 'retired' is checked before 'due' because a retired problem should
 * never appear in the review queue even if its date is technically past.
 *
 * @param reviewData The ReviewData for the problem, or undefined if never reviewed.
 */
export const getReviewStatus = (
  reviewData: ReviewData | undefined,
): 'new' | 'due' | 'upcoming' | 'mastered' | 'retired' => {
  // No record in the database at all → genuinely new.
  if (!reviewData) return 'new';

  // Retired takes priority over everything including overdue dates.
  if (reviewData.retired) return 'retired';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nextReview = new Date(reviewData.nextReview);
  nextReview.setHours(0, 0, 0, 0);

  // If the next review date is today or earlier → needs to be done.
  if (nextReview <= today) return 'due';

  // Mastered = the problem is well-established in long-term memory.
  // All three conditions must hold simultaneously:
  //   successCount >= 3: reviewed and passed at least 3 separate times
  //   score >= 4: most recent recall was "solid" or "perfect"
  //   interval >= 60: currently scheduled far enough out to indicate retention
  if (
    reviewData.successCount >= 3 &&
    reviewData.score >= 4 &&
    reviewData.interval >= 60
  ) {
    return 'mastered';
  }

  // Future date, not yet mastered → upcoming.
  return 'upcoming';
};

/**
 * How many days until a problem's scheduled review.
 *
 * Returns a negative number if the problem is overdue (e.g., -3 means 3 days
 * past due). Returns 0 if due today. Both dates are zeroed to midnight.
 *
 * @param nextReviewDate ISO-8601 date string from `ReviewData.nextReview`.
 */
export const getDaysUntilReview = (nextReviewDate: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const reviewDate = new Date(nextReviewDate);
  reviewDate.setHours(0, 0, 0, 0);
  // Divide millisecond difference by ms-per-day, round up so partial days
  // count as a full day (e.g., 25 hours remaining → 2 days, not 1).
  return Math.ceil((reviewDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

/**
 * Estimate the user's current retention probability for a problem as a
 * percentage (0–100), using the exponential forgetting curve:
 *
 *   R = e^(−t / S)  × 100
 *
 * Where:
 *   t = days elapsed since the last review
 *   S = "stability" — how many days the memory is expected to last at
 *       ~37% retention (one time-constant). We approximate stability as
 *       the current interval scaled by how "strong" the EF is relative
 *       to the neutral default (2.5):
 *         S = interval × (easinessFactor / 2.5)
 *
 * A problem reviewed 0 days ago returns 100%. A problem with no review
 * data returns 0% (it has never been consolidated into memory at all).
 *
 * This is displayed in the UI as a rough indicator, not a precise prediction.
 *
 * @param reviewData The ReviewData for the problem, or undefined if never reviewed.
 */
export const getRetentionEstimate = (reviewData: ReviewData | undefined): number => {
  // No data means no memory has been formed → 0% retention.
  if (!reviewData?.lastReviewed) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastReview = new Date(reviewData.lastReviewed);
  lastReview.setHours(0, 0, 0, 0);

  const daysSince = Math.floor((today.getTime() - lastReview.getTime()) / (1000 * 60 * 60 * 24));

  // If reviewed today (daysSince <= 0) retention is 100% — avoid division issues.
  if (daysSince <= 0) return 100;

  // Stability scales the forgetting curve: stronger EF → slower forgetting.
  const stability = reviewData.interval * (reviewData.easinessFactor / 2.5);
  const retention = Math.exp(-daysSince / stability) * 100;

  // Clamp to [0, 100] and round to a whole number for display.
  return Math.max(0, Math.min(100, Math.round(retention)));
};

/**
 * Re-export DEFAULT_EASE_FACTOR under the shorter alias `DEFAULT_EASE` used
 * throughout the hooks so callers don't have to import the constant separately.
 */
export const DEFAULT_EASE = DEFAULT_EASE_FACTOR;

/**
 * Format a duration in seconds to a human-readable string.
 *
 * Output format:
 *   < 1 hour:  "M:SS"   (e.g., "7:04")
 *   >= 1 hour: "H:MM:SS" (e.g., "1:07:04")
 *
 * Used in the review history and session timer UI components.
 *
 * @param seconds Total duration in whole seconds.
 */
export const formatTime = (seconds: number): string => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    // Zero-pad minutes and seconds so "1:7:4" never appears — always "1:07:04".
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  // No hours — zero-pad seconds only ("7:04", not "7:4").
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};
