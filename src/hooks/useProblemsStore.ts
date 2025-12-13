import { useState, useEffect, useCallback } from 'react';
import { ReviewData, calculateNextReview, getReviewStatus, calculateProblemEffort, EFFORT_POINTS } from '@/lib/spacedRepetition';
import { grind75Problems, Problem, Difficulty } from '@/data/grind75';
import { Settings } from './useSettings';

export type { ReviewData };

const STORAGE_KEY = 'grind75-review-data';

export interface ProblemWithReview extends Problem {
  reviewData?: ReviewData;
  status: 'new' | 'due' | 'upcoming' | 'mastered';
}

export const useProblemsStore = () => {
  const [reviewDataMap, setReviewDataMap] = useState<Record<number, ReviewData>>({});

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setReviewDataMap(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to parse stored review data:', e);
      }
    }
  }, []);

  // Save to localStorage on change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reviewDataMap));
  }, [reviewDataMap]);

  const updateReview = useCallback((
    problemId: number,
    score: number,
    timeSpentSeconds: number,
    notes?: string,
    timeComplexity?: string,
    spaceComplexity?: string
  ) => {
    setReviewDataMap(prev => {
      const existing = prev[problemId];
      const reviewCount = (existing?.reviewCount || 0) + 1;
      const nextReview = calculateNextReview(score, reviewCount);
      const totalTimeSpent = (existing?.totalTimeSpent || 0) + timeSpentSeconds;
      
      return {
        ...prev,
        [problemId]: {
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
        }
      };
    });
  }, []);

  const updateNotes = useCallback((
    problemId: number,
    notes: string,
    timeComplexity: string,
    spaceComplexity: string
  ) => {
    setReviewDataMap(prev => {
      const existing = prev[problemId];
      if (!existing) return prev;
      
      return {
        ...prev,
        [problemId]: {
          ...existing,
          notes,
          timeComplexity,
          spaceComplexity,
        }
      };
    });
  }, []);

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

  const resetProgress = useCallback(() => {
    setReviewDataMap({});
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const importData = useCallback((data: Record<number, ReviewData>) => {
    setReviewDataMap(data);
  }, []);

  return {
    reviewDataMap,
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
