/**
 * useProblemsStore.ts
 *
 * The central state management hook for the entire application. This is the most
 * important file in the codebase — everything related to problems, reviews, and
 * daily scheduling flows through here.
 *
 * Responsibilities:
 *  1. Load all problem review data from Supabase on mount (keyed by problem name).
 *  2. Expose CRUD-style actions: updateReview, updateNotes, skipProblem,
 *     retireProblem, unretireProblem.
 *  3. Generate and cache today's daily plan — a fixed list of due reviews + new
 *     problems chosen at load time so it doesn't change as the user works through it.
 *  4. Persist dismissed problems and manually-added bonus problems in localStorage
 *     so they survive page reloads within the same calendar day.
 *  5. Expose aggregate stat helpers used by TodayView, WeeklySummaryView, etc.
 *
 * Data model notes:
 *  - The Supabase table `problem_progress` stores one row per (user_id, problem_name).
 *  - Problems are identified in-memory by numeric `id` (from neetcode150.ts) but
 *    stored in the DB by `problem_name` (string) to survive future ID reshuffles.
 *  - `successCount` (not `reviewCount`) drives the SM-2 interval tier progression.
 *    See spacedRepetition.ts for details.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ReviewData,
  NoteEntry,
  calculateNextReview,
  getReviewStatus,
  getSkipNextReview,
  DEFAULT_EASE,
} from '@/lib/spacedRepetition';
import { neetcode150Problems, Problem, Difficulty, Topic, getTopicOrder } from '@/data/neetcode150';
import { Settings } from './useSettings';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { validateReviewInput, validateNotesInput } from '@/lib/validationSchemas';

// Re-export ReviewData so consumers of this hook don't need to import from two places.
export type { ReviewData };

/**
 * A Problem enriched with the user's current review data and a computed status.
 *
 * `status` is derived by `getReviewStatus()` and can be:
 *  - 'new'      — never attempted; not yet in the DB
 *  - 'due'      — has a nextReview date <= today; overdue or due today
 *  - 'upcoming' — has a nextReview date in the future; scheduled but not yet due
 *  - 'mastered' — interval has grown large enough to be considered mastered
 *  - 'retired'  — user explicitly archived this problem; excluded from daily queue
 */
export interface ProblemWithReview extends Problem {
  reviewData?: ReviewData;
  status: 'new' | 'due' | 'upcoming' | 'mastered' | 'retired';
}

/**
 * A lightweight representation of a problem inside the daily plan.
 * Only the id and status are stored so the plan object stays small and
 * JSON-serializable for localStorage persistence.
 */
interface PlannedProblem {
  id: number;
  status: 'new' | 'due' | 'upcoming' | 'mastered' | 'retired';
}

/**
 * The full shape of today's generated plan, stored in component state.
 *
 * `problems`      — the base plan generated once per day (due reviews + new problems)
 * `completedIds`  — IDs reviewed during this session (derived from DB on load)
 * `bonusProblems` — extra problems the user added manually via "Add to Today" or
 *                   the "Want to do more?" button; persisted to localStorage
 */
interface TodaysPlan {
  date: string;        // YYYY-MM-DD in America/New_York timezone
  problems: PlannedProblem[];
  completedIds: number[];
  bonusProblems: PlannedProblem[];
}

/**
 * Returns today's date as a YYYY-MM-DD string in the America/New_York timezone.
 * This is used as a consistent date key throughout the daily plan logic.
 * Using ET (not UTC) means the plan doesn't roll over at midnight UTC for US users.
 */
const getTodayString = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

// ─── Row → ReviewData mapping ─────────────────────────────────────────────────

/**
 * Maps a raw Supabase `problem_progress` row to the in-memory `ReviewData` shape.
 *
 * Key notes:
 *  - `success_count` is optional in older rows (before the SM-2 migration); we fall
 *    back to `review_count` for backwards compatibility.
 *  - `ease_factor` and `interval_days` are similarly nullable in older rows; we fall
 *    back to the algorithm defaults so old rows get picked up smoothly.
 *  - `notes_history` is stored as a JSONB column and cast via `as unknown as NoteEntry[]`
 *    because Supabase's generated types don't know the inner schema.
 */
const rowToReviewData = (row: any, problemId: number): ReviewData => ({
  problemId,
  lastReviewed: row.last_reviewed || '',
  score: row.score || 0,
  reviewCount: row.review_count || 0,
  // Older rows won't have success_count; treat review_count as the fallback
  successCount: row.success_count ?? (row.review_count || 0),
  nextReview: row.next_review || '',
  notes: row.notes || '',
  timeComplexity: row.time_complexity || '',
  spaceComplexity: row.space_complexity || '',
  timeSpentSeconds: row.time_spent || 0,
  totalTimeSpent: row.time_spent || 0,
  codeSolution: row.code_solution || '',
  // Supabase returns JSONB as `unknown`; cast it to the known NoteEntry array type
  notesHistory: (row.notes_history as unknown as NoteEntry[]) || [],
  easinessFactor: row.ease_factor ?? DEFAULT_EASE,
  interval: row.interval_days ?? 0,
  retired: row.retired ?? false,
});

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * Generates the localStorage key for today's dismissed problem IDs.
 * The date suffix ensures the dismissed set resets automatically the next calendar day —
 * dismissed problems from yesterday won't carry over.
 */
