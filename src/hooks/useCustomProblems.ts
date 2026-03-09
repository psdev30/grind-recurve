/**
 * useCustomProblems.ts
 *
 * React hook that manages user-defined custom problems — problems the user adds
 * beyond the built-in NeetCode 150 set. Custom problems go through the same
 * spaced-repetition scheduling pipeline as NeetCode problems.
 *
 * Data model:
 *   `custom_problems` table — stores the problem metadata (name, URL,
 *     difficulty, topic). Has a `client_id` column (a stable integer generated
 *     by the database) that is used as the in-memory numeric ID to keep the
 *     data shapes consistent with NeetCode problems (which use integer IDs).
 *
 *   `problem_progress` table — shared with NeetCode problems; custom problems
 *     store review data here keyed by `problem_name` (not a foreign key to
 *     `custom_problems`, since both table types share the same progress table).
 *
 * Dual-ID system:
 *   Each custom problem has two IDs:
 *     - `id` (UUID, `custom_problems.id`) — used for Supabase operations on
 *       the `custom_problems` table (insert/delete by primary key).
 *     - `clientId` (integer, `custom_problems.client_id`) — used as the key in
 *       `reviewDataMap` and passed to UI components so the type is the same as
 *       NeetCode problem IDs. This allows `ProblemWithReview` shapes to be
 *       homogeneous regardless of problem source.
 *
 * Notes-history cap:
 *   History arrays are sliced to 50 entries on each write to prevent the
 *   Supabase JSON column from growing without bound.
 *
 * Error handling:
 *   - Supabase errors are surfaced via `toast` (sonner library).
 *   - If the `custom_problems` table doesn't exist yet (migration not run),
 *     the fetch silently returns an empty list rather than crashing.
 *   - Duplicate-name violations (Postgres error code 23505) produce a
 *     user-friendly toast rather than a generic error.
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import {
  ReviewData,
  NoteEntry,
  calculateNextReview,
  getReviewStatus,
  DEFAULT_EASE,
} from '@/lib/spacedRepetition';
import { Difficulty } from '@/data/neetcode150';
import { ProblemWithReview } from './useProblemsStore';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * Metadata for a single user-created custom problem.
 *
 * Mirrors the `custom_problems` Supabase table row, with camelCase field names
 * and the dual-ID approach described above.
 */
