import { useState, useEffect, useCallback, useRef } from 'react';
import { ReviewData, NoteEntry, calculateNextReview, getReviewStatus, calculateProblemEffort, EFFORT_POINTS, getSkipNextReview } from '@/lib/spacedRepetition';
import { neetcode150Problems, Problem, Difficulty, Topic, getTopicOrder } from '@/data/neetcode150';
import { Settings } from './useSettings';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { validateReviewInput, validateNotesInput } from '@/lib/validationSchemas';

export type { ReviewData };

const STORAGE_KEY = 'neetcode150-review-data';
const COMPLETED_TODAY_KEY = 'neetcode150-completed-today';
const TODAYS_PLAN_KEY = 'neetcode150-todays-plan';

export interface ProblemWithReview extends Problem {
  reviewData?: ReviewData;
  status: 'new' | 'due' | 'upcoming' | 'mastered' | 'retired';
}

// Snapshot of a problem when it was added to today's plan
interface PlannedProblem {
  id: number;
  effort: number; // Effort at the time of planning
  status: 'new' | 'due' | 'upcoming' | 'mastered' | 'retired'; // Status when planned
}

interface TodaysPlan {
  date: string;
  problems: PlannedProblem[];
  completedIds: number[];
  bonusProblems: PlannedProblem[]; // Extra problems requested after completing budget
}

// Get today's date string for tracking daily completions (in EST timezone)
const getTodayString = () => {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
};

// Load today's plan from localStorage
const loadTodaysPlan = (): TodaysPlan | null => {
  const stored = localStorage.getItem(TODAYS_PLAN_KEY);
  if (!stored) return null;
  try {
    const plan = JSON.parse(stored) as TodaysPlan;
    const today = getTodayString();
    
    // Only return plan if it's from today
    if (plan.date === today) {
      // Ensure bonusProblems exists for backward compatibility
      return { ...plan, bonusProblems: plan.bonusProblems || [] };
    } else {
      // Plan is from a different day - clear it
      console.log('[Plan] Clearing stale plan from', plan.date, 'today is', today);
      localStorage.removeItem(TODAYS_PLAN_KEY);
    }
  } catch (e) {
    console.error('Failed to parse today\'s plan:', e);
  }
  return null;
};

// Save today's plan to localStorage
const saveTodaysPlan = (plan: TodaysPlan) => {
  localStorage.setItem(TODAYS_PLAN_KEY, JSON.stringify(plan));
};

// Load completed problems for today from localStorage (legacy support)
const loadCompletedToday = (): Set<number> => {
  const plan = loadTodaysPlan();
  if (plan) {
    return new Set(plan.completedIds);
  }
  // Legacy fallback
  const stored = localStorage.getItem(COMPLETED_TODAY_KEY);
  if (!stored) return new Set();
  try {
    const { date, ids } = JSON.parse(stored);
    if (date === getTodayString()) {
      return new Set(ids);
    }
  } catch (e) {
    console.error('Failed to parse completed today:', e);
  }
  return new Set();
};

// Legacy save function (will be replaced by plan-based saving)
const saveCompletedToday = (ids: Set<number>) => {
  localStorage.setItem(COMPLETED_TODAY_KEY, JSON.stringify({
    date: getTodayString(),
    ids: Array.from(ids)
  }));
};