const DISMISSED_KEY = () => `today-dismissed-${new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })}`;

/**
 * useProblemsStore — the main data hook.
 *
 * Must be called inside an AuthProvider (uses `useAuth` internally).
 * Triggers a Supabase fetch on mount whenever `user` is set.
 */
export const useProblemsStore = () => {
  const { user } = useAuth();

  /**
   * Map from numeric problem ID → ReviewData.
   * Only problems that have been attempted at least once (or had notes saved)
   * will have an entry here. "New" problems have no entry.
   */
  const [reviewDataMap, setReviewDataMap] = useState<Record<number, ReviewData>>({});

  /** True while the initial Supabase fetch is in-flight. Used to show a loading spinner. */
  const [loading, setLoading] = useState(true);

  /**
   * Set of problem IDs reviewed in the current calendar day (ET timezone).
   * Populated on load by inspecting `last_reviewed` timestamps, and updated
   * optimistically whenever the user completes a review or skip.
   * Used to filter out completed problems from the today queue without re-fetching.
   */
  const [completedToday, setCompletedToday] = useState<Set<number>>(new Set());

  /**
   * The generated daily plan. Null before the first call to `getOrCreateTodaysPlan`.
   * Stored in state so all consumers that call `getTodaysProblems` see the same plan.
   */
  const [todaysPlan, setTodaysPlan] = useState<TodaysPlan | null>(null);

  /**
   * Set of problem IDs dismissed from today's queue (via the "remove" button on a card).
   * Persisted to localStorage under DISMISSED_KEY so a page refresh doesn't restore
   * a card the user explicitly closed.
   * Initialized lazily from localStorage so the value is ready before first render.
   */
  const [dismissedToday, setDismissedToday] = useState<Set<number>>(() => {
    try {
      const raw = localStorage.getItem(DISMISSED_KEY());
      return new Set(raw ? JSON.parse(raw) : []);
    } catch { return new Set(); }
  });

  /**
   * Ref used to guard against calling `setTodaysPlan` more than once during the
   * same session. Without this guard, re-renders triggered by state updates could
   * cause the plan to be re-generated (picking different bonus problems, etc.).
   */
  const planInitialized = useRef(false);

  // ── Load data from Supabase ───────────────────────────────────────────────

  /**
   * Fetches all rows from `problem_progress` for the current user on mount.
   * Re-runs whenever `user` changes (e.g., after login/logout).
   *
   * After loading:
   *  - Builds reviewDataMap keyed by numeric problem ID (matched via problem name).
   *  - Derives `completedToday` by filtering rows whose `last_reviewed` falls on today
   *    in ET, so the UI immediately reflects work done earlier in the same session.
   */
  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from('problem_progress')
        .select('*')
        .eq('user_id', user.id);

      if (error) {
        toast.error('Failed to load progress from cloud');
        console.error('Error loading progress:', error);
      } else if (data) {
        const map: Record<number, ReviewData> = {};
        data.forEach(row => {
          // Match DB rows to in-memory problems by name rather than ID,
          // so IDs can be reassigned in neetcode150.ts without losing data.
          const problem = neetcode150Problems.find(p => p.name === row.problem_name);
          if (problem) {
            map[problem.id] = rowToReviewData(row, problem.id);
          }
        });
        setReviewDataMap(map);

        // Determine which problems were already reviewed today (ET timezone).
        // This lets the today view immediately show the right remaining count
        // if the user refreshes mid-session.
        const todayStr = getTodayString();
        const completedIds = data
          .filter(row => {
            if (!row.last_reviewed) return false;
            const reviewedDate = new Date(row.last_reviewed).toLocaleDateString('en-CA', {
              timeZone: 'America/New_York',
            });
            return reviewedDate === todayStr;
          })
          .map(row => neetcode150Problems.find(p => p.name === row.problem_name)?.id)
          .filter((id): id is number => id !== undefined);
        setCompletedToday(new Set(completedIds));
      }

      setLoading(false);
    };

    loadData();
  }, [user]);

  // ── updateReview ─────────────────────────────────────────────────────────

  /**
   * Records a completed review for a problem, runs the SM-2 calculation, and
   * persists the result to Supabase.
   *
   * Flow:
   *  1. Validate inputs via Zod schema (validateReviewInput).
   *  2. Pull existing review data (if any) to compute incremented counts.
   *  3. Call `calculateNextReview` from spacedRepetition.ts to get the new
   *     interval, ease factor, next date, and success count.
   *  4. Prepend a new NoteEntry to the running history (capped at 50 entries).
   *  5. Optimistically update local state (reviewDataMap + completedToday).
   *  6. Upsert the row to Supabase (conflict key: user_id + problem_name).
   *
   * @param problemId          - numeric ID of the problem
   * @param score              - SM-2 score 1–5 (1–2 = fail, 3 = struggle, 4 = solid, 5 = perfect)
   * @param timeSpentSeconds   - seconds spent on this attempt (added to totalTimeSpent)
   * @param notes              - optional free-text notes for this attempt
   * @param timeComplexity     - optional Big-O time complexity string
   * @param spaceComplexity    - optional Big-O space complexity string
   * @param codeSolution       - optional code snippet for this attempt
   * @param scratchNotes       - optional scratch/draft notes (stored in NoteEntry but not shown as primary notes)
   */
  const updateReview = useCallback(
    async (
      problemId: number,
      score: number,
      timeSpentSeconds: number,
      notes?: string,
      timeComplexity?: string,
      spaceComplexity?: string,
      codeSolution?: string,
      scratchNotes?: string,
    ) => {
      if (!user) return;
      const problem = neetcode150Problems.find(p => p.id === problemId);
      if (!problem) return;

      // Validate all inputs before writing anything
      const validationResult = validateReviewInput({
        score,
        timeSpentSeconds,
        notes,
        timeComplexity,
        spaceComplexity,
        codeSolution,
      });
      if (!validationResult.success) {
        toast.error('Validation error', {
          description: validationResult.error.errors[0]?.message || 'Invalid input',
        });
        return;
      }

      const v = validationResult.data;
      const existing = reviewDataMap[problemId];

      // Increment total review count (every attempt, pass or fail)
      const reviewCount = (existing?.reviewCount || 0) + 1;

      // successCount is what drives the SM-2 tier progression; calculateNextReview
      // will increment it internally if the score qualifies as a success.
      const successCount = existing?.successCount ?? 0;
      const prevInterval = existing?.interval ?? 0;
      const currentEF = existing?.easinessFactor ?? DEFAULT_EASE;

      // Core SM-2 calculation — returns the next review date, updated ease factor,
      // new interval in days, and the new success count.
      const { nextDate, newEaseFactor, newInterval, newSuccessCount } = calculateNextReview(
        v.score,
        reviewCount,
        successCount,
        prevInterval,
        currentEF,
      );

      // Accumulate total time across all attempts for stats display
      const totalTimeSpent = (existing?.totalTimeSpent || 0) + v.timeSpentSeconds;

      // Build the NoteEntry for this attempt and prepend it to history.
      // History is capped at 50 entries to keep the JSONB column manageable.
      const newNoteEntry: NoteEntry = {
        date: new Date().toISOString(),
        notes: v.notes || '',
        score: v.score,
        timeSpent: v.timeSpentSeconds,
        timeComplexity: v.timeComplexity || '',
        spaceComplexity: v.spaceComplexity || '',
        ...(scratchNotes ? { scratchNotes } : {}),
      };
      const notesHistory = [newNoteEntry, ...(existing?.notesHistory || [])].slice(0, 50);

      // Build the complete updated ReviewData object
      const newReviewData: ReviewData = {
        problemId,
        lastReviewed: new Date().toISOString(),
        score: v.score,
        reviewCount,
        successCount: newSuccessCount,
        nextReview: nextDate.toISOString(),
        notes: v.notes || '',
        // Prefer the new value if supplied, otherwise keep the existing value.
        timeComplexity: v.timeComplexity ?? existing?.timeComplexity ?? '',
        spaceComplexity: v.spaceComplexity ?? existing?.spaceComplexity ?? '',
        timeSpentSeconds: v.timeSpentSeconds,
        totalTimeSpent,
        notesHistory,
        codeSolution: v.codeSolution ?? existing?.codeSolution ?? '',
        easinessFactor: newEaseFactor,
        interval: newInterval,
        retired: false, // Reviewing always un-retires a problem
      };

      // Optimistic update — update the UI immediately before the network call
      setReviewDataMap(prev => ({ ...prev, [problemId]: newReviewData }));
      setCompletedToday(prev => new Set([...prev, problemId]));

      // Persist to Supabase; on conflict (same user + problem_name) update the row
      const { error } = await supabase.from('problem_progress').upsert(
        [
          {
            user_id: user.id,
            problem_name: problem.name,
            score: v.score,
            time_spent: totalTimeSpent,
            notes: v.notes || '',
            last_reviewed: new Date().toISOString(),
            next_review: nextDate.toISOString(),
            review_count: reviewCount,
            success_count: newSuccessCount,
            time_complexity: v.timeComplexity ?? existing?.timeComplexity ?? '',
            space_complexity: v.spaceComplexity ?? existing?.spaceComplexity ?? '',
            code_solution: v.codeSolution ?? existing?.codeSolution ?? '',
            // JSON.parse(JSON.stringify(...)) strips any non-serializable values
            // and ensures the JSONB column receives a plain JS object
            notes_history: JSON.parse(JSON.stringify(notesHistory)),
            ease_factor: newEaseFactor,
            interval_days: newInterval,
            retired: false,
          },
        ],
        { onConflict: 'user_id,problem_name' },
      );

      if (error) {
        toast.error('Failed to save review to cloud');
        console.error('Error saving progress:', error);
      }
    },
    [reviewDataMap, user],
  );

  // ── updateNotes ──────────────────────────────────────────────────────────

  /**
   * Saves notes, time/space complexity, and code solution for a problem WITHOUT
   * counting it as a review or changing the scheduled next review date.
   *
   * This is called from the "Edit Notes" panel on a ProblemCard — useful for
   * adding a reference solution or complexity analysis at any time.
   *
   * If the problem already has a DB row, a targeted UPDATE is used (more efficient).
   * If it has no DB row yet (problem never attempted), an UPSERT creates the row.
   */
  const updateNotes = useCallback(
    async (
      problemId: number,
      notes: string,
      timeComplexity: string,
      spaceComplexity: string,
      codeSolution?: string,
    ) => {
      if (!user) return;
      const problem = neetcode150Problems.find(p => p.id === problemId);
      if (!problem) return;

      const validationResult = validateNotesInput({ notes, timeComplexity, spaceComplexity, codeSolution });
      if (!validationResult.success) {
        toast.error('Validation error', {
          description: validationResult.error.errors[0]?.message || 'Invalid input',
        });
        return;
      }

      const v = validationResult.data;
      const existing = reviewDataMap[problemId];

      // Build a baseline ReviewData in case this is the first time saving notes
      // for a problem that has never been reviewed.
      const base = existing || {
        problemId,
        lastReviewed: '',
        score: 0,
        reviewCount: 0,
        successCount: 0,
        nextReview: '',
        notes: '',
        timeComplexity: '',
        spaceComplexity: '',
        notesHistory: [],
        codeSolution: '',
        easinessFactor: DEFAULT_EASE,
        interval: 0,
        retired: false,
      };

      // Optimistic local update — merge only the notes fields
      setReviewDataMap(prev => ({
        ...prev,
        [problemId]: {
          ...base,
          notes: v.notes,
          timeComplexity: v.timeComplexity,
          spaceComplexity: v.spaceComplexity,
          codeSolution: v.codeSolution ?? base.codeSolution,
        },
      }));

      const updateData: Record<string, any> = {
        notes: v.notes,
        time_complexity: v.timeComplexity,
        space_complexity: v.spaceComplexity,
      };
      // Only include code_solution in the payload if it was provided,
      // to avoid accidentally clearing an existing solution
      if (v.codeSolution !== undefined) updateData.code_solution = v.codeSolution;

      if (existing) {
        // Row exists — use a precise UPDATE to avoid touching review fields
        const { error } = await supabase
          .from('problem_progress')
          .update(updateData)
          .eq('user_id', user.id)
          .eq('problem_name', problem.name);
        if (error) {
          toast.error('Failed to save notes to cloud');
          console.error('Error saving notes:', error);
        }
      } else {
        // No row yet — create one via UPSERT with zero review stats
        const { error } = await supabase.from('problem_progress').upsert(
          [{ user_id: user.id, problem_name: problem.name, ...updateData, score: 0, review_count: 0, notes_history: [] }],
          { onConflict: 'user_id,problem_name' },
        );
        if (error) {
          toast.error('Failed to save notes to cloud');
          console.error('Error saving notes:', error);
        }
      }
    },
    [reviewDataMap, user],
  );

  // ── skipProblem ──────────────────────────────────────────────────────────

  /**
   * Skips a problem for today without grading it.
   *
   * Calls `getSkipNextReview()` which returns "tomorrow" — effectively pushing
   * the problem back by one day without affecting the ease factor or interval.
   * The problem is marked as completed today (so it disappears from the queue)
   * but the review count is NOT incremented.
   *
   * Use case: the user recognises the problem but doesn't want to do a full review.
   */
  const skipProblem = useCallback(
    async (problemId: number) => {
      if (!user) return;
      const problem = neetcode150Problems.find(p => p.id === problemId);
      if (!problem) return;

      const existing = reviewDataMap[problemId];
      const nextDate = getSkipNextReview(); // Returns tomorrow's date

      // Merge the new nextReview date into the existing data (or defaults)
      const updated: ReviewData = {
        ...existing,
        problemId,
        lastReviewed: existing?.lastReviewed || '',
        score: existing?.score || 0,
        reviewCount: existing?.reviewCount || 0,
        successCount: existing?.successCount ?? 0,
        nextReview: nextDate.toISOString(),
        notes: existing?.notes || '',
        timeComplexity: existing?.timeComplexity || '',
        spaceComplexity: existing?.spaceComplexity || '',
        easinessFactor: existing?.easinessFactor ?? DEFAULT_EASE,
        interval: existing?.interval ?? 0,
        retired: false,
      };

      // Optimistic update — hide from today's queue immediately
      setReviewDataMap(prev => ({ ...prev, [problemId]: updated }));
      setCompletedToday(prev => new Set([...prev, problemId]));

      // Persist the updated next_review date to Supabase
      const { error } = await supabase.from('problem_progress').upsert(
        [
          {
            user_id: user.id,
            problem_name: problem.name,
            score: updated.score,
            next_review: nextDate.toISOString(),
            review_count: updated.reviewCount,
            last_reviewed: updated.lastReviewed || null,
            notes: updated.notes,
            time_complexity: updated.timeComplexity,
            space_complexity: updated.spaceComplexity,
            ease_factor: updated.easinessFactor,
            interval_days: updated.interval,
            success_count: updated.successCount,
            retired: false,
          },
        ],
        { onConflict: 'user_id,problem_name' },
      );
      if (error) {
        toast.error('Failed to skip problem in cloud');
        console.error('Error skipping problem:', error);
      }
    },
    [reviewDataMap, user],
  );

  // ── retireProblem ────────────────────────────────────────────────────────

  /**
   * Permanently archives a problem so it never appears in the daily queue again.
   *
   * Sets `retired: true` both locally and in Supabase. Retired problems still
   * appear in AllProblemsView (filterable via the "Retired" toggle) and can be
   * un-retired at any time via `unretireProblem`.
   *
   * The review history and scores are preserved — retiring only affects scheduling.
   */
  const retireProblem = useCallback(
    async (problemId: number) => {
      if (!user) return;
      const problem = neetcode150Problems.find(p => p.id === problemId);
      if (!problem) return;

      const existing = reviewDataMap[problemId];
      const updated: ReviewData = {
        ...existing,
        problemId,
        lastReviewed: existing?.lastReviewed || new Date().toISOString(),
        score: existing?.score || 0,
        reviewCount: existing?.reviewCount || 0,
        successCount: existing?.successCount ?? 0,
        nextReview: existing?.nextReview || new Date().toISOString(),
        notes: existing?.notes || '',
        timeComplexity: existing?.timeComplexity || '',
        spaceComplexity: existing?.spaceComplexity || '',
        easinessFactor: existing?.easinessFactor ?? DEFAULT_EASE,
        interval: existing?.interval ?? 0,
        retired: true, // The key change — mark as retired
      };

      setReviewDataMap(prev => ({ ...prev, [problemId]: updated }));

      const { error } = await supabase
        .from('problem_progress')
        .upsert(
          [{ user_id: user.id, problem_name: problem.name, retired: true }],
          { onConflict: 'user_id,problem_name' },
        );
      if (error) {
        toast.error('Failed to retire problem in cloud');
        console.error('Error retiring problem:', error);
      }
    },
    [reviewDataMap, user],
  );

  // ── unretireProblem ──────────────────────────────────────────────────────

  /**
   * Restores a retired problem back into the review schedule.
   *
   * Sets `retired: false` and resets `nextReview` to tomorrow (midnight) so the
   * problem re-enters the queue starting the next calendar day, not immediately today.
   * This prevents a just-unretired problem from cluttering today's queue.
   */
  const unretireProblem = useCallback(
    async (problemId: number) => {
      if (!user) return;
      const problem = neetcode150Problems.find(p => p.id === problemId);
      if (!problem) return;

      const existing = reviewDataMap[problemId];
      if (!existing) return; // Can't unretire a problem that was never attempted

      // Schedule for tomorrow at midnight to give the user a clean separation
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);

      setReviewDataMap(prev => ({
        ...prev,
        [problemId]: { ...existing, nextReview: tomorrow.toISOString(), retired: false },
      }));

      const { error } = await supabase
        .from('problem_progress')
        .update({ retired: false, next_review: tomorrow.toISOString() })
        .eq('user_id', user.id)
        .eq('problem_name', problem.name);
      if (error) {
        toast.error('Failed to restore problem in cloud');
        console.error('Error unretiring problem:', error);
      }
    },
    [reviewDataMap, user],
  );

  // ── getProblemsWithReview ────────────────────────────────────────────────

  /**
   * Returns all 150 NeetCode problems enriched with each problem's current
   * ReviewData (if any) and its computed status.
   *
   * Problems with no entry in reviewDataMap will have `reviewData: undefined`
   * and `status: 'new'`.
   *
   * This is the primary data source for AllProblemsView, TodayView stats, etc.
   * It is memoized with `useCallback` so referential equality is stable across
   * renders when reviewDataMap hasn't changed.
   */
  const getProblemsWithReview = useCallback(
    (): ProblemWithReview[] =>
      neetcode150Problems.map(problem => ({
        ...problem,
        reviewData: reviewDataMap[problem.id],
        status: getReviewStatus(reviewDataMap[problem.id]),
      })),
    [reviewDataMap],
  );

  // ── generateTodaysPlan ───────────────────────────────────────────────────

  /**
   * Generates the base daily plan: a sorted list of due reviews and new problems.
   *
   * Due reviews:
   *  - Sorted by nextReview date ascending (most overdue first), then by score
   *    ascending (lowest score first as a tie-breaker — struggling problems earlier).
   *  - Capped at `settings.maxReviewsPerDay`.
   *
   * New problems:
   *  - Sorted by topic curriculum order (getTopicOrder), then by `order` within
   *    the topic. This ensures the user works through the NeetCode 150 curriculum
   *    in the intended sequence.
   *  - Capped at `settings.dailyNewProblems`.
   *
   * Returns due reviews first, then new problems. The plan does NOT include
   * retired or dismissed problems.
   */
  const generateTodaysPlan = useCallback(
    (settings: Settings): PlannedProblem[] => {
      const problems = getProblemsWithReview();

      // Pick the most overdue problems up to the daily cap
      const due = problems
        .filter(p => p.status === 'due')
        .sort((a, b) => {
          const dateDiff =
            new Date(a.reviewData!.nextReview).getTime() -
            new Date(b.reviewData!.nextReview).getTime();
          if (dateDiff !== 0) return dateDiff;
          // Tie-break: lower score = show earlier (more practice needed)
          return (a.reviewData?.score || 3) - (b.reviewData?.score || 3);
        })
        .slice(0, settings.maxReviewsPerDay)
        .map(p => ({ id: p.id, status: p.status }));

      // Pick new problems in curriculum order up to the daily cap
      const newProblems = problems
        .filter(p => p.status === 'new')
        .sort((a, b) => {
          const topicDiff = getTopicOrder(a.topic) - getTopicOrder(b.topic);
          return topicDiff !== 0 ? topicDiff : a.order - b.order;
        })
        .slice(0, settings.dailyNewProblems)
        .map(p => ({ id: p.id, status: p.status }));

      return [...due, ...newProblems];
    },
    [getProblemsWithReview],
  );

  // ── Persist manually-added bonus problems across reloads ─────────────────

  /**
   * localStorage key for today's bonus problems (manually added via "Add to Today"
   * or the "Want to do more?" bonus button).
   * Date-scoped so it auto-expires the next calendar day.
   */
  const BONUS_KEY = `today-bonus-${getTodayString()}`;

  /** Reads saved bonus problems from localStorage. Returns [] if the key is missing or corrupt. */
  const loadSavedBonus = (): PlannedProblem[] => {
    try {
      const raw = localStorage.getItem(BONUS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  };

  /** Writes the current bonus list to localStorage for cross-reload persistence. */
  const saveBonus = (bonus: PlannedProblem[]) => {
    try { localStorage.setItem(BONUS_KEY, JSON.stringify(bonus)); } catch {}
  };

  // ── getOrCreateTodaysPlan ────────────────────────────────────────────────

  /**
   * Returns (and if needed, creates) today's TodaysPlan.
   *
   * The plan is created lazily on the first call and cached in `todaysPlan` state.
   * On subsequent calls within the same day it returns the cached plan immediately,
   * ensuring the queue doesn't change as the user completes problems.
   *
   * If data is still loading from Supabase, returns an empty placeholder plan so
   * callers don't have to null-check.
   *
   * The `planInitialized` ref prevents React's StrictMode double-invocation from
   * creating two plans and stomping one over the other.
   */
  const getOrCreateTodaysPlan = useCallback(
    (settings: Settings): TodaysPlan => {
      // Return the cached plan if it's still for today
      if (todaysPlan && todaysPlan.date === getTodayString()) return todaysPlan;

      // Return empty placeholder while Supabase data is loading
      if (loading) {
        return {
          date: getTodayString(),
          problems: [],
          completedIds: Array.from(completedToday),
          bonusProblems: [],
        };
      }

      // Generate the base plan, filtering out problems dismissed this session
      const planned = generateTodaysPlan(settings).filter(p => !dismissedToday.has(p.id));
      const planIds = new Set(planned.map(p => p.id));

      // Restore any bonus problems the user added before the last page reload.
      // Filter out any that are now in the base plan or were dismissed.
      const savedBonus = loadSavedBonus().filter(p => !planIds.has(p.id) && !dismissedToday.has(p.id));

      const newPlan: TodaysPlan = {
        date: getTodayString(),
        problems: planned,
        completedIds: Array.from(completedToday),
        bonusProblems: savedBonus,
      };

      // Only commit the plan to state once per day to prevent re-renders from
      // regenerating a different plan mid-session
      if (!planInitialized.current || todaysPlan?.date !== getTodayString()) {
        planInitialized.current = true;
        setTodaysPlan(newPlan);
      }

      return newPlan;
    },
    [todaysPlan, generateTodaysPlan, completedToday, loading],
  );

  // ── addProblemToToday ─────────────────────────────────────────────────────

  /**
   * Manually adds a problem to today's bonus queue.
   *
   * Called from AllProblemsView when the user clicks "Add to Today" on a card.
   * Guards against duplicates (checking both base plan and existing bonus list).
   * Persists the updated bonus list to localStorage so a reload doesn't lose it.
   */
  const addProblemToToday = useCallback(
    (problemId: number) => {
      const problem = neetcode150Problems.find(p => p.id === problemId);
      if (!problem) return;

      setTodaysPlan(prev => {
        const base = prev || {
          date: getTodayString(),
          problems: [],
          completedIds: [],
          bonusProblems: [],
        };
        // Guard: don't add if already in plan or bonus list
        if ([...base.problems, ...base.bonusProblems].some(p => p.id === problemId)) return base;
        const status = getReviewStatus(reviewDataMap[problemId]);
        const newBonus = [...base.bonusProblems, { id: problemId, status }];
        saveBonus(newBonus);
        return { ...base, bonusProblems: newBonus };
      });
    },
    [reviewDataMap],
  );

  // ── removeProblemFromToday ────────────────────────────────────────────────

  /**
   * Removes a problem from today's queue and adds it to the dismissed set.
   *
   * Called when the user clicks the "remove" (X) button on a problem card in TodayView.
   * The problem is removed from both the base plan and the bonus list, and its ID is
   * added to the dismissedToday set so it won't be re-added if the page reloads.
   *
   * Note: This does NOT affect the Supabase schedule — the problem will still
   * appear on future days as normally scheduled.
   */
  const removeProblemFromToday = useCallback((problemId: number) => {
    setTodaysPlan(prev => {
      if (!prev) return prev;
      const newBonus = prev.bonusProblems.filter(p => p.id !== problemId);
      saveBonus(newBonus); // Persist updated bonus list
      return {
        ...prev,
        problems: prev.problems.filter(p => p.id !== problemId),
        bonusProblems: newBonus,
      };
    });
    // Persist the dismissed ID so it survives a reload
    setDismissedToday(prev => {
      const next = new Set(prev);
      next.add(problemId);
      try { localStorage.setItem(DISMISSED_KEY(), JSON.stringify([...next])); } catch {}
      return next;
    });
  }, []);

  // ── getTodaysProblems ────────────────────────────────────────────────────

  /**
   * Returns the list of problems the user should work on today, in priority order.
   *
   * Filtering rules:
   *  - Only problems whose ID is in today's plan (base or bonus) are included.
   *  - Problems already completed today are excluded.
   *  - Bonus problems are always shown regardless of their current status (the user
   *    explicitly requested them, so they override normal status filtering).
   *  - Base plan problems are only shown if their status is 'due' or 'new'
   *    (edge case: a scheduled problem's status might have changed since plan generation).
   *
   * Sort order:
   *  1. Due reviews first (overdue problems get highest priority).
   *  2. Within due: sorted by nextReview date ascending, then score ascending.
   *  3. New problems: sorted by topic curriculum order, then by position within topic.
   */
  const getTodaysProblems = useCallback(
    (settings: Settings): ProblemWithReview[] => {
      const problems = getProblemsWithReview();
      const plan = getOrCreateTodaysPlan(settings);

      const planIds = new Set(plan.problems.map(p => p.id));
      const bonusIds = new Set(plan.bonusProblems.map(p => p.id));
      const allIds = new Set([...planIds, ...bonusIds]);

      return problems
        .filter(p => {
          if (!allIds.has(p.id)) return false;
          if (completedToday.has(p.id)) return false;
          // Bonus problems are always shown — the user asked for them explicitly
          if (bonusIds.has(p.id) && !planIds.has(p.id)) return true;
          // Base plan problems are filtered by status (may have changed since plan was generated)
          const status = getReviewStatus(p.reviewData);
          return status === 'due' || status === 'new';
        })
        .sort((a, b) => {
          // Due reviews always come before new problems
          if (a.status === 'due' && b.status !== 'due') return -1;
          if (a.status !== 'due' && b.status === 'due') return 1;

          if (a.status === 'due' && b.status === 'due') {
            // Among due problems: most overdue first, then by lowest score
            const dateDiff =
              new Date(a.reviewData!.nextReview).getTime() -
              new Date(b.reviewData!.nextReview).getTime();
            if (dateDiff !== 0) return dateDiff;
            return (a.reviewData?.score || 3) - (b.reviewData?.score || 3);
          }

          // Among new problems: curriculum topic order, then within-topic order
          const topicDiff = getTopicOrder(a.topic) - getTopicOrder(b.topic);
          return topicDiff !== 0 ? topicDiff : a.order - b.order;
        });
    },
    [getProblemsWithReview, getOrCreateTodaysPlan, completedToday],
  );

  /**
   * Alias for `getTodaysProblems` — named to convey that it returns only remaining
   * (not yet completed) problems. Both functions filter out completedToday.
   */
  const getRemainingTodaysProblems = useCallback(
    (settings: Settings) => getTodaysProblems(settings),
    [getTodaysProblems],
  );

  // ── requestBonusProblem ──────────────────────────────────────────────────

  /**
   * Finds the next available problem to add as a bonus and adds it to the plan.
   *
   * Called when the user clicks "Want to do more? Get a bonus problem" after
   * completing all planned problems for the day.
   *
   * Selection priority:
   *  1. The most overdue due problem not already in the plan.
   *  2. If none are due, the next new problem in curriculum order.
   *
   * Returns the selected ProblemWithReview so the caller can show a toast.
   * Returns null if there are no more available problems (all done or scheduled).
   */
  const requestBonusProblem = useCallback(
    (settings: Settings): ProblemWithReview | null => {
      const plan = getOrCreateTodaysPlan(settings);
      const problems = getProblemsWithReview();

      // Collect all IDs already in the queue or completed today to exclude them
      const existingIds = new Set([
        ...plan.problems.map(p => p.id),
        ...plan.bonusProblems.map(p => p.id),
        ...Array.from(completedToday),
      ]);

      // Try due problems first, then fall back to new problems
      const next =
        problems
          .filter(p => p.status === 'due' && !existingIds.has(p.id))
          .sort(
            (a, b) =>
              new Date(a.reviewData!.nextReview).getTime() -
              new Date(b.reviewData!.nextReview).getTime(),
          )[0] ||
        problems
          .filter(p => p.status === 'new' && !existingIds.has(p.id))
          .sort((a, b) => {
            const t = getTopicOrder(a.topic) - getTopicOrder(b.topic);
            return t !== 0 ? t : a.order - b.order;
          })[0];

      if (!next) return null;

      // Add to bonus list and persist
      const newBonus = [...plan.bonusProblems, { id: next.id, status: next.status }];
      saveBonus(newBonus);
      const updatedPlan: TodaysPlan = { ...plan, bonusProblems: newBonus };
      setTodaysPlan(updatedPlan);

      return next;
    },
    [getOrCreateTodaysPlan, getProblemsWithReview, completedToday],
  );

  /**
   * Returns true if the user is eligible to request a bonus problem.
   *
   * Conditions:
   *  1. At least one problem must have been completed today (can't request a bonus
   *     before doing any work).
   *  2. All base plan problems must be completed.
   *  3. All previously-added bonus problems must be completed.
   *  4. There must be at least one more due or new problem not yet in the queue.
   */
  const canRequestBonusProblem = useCallback(
    (settings: Settings): boolean => {
      const plan = getOrCreateTodaysPlan(settings);
      const problems = getProblemsWithReview();

      if (completedToday.size === 0) return false;
      if (!plan.problems.every(p => completedToday.has(p.id))) return false;
      if (!plan.bonusProblems.every(p => completedToday.has(p.id))) return false;

      const existingIds = new Set([
        ...plan.problems.map(p => p.id),
        ...plan.bonusProblems.map(p => p.id),
        ...Array.from(completedToday),
      ]);
      return problems.some(
        p => (p.status === 'due' || p.status === 'new') && !existingIds.has(p.id),
      );
    },
    [getOrCreateTodaysPlan, getProblemsWithReview, completedToday],
  );

  // ── Daily stats ──────────────────────────────────────────────────────────

  /**
   * Returns stats about today's plan for display in TodayView's header cards.
   *
   * Counts are computed over the full plan (base + bonus), reflecting the user's
   * total commitment for today, not just what's remaining.
   */
  const getTodayStats = useCallback(
    (settings: Settings) => {
      const plan = getOrCreateTodaysPlan(settings);
      const all = [...plan.problems, ...plan.bonusProblems];
      return {
        totalCount: all.length,
        completedCount: all.filter(p => completedToday.has(p.id)).length,
        remainingCount: all.filter(p => !completedToday.has(p.id)).length,
        reviewsCount: all.filter(p => p.status === 'due').length,
        newCount: all.filter(p => p.status === 'new').length,
      };
    },
    [getOrCreateTodaysPlan, completedToday],
  );

  // ── getStats / getTimeStats ──────────────────────────────────────────────

  /**
   * Returns aggregate counts across all 150 problems by status.
   * Used by TodayView's hero stat cards and the progress bar.
   *
   * `completed` = problems that have been attempted at least once (status !== 'new').
   */
  const getStats = useCallback(() => {
    const problems = getProblemsWithReview();
    return {
      total: problems.length,
      new: problems.filter(p => p.status === 'new').length,
      due: problems.filter(p => p.status === 'due').length,
      upcoming: problems.filter(p => p.status === 'upcoming').length,
      mastered: problems.filter(p => p.status === 'mastered').length,
      retired: problems.filter(p => p.status === 'retired').length,
      completed: problems.filter(p => p.status !== 'new').length,
    };
  }, [getProblemsWithReview]);

  /**
   * Returns the average solve time (in seconds) per difficulty level.
   * Uses `totalTimeSpent` (cumulative across all attempts) divided by the number
   * of problems attempted in that difficulty tier.
   *
   * Returns 0 for difficulties with no attempted problems (avoids division by zero).
   * Used by TodayView's "Average Solve Time" panel.
   */
  const getTimeStats = useCallback(() => {
    const problems = getProblemsWithReview();
    const byDiff: Record<Difficulty, { total: number; count: number }> = {
      Easy: { total: 0, count: 0 },
      Medium: { total: 0, count: 0 },
      Hard: { total: 0, count: 0 },
    };
    problems.forEach(p => {
      if (p.reviewData?.totalTimeSpent) {
        byDiff[p.difficulty].total += p.reviewData.totalTimeSpent;
        byDiff[p.difficulty].count += 1;
      }
    });
    return {
      Easy: byDiff.Easy.count > 0 ? Math.round(byDiff.Easy.total / byDiff.Easy.count) : 0,
      Medium: byDiff.Medium.count > 0 ? Math.round(byDiff.Medium.total / byDiff.Medium.count) : 0,
      Hard: byDiff.Hard.count > 0 ? Math.round(byDiff.Hard.total / byDiff.Hard.count) : 0,
    };
  }, [getProblemsWithReview]);

  // ── resetProgress ────────────────────────────────────────────────────────

  /**
   * Permanently deletes all progress for the current user.
   *
   * Clears local state immediately (optimistic), then deletes all rows from
   * `problem_progress` in Supabase. Also resets the plan initialization flag
   * so a fresh plan can be generated after the reset.
   *
   * This is a destructive operation — there is no undo.
   */
  const resetProgress = useCallback(async () => {
    if (!user) return;
    setReviewDataMap({});
    setCompletedToday(new Set());
    setTodaysPlan(null);
    planInitialized.current = false;

    const { error } = await supabase
      .from('problem_progress')
      .delete()
      .eq('user_id', user.id);
    if (error) {
      toast.error('Failed to reset progress in cloud');
      console.error('Error resetting progress:', error);
    }
  }, [user]);

  /**
   * Bulk-imports review data (used by the JSON import feature in the Header).
   * Simply replaces the entire in-memory map — the caller is responsible for
   * also persisting the imported data to Supabase if needed.
   */
  const importData = useCallback((data: Record<number, ReviewData>) => {
    setReviewDataMap(data);
  }, []);

  /**
   * A Set of all problem IDs that are currently in today's queue
   * (both base plan and bonus). Used by AllProblemsView to disable the
   * "Add to Today" button for problems already queued.
   */
  const todayQueuedIds = new Set([
    ...(todaysPlan?.problems.map(p => p.id) || []),
    ...(todaysPlan?.bonusProblems.map(p => p.id) || []),
  ]);

  return {
    reviewDataMap,
    loading,
    completedToday,
    todayQueuedIds,
    updateReview,
    updateNotes,
    skipProblem,
    retireProblem,
    unretireProblem,
    addProblemToToday,
    removeProblemFromToday,
    getProblemsWithReview,
    getTodaysProblems,
    getRemainingTodaysProblems,
    getTodayStats,
    getStats,
    getTimeStats,
    resetProgress,
    importData,
    requestBonusProblem,
    canRequestBonusProblem,
  };
};