export interface CustomProblemMeta {
  /** UUID primary key from `custom_problems.id`. Used for DB delete/update. */
  id: string;
  /**
   * Stable integer from `custom_problems.client_id` (database-generated).
   * Used as the numeric problem ID throughout the UI and `reviewDataMap` keys
   * so that custom problems are interchangeable with NeetCode problems in
   * shared UI components.
   */
  clientId: number;
  /** Human-readable problem name. Must be unique per user (enforced by DB). */
  name: string;
  /** LeetCode (or other) URL for the problem statement. */
  url: string;
  /** Difficulty level: 'Easy' | 'Medium' | 'Hard'. */
  difficulty: Difficulty;
  /** Topic/category label (e.g., "Arrays", "Dynamic Programming"). */
  topic: string;
  /** ISO-8601 timestamp of when this problem was added. */
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Row mapper
// ---------------------------------------------------------------------------

/**
 * Convert a raw `problem_progress` Supabase row into a typed ReviewData object.
 *
 * This function handles the snake_case → camelCase mapping and supplies
 * sensible defaults for columns that might be null (either because they were
 * added in a later migration, or because the row was created before a field
 * existed).
 *
 * Notable defaults:
 *   - `successCount` falls back to `reviewCount` if null — this preserves
 *     rough correctness for rows written before `success_count` was added.
 *   - `easinessFactor` falls back to DEFAULT_EASE (2.5) — the standard SM-2
 *     starting point.
 *   - `interval` falls back to 0 — treated as "no previous interval" by
 *     `calcInterval`.
 *   - `notesHistory` is cast via `as unknown as NoteEntry[]` because Supabase
 *     types the JSONB column as `Json` rather than a typed array.
 *
 * @param row      Raw database row from `problem_progress`.
 * @param clientId The numeric client ID of the corresponding custom problem.
 */
const rowToReviewData = (row: any, clientId: number): ReviewData => ({
  problemId: clientId,
  lastReviewed: row.last_reviewed || '',
  score: row.score || 0,
  reviewCount: row.review_count || 0,
  // If success_count is null (pre-migration row), fall back to review_count as a
  // conservative estimate so the problem isn't incorrectly treated as tier 0.
  successCount: row.success_count ?? (row.review_count || 0),
  nextReview: row.next_review || '',
  notes: row.notes || '',
  timeComplexity: row.time_complexity || '',
  spaceComplexity: row.space_complexity || '',
  timeSpentSeconds: row.time_spent || 0,
  totalTimeSpent: row.time_spent || 0,
  codeSolution: row.code_solution || '',
  // JSONB column returns a plain JS object/array; cast to the expected type.
  notesHistory: (row.notes_history as unknown as NoteEntry[]) || [],
  easinessFactor: row.ease_factor ?? DEFAULT_EASE,
  interval: row.interval_days ?? 0,
  retired: row.retired ?? false,
});

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * Manage user-created custom problems and their review state.
 *
 * @returns An object with:
 *   - `customProblems`            Array of CustomProblemMeta for all custom problems.
 *   - `loading`                   True while the initial DB fetch is in progress.
 *   - `addCustomProblem`          Add a new custom problem to the DB and local state.
 *   - `deleteCustomProblem`       Remove a custom problem and its progress data.
 *   - `updateCustomReview`        Record a completed review and advance the schedule.
 *   - `updateCustomNotes`         Update notes/complexity/code without a full review.
 *   - `getCustomProblemsWithReview` Build a ProblemWithReview[] for use in shared UI.
 */
export const useCustomProblems = () => {
  // Authenticated user — null when logged out. All operations guard on this.
  const { user } = useAuth();

  // List of custom problem metadata objects, ordered by creation date (ascending).
  const [customProblems, setCustomProblems] = useState<CustomProblemMeta[]>([]);

  // Map from clientId → ReviewData, analogous to the reviewDataMap in
  // useProblemsStore. Allows O(1) lookup when rendering per-problem status.
  const [reviewDataMap, setReviewDataMap] = useState<Record<number, ReviewData>>({});

  // True until the first data load completes (prevents rendering a flash of
  // empty state before data arrives).
  const [loading, setLoading] = useState(true);

  // ---------------------------------------------------------------------------
  // Initial data load: fetch custom problems and their review progress together.
  // Runs once on mount and again if the user logs in/out.
  // ---------------------------------------------------------------------------
  useEffect(() => {
    // If not logged in, short-circuit to avoid unauthenticated DB requests.
    if (!user) { setLoading(false); return; }

    const load = async () => {
      setLoading(true);

      // --- Step 1: Load the list of custom problems ---
      const { data: cpData, error: cpError } = await supabase
        .from('custom_problems')
        .select('*')
        .eq('user_id', user.id)
        // Order by created_at ascending so the list is stable and predictable.
        .order('created_at', { ascending: true });

      if (cpError) {
        // The `custom_problems` table may not yet exist if the DB migration
        // hasn't been run. In that case we silently show an empty list rather
        // than crashing the whole app.
        setLoading(false);
        return;
      }

      // Map raw DB rows to typed CustomProblemMeta objects.
      const problems: CustomProblemMeta[] = (cpData || []).map((row: any) => ({
        id: row.id,
        clientId: row.client_id,
        name: row.name,
        url: row.url || '',
        difficulty: row.difficulty as Difficulty,
        topic: row.topic || '',
        createdAt: row.created_at,
      }));
      setCustomProblems(problems);

      // No custom problems → nothing to look up in problem_progress; bail early.
      if (problems.length === 0) { setLoading(false); return; }

      // --- Step 2: Load review progress for all custom problems in one query ---
      // We match on problem_name (the shared key between custom_problems and
      // problem_progress) rather than a foreign key.
      const names = problems.map(p => p.name);
      const { data: prData } = await supabase
        .from('problem_progress')
        .select('*')
        .eq('user_id', user.id)
        .in('problem_name', names); // Batch fetch — single round-trip for all problems

      // Build the clientId → ReviewData map.
      const map: Record<number, ReviewData> = {};
      (prData || []).forEach((row: any) => {
        // Find the CustomProblemMeta whose name matches this progress row.
        const problem = problems.find(p => p.name === row.problem_name);
        if (problem) map[problem.clientId] = rowToReviewData(row, problem.clientId);
      });
      setReviewDataMap(map);
      setLoading(false);
    };

    load();
  }, [user]);

  // ---------------------------------------------------------------------------
  // addCustomProblem
  // ---------------------------------------------------------------------------

  /**
   * Insert a new custom problem into the `custom_problems` table and add it to
   * local state.
   *
   * Validations:
   *   - `name` must be non-empty after trimming.
   *   - The DB has a unique constraint on (user_id, name) — duplicates return
   *     Postgres error code 23505 and are surfaced with a specific toast message.
   *
   * The newly inserted row is selected (`.select().single()`) so we can read
   * the DB-generated `client_id` and `id` without a separate fetch.
   *
   * @param name       Display name for the problem.
   * @param url        URL to the problem statement (can be empty string).
   * @param difficulty 'Easy' | 'Medium' | 'Hard'
   * @param topic      Category label (e.g., "Graphs").
   */
  const addCustomProblem = useCallback(async (
    name: string,
    url: string,
    difficulty: Difficulty,
    topic: string,
  ) => {
    if (!user) return;
    if (!name.trim()) { toast.error('Problem name is required'); return; }

    const { data, error } = await supabase
      .from('custom_problems')
      .insert([{ user_id: user.id, name: name.trim(), url: url.trim(), difficulty, topic: topic.trim() }])
      .select()
      .single();

    if (error) {
      // 23505 = unique_violation (duplicate name for this user)
      if (error.code === '23505') {
        toast.error('A custom problem with that name already exists');
      } else {
        toast.error('Failed to add custom problem');
      }
      return;
    }

    // Map the newly inserted row into the local state shape.
    const newProblem: CustomProblemMeta = {
      id: data.id,
      clientId: data.client_id,
      name: data.name,
      url: data.url || '',
      difficulty: data.difficulty as Difficulty,
      topic: data.topic || '',
      createdAt: data.created_at,
    };
    // Append to the end of the list (maintains creation-date order).
    setCustomProblems(prev => [...prev, newProblem]);
    toast.success('Problem added!');
  }, [user]);

  // ---------------------------------------------------------------------------
  // deleteCustomProblem
  // ---------------------------------------------------------------------------

  /**
   * Remove a custom problem and its associated review progress.
   *
   * Two sequential deletes are performed:
   *   1. Delete from `custom_problems` by `id` (UUID primary key) filtered by
   *      `user_id` for row-level security. If this fails, we bail early.
   *   2. Delete the corresponding row in `problem_progress` by `problem_name`.
   *      This is a best-effort cleanup — failure is not surfaced to the user
   *      because the UI state is already updated.
   *
   * Local state is updated after both DB operations complete.
   *
   * @param id       UUID primary key of the row in `custom_problems`.
   * @param name     Problem name — used as the key to delete from `problem_progress`.
   * @param clientId Numeric client ID — used to remove from `reviewDataMap`.
   */
  const deleteCustomProblem = useCallback(async (id: string, name: string, clientId: number) => {
    if (!user) return;

    const { error } = await supabase
      .from('custom_problems')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id); // Scoped to the current user for safety

    if (error) { toast.error('Failed to remove custom problem'); return; }

    // Clean up progress data — problem_progress rows are orphaned without this
    // because there is no FK cascade from custom_problems to problem_progress.
    await supabase
      .from('problem_progress')
      .delete()
      .eq('user_id', user.id)
      .eq('problem_name', name);

    // Remove from local arrays.
    setCustomProblems(prev => prev.filter(p => p.id !== id));
    // Immutably delete the clientId key from the reviewDataMap object.
    setReviewDataMap(prev => { const next = { ...prev }; delete next[clientId]; return next; });
    toast.success('Custom problem removed');
  }, [user]);

