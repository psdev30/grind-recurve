import { useState, useMemo } from 'react';
import { ProblemCard } from './ProblemCard';
import { ProblemWithReview } from '@/hooks/useProblemsStore';
import { allTopics, Topic } from '@/data/grind75';
import { ChevronDown, ChevronRight, Filter } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface AllProblemsViewProps {
  problems: ProblemWithReview[];
  onReview: (problemId: number, score: number, timeSpentSeconds: number, notes?: string, timeComplexity?: string, spaceComplexity?: string) => void;
  onUpdateNotes: (problemId: number, notes: string, timeComplexity: string, spaceComplexity: string) => void;
}

type StatusFilter = 'all' | 'new' | 'due' | 'upcoming' | 'mastered';
type DifficultyFilter = 'all' | 'Easy' | 'Medium' | 'Hard';

export const AllProblemsView = ({ problems, onReview, onUpdateNotes }: AllProblemsViewProps) => {
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set(['Array']));
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');

  const toggleTopic = (topic: string) => {
    setExpandedTopics(prev => {
      const next = new Set(prev);
      if (next.has(topic)) {
        next.delete(topic);
      } else {
        next.add(topic);
      }
      return next;
    });
  };

  const filteredProblems = useMemo(() => {
    return problems.filter(p => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [problems, statusFilter, difficultyFilter]);

  const problemsByTopic = useMemo(() => {
    const byTopic: Record<string, ProblemWithReview[]> = {};
    for (const topic of allTopics) {
      byTopic[topic] = filteredProblems.filter(p => p.topic === topic);
    }
    return byTopic;
  }, [filteredProblems]);

  const getTopicStats = (topicProblems: ProblemWithReview[]) => {
    const completed = topicProblems.filter(p => p.status !== 'new').length;
    const mastered = topicProblems.filter(p => p.status === 'mastered').length;
    return { total: topicProblems.length, completed, mastered };
  };

  // Get topics that have problems after filtering
  const topicsWithProblems = useMemo(() => {
    return allTopics.filter(topic => problemsByTopic[topic]?.length > 0);
  }, [problemsByTopic]);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 p-4 bg-card rounded-xl border border-border">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Filter:</span>
        </div>
        
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
          <SelectTrigger className="w-[140px] bg-secondary border-0">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="new">New</SelectItem>
            <SelectItem value="due">Due</SelectItem>
            <SelectItem value="upcoming">Scheduled</SelectItem>
            <SelectItem value="mastered">Mastered</SelectItem>
          </SelectContent>
        </Select>

        <Select value={difficultyFilter} onValueChange={(v) => setDifficultyFilter(v as DifficultyFilter)}>
          <SelectTrigger className="w-[140px] bg-secondary border-0">
            <SelectValue placeholder="Difficulty" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Difficulty</SelectItem>
            <SelectItem value="Easy">Easy</SelectItem>
            <SelectItem value="Medium">Medium</SelectItem>
            <SelectItem value="Hard">Hard</SelectItem>
          </SelectContent>
        </Select>

        <span className="text-sm text-muted-foreground ml-auto">
          {filteredProblems.length} problems
        </span>
      </div>

      {/* Topics */}
      <div className="space-y-4">
        {topicsWithProblems.map(topic => {
          const topicProblems = problemsByTopic[topic];
          const isExpanded = expandedTopics.has(topic);
          const stats = getTopicStats(topicProblems);

          return (
            <div key={topic} className="rounded-xl border border-border overflow-hidden">
              <button
                onClick={() => toggleTopic(topic)}
                className={cn(
                  'w-full flex items-center justify-between p-4 bg-card hover:bg-secondary/50 transition-colors',
                  isExpanded && 'border-b border-border'
                )}
              >
                <div className="flex items-center gap-3">
                  {isExpanded ? (
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  )}
                  <h3 className="font-mono font-semibold">{topic}</h3>
                  <span className="text-sm text-muted-foreground">
                    {topicProblems.length} problems
                  </span>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-24 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-easy"
                        style={{ width: `${stats.total > 0 ? (stats.completed / stats.total) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="text-sm font-mono text-muted-foreground">
                      {stats.completed}/{stats.total}
                    </span>
                  </div>
                </div>
              </button>

              {isExpanded && (
                <div className="p-4 space-y-3 bg-background/50">
                  {topicProblems.map((problem, index) => (
                    <div
                      key={problem.id}
                      className="animate-fade-in"
                      style={{ animationDelay: `${index * 30}ms` }}
                    >
                      <ProblemCard
                        problem={problem}
                        onReview={onReview}
                        onUpdateNotes={onUpdateNotes}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
