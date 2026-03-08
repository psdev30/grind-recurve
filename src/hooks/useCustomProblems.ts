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

export interface CustomProblemMeta {
  id: string;       // UUID from Supabase
  clientId: number; // stable integer (client_id column)
  name: string;
  url: string;
  difficulty: Difficulty;
  topic: string;
  createdAt: string;
}

const rowToReviewData = (row: any, clientId: number): ReviewData => ({
  problemId: clientId,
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

export const useCustomProblems = () => {
  const { user } = useAuth();
  const [customProblems, setCustomProblems] = useState<CustomProblemMeta[]>([]);
  const [reviewDataMap, setReviewDataMap] = useState<Record<number, ReviewData>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }

    const load = async () => {
      setLoading(true);

      const { data: cpData, error: cpError } = await supabase
        .from('custom_problems')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (cpError) {
        // Table may not exist yet if migration hasn't been run — silently show empty state
        setLoading(false);
        return;
      }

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

      if (problems.length === 0) { setLoading(false); return; }

      const names = problems.map(p => p.name);
      const { data: prData } = await supabase
        .from('problem_progress')
        .select('*')
        .eq('user_id', user.id)
        .in('problem_name', names);

      const map: Record<number, ReviewData> = {};
      (prData || []).forEach((row: any) => {
        const problem = problems.find(p => p.name === row.problem_name);
        if (problem) map[problem.clientId] = rowToReviewData(row, problem.clientId);
      });
      setReviewDataMap(map);
      setLoading(false);
    };

    load();
  }, [user]);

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
      if (error.code === '23505') {
        toast.error('A custom problem with that name already exists');
      } else {
        toast.error('Failed to add custom problem');
      }
      return;
    }

    const newProblem: CustomProblemMeta = {
      id: data.id,
      clientId: data.client_id,
      name: data.name,
      url: data.url || '',
      difficulty: data.difficulty as Difficulty,
      topic: data.topic || '',
      createdAt: data.created_at,
    };
    setCustomProblems(prev => [...prev, newProblem]);
    toast.success('Problem added!');
  }, [user]);

  const deleteCustomProblem = useCallback(async (id: string, name: string, clientId: number) => {
    if (!user) return;

    const { error } = await supabase
      .from('custom_problems')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) { toast.error('Failed to remove custom problem'); return; }

    // Clean up progress data too
    await supabase
      .from('problem_progress')
      .delete()
      .eq('user_id', user.id)
      .eq('problem_name', name);

    setCustomProblems(prev => prev.filter(p => p.id !== id));
    setReviewDataMap(prev => { const next = { ...prev }; delete next[clientId]; return next; });
    toast.success('Custom problem removed');
  }, [user]);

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
    const problem = customProblems.find(p => p.clientId === clientId);
    if (!problem) return;

    const existing = reviewDataMap[clientId];
    const reviewCount = (existing?.reviewCount || 0) + 1;
    const successCount = existing?.successCount ?? 0;
    const prevInterval = existing?.interval ?? 0;
    const currentEF = existing?.easinessFactor ?? DEFAULT_EASE;

    const { nextDate, newEaseFactor, newInterval, newSuccessCount } = calculateNextReview(
      score, reviewCount, successCount, prevInterval, currentEF,
    );

    const totalTimeSpent = (existing?.totalTimeSpent || 0) + timeSpentSeconds;

    const newNoteEntry: NoteEntry = {
      date: new Date().toISOString(),
      notes: notes || '',
      score,
      timeSpent: timeSpentSeconds,
      timeComplexity: timeComplexity || '',
      spaceComplexity: spaceComplexity || '',
      ...(scratchNotes ? { scratchNotes } : {}),
    };
    const notesHistory = [newNoteEntry, ...(existing?.notesHistory || [])].slice(0, 50);

    const newReviewData: ReviewData = {
      problemId: clientId,
      lastReviewed: new Date().toISOString(),
      score,
      reviewCount,
      successCount: newSuccessCount,
      nextReview: nextDate.toISOString(),
      notes: notes || '',
      timeComplexity: timeComplexity ?? existing?.timeComplexity ?? '',
      spaceComplexity: spaceComplexity ?? existing?.spaceComplexity ?? '',
      timeSpentSeconds,
      totalTimeSpent,
      notesHistory,
      codeSolution: codeSolution ?? existing?.codeSolution ?? '',
      easinessFactor: newEaseFactor,
      interval: newInterval,
      retired: false,
    };

    setReviewDataMap(prev => ({ ...prev, [clientId]: newReviewData }));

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
    setReviewDataMap(prev => ({
      ...prev,
      [clientId]: {
        ...(existing || {
          problemId: clientId,
          lastReviewed: '', score: 0, reviewCount: 0, successCount: 0, nextReview: '',
          notes: '', timeComplexity: '', spaceComplexity: '', notesHistory: [],
          codeSolution: '', easinessFactor: DEFAULT_EASE, interval: 0, retired: false,
        }),
        notes,
        timeComplexity,
        spaceComplexity,
        codeSolution: codeSolution ?? existing?.codeSolution ?? '',
      },
    }));

    const updateData: Record<string, any> = {
      notes,
      time_complexity: timeComplexity,
      space_complexity: spaceComplexity,
    };
    if (codeSolution !== undefined) updateData.code_solution = codeSolution;

    if (existing) {
      await supabase
        .from('problem_progress')
        .update(updateData)
        .eq('user_id', user.id)
        .eq('problem_name', problem.name);
    } else {
      await supabase.from('problem_progress').upsert(
        [{ user_id: user.id, problem_name: problem.name, ...updateData, score: 0, review_count: 0, notes_history: [] }],
        { onConflict: 'user_id,problem_name' },
      );
    }
  }, [user, customProblems, reviewDataMap]);

  const getCustomProblemsWithReview = useCallback((): ProblemWithReview[] =>
    customProblems.map(cp => ({
      id: cp.clientId,
      name: cp.name,
      url: cp.url || '#',
      neetcodeUrl: '',
      difficulty: cp.difficulty,
      topic: cp.topic as any,
      order: 0,
      reviewData: reviewDataMap[cp.clientId],
      status: getReviewStatus(reviewDataMap[cp.clientId]),
    })),
    [customProblems, reviewDataMap],
  );

  return {
    customProblems,
    loading,
    addCustomProblem,
    deleteCustomProblem,
    updateCustomReview,
    updateCustomNotes,
    getCustomProblemsWithReview,
  };
};