  // ---------------------------------------------------------------------------
  // updateCustomReview
  // ---------------------------------------------------------------------------

  /**
   * Record a completed review for a custom problem and advance its schedule.
   *
   * Steps:
   *   1. Look up existing ReviewData for the problem (may be undefined for
   *      the very first review).
   *   2. Call `calculateNextReview` to get the new interval, EF, success count,
   *      and next-review date.
   *   3. Prepend a NoteEntry to the history array (capped at 50 entries).
   *   4. Update local state optimistically.
   *   5. Upsert the full progress row to `problem_progress`.
   *
   * The `scratchNotes` field is included in the NoteEntry only if provided
   * (spread with `...(scratchNotes ? { scratchNotes } : {})` to avoid storing
   * an explicit `scratchNotes: undefined` key in the JSON).
   *
   * @param clientId         Numeric ID of the custom problem.
   * @param score            Self-assessed recall quality (1–5).
   * @param timeSpentSeconds Duration of this session in seconds.
   * @param notes            Optional free-text notes for this session.
   * @param timeComplexity   Optional Big-O time complexity annotation.
   * @param spaceComplexity  Optional Big-O space complexity annotation.
   * @param codeSolution     Optional saved code solution (replaces previous).
   * @param scratchNotes     Optional ephemeral whiteboard notes.
   */
  const updateCustomReview = useCallback(async (
    clientId: number,
    score: number,
    timeSpentSeconds: number,
    notes?: string,
    timeComplexity?: string,
    spaceComplexity?: string,
    codeSolution?: string,
    scratchNotes?: string,
  ) => {
    if (!user) return;
    // Find the problem metadata so we can resolve the `problem_name` for the
    // `problem_progress` upsert.
    const problem = customProblems.find(p => p.clientId === clientId);
    if (!problem) return;

    // Read existing review state (may be undefined for first-ever review).
    const existing = reviewDataMap[clientId];
    const reviewCount = (existing?.reviewCount || 0) + 1;
    const successCount = existing?.successCount ?? 0;
    const prevInterval = existing?.interval ?? 0;
    const currentEF = existing?.easinessFactor ?? DEFAULT_EASE;

    // Compute next review schedule using the SM-2 algorithm.
    const { nextDate, newEaseFactor, newInterval, newSuccessCount } = calculateNextReview(
      score, reviewCount, successCount, prevInterval, currentEF,
    );

    // Accumulate total time spent across all sessions.
    const totalTimeSpent = (existing?.totalTimeSpent || 0) + timeSpentSeconds;

    // Build the history entry for this session.
    const newNoteEntry: NoteEntry = {
      date: new Date().toISOString(),
      notes: notes || '',
      score,
      timeSpent: timeSpentSeconds,
      timeComplexity: timeComplexity || '',
      spaceComplexity: spaceComplexity || '',
      // Only include scratchNotes key if a value was provided — avoids
      // cluttering stored JSON with explicit `scratchNotes: undefined`.
      ...(scratchNotes ? { scratchNotes } : {}),
    };
    // Prepend new entry (newest first) and cap at 50 to bound JSON size.
    const notesHistory = [newNoteEntry, ...(existing?.notesHistory || [])].slice(0, 50);

    // Assemble the full updated ReviewData object for local state.
    const newReviewData: ReviewData = {
      problemId: clientId,
      lastReviewed: new Date().toISOString(),
      score,
      reviewCount,
      successCount: newSuccessCount,
      nextReview: nextDate.toISOString(),
      notes: notes || '',
      // Fall back to existing complexity values if the user didn't provide new ones.
      timeComplexity: timeComplexity ?? existing?.timeComplexity ?? '',
      spaceComplexity: spaceComplexity ?? existing?.spaceComplexity ?? '',
      timeSpentSeconds,
      totalTimeSpent,
      notesHistory,
      codeSolution: codeSolution ?? existing?.codeSolution ?? '',
      easinessFactor: newEaseFactor,
      interval: newInterval,
      retired: false, // Completing a review always un-retires the problem
    };

    // Optimistically update local state before the async DB write.
    setReviewDataMap(prev => ({ ...prev, [clientId]: newReviewData }));

    // Persist to Supabase. `upsert` with `onConflict: 'user_id,problem_name'`
    // handles both the first-review (insert) and subsequent-review (update) cases.
    // `JSON.parse(JSON.stringify(notesHistory))` strips any `undefined` values
    // from the objects before they are serialised to JSONB (Postgres rejects
    // JSON with undefined values).
    const { error } = await supabase.from('problem_progress').upsert(
      [{
        user_id: user.id,
        problem_name: problem.name,
        score,
        time_spent: totalTimeSpent,
        notes: notes || '',
        last_reviewed: new Date().toISOString(),
        next_review: nextDate.toISOString(),
        review_count: reviewCount,
        success_count: newSuccessCount,
        time_complexity: timeComplexity ?? existing?.timeComplexity ?? '',
        space_complexity: spaceComplexity ?? existing?.spaceComplexity ?? '',
        code_solution: codeSolution ?? existing?.codeSolution ?? '',
        notes_history: JSON.parse(JSON.stringify(notesHistory)),
        ease_factor: newEaseFactor,
        interval_days: newInterval,
        retired: false,
      }],
      { onConflict: 'user_id,problem_name' },
    );

    if (error) { toast.error('Failed to save review'); console.error(error); }
  }, [user, customProblems, reviewDataMap]);

