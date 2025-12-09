import { ProblemCard } from './ProblemCard';
import { StatsCard } from './StatsCard';
import { ProblemWithReview } from '@/hooks/useProblemsStore';
import { Target, Flame, CheckCircle, Clock } from 'lucide-react';

interface TodayViewProps {
  todaysProblems: ProblemWithReview[];
  stats: {
    total: number;
    new: number;
    due: number;
    upcoming: number;
    mastered: number;
    completed: number;
  };
  onReview: (problemId: number, score: number, notes?: string, timeComplexity?: string, spaceComplexity?: string) => void;
  onUpdateNotes: (problemId: number, notes: string, timeComplexity: string, spaceComplexity: string) => void;
}

export const TodayView = ({ todaysProblems, stats, onReview, onUpdateNotes }: TodayViewProps) => {
  const dueCount = todaysProblems.filter(p => p.status === 'due').length;
  const newCount = todaysProblems.filter(p => p.status === 'new').length;

  return (
    <div className="space-y-8">
      {/* Hero Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard
          label="Today's Problems"
          value={todaysProblems.length}
          icon={<Target className="w-5 h-5" />}
          color="primary"
        />
        <StatsCard
          label="Due for Review"
          value={stats.due}
          icon={<Flame className="w-5 h-5" />}
          color="danger"
        />
        <StatsCard
          label="Completed"
          value={stats.completed}
          icon={<CheckCircle className="w-5 h-5" />}
          color="success"
        />
        <StatsCard
          label="Mastered"
          value={stats.mastered}
          icon={<Clock className="w-5 h-5" />}
          color="success"
        />
      </div>

      {/* Today's Problems */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <h2 className="text-xl font-mono font-semibold">Today's Practice</h2>
          <span className="text-sm text-muted-foreground">
            {dueCount > 0 && `${dueCount} review${dueCount > 1 ? 's' : ''}`}
            {dueCount > 0 && newCount > 0 && ' · '}
            {newCount > 0 && `${newCount} new`}
          </span>
        </div>

        {todaysProblems.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-xl border border-border">
            <CheckCircle className="w-12 h-12 mx-auto text-easy mb-4" />
            <h3 className="text-lg font-medium mb-2">All done for today!</h3>
            <p className="text-muted-foreground">
              Great job! Come back tomorrow or explore all problems.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {todaysProblems.map((problem, index) => (
              <div
                key={problem.id}
                className="animate-fade-in"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <ProblemCard
                  problem={problem}
                  onReview={onReview}
                  onUpdateNotes={onUpdateNotes}
                  showWeek
                  isExpanded={index === 0}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Progress Overview */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-lg font-mono font-semibold mb-4">Overall Progress</h3>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground">Problems Attempted</span>
              <span className="font-mono">{stats.completed} / {stats.total}</span>
            </div>
            <div className="h-3 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-easy transition-all duration-500"
                style={{ width: `${(stats.completed / stats.total) * 100}%` }}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-mono font-bold text-muted-foreground">{stats.new}</p>
              <p className="text-xs text-muted-foreground">Not Started</p>
            </div>
            <div>
              <p className="text-2xl font-mono font-bold text-primary">{stats.upcoming}</p>
              <p className="text-xs text-muted-foreground">In Progress</p>
            </div>
            <div>
              <p className="text-2xl font-mono font-bold text-easy">{stats.mastered}</p>
              <p className="text-xs text-muted-foreground">Mastered</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
