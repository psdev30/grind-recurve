import { ProblemCard } from './ProblemCard';
import { StatsCard } from './StatsCard';
import { TopicProgressStats } from './TopicProgressStats';
import { ProblemWithReview } from '@/hooks/useProblemsStore';
import { Target, Flame, CheckCircle, Clock, Timer, Zap, TrendingDown, Archive, Plus, Sparkles } from 'lucide-react';
import { formatTime } from '@/lib/spacedRepetition';
import { Difficulty } from '@/data/neetcode150';
import { Button } from '@/components/ui/button';

interface TodayViewProps {
  todaysProblems: ProblemWithReview[];
  allProblems: ProblemWithReview[];
  stats: {
    total: number;
    new: number;
    due: number;
    upcoming: number;
    mastered: number;
    retired: number;
    completed: number;
  };
  timeStats: Record<Difficulty, number>;
  effortStats: { 
    used: number; 
    remaining: number;
    total: number;
    budget: number;
    completedCount: number;
    remainingCount: number;
    bonusEffort?: number;
  };
  onReview: (problemId: number, score: number, timeSpentSeconds: number, notes?: string, timeComplexity?: string, spaceComplexity?: string, codeSolution?: string) => void;
  onUpdateNotes: (problemId: number, notes: string, timeComplexity: string, spaceComplexity: string, codeSolution?: string) => void;
  onSkip: (problemId: number) => void;
  onRetire: (problemId: number) => void;
  canRequestBonusProblem?: boolean;
  onRequestBonusProblem?: () => void;
}

export const TodayView = ({ todaysProblems, allProblems, stats, timeStats, effortStats, onReview, onUpdateNotes, onSkip, onRetire, canRequestBonusProblem, onRequestBonusProblem }: TodayViewProps) => {
  const dueCount = todaysProblems.filter(p => p.status === 'due').length;
  const newCount = todaysProblems.filter(p => p.status === 'new').length;

  // Count by difficulty
  const byDifficulty = todaysProblems.reduce((acc, p) => {
    acc[p.difficulty] = (acc[p.difficulty] || 0) + 1;
    return acc;
  }, {} as Record<Difficulty, number>);

  // Get the current topic focus
  const currentTopic = todaysProblems.find(p => p.status === 'new')?.topic;

  return (
    <div className="space-y-8">
      {/* Hero Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard
          label="Problems Left"
          value={effortStats.remainingCount}
          subtitle={effortStats.completedCount > 0 ? `${effortStats.completedCount} done today` : undefined}
          icon={<Target className="w-5 h-5" />}
          color="primary"
        />
        <StatsCard
          label="Effort Remaining"
          value={`${Math.round(effortStats.remaining)}/${effortStats.budget}`}
          subtitle={effortStats.used > 0 ? `${Math.round(effortStats.used)} used` : undefined}
          icon={<Zap className="w-5 h-5" />}
          color="warning"
        />
        <StatsCard
          label="Due for Review"
          value={stats.due}
          icon={<Flame className="w-5 h-5" />}
          color="danger"
        />
        <StatsCard
          label="Mastered"
          value={stats.mastered}
          icon={<CheckCircle className="w-5 h-5" />}
          color="success"
        />
      </div>

      {/* Today's Focus - New vs Review Breakdown */}
      <div className="bg-primary/10 border border-primary/20 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium text-primary">Today's Balance</span>
          </div>
          {currentTopic && (
            <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded-full font-mono">
              Next: {currentTopic}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-background/50 rounded-lg p-3 text-center">
            <p className="text-2xl font-mono font-bold text-medium">{dueCount}</p>
            <p className="text-xs text-muted-foreground">Reviews Due</p>
          </div>
          <div className="bg-background/50 rounded-lg p-3 text-center">
            <p className="text-2xl font-mono font-bold text-easy">{newCount}</p>
            <p className="text-xs text-muted-foreground">New Problems</p>
          </div>
        </div>
        {newCount === 0 && dueCount > 0 && (
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Increase "Min New Problems/Day" in Settings to guarantee new problems.
          </p>
        )}
      </div>

      {/* Average Times by Difficulty */}
      {(timeStats.Easy > 0 || timeStats.Medium > 0 || timeStats.Hard > 0) && (
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 mb-3">
            <Timer className="w-4 h-4 text-muted-foreground" />
            <h3 className="text-sm font-medium text-muted-foreground">Average Solve Time</h3>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-xl font-mono font-bold text-easy">
                {timeStats.Easy > 0 ? formatTime(timeStats.Easy) : '--:--'}
              </p>
              <p className="text-xs text-muted-foreground">Easy</p>
            </div>
            <div className="text-center">
              <p className="text-xl font-mono font-bold text-medium">
                {timeStats.Medium > 0 ? formatTime(timeStats.Medium) : '--:--'}
              </p>
              <p className="text-xs text-muted-foreground">Medium</p>
            </div>
            <div className="text-center">
              <p className="text-xl font-mono font-bold text-hard">
                {timeStats.Hard > 0 ? formatTime(timeStats.Hard) : '--:--'}
              </p>
              <p className="text-xs text-muted-foreground">Hard</p>
            </div>
          </div>
        </div>
      )}

      {/* Today's Problems */}
      <div>
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <h2 className="text-xl font-mono font-semibold">
            {effortStats.remainingCount === 0 ? "All Done!" : "Problems Left"}
          </h2>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {dueCount > 0 && <span>{dueCount} review{dueCount > 1 ? 's' : ''}</span>}
            {dueCount > 0 && newCount > 0 && <span>·</span>}
            {newCount > 0 && <span>{newCount} new</span>}
          </div>
          <div className="flex items-center gap-2 ml-auto text-xs">
            {byDifficulty.Easy && (
              <span className="px-2 py-0.5 rounded bg-easy/20 text-easy font-mono">
                {byDifficulty.Easy} Easy
              </span>
            )}
            {byDifficulty.Medium && (
              <span className="px-2 py-0.5 rounded bg-medium/20 text-medium font-mono">
                {byDifficulty.Medium} Med
              </span>
            )}
            {byDifficulty.Hard && (
              <span className="px-2 py-0.5 rounded bg-hard/20 text-hard font-mono">
                {byDifficulty.Hard} Hard
              </span>
            )}
          </div>
        </div>

        {todaysProblems.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-xl border border-border">
            <CheckCircle className="w-12 h-12 mx-auto text-easy mb-4" />
            <h3 className="text-lg font-medium mb-2">All done for today!</h3>
            <p className="text-muted-foreground mb-4">
              Great job! Come back tomorrow or explore all problems.
            </p>
            {canRequestBonusProblem && onRequestBonusProblem && (
              <Button
                onClick={onRequestBonusProblem}
                variant="outline"
                className="gap-2 border-primary/50 hover:border-primary hover:bg-primary/10"
              >
                <Sparkles className="w-4 h-4 text-primary" />
                <span>Want to do more? Get a bonus problem</span>
              </Button>
            )}
            {effortStats.bonusEffort && effortStats.bonusEffort > 0 && (
              <p className="text-xs text-muted-foreground mt-4">
                🌟 Bonus effort today: +{effortStats.bonusEffort}
              </p>
            )}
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
                  onSkip={onSkip}
                  onRetire={onRetire}
                  showWeek
                  isExpanded={index === 0}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Topic Progress */}
      <TopicProgressStats problems={allProblems} />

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
          <div className="grid grid-cols-4 gap-4 text-center">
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
            <div>
              <p className="text-2xl font-mono font-bold text-muted-foreground/60">{stats.retired}</p>
              <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                <Archive className="w-3 h-3" />
                Retired
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
