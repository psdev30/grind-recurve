import { useMemo } from 'react';
import { ProblemWithReview } from '@/hooks/useProblemsStore';
import { allTopics, Topic } from '@/data/neetcode150';
import { cn } from '@/lib/utils';

interface PatternMasteryStatsProps {
  problems: ProblemWithReview[];
  onTopicClick?: (topic: Topic) => void;
  selectedTopic?: Topic | null;
}

export const PatternMasteryStats = ({ problems, onTopicClick, selectedTopic }: PatternMasteryStatsProps) => {
  const topicStats = useMemo(() => {
    const stats: Record<string, { total: number; completed: number; mastered: number; avgScore: number }> = {};
    
    for (const topic of allTopics) {
      const topicProblems = problems.filter(p => p.topic === topic);
      if (topicProblems.length === 0) continue;
      
      const completed = topicProblems.filter(p => p.status !== 'new').length;
      const mastered = topicProblems.filter(p => p.status === 'mastered').length;
      const scores = topicProblems
        .filter(p => p.reviewData?.score)
        .map(p => p.reviewData!.score);
      const avgScore = scores.length > 0 
        ? scores.reduce((a, b) => a + b, 0) / scores.length 
        : 0;
      
      stats[topic] = {
        total: topicProblems.length,
        completed,
        mastered,
        avgScore,
      };
    }
    
    return stats;
  }, [problems]);

  const sortedTopics = useMemo(() => {
    return Object.entries(topicStats)
      .sort((a, b) => {
        // Sort by mastery percentage descending
        const masteryA = a[1].completed / a[1].total;
        const masteryB = b[1].completed / b[1].total;
        return masteryB - masteryA;
      });
  }, [topicStats]);

  const getMasteryColor = (percentage: number) => {
    if (percentage >= 80) return 'bg-easy';
    if (percentage >= 50) return 'bg-medium';
    if (percentage >= 20) return 'bg-hard';
    return 'bg-muted-foreground/30';
  };

  const getMasteryLabel = (percentage: number) => {
    if (percentage >= 80) return 'Mastered';
    if (percentage >= 50) return 'Proficient';
    if (percentage >= 20) return 'Learning';
    return 'New';
  };

  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <h3 className="font-mono font-semibold mb-4">Pattern Mastery</h3>
      <div className="space-y-3 max-h-[400px] overflow-y-auto">
        {sortedTopics.map(([topic, stats]) => {
          const masteryPercentage = Math.round((stats.completed / stats.total) * 100);
          const isSelected = selectedTopic === topic;
          
          return (
            <button
              key={topic}
              onClick={() => onTopicClick?.(topic as Topic)}
              className={cn(
                'w-full text-left p-3 rounded-lg transition-all',
                isSelected 
                  ? 'bg-primary/20 border border-primary/50' 
                  : 'bg-secondary/50 hover:bg-secondary border border-transparent'
              )}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-sm">{topic}</span>
                <span className="text-xs text-muted-foreground">
                  {stats.completed}/{stats.total}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={cn('h-full transition-all', getMasteryColor(masteryPercentage))}
                    style={{ width: `${masteryPercentage}%` }}
                  />
                </div>
                <span className={cn(
                  'text-xs font-mono px-2 py-0.5 rounded',
                  masteryPercentage >= 80 && 'bg-easy/20 text-easy',
                  masteryPercentage >= 50 && masteryPercentage < 80 && 'bg-medium/20 text-medium',
                  masteryPercentage >= 20 && masteryPercentage < 50 && 'bg-hard/20 text-hard',
                  masteryPercentage < 20 && 'bg-muted text-muted-foreground'
                )}>
                  {masteryPercentage}%
                </span>
              </div>
              {stats.avgScore > 0 && (
                <div className="mt-1 text-xs text-muted-foreground">
                  Avg score: {stats.avgScore.toFixed(1)}/5
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