  // ---------------------------------------------------------------------------
  // updateCustomNotes
  // ---------------------------------------------------------------------------

  /**
   * Update a problem's notes, complexity annotations, and/or code solution
   * without recording a full review or advancing the schedule.
   *
   * Use case: the user wants to edit their saved notes or paste in a code
   * solution outside of a timed review session.
   *
   * Two paths:
   *   - If a `problem_progress` row already exists (existing !== undefined):
   *     use `.update()` so only the text fields change and the scheduling
   *     columns (next_review, ease_factor, etc.) are left untouched.
   *   - If no row exists yet (problem never reviewed): use `.upsert()` to
   *     create a minimal row with score: 0 and review_count: 0. This allows
   *     notes to be saved before any review has happened.
   *
   * `code_solution` is only included in the update payload if the caller
   * passes it as non-undefined, so existing code is not accidentally cleared
   * when only notes are being edited.
   *
   * @param clientId        Numeric ID of the custom problem.
   * @param notes           Updated free-text notes.
   * @param timeComplexity  Updated time complexity annotation.
   * @param spaceComplexity Updated space complexity annotation.
   * @param codeSolution    Updated code solution (optional; omit to leave unchanged).
   */
  const updateCustomNotes = useCallback(async (
    clientId: number,
    notes: string,
    timeComplexity: string,
    spaceComplexity: string,
    codeSolution?: string,
  ) => {
    if (!user) return;
    const problem = customProblems.find(p => p.clientId === clientId);
    if (!problem) return;

    const existing = reviewDataMap[clientId];

    // Optimistically update local state, providing a minimal ReviewData skeleton
    // if this problem has never been reviewed (existing is undefined).
    setReviewDataMap(prev => ({
      ...prev,
      [clientId]: {
        ...(existing || {
          // Minimal defaults for a problem with notes but no reviews yet.
          problemId: clientId,
          lastReviewed: '', score: 0, reviewCount: 0, successCount: 0, nextReview: '',
          notes: '', timeComplexity: '', spaceComplexity: '', notesHistory: [],
          codeSolution: '', easinessFactor: DEFAULT_EASE, interval: 0, retired: false,
        }),
        notes,
        timeComplexity,
        spaceComplexity,
        // Only overwrite codeSolution in state if the caller provided it.
        codeSolution: codeSolution ?? existing?.codeSolution ?? '',
      },
    }));

    // Build the DB payload — only include code_solution if defined, so we
    // don't accidentally overwrite it with undefined.
    const updateData: Record<string, any> = {
      notes,
      time_complexity: timeComplexity,
      space_complexity: spaceComplexity,
    };
    if (codeSolution !== undefined) updateData.code_solution = codeSolution;

    if (existing) {
      // Row exists — partial update leaves scheduling columns intact.
      await supabase
        .from('problem_progress')
        .update(updateData)
        .eq('user_id', user.id)
        .eq('problem_name', problem.name);
    } else {
      // No row yet — create one with zeroed review fields so notes can be saved
      // before the first formal review session.
      await supabase.from('problem_progress').upsert(
        [{ user_id: user.id, problem_name: problem.name, ...updateData, score: 0, review_count: 0, notes_history: [] }],
        { onConflict: 'user_id,problem_name' },
      );
    }
  }, [user, customProblems, reviewDataMap]);

