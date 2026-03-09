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

export type { ReviewData };

export interface ProblemWithReview extends Problem {
  reviewData?: ReviewData;
  status: 'new' | 'due' | 'upcoming' | 'mastered' | 'retired';
}

interface PlannedProblem {
  id: number;
  status: 'new' | 'due' | 'upcoming' | 'mastered' | 'retired';
}

interface TodaysPlan {
  date: string;
  problems: PlannedProblem[];
  completedIds: number[];
  bonusProblems: PlannedProblem[];
}

const getTodayString = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

// ─── Row → ReviewData mapping ─────────────────────────────────────────────────

const rowToReviewData = (row: any, problemId: number): ReviewData => ({
  problemId,
  lastReviewed: row.last_reviewed || '',
  score: row.score || 0,
  reviewCount: row.review_count || 0,
  successCount: row.success_count ?? (row.review_count || 0),
  nextReview: row.next_review || '',
  notes: row.notes || '',
  timeComplexity: row.time_complexity || '',
  spaceComplexity: row.space_complexity || '',
  timeSpentSeconds: row.time_spent || 0,
  totalTimeSpent: row.time_spent || 0,
  codeSolution: row.code_solution || '',
  notesHistory: (row.notes_history as unknown as NoteEntry[]) || [],
  easinessFactor: row.ease_factor ?? DEFAULT_EASE,
  interval: row.interval_days ?? 0,
  retired: row.retired ?? false,
});

// ─── Hook ─────────────────────────────────────────────────────────────────────

const DISMISSED_KEY = () => `today-dismissed-${new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })}`;

