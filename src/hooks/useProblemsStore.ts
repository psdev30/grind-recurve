import { useState, useEffect, useCallback } from 'react';
import { ReviewData, calculateNextReview, isReviewDue, getReviewStatus } from '@/lib/spacedRepetition';
import { grind75Problems, Problem } from '@/data/grind75';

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
    notes?: string,
    timeComplexity?: string,
    spaceComplexity?: string
  ) => {
    setReviewDataMap(prev => {
      const existing = prev[problemId];
      const reviewCount = (existing?.reviewCount || 0) + 1;
      const nextReview = calculateNextReview(score, reviewCount);
      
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

  const getTodaysProblems = useCallback((maxProblems: number = 5): ProblemWithReview[] => {
    const problems = getProblemsWithReview();
    
    // Priority 1: Due for review (sorted by oldest first)
    const dueProblems = problems
      .filter(p => p.status === 'due')
      .sort((a, b) => {
        const dateA = new Date(a.reviewData?.nextReview || 0);
        const dateB = new Date(b.reviewData?.nextReview || 0);
        return dateA.getTime() - dateB.getTime();
      });

    // Priority 2: New problems (in order by week then id)
    const newProblems = problems
      .filter(p => p.status === 'new')
      .sort((a, b) => a.id - b.id);

    // Combine: first take due problems, then fill with new ones
    const todaysProblems: ProblemWithReview[] = [];
    
    for (const problem of dueProblems) {
      if (todaysProblems.length >= maxProblems) break;
      todaysProblems.push(problem);
    }

    for (const problem of newProblems) {
      if (todaysProblems.length >= maxProblems) break;
      todaysProblems.push(problem);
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

  const resetProgress = useCallback(() => {
    setReviewDataMap({});
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return {
    reviewDataMap,
    updateReview,
    updateNotes,
    getProblemsWithReview,
    getTodaysProblems,
    getStats,
    resetProgress,
  };
};