  // ---------------------------------------------------------------------------
  // getCustomProblemsWithReview
  // ---------------------------------------------------------------------------

  /**
   * Build a ProblemWithReview array for all custom problems.
   *
   * ProblemWithReview is the shared interface used by TodayView, ProblemList,
   * and other UI components so they can render NeetCode problems and custom
   * problems uniformly. This function adapts CustomProblemMeta + ReviewData
   * into that shape.
   *
   * Notable mappings:
   *   - `neetcodeUrl` is always '' (no NeetCode page for user-created problems).
   *   - `order` is always 0 (custom problems have no canonical ordering).
   *   - `url` falls back to '#' if empty so <a href> links are always valid.
   *
   * Memoised with useCallback so the reference only changes when
   * `customProblems` or `reviewDataMap` actually change, preventing unnecessary
   * re-renders in consumers.
   */
  const getCustomProblemsWithReview = useCallback((): ProblemWithReview[] =>
    customProblems.map(cp => ({
      id: cp.clientId,
      name: cp.name,
      url: cp.url || '#',     // Fallback so <a href> is always a valid string
      neetcodeUrl: '',        // Custom problems have no NeetCode solution page
      difficulty: cp.difficulty,
      topic: cp.topic as any, // `topic` is typed as the NeetCode topic union elsewhere
      order: 0,               // No ordering concept for user-defined problems
      reviewData: reviewDataMap[cp.clientId], // undefined if never reviewed
      status: getReviewStatus(reviewDataMap[cp.clientId]),
    })),
    [customProblems, reviewDataMap],
  );

  // ---------------------------------------------------------------------------
  // Return value
  // ---------------------------------------------------------------------------

  return {
    /** All user-created custom problems, ordered by creation date. */
    customProblems,
    /** True while the initial DB load is in progress. */
    loading,
    /** Add a new custom problem. */
    addCustomProblem,
    /** Delete a custom problem and its progress data. */
    deleteCustomProblem,
    /** Record a completed review session and advance the SM-2 schedule. */
    updateCustomReview,
    /** Update notes/complexity/code without a full review. */
    updateCustomNotes,
    /** Get custom problems in the ProblemWithReview shape for shared UI components. */
    getCustomProblemsWithReview,
  };
};
