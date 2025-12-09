import { useState, useMemo } from 'react';
import { ProblemCard } from './ProblemCard';
import { ProblemWithReview } from '@/hooks/useProblemsStore';
import { totalWeeks } from '@/data/grind75';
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
  const [expandedWeeks, setExpandedWeeks] = useState<Set<number>>(new Set([1]));
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');

  const toggleWeek = (week: number) => {
    setExpandedWeeks(prev => {
      const next = new Set(prev);
      if (next.has(week)) {
        next.delete(week);
      } else {
        next.add(week);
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

  const problemsByWeek = useMemo(() => {
    const byWeek: Record<number, ProblemWithReview[]> = {};
    for (let i = 1; i <= totalWeeks; i++) {
      byWeek[i] = filteredProblems.filter(p => p.week === i);
    }
    return byWeek;
  }, [filteredProblems]);

  const getWeekStats = (weekProblems: ProblemWithReview[]) => {
    const completed = weekProblems.filter(p => p.status !== 'new').length;
    const mastered = weekProblems.filter(p => p.status === 'mastered').length;
    return { total: weekProblems.length, completed, mastered };
  };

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

      {/* Weeks */}
      <div className="space-y-4">
        {Array.from({ length: totalWeeks }, (_, i) => i + 1).map(week => {
          const weekProblems = problemsByWeek[week];
          const isExpanded = expandedWeeks.has(week);
          const stats = getWeekStats(weekProblems);

          if (weekProblems.length === 0) return null;

          return (
            <div key={week} className="rounded-xl border border-border overflow-hidden">
              <button
                onClick={() => toggleWeek(week)}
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
                  <h3 className="font-mono font-semibold">Week {week}</h3>
                  <span className="text-sm text-muted-foreground">
                    {weekProblems.length} problems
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
                  {weekProblems.map((problem, index) => (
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
