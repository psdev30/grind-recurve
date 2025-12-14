import { useState, useEffect, useCallback, useRef } from 'react';
import { ReviewData, calculateNextReview, getReviewStatus, calculateProblemEffort, EFFORT_POINTS } from '@/lib/spacedRepetition';
import { grind75Problems, Problem, Difficulty } from '@/data/grind75';
import { Settings } from './useSettings';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export type { ReviewData };

const STORAGE_KEY = 'grind75-review-data';

export interface ProblemWithReview extends Problem {
  reviewData?: ReviewData;
  status: 'new' | 'due' | 'upcoming' | 'mastered';
}

export const useProblemsStore = () => {
  const { user } = useAuth();
  const [reviewDataMap, setReviewDataMap] = useState<Record<number, ReviewData>>({});
  const [loading, setLoading] = useState(true);
  const hasMigrated = useRef(false);

  // Migrate localStorage data to cloud on first login
  const migrateLocalStorageToCloud = useCallback(async (userId: string) => {
    const stored = localStorage.getItem(STORAGE_KEY);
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

      // Migrate each problem
      const upsertData = entries.map(([idStr, reviewData]) => {
        const problemId = parseInt(idStr);
        const problem = grind75Problems.find(p => p.id === problemId);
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
            const problem = grind75Problems.find(p => p.name === row.problem_name);
            if (problem) {
              map[problem.id] = {
                problemId: problem.id,
                lastReviewed: row.last_reviewed || '',
                score: row.score || 0,
                reviewCount: row.review_count || 0,
                nextReview: row.next_review || '',
                notes: row.notes || '',
                timeComplexity: '',
                spaceComplexity: '',
                timeSpentSeconds: row.time_spent || 0,
                totalTimeSpent: row.time_spent || 0,
              };
            }
          });
          setReviewDataMap(map);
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
    spaceComplexity?: string
  ) => {
    const problem = grind75Problems.find(p => p.id === problemId);
    if (!problem) return;

    const existing = reviewDataMap[problemId];
    const reviewCount = (existing?.reviewCount || 0) + 1;
    const nextReview = calculateNextReview(score, reviewCount);
    const totalTimeSpent = (existing?.totalTimeSpent || 0) + timeSpentSeconds;

    const newReviewData: ReviewData = {
      problemId,
      lastReviewed: new Date().toISOString(),
      score,
      reviewCount,
      nextReview: nextReview.toISOString(),
      notes: notes ?? existing?.notes ?? '',
      timeComplexity: timeComplexity ?? existing?.timeComplexity ?? '',
      spaceComplexity: spaceComplexity ?? existing?.spaceComplexity ?? '',
      timeSpentSeconds,
      totalTimeSpent,
    };

    setReviewDataMap(prev => ({
      ...prev,
      [problemId]: newReviewData,
    }));

    // Save to database if authenticated
    if (user) {
      const { error } = await supabase
        .from('problem_progress')
        .upsert({
          user_id: user.id,
          problem_name: problem.name,
          score,
          time_spent: timeSpentSeconds,
          notes: notes ?? existing?.notes ?? '',
          last_reviewed: new Date().toISOString(),
          next_review: nextReview.toISOString(),
          review_count: reviewCount,
        }, {
          onConflict: 'user_id,problem_name',
        });

      if (error) {
        console.error('Error saving progress:', error);
      }
    }
  }, [reviewDataMap, user]);

  const updateNotes = useCallback(async (
    problemId: number,
    notes: string,
    timeComplexity: string,
    spaceComplexity: string
  ) => {
    const problem = grind75Problems.find(p => p.id === problemId);
    const existing = reviewDataMap[problemId];
    if (!existing || !problem) return;

    setReviewDataMap(prev => ({
      ...prev,
      [problemId]: {
        ...existing,
        notes,
        timeComplexity,
        spaceComplexity,
      }
    }));

    // Save to database if authenticated
    if (user) {
      const { error } = await supabase
        .from('problem_progress')
        .update({ notes })
        .eq('user_id', user.id)
        .eq('problem_name', problem.name);

      if (error) {
        console.error('Error saving notes:', error);
      }
    }
  }, [reviewDataMap, user]);

  const getProblemsWithReview = useCallback((): ProblemWithReview[] => {
    return grind75Problems.map(problem => ({
      ...problem,
      reviewData: reviewDataMap[problem.id],
      status: getReviewStatus(reviewDataMap[problem.id]),
    }));
  }, [reviewDataMap]);

  const getTodaysProblems = useCallback((settings: Settings): ProblemWithReview[] => {
    const problems = getProblemsWithReview();
    let remainingBudget = settings.dailyEffortBudget;
    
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

    // Priority 2: New problems - balance difficulty
    const newProblems = problems
      .filter(p => p.status === 'new')
      .sort((a, b) => {
        if (a.week !== b.week) return a.week - b.week;
        const diffOrder: Record<Difficulty, number> = { Easy: 1, Medium: 2, Hard: 3 };
        return diffOrder[a.difficulty] - diffOrder[b.difficulty];
      });

    const todaysProblems: ProblemWithReview[] = [];
    
    // Add due problems first (they MUST be done)
    for (const problem of dueProblems) {
      const effort = calculateProblemEffort(problem.difficulty, problem.reviewData, problem.status, settings);
      if (remainingBudget >= effort || todaysProblems.length === 0) {
        todaysProblems.push(problem);
        remainingBudget -= effort;
      }
      if (remainingBudget <= 0) break;
    }

    // Fill with new problems if budget remains
    const difficultyCount: Record<Difficulty, number> = { Easy: 0, Medium: 0, Hard: 0 };
    todaysProblems.forEach(p => difficultyCount[p.difficulty]++);

    for (const problem of newProblems) {
      if (remainingBudget <= 0) break;
      
      if (problem.difficulty === 'Hard' && difficultyCount.Hard >= settings.maxHardPerDay) continue;
      if (problem.difficulty === 'Medium' && difficultyCount.Medium >= settings.maxMediumPerDay) continue;
      
      const effort = calculateProblemEffort(problem.difficulty, problem.reviewData, problem.status, settings);
      if (remainingBudget >= effort) {
        todaysProblems.push(problem);
        remainingBudget -= effort;
        difficultyCount[problem.difficulty]++;
      }
    }

    return todaysProblems;
  }, [getProblemsWithReview]);

  const getStats = useCallback(() => {
    const problems = getProblemsWithReview();
    
    return {
      total: problems.length,
      new: problems.filter(p => p.status === 'new').length,
      due: problems.filter(p => p.status === 'due').length,
      upcoming: problems.filter(p => p.status === 'upcoming').length,
      mastered: problems.filter(p => p.status === 'mastered').length,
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
    const todaysProblems = getTodaysProblems(settings);
    const totalEffort = todaysProblems.reduce((sum, p) => {
      return sum + calculateProblemEffort(p.difficulty, p.reviewData, p.status, settings);
    }, 0);
    return { used: totalEffort, budget: settings.dailyEffortBudget };
  }, [getTodaysProblems]);

  const resetProgress = useCallback(async () => {
    setReviewDataMap({});
    localStorage.removeItem(STORAGE_KEY);
    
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

  return {
    reviewDataMap,
    loading,
    updateReview,
    updateNotes,
    getProblemsWithReview,
    getTodaysProblems,
    getStats,
    getTimeStats,
    getTodaysEffort,
    resetProgress,
    importData,
  };
};