export const useProblemsStore = () => {
  const { user } = useAuth();
  const [reviewDataMap, setReviewDataMap] = useState<Record<number, ReviewData>>({});
  const [loading, setLoading] = useState(true);
  const [completedToday, setCompletedToday] = useState<Set<number>>(() => loadCompletedToday());
  const [todaysPlan, setTodaysPlan] = useState<TodaysPlan | null>(() => loadTodaysPlan());
  const hasMigrated = useRef(false);
  const planInitialized = useRef(false);

  // Save today's plan to localStorage whenever it changes (excluding completedIds sync)
  useEffect(() => {
    if (todaysPlan) {
      saveTodaysPlan(todaysPlan);
    }
  }, [todaysPlan]);

  // Sync completedToday with plan and legacy storage
  useEffect(() => {
    // Update plan's completedIds - but only if the arrays are actually different
    if (todaysPlan) {
      const currentCompletedSet = new Set(todaysPlan.completedIds);
      const hasChanges = completedToday.size !== currentCompletedSet.size || 
        Array.from(completedToday).some(id => !currentCompletedSet.has(id));
      
      if (hasChanges) {
        setTodaysPlan(prev => prev ? { ...prev, completedIds: Array.from(completedToday) } : null);
      }
    }
    // Legacy support
    saveCompletedToday(completedToday);
  }, [completedToday, todaysPlan]);

  // Migrate localStorage data to cloud on first login
  const migrateLocalStorageToCloud = useCallback(async (userId: string) => {
    // Check for old grind75 data too and migrate it
    const oldKey = 'grind75-review-data';
    const stored = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(oldKey);
    if (!stored) return;

    try {
      const localData: Record<number, ReviewData> = JSON.parse(stored);
      const entries = Object.entries(localData);
      
      if (entries.length === 0) return;

      // Check if user already has cloud data
      const { data: existingData } = await supabase
        .from('problem_progress')
        .select('id')
        .eq('user_id', userId)
        .limit(1);

      if (existingData && existingData.length > 0) {
        // User already has cloud data, don't overwrite
        return;
      }

      // Migrate each problem - match by name
      const upsertData = entries.map(([, reviewData]) => {
        // Find problem by name in neetcode150
        const problem = neetcode150Problems.find(p => 
          p.name === (reviewData as any).problemName || 
          p.id === reviewData.problemId
        );
        if (!problem) return null;

        return {
          user_id: userId,
          problem_name: problem.name,
          score: reviewData.score,
          time_spent: reviewData.timeSpentSeconds || reviewData.totalTimeSpent || 0,
          notes: reviewData.notes || '',
          last_reviewed: reviewData.lastReviewed || null,
          next_review: reviewData.nextReview || null,
          review_count: reviewData.reviewCount || 0,
          time_complexity: reviewData.timeComplexity || '',
          space_complexity: reviewData.spaceComplexity || '',
          code_solution: reviewData.codeSolution || '',
          notes_history: reviewData.notesHistory || [],
        };
      }).filter(Boolean);

      if (upsertData.length > 0) {
        const { error } = await supabase
          .from('problem_progress')
          .upsert(upsertData as any[], { onConflict: 'user_id,problem_name' });

        if (error) {
          console.error('Error migrating data:', error);
        } else {
          toast.success(`Migrated ${upsertData.length} problems to cloud!`);
          // Clear localStorage after successful migration
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(oldKey);
        }
      }
    } catch (e) {
      console.error('Failed to migrate localStorage data:', e);
    }
  }, []);

  // Load from database or localStorage
  useEffect(() => {
    const loadData = async () => {
      if (user) {
        // Migrate localStorage data on first login
        if (!hasMigrated.current) {
          hasMigrated.current = true;
          await migrateLocalStorageToCloud(user.id);
        }

        // Load from database
        const { data, error } = await supabase
          .from('problem_progress')
          .select('*')
          .eq('user_id', user.id);

        if (error) {
          console.error('Error loading progress:', error);
        } else if (data) {
          const map: Record<number, ReviewData> = {};
          data.forEach((row) => {
            // Find problem ID by name
            const problem = neetcode150Problems.find(p => p.name === row.problem_name);
            if (problem) {
              // Check if problem is retired (notes start with [RETIRED] or next_review is far future)
              const isRetired = row.notes?.startsWith('[RETIRED]') || 
                (row.next_review && new Date(row.next_review).getFullYear() >= 2099);
              
              map[problem.id] = {
                problemId: problem.id,
                lastReviewed: row.last_reviewed || '',
                score: row.score || 0,
                reviewCount: row.review_count || 0,
                nextReview: row.next_review || '',
                notes: isRetired ? (row.notes?.replace('[RETIRED] ', '') || '') : (row.notes || ''),
                timeComplexity: row.time_complexity || '',
                spaceComplexity: row.space_complexity || '',
                timeSpentSeconds: row.time_spent || 0,
                totalTimeSpent: row.time_spent || 0,
                codeSolution: row.code_solution || '',
                notesHistory: (row.notes_history as unknown as NoteEntry[]) || [],
                retired: isRetired,
              };
            }
          });
          setReviewDataMap(map);
          
          // IMPORTANT: Do NOT invalidate the plan on cloud data load.
          // The plan is already saved in localStorage with completedIds.
          // Invalidating it causes the plan to regenerate and lose track of completed effort.
          // The plan should only change at the start of a new day (via date check in loadTodaysPlan).
        }
      } else {
        hasMigrated.current = false;
        // Load from localStorage for non-authenticated users
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          try {
            setReviewDataMap(JSON.parse(stored));
          } catch (e) {
            console.error('Failed to parse stored review data:', e);
          }
        }
      }
      setLoading(false);
    };

    loadData();
  }, [user, migrateLocalStorageToCloud]);

  // Save to localStorage for non-authenticated users
  useEffect(() => {
    if (!user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reviewDataMap));
    }
  }, [reviewDataMap, user]);

  const updateReview = useCallback(async (
    problemId: number,
    score: number,
    timeSpentSeconds: number,
    notes?: string,
    timeComplexity?: string,
    spaceComplexity?: string,
    codeSolution?: string,
    intervalMultiplier: number = 1.0
  ) => {
    const problem = neetcode150Problems.find(p => p.id === problemId);
    if (!problem) return;

    // Validate and sanitize input
    const validationResult = validateReviewInput({
      score,
      timeSpentSeconds,
      notes,
      timeComplexity,
      spaceComplexity,
      codeSolution,
    });

    if (!validationResult.success) {
      const errorMessage = validationResult.error.errors[0]?.message || 'Invalid input';
      toast.error('Validation error', { description: errorMessage });
      return;
    }

    const validatedData = validationResult.data;

    const existing = reviewDataMap[problemId];
    const reviewCount = (existing?.reviewCount || 0) + 1;
    const previousInterval = existing?.interval || 1;
    const currentEaseFactor = existing?.easinessFactor || 2.5;
    
    // Use SM-2 algorithm for next review calculation
    const { nextDate, newEaseFactor, newInterval } = calculateNextReview(
      validatedData.score, 
      reviewCount,
      previousInterval,
      currentEaseFactor,
      intervalMultiplier
    );
    const totalTimeSpent = (existing?.totalTimeSpent || 0) + validatedData.timeSpentSeconds;

    // Create note entry for history with sanitized data
    const newNoteEntry: NoteEntry = {
      date: new Date().toISOString(),
      notes: validatedData.notes || '',
      score: validatedData.score,
      timeSpent: validatedData.timeSpentSeconds,
      timeComplexity: validatedData.timeComplexity || '',
      spaceComplexity: validatedData.spaceComplexity || '',
    };

    // Add to notes history (prepend to show newest first)
    const notesHistory = [newNoteEntry, ...(existing?.notesHistory || [])];

    const newReviewData: ReviewData = {
      problemId,
      lastReviewed: new Date().toISOString(),
      score: validatedData.score,
      reviewCount,
      nextReview: nextDate.toISOString(),
      notes: validatedData.notes || '',
      timeComplexity: validatedData.timeComplexity ?? existing?.timeComplexity ?? '',
      spaceComplexity: validatedData.spaceComplexity ?? existing?.spaceComplexity ?? '',
      timeSpentSeconds: validatedData.timeSpentSeconds,
      totalTimeSpent,
      notesHistory,
      codeSolution: validatedData.codeSolution ?? existing?.codeSolution ?? '',
      easinessFactor: newEaseFactor,
      interval: newInterval,
    };

    setReviewDataMap(prev => ({
      ...prev,
      [problemId]: newReviewData,
    }));

    // Mark as completed today
    setCompletedToday(prev => new Set([...prev, problemId]));

    // Save to database if authenticated
    if (user) {
      const { error } = await supabase
        .from('problem_progress')
        .upsert([
          {
            user_id: user.id,
            problem_name: problem.name,
            score: validatedData.score,
            time_spent: validatedData.timeSpentSeconds,
            notes: validatedData.notes || '',
            last_reviewed: new Date().toISOString(),
            next_review: nextDate.toISOString(),
            review_count: reviewCount,
            time_complexity: validatedData.timeComplexity ?? existing?.timeComplexity ?? '',
            space_complexity: validatedData.spaceComplexity ?? existing?.spaceComplexity ?? '',
            code_solution: validatedData.codeSolution ?? existing?.codeSolution ?? '',
            notes_history: JSON.parse(JSON.stringify(notesHistory)),
          }
        ], { onConflict: 'user_id,problem_name' });

      if (error) {
        console.error('Error saving progress:', error);
      }
    }
  }, [reviewDataMap, user]);

  const updateNotes = useCallback(async (
    problemId: number,
    notes: string,
    timeComplexity: string,
    spaceComplexity: string,
    codeSolution?: string
  ) => {
    const problem = neetcode150Problems.find(p => p.id === problemId);
    if (!problem) return;

    // Validate and sanitize input
    const validationResult = validateNotesInput({
      notes,
      timeComplexity,
      spaceComplexity,
      codeSolution,
    });

    if (!validationResult.success) {
      const errorMessage = validationResult.error.errors[0]?.message || 'Invalid input';
      toast.error('Validation error', { description: errorMessage });
      return;
    }

    const validatedData = validationResult.data;
    const existing = reviewDataMap[problemId];
    
    // Allow updating code solution even without existing review data
    const currentData = existing || {
      problemId,
      lastReviewed: '',
      score: 0,
      reviewCount: 0,
      nextReview: '',
      notes: '',
      timeComplexity: '',
      spaceComplexity: '',
      notesHistory: [],
      codeSolution: '',
    };

    setReviewDataMap(prev => ({
      ...prev,
      [problemId]: {
        ...currentData,
        notes: validatedData.notes,
        timeComplexity: validatedData.timeComplexity,
        spaceComplexity: validatedData.spaceComplexity,
        codeSolution: validatedData.codeSolution ?? currentData.codeSolution,
      }
    }));

    // Save to database if authenticated
    if (user) {
      const updateData: Record<string, any> = { 
        notes: validatedData.notes,
        time_complexity: validatedData.timeComplexity,
        space_complexity: validatedData.spaceComplexity,
      };
      
      if (validatedData.codeSolution !== undefined) {
        updateData.code_solution = validatedData.codeSolution;
      }

      if (existing) {
        const { error } = await supabase
          .from('problem_progress')
          .update(updateData)
          .eq('user_id', user.id)
          .eq('problem_name', problem.name);

        if (error) {
          console.error('Error saving notes:', error);
        }
      } else {
        // Create new record if it doesn't exist
        const { error } = await supabase
          .from('problem_progress')
          .upsert([
            {
              user_id: user.id,
              problem_name: problem.name,
              ...updateData,
              score: 0,
              review_count: 0,
              notes_history: [],
            }
          ], { onConflict: 'user_id,problem_name' });

        if (error) {
          console.error('Error saving notes:', error);
        }
      }
    }
  }, [reviewDataMap, user]);

  // Skip a problem - defer to tomorrow without affecting score/ease
  const skipProblem = useCallback(async (problemId: number) => {
    const problem = neetcode150Problems.find(p => p.id === problemId);
    if (!problem) return;

    const existing = reviewDataMap[problemId];
    const nextDate = getSkipNextReview();

    const updatedReviewData: ReviewData = {
      ...existing,
      problemId,
      lastReviewed: existing?.lastReviewed || '',
      score: existing?.score || 0,
      reviewCount: existing?.reviewCount || 0,
      nextReview: nextDate.toISOString(),
      notes: existing?.notes || '',
      timeComplexity: existing?.timeComplexity || '',
      spaceComplexity: existing?.spaceComplexity || '',
      // Preserve ease factor and interval - skip doesn't affect learning
      easinessFactor: existing?.easinessFactor,
      interval: existing?.interval,
    };

    setReviewDataMap(prev => ({
      ...prev,
      [problemId]: updatedReviewData,
    }));

    // Mark as "completed" for today's purposes (remove from today's list)
    setCompletedToday(prev => new Set([...prev, problemId]));

    // Save to database if authenticated
    if (user) {
      const { error } = await supabase
        .from('problem_progress')
        .upsert([
          {
            user_id: user.id,
            problem_name: problem.name,
            score: updatedReviewData.score,
            next_review: nextDate.toISOString(),
            review_count: updatedReviewData.reviewCount,
            last_reviewed: updatedReviewData.lastReviewed || null,
            notes: updatedReviewData.notes,
            time_complexity: updatedReviewData.timeComplexity,
            space_complexity: updatedReviewData.spaceComplexity,
          }
        ], { onConflict: 'user_id,problem_name' });

      if (error) {
        console.error('Error skipping problem:', error);
      }
    }
  }, [reviewDataMap, user]);

  // Retire/archive a problem - permanently remove from review queue
  const retireProblem = useCallback(async (problemId: number) => {
    const problem = neetcode150Problems.find(p => p.id === problemId);
    if (!problem) return;

    const existing = reviewDataMap[problemId];

    const updatedReviewData: ReviewData = {
      ...existing,
      problemId,
      lastReviewed: existing?.lastReviewed || new Date().toISOString(),
      score: existing?.score || 0,
      reviewCount: existing?.reviewCount || 0,
      nextReview: existing?.nextReview || new Date().toISOString(),
      notes: existing?.notes || '',
      timeComplexity: existing?.timeComplexity || '',
      spaceComplexity: existing?.spaceComplexity || '',
      easinessFactor: existing?.easinessFactor,
      interval: existing?.interval,
      retired: true,
    };

    setReviewDataMap(prev => ({
      ...prev,
      [problemId]: updatedReviewData,
    }));

    // Save to database if authenticated
    if (user) {
      // Note: We need to store retired status. Since the DB doesn't have a retired column yet,
      // we'll store it in the next_review as a very far future date as a workaround
      // Or we can add a migration. For now, using a far future date pattern.
      const farFuture = new Date('2099-12-31').toISOString();
      
      const { error } = await supabase
        .from('problem_progress')
        .upsert([
          {
            user_id: user.id,
            problem_name: problem.name,
            score: updatedReviewData.score,
            next_review: farFuture, // Use far future date to indicate retired
            review_count: updatedReviewData.reviewCount,
            last_reviewed: updatedReviewData.lastReviewed || null,
            notes: `[RETIRED] ${updatedReviewData.notes}`,
            time_complexity: updatedReviewData.timeComplexity,
            space_complexity: updatedReviewData.spaceComplexity,
          }
        ], { onConflict: 'user_id,problem_name' });

      if (error) {
        console.error('Error retiring problem:', error);
      }
    }
  }, [reviewDataMap, user]);

  // Unretire a problem - bring it back into the review queue
  const unretireProblem = useCallback(async (problemId: number) => {
    const problem = neetcode150Problems.find(p => p.id === problemId);
    if (!problem) return;

    const existing = reviewDataMap[problemId];
    if (!existing) return;

    // Calculate next review as tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const updatedReviewData: ReviewData = {
      ...existing,
      nextReview: tomorrow.toISOString(),
      retired: false,
    };

    setReviewDataMap(prev => ({
      ...prev,
      [problemId]: updatedReviewData,
    }));

    // Save to database if authenticated
    if (user) {
      const { error } = await supabase
        .from('problem_progress')
        .update({
          next_review: tomorrow.toISOString(),
          notes: existing.notes?.replace('[RETIRED] ', '') || '',
        })
        .eq('user_id', user.id)
        .eq('problem_name', problem.name);

      if (error) {
        console.error('Error unretiring problem:', error);
      }
    }
  }, [reviewDataMap, user]);
  const getProblemsWithReview = useCallback((): ProblemWithReview[] => {
    return neetcode150Problems.map(problem => ({
      ...problem,
      reviewData: reviewDataMap[problem.id],
      status: getReviewStatus(reviewDataMap[problem.id]),
    }));
  }, [reviewDataMap]);

  // Generate a fresh plan based on current data (called only once per day)
  // alreadyCompletedEffort accounts for problems completed today before plan regeneration
  const generateTodaysPlan = useCallback((settings: Settings, alreadyCompletedEffort: number = 0): PlannedProblem[] => {
    const problems = getProblemsWithReview();
    
    // Subtract already completed effort from budget
    let remainingBudget = settings.dailyEffortBudget - alreadyCompletedEffort;
    
    // Priority 1: Due for review (sorted by urgency - oldest first, then by lower score)
    const dueProblems = problems
      .filter(p => p.status === 'due')
      .sort((a, b) => {
        const dateA = new Date(a.reviewData?.nextReview || 0);
        const dateB = new Date(b.reviewData?.nextReview || 0);
        const dateDiff = dateA.getTime() - dateB.getTime();
        if (dateDiff !== 0) return dateDiff;
        
        const scoreA = a.reviewData?.score || 3;
        const scoreB = b.reviewData?.score || 3;
        return scoreA - scoreB;
      });

    // Priority 2: New problems - collect from ALL topics, sorted by curriculum order
    const allNewProblems = problems
      .filter(p => p.status === 'new')
      .sort((a, b) => {
        const topicDiff = getTopicOrder(a.topic) - getTopicOrder(b.topic);
        if (topicDiff !== 0) return topicDiff;
        if (a.order !== b.order) return a.order - b.order;
        const diffOrder: Record<Difficulty, number> = { Easy: 1, Medium: 2, Hard: 3 };
        return diffOrder[a.difficulty] - diffOrder[b.difficulty];
      });

    const plannedProblems: PlannedProblem[] = [];
    const difficultyCount: Record<Difficulty, number> = { Easy: 0, Medium: 0, Hard: 0 };
    
    // Reserve budget for new problems first (guarantee learning progress)
    const minNewProblems = settings.minNewProblemsPerDay ?? 1;
    let reservedForNew = 0;
    const newProblemsToReserve: { problem: ProblemWithReview; effort: number }[] = [];
    
    for (const problem of allNewProblems) {
      if (newProblemsToReserve.length >= minNewProblems) break;
      if (problem.difficulty === 'Hard' && difficultyCount.Hard >= settings.maxHardPerDay) continue;
      if (problem.difficulty === 'Medium' && difficultyCount.Medium >= settings.maxMediumPerDay) continue;
      
      const effort = calculateProblemEffort(problem.difficulty, problem.reviewData, problem.status, settings);
      newProblemsToReserve.push({ problem, effort });
      reservedForNew += effort;
      difficultyCount[problem.difficulty]++;
    }
    
    // Reset difficulty count for actual selection
    difficultyCount.Easy = 0;
    difficultyCount.Medium = 0;
    difficultyCount.Hard = 0;
    
    // Budget available for reviews (after reserving for new problems)
    let reviewBudget = remainingBudget - reservedForNew;
    
    // Add due problems (with reserved budget limit)
    for (const problem of dueProblems) {
      const effort = calculateProblemEffort(problem.difficulty, problem.reviewData, problem.status, settings);
      if (reviewBudget >= effort || (plannedProblems.length === 0 && newProblemsToReserve.length === 0)) {
        plannedProblems.push({ id: problem.id, effort, status: problem.status });
        reviewBudget -= effort;
        difficultyCount[problem.difficulty]++;
      }
      if (reviewBudget <= 0) break;
    }

    // Add the reserved new problems
    for (const { problem, effort } of newProblemsToReserve) {
      plannedProblems.push({ id: problem.id, effort, status: problem.status });
      difficultyCount[problem.difficulty]++;
    }
    
    // Recalculate remaining budget
    remainingBudget = remainingBudget - plannedProblems.reduce((sum, p) => sum + p.effort, 0);

    // Fill with MORE new problems if budget remains
    const addedNewIds = new Set(newProblemsToReserve.map(r => r.problem.id));
    for (const problem of allNewProblems) {
      if (remainingBudget <= 0) break;
      if (addedNewIds.has(problem.id)) continue;
      
      if (problem.difficulty === 'Hard' && difficultyCount.Hard >= settings.maxHardPerDay) continue;
      if (problem.difficulty === 'Medium' && difficultyCount.Medium >= settings.maxMediumPerDay) continue;
      
      const effort = calculateProblemEffort(problem.difficulty, problem.reviewData, problem.status, settings);
      if (remainingBudget >= effort) {
        plannedProblems.push({ id: problem.id, effort, status: problem.status });
        remainingBudget -= effort;
        difficultyCount[problem.difficulty]++;
      }
    }

    return plannedProblems;
  }, [getProblemsWithReview]);

  // Initialize or get today's plan - generates once per day, then uses snapshot
  const getOrCreateTodaysPlan = useCallback((settings: Settings): TodaysPlan => {
    // If we have a valid plan for today (loaded from localStorage), return it
    if (todaysPlan && todaysPlan.date === getTodayString()) {
      return todaysPlan;
    }
    
    // IMPORTANT: Don't generate a new plan if we're still loading data
    // This prevents creating a stale plan before cloud data loads
    if (loading) {
      // Return empty plan placeholder while loading
      return {
        date: getTodayString(),
        problems: [],
        completedIds: Array.from(completedToday),
        bonusProblems: [],
      };
    }
    
    // Calculate effort already spent today (from completedToday problems)
    const problems = getProblemsWithReview();
    const alreadyCompletedEffort = Array.from(completedToday).reduce((sum, id) => {
      const problem = problems.find(p => p.id === id);
      if (!problem) return sum;
      const effort = calculateProblemEffort(problem.difficulty, problem.reviewData, problem.status, settings);
      return sum + effort;
    }, 0);
    
    // Generate new plan for today, accounting for already completed effort
    const plannedProblems = generateTodaysPlan(settings, alreadyCompletedEffort);
    const newPlan: TodaysPlan = {
      date: getTodayString(),
      problems: plannedProblems,
      completedIds: Array.from(completedToday),
      bonusProblems: [],
    };
    
    // Only set state if not already initialized (to avoid infinite loops)
    if (!planInitialized.current || todaysPlan?.date !== getTodayString()) {
      planInitialized.current = true;
      setTodaysPlan(newPlan);
    }
    
    return newPlan;
  }, [todaysPlan, generateTodaysPlan, completedToday, getProblemsWithReview, loading]);

  const getTodaysProblems = useCallback((settings: Settings): ProblemWithReview[] => {
    const problems = getProblemsWithReview();
    const plan = getOrCreateTodaysPlan(settings);
    
    // Get problems from the plan (including bonus), excluding completed ones
    const planIds = new Set(plan.problems.map(p => p.id));
    const bonusIds = new Set((plan.bonusProblems || []).map(p => p.id));
    const allPlannedIds = new Set([...planIds, ...bonusIds]);
    
    const now = new Date();
    
    // Filter: must be in plan, not completed today, and ACTUALLY still due/new
    // This handles cases where a problem was reviewed (plan says "due") but is now scheduled for future
    const todaysProblems = problems.filter(p => {
      if (!allPlannedIds.has(p.id)) return false;
      if (completedToday.has(p.id)) return false;
      
      // Check if the problem is actually still due or new (not scheduled for future)
      const status = getReviewStatus(p.reviewData);
      if (status === 'upcoming' || status === 'mastered' || status === 'retired') {
        // Problem has been reviewed since plan was created - skip it
        return false;
      }
      
      return true;
    });
    
    // Sort: use original status from plan, not current status
    return todaysProblems.sort((a, b) => {
      const planA = plan.problems.find(p => p.id === a.id) || (plan.bonusProblems || []).find(p => p.id === a.id);
      const planB = plan.problems.find(p => p.id === b.id) || (plan.bonusProblems || []).find(p => p.id === b.id);
      const statusA = planA?.status || a.status;
      const statusB = planB?.status || b.status;
      
      // Due problems always come first
      if (statusA === 'due' && statusB !== 'due') return -1;
      if (statusA !== 'due' && statusB === 'due') return 1;
      
      // Within due problems, sort by urgency (oldest/most overdue first)
      if (statusA === 'due' && statusB === 'due') {
        const dateA = new Date(a.reviewData?.nextReview || 0);
        const dateB = new Date(b.reviewData?.nextReview || 0);
        const dateDiff = dateA.getTime() - dateB.getTime();
        if (dateDiff !== 0) return dateDiff;
        // If same date, lower score = higher priority
        const scoreA = a.reviewData?.score || 3;
        const scoreB = b.reviewData?.score || 3;
        return scoreA - scoreB;
      }
      
      // Within new problems, sort by curriculum order
      if (statusA === 'new' && statusB === 'new') {
        const topicDiff = getTopicOrder(a.topic) - getTopicOrder(b.topic);
        if (topicDiff !== 0) return topicDiff;
        return a.order - b.order;
      }
      return 0;
    });
  }, [getProblemsWithReview, getOrCreateTodaysPlan, completedToday]);

  // Get remaining problems (excluding completed today)
  const getRemainingTodaysProblems = useCallback((settings: Settings): ProblemWithReview[] => {
    return getTodaysProblems(settings);
  }, [getTodaysProblems]);

  // Request one bonus problem after completing daily budget
  const requestBonusProblem = useCallback((settings: Settings): ProblemWithReview | null => {
    const plan = getOrCreateTodaysPlan(settings);
    const problems = getProblemsWithReview();
    
    // Get all IDs already in plan or completed
    const existingIds = new Set([
      ...plan.problems.map(p => p.id),
      ...(plan.bonusProblems || []).map(p => p.id),
      ...Array.from(completedToday)
    ]);
    
    // Priority 1: Due problems not in plan
    const availableDue = problems
      .filter(p => p.status === 'due' && !existingIds.has(p.id))
      .sort((a, b) => {
        const dateA = new Date(a.reviewData?.nextReview || 0);
        const dateB = new Date(b.reviewData?.nextReview || 0);
        return dateA.getTime() - dateB.getTime();
      });
    
    // Priority 2: New problems by curriculum order
    const availableNew = problems
      .filter(p => p.status === 'new' && !existingIds.has(p.id))
      .sort((a, b) => {
        const topicDiff = getTopicOrder(a.topic) - getTopicOrder(b.topic);
        if (topicDiff !== 0) return topicDiff;
        return a.order - b.order;
      });
    
    // Pick the next problem
    const nextProblem = availableDue[0] || availableNew[0];
    if (!nextProblem) return null;
    
    const effort = calculateProblemEffort(nextProblem.difficulty, nextProblem.reviewData, nextProblem.status, settings);
    const bonusProblem: PlannedProblem = {
      id: nextProblem.id,
      effort,
      status: nextProblem.status
    };
    
    // Add to bonus problems
    const updatedPlan: TodaysPlan = {
      ...plan,
      bonusProblems: [...(plan.bonusProblems || []), bonusProblem]
    };
    
    setTodaysPlan(updatedPlan);
    saveTodaysPlan(updatedPlan);
    
    return nextProblem;
  }, [getOrCreateTodaysPlan, getProblemsWithReview, completedToday]);

  // Check if bonus problem can be requested (all planned problems done)
  const canRequestBonusProblem = useCallback((settings: Settings): boolean => {
    const plan = getOrCreateTodaysPlan(settings);
    const problems = getProblemsWithReview();
    
    // All original plan problems must be completed
    const allPlanCompleted = plan.problems.every(p => completedToday.has(p.id));
    
    // All bonus problems must be completed
    const allBonusCompleted = (plan.bonusProblems || []).every(p => completedToday.has(p.id));
    
    // Must have done something (avoid showing button on empty plan)
    const hasCompletedSomething = completedToday.size > 0;
    
    // Check if there are more problems available
    const existingIds = new Set([
      ...plan.problems.map(p => p.id),
      ...(plan.bonusProblems || []).map(p => p.id),
      ...Array.from(completedToday)
    ]);
    const hasMoreProblems = problems.some(p => 
      (p.status === 'due' || p.status === 'new') && !existingIds.has(p.id)
    );
    
    return allPlanCompleted && allBonusCompleted && hasCompletedSomething && hasMoreProblems;
  }, [getOrCreateTodaysPlan, getProblemsWithReview, completedToday]);

  // Get effort stats for today - uses SNAPSHOT effort values from plan
  const getTodaysEffortStats = useCallback((settings: Settings) => {
    const plan = getOrCreateTodaysPlan(settings);
    
    // Original plan problems (not bonus)
    const originalProblems = plan.problems;
    const bonusProblems = plan.bonusProblems || [];
    const allProblems = [...originalProblems, ...bonusProblems];
    
    // Calculate effort from ORIGINAL plan only (not bonus) for budget tracking
    const originalUsedEffort = originalProblems
      .filter(p => completedToday.has(p.id))
      .reduce((sum, p) => sum + p.effort, 0);
    
    // Remaining effort from ORIGINAL problems still to do
    const originalRemaining = originalProblems
      .filter(p => !completedToday.has(p.id))
      .reduce((sum, p) => sum + p.effort, 0);

    const completedCount = allProblems.filter(p => completedToday.has(p.id)).length;
    const remainingCount = allProblems.filter(p => !completedToday.has(p.id)).length;
    
    // Bonus effort is effort from completed bonus problems (for display purposes)
    const bonusEffort = bonusProblems
      .filter(p => completedToday.has(p.id))
      .reduce((sum, p) => sum + p.effort, 0);
    
    // Total planned from original plan
    const totalPlanned = originalProblems.reduce((sum, p) => sum + p.effort, 0);
    
    return { 
      used: originalUsedEffort, 
      remaining: originalRemaining,
      total: totalPlanned,
      budget: settings.dailyEffortBudget,
      completedCount,
      remainingCount,
      bonusEffort
    };
  }, [getOrCreateTodaysPlan, completedToday]);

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
    const byDifficulty: Record<Difficulty, { total: number; count: number }> = {
      Easy: { total: 0, count: 0 },
      Medium: { total: 0, count: 0 },
      Hard: { total: 0, count: 0 },
    };
    
    problems.forEach(p => {
      if (p.reviewData?.timeSpentSeconds) {
        byDifficulty[p.difficulty].total += p.reviewData.timeSpentSeconds;
        byDifficulty[p.difficulty].count += 1;
      }
    });

    return {
      Easy: byDifficulty.Easy.count > 0 ? Math.round(byDifficulty.Easy.total / byDifficulty.Easy.count) : 0,
      Medium: byDifficulty.Medium.count > 0 ? Math.round(byDifficulty.Medium.total / byDifficulty.Medium.count) : 0,
      Hard: byDifficulty.Hard.count > 0 ? Math.round(byDifficulty.Hard.total / byDifficulty.Hard.count) : 0,
    };
  }, [getProblemsWithReview]);

  const getTodaysEffort = useCallback((settings: Settings) => {
    const plan = getOrCreateTodaysPlan(settings);
    const totalEffort = plan.problems.reduce((sum, p) => sum + p.effort, 0);
    return { used: totalEffort, budget: settings.dailyEffortBudget };
  }, [getOrCreateTodaysPlan]);

  const resetProgress = useCallback(async () => {
    setReviewDataMap({});
    setCompletedToday(new Set());
    setTodaysPlan(null);
    planInitialized.current = false;
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(COMPLETED_TODAY_KEY);
    localStorage.removeItem(TODAYS_PLAN_KEY);
    
    if (user) {
      const { error } = await supabase
        .from('problem_progress')
        .delete()
        .eq('user_id', user.id);

      if (error) {
        console.error('Error resetting progress:', error);
      }
    }
  }, [user]);

  const importData = useCallback((data: Record<number, ReviewData>) => {
    setReviewDataMap(data);
  }, []);

  // Apply interval multiplier to all existing problems' next review dates
  const applyIntervalMultiplierToExisting = useCallback(async (multiplier: number) => {
    if (multiplier === 1.0) {
      toast.info('Interval multiplier is already 1x');
      return;
    }

    const updatedMap: Record<number, ReviewData> = {};
    let updateCount = 0;

    // Calculate new next_review dates for all problems with existing reviews
    Object.entries(reviewDataMap).forEach(([problemIdStr, reviewData]) => {
      const problemId = parseInt(problemIdStr);
      if (!reviewData.lastReviewed || !reviewData.nextReview) return;

      const lastReviewDate = new Date(reviewData.lastReviewed);
      const currentNextReview = new Date(reviewData.nextReview);
      
      // Calculate current interval in days
      const currentIntervalMs = currentNextReview.getTime() - lastReviewDate.getTime();
      const currentIntervalDays = currentIntervalMs / (1000 * 60 * 60 * 24);
      
      // Apply multiplier to get new interval
      const newIntervalDays = Math.max(1, Math.round(currentIntervalDays * multiplier));
      
      // Calculate new next review date from last review
      const newNextReview = new Date(lastReviewDate);
      newNextReview.setDate(newNextReview.getDate() + newIntervalDays);
      newNextReview.setHours(0, 0, 0, 0);

      updatedMap[problemId] = {
        ...reviewData,
        nextReview: newNextReview.toISOString(),
        interval: newIntervalDays,
      };
      updateCount++;
    });

    if (updateCount === 0) {
      toast.info('No existing problems to update');
      return;
    }

    // Update local state
    setReviewDataMap(prev => ({
      ...prev,
      ...updatedMap,
    }));

    // Clear today's plan since intervals changed
    setTodaysPlan(null);
    localStorage.removeItem(TODAYS_PLAN_KEY);
    planInitialized.current = false;

    // Update database if authenticated
    if (user) {
      const updatePromises = Object.entries(updatedMap).map(async ([problemIdStr, reviewData]) => {
        const problemId = parseInt(problemIdStr);
        const problem = neetcode150Problems.find(p => p.id === problemId);
        if (!problem) return;

        return supabase
          .from('problem_progress')
          .update({ next_review: reviewData.nextReview })
          .eq('user_id', user.id)
          .eq('problem_name', problem.name);
      });

      try {
        await Promise.all(updatePromises);
        toast.success(`Applied ${multiplier}x interval to ${updateCount} problems`);
      } catch (error) {
        console.error('Error updating intervals:', error);
        toast.error('Failed to update some problems in cloud');
      }
    } else {
      toast.success(`Applied ${multiplier}x interval to ${updateCount} problems`);
    }
  }, [reviewDataMap, user]);

  return {
    reviewDataMap,
    loading,
    completedToday,
    updateReview,
    updateNotes,
    skipProblem,
    retireProblem,
    unretireProblem,
    getProblemsWithReview,
    getTodaysProblems,
    getRemainingTodaysProblems,
    getTodaysEffortStats,
    getStats,
    getTimeStats,
    getTodaysEffort,
    resetProgress,
    importData,
    requestBonusProblem,
    canRequestBonusProblem,
    applyIntervalMultiplierToExisting,
  };
};