export const useProblemsStore = () => {
  const { user } = useAuth();
  const [reviewDataMap, setReviewDataMap] = useState<Record<number, ReviewData>>({});
  const [loading, setLoading] = useState(true);
  const [completedToday, setCompletedToday] = useState<Set<number>>(new Set());
  const [todaysPlan, setTodaysPlan] = useState<TodaysPlan | null>(null);
  const [dismissedToday, setDismissedToday] = useState<Set<number>>(() => {
    try {
      const raw = localStorage.getItem(DISMISSED_KEY());
      return new Set(raw ? JSON.parse(raw) : []);
    } catch { return new Set(); }
  });
  const planInitialized = useRef(false);

  // ── Load data from Supabase ───────────────────────────────────────────────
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
          const problem = neetcode150Problems.find(p => p.name === row.problem_name);
          if (problem) {
            map[problem.id] = rowToReviewData(row, problem.id);
          }
        });
        setReviewDataMap(map);

        // Derive completedToday from rows reviewed today (ET timezone)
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
      const reviewCount = (existing?.reviewCount || 0) + 1;
      const successCount = existing?.successCount ?? 0;
      const prevInterval = existing?.interval ?? 0;
      const currentEF = existing?.easinessFactor ?? DEFAULT_EASE;

      const { nextDate, newEaseFactor, newInterval, newSuccessCount } = calculateNextReview(
        v.score,
        reviewCount,
        successCount,
        prevInterval,
        currentEF,
      );

      const totalTimeSpent = (existing?.totalTimeSpent || 0) + v.timeSpentSeconds;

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

      const newReviewData: ReviewData = {
        problemId,
        lastReviewed: new Date().toISOString(),
        score: v.score,
        reviewCount,
        successCount: newSuccessCount,
        nextReview: nextDate.toISOString(),
        notes: v.notes || '',
        timeComplexity: v.timeComplexity ?? existing?.timeComplexity ?? '',
        spaceComplexity: v.spaceComplexity ?? existing?.spaceComplexity ?? '',
        timeSpentSeconds: v.timeSpentSeconds,
        totalTimeSpent,
        notesHistory,
        codeSolution: v.codeSolution ?? existing?.codeSolution ?? '',
        easinessFactor: newEaseFactor,
        interval: newInterval,
        retired: false,
      };

      setReviewDataMap(prev => ({ ...prev, [problemId]: newReviewData }));
      setCompletedToday(prev => new Set([...prev, problemId]));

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
      if (v.codeSolution !== undefined) updateData.code_solution = v.codeSolution;

      if (existing) {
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
  const skipProblem = useCallback(
    async (problemId: number) => {
      if (!user) return;
      const problem = neetcode150Problems.find(p => p.id === problemId);
      if (!problem) return;

      const existing = reviewDataMap[problemId];
      const nextDate = getSkipNextReview();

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

      setReviewDataMap(prev => ({ ...prev, [problemId]: updated }));
      setCompletedToday(prev => new Set([...prev, problemId]));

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
        retired: true,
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
  const unretireProblem = useCallback(
    async (problemId: number) => {
      if (!user) return;
      const problem = neetcode150Problems.find(p => p.id === problemId);
      if (!problem) return;

      const existing = reviewDataMap[problemId];
      if (!existing) return;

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
  const generateTodaysPlan = useCallback(
    (settings: Settings): PlannedProblem[] => {
      const problems = getProblemsWithReview();

      const due = problems
        .filter(p => p.status === 'due')
        .sort((a, b) => {
          const dateDiff =
            new Date(a.reviewData!.nextReview).getTime() -
            new Date(b.reviewData!.nextReview).getTime();
          if (dateDiff !== 0) return dateDiff;
          return (a.reviewData?.score || 3) - (b.reviewData?.score || 3);
        })
        .slice(0, settings.maxReviewsPerDay)
        .map(p => ({ id: p.id, status: p.status }));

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
  const BONUS_KEY = `today-bonus-${getTodayString()}`;

  const loadSavedBonus = (): PlannedProblem[] => {
    try {
      const raw = localStorage.getItem(BONUS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  };

  const saveBonus = (bonus: PlannedProblem[]) => {
    try { localStorage.setItem(BONUS_KEY, JSON.stringify(bonus)); } catch {}
  };

  // ── getOrCreateTodaysPlan ────────────────────────────────────────────────
  const getOrCreateTodaysPlan = useCallback(
    (settings: Settings): TodaysPlan => {
      if (todaysPlan && todaysPlan.date === getTodayString()) return todaysPlan;

      if (loading) {
        return {
          date: getTodayString(),
          problems: [],
          completedIds: Array.from(completedToday),
          bonusProblems: [],
        };
      }

      const planned = generateTodaysPlan(settings).filter(p => !dismissedToday.has(p.id));
      const planIds = new Set(planned.map(p => p.id));

      // Restore any manually-added bonus problems saved before the reload
      const savedBonus = loadSavedBonus().filter(p => !planIds.has(p.id) && !dismissedToday.has(p.id));

      const newPlan: TodaysPlan = {
        date: getTodayString(),
        problems: planned,
        completedIds: Array.from(completedToday),
        bonusProblems: savedBonus,
      };

      if (!planInitialized.current || todaysPlan?.date !== getTodayString()) {
        planInitialized.current = true;
        setTodaysPlan(newPlan);
      }

      return newPlan;
    },
    [todaysPlan, generateTodaysPlan, completedToday, loading],
  );

  // ── addProblemToToday ─────────────────────────────────────────────────────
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
  const removeProblemFromToday = useCallback((problemId: number) => {
    setTodaysPlan(prev => {
      if (!prev) return prev;
      const newBonus = prev.bonusProblems.filter(p => p.id !== problemId);
      saveBonus(newBonus);
      return {
        ...prev,
        problems: prev.problems.filter(p => p.id !== problemId),
        bonusProblems: newBonus,
      };
    });
    setDismissedToday(prev => {
      const next = new Set(prev);
      next.add(problemId);
      try { localStorage.setItem(DISMISSED_KEY(), JSON.stringify([...next])); } catch {}
      return next;
    });
  }, []);

  // ── getTodaysProblems ────────────────────────────────────────────────────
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
          // Always show manually-added bonus problems regardless of status
          if (bonusIds.has(p.id) && !planIds.has(p.id)) return true;
          const status = getReviewStatus(p.reviewData);
          return status === 'due' || status === 'new';
        })
        .sort((a, b) => {
          if (a.status === 'due' && b.status !== 'due') return -1;
          if (a.status !== 'due' && b.status === 'due') return 1;

          if (a.status === 'due' && b.status === 'due') {
            const dateDiff =
              new Date(a.reviewData!.nextReview).getTime() -
              new Date(b.reviewData!.nextReview).getTime();
            if (dateDiff !== 0) return dateDiff;
            return (a.reviewData?.score || 3) - (b.reviewData?.score || 3);
          }

          const topicDiff = getTopicOrder(a.topic) - getTopicOrder(b.topic);
          return topicDiff !== 0 ? topicDiff : a.order - b.order;
        });
    },
    [getProblemsWithReview, getOrCreateTodaysPlan, completedToday],
  );

  const getRemainingTodaysProblems = useCallback(
    (settings: Settings) => getTodaysProblems(settings),
    [getTodaysProblems],
  );

  // ── requestBonusProblem ──────────────────────────────────────────────────
  const requestBonusProblem = useCallback(
    (settings: Settings): ProblemWithReview | null => {
      const plan = getOrCreateTodaysPlan(settings);
      const problems = getProblemsWithReview();

      const existingIds = new Set([
        ...plan.problems.map(p => p.id),
        ...plan.bonusProblems.map(p => p.id),
        ...Array.from(completedToday),
      ]);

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

      const newBonus = [...plan.bonusProblems, { id: next.id, status: next.status }];
      saveBonus(newBonus);
      const updatedPlan: TodaysPlan = { ...plan, bonusProblems: newBonus };
      setTodaysPlan(updatedPlan);

      return next;
    },
    [getOrCreateTodaysPlan, getProblemsWithReview, completedToday],
  );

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

  const importData = useCallback((data: Record<number, ReviewData>) => {
    setReviewDataMap(data);
  }, []);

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
