/**
 * TodayView.tsx
 *
 * The main dashboard screen — the first thing a user sees when they open the app.
 * This view is entirely presentational: it receives all data and callbacks as props
 * from Index.tsx and renders them without managing its own state.
 *
 * Layout (top to bottom):
 *  1. Hero stats row — four quick-glance cards: problems left today, unseen problems
 *     globally, problems due globally, and mastered count.
 *  2. Today's balance panel — shows how many of today's remaining items are reviews
 *     vs. new problems, and which topic is up next.
 *  3. Average solve time — shows per-difficulty average solve times (only rendered
 *     once the user has timing data).
 *  4. Problem list — the actual cards the user interacts with. The first card is
 *     auto-expanded. Shows a "bonus problem" CTA when the queue is empty.
 *  5. Topic progress strip — a bar per topic showing completion percentage.
 *  6. Overall progress panel — a full-width progress bar and breakdown grid.
 */

import { ProblemCard } from '../ProblemCard';
import { StatsCard } from '../StatsCard';
import { TopicProgressStats } from '../TopicProgressStats';
import { ProblemWithReview } from '@/hooks/useProblemsStore';
import { Target, Flame, CheckCircle, Timer, Archive, Sparkles } from 'lucide-react';
import { formatTime } from '@/lib/spacedRepetition';
import { Difficulty } from '@/data/neetcode150';
import { Button } from '@/components/ui/button';

/**
 * Props for TodayView.
 *
 * @prop todaysProblems     - Problems remaining in today's queue (filtered, sorted).
 *                            Already excludes completed problems and dismissed ones.
 * @prop allProblems        - All 150 problems with review data; used for the topic
 *                            progress strip and overall progress stats.
 * @prop stats              - Global problem counts by status (new/due/upcoming/mastered/retired).
 * @prop timeStats          - Average solve time per difficulty level (in seconds).
 * @prop dailyStats         - Today-specific counts: total, completed, remaining, etc.
 * @prop onReview           - Called when the user submits a score for a problem.
 * @prop onUpdateNotes      - Called when the user saves notes without grading.
 * @prop onSkip             - Called when the user skips a problem (pushes to tomorrow).
 * @prop onRetire           - Called when the user retires a problem (archives it).
 * @prop onRemoveFromToday  - Called when the user dismisses a problem from today's queue.
 * @prop canRequestBonusProblem - Whether the "bonus problem" button should be shown.
 * @prop onRequestBonusProblem  - Adds the next available problem to today's queue.
 */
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
  dailyStats: {
    totalCount: number;
    completedCount: number;
    remainingCount: number;
    reviewsCount: number;
    newCount: number;
  };
  onReview: (problemId: number, score: number, timeSpentSeconds: number, notes?: string, timeComplexity?: string, spaceComplexity?: string, codeSolution?: string) => void;
  onUpdateNotes: (problemId: number, notes: string, timeComplexity: string, spaceComplexity: string, codeSolution?: string) => void;
  onSkip: (problemId: number) => void;
  onRetire: (problemId: number) => void;
  onRemoveFromToday: (problemId: number) => void;
  canRequestBonusProblem?: boolean;
  onRequestBonusProblem?: () => void;
}

/**
 * TodayView — the daily dashboard component.
 *
 * All data is passed in as props; this component has no state of its own.
 * It derives a few local counts (dueCount, newCount, byDifficulty) from the
 * `todaysProblems` prop for display in the header sections.
 */
export const TodayView = ({ todaysProblems, allProblems, stats, timeStats, dailyStats, onReview, onUpdateNotes, onSkip, onRetire, onRemoveFromToday, canRequestBonusProblem, onRequestBonusProblem }: TodayViewProps) => {
  // Count how many of today's remaining problems are reviews vs. new
  const dueCount = todaysProblems.filter(p => p.status === 'due').length;
  const newCount = todaysProblems.filter(p => p.status === 'new').length;

  // Break down today's problems by difficulty to show Easy/Med/Hard badges in the header.
  // Uses reduce so a single pass covers all three difficulty tiers.
  const byDifficulty = todaysProblems.reduce((acc, p) => {
    acc[p.difficulty] = (acc[p.difficulty] || 0) + 1;
    return acc;
  }, {} as Record<Difficulty, number>);

  // Find the topic of the first new problem in today's queue — shown as a "next up" hint.
  // Uses .find() so it short-circuits on the first match rather than scanning all problems.
  const currentTopic = todaysProblems.find(p => p.status === 'new')?.topic;

  return (
    <div className="space-y-8">
      {/* ── Hero Stats ──────────────────────────────────────────────────────
          Four quick-glance metric cards at the top of the page.
          - "Problems Left"  uses dailyStats (today-scoped)
          - "Unseen Problems" uses global stats.new (how many problems never attempted)
          - "Due for Review"  uses global stats.due (across all days, not just today)
          - "Mastered"        uses global stats.mastered
       */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard
          label="Problems Left"
          value={dailyStats.remainingCount}
          subtitle={dailyStats.completedCount > 0 ? `${dailyStats.completedCount} done today` : undefined}
          icon={<Target className="w-5 h-5" />}
          color="primary"
        />
        <StatsCard
          label="Unseen Problems"
          value={stats.new}
          subtitle={stats.upcoming > 0 ? `${stats.upcoming} in progress` : undefined}
          icon={<Flame className="w-5 h-5" />}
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

      {/* ── Today's Balance Panel ────────────────────────────────────────────
          Shows the user what type of work they have today (reviews vs new problems).
          Also surfaces which topic is coming up next if there are new problems,
          which helps the user mentally prepare.

          The nudge message at the bottom is shown only when there are no new problems
          today — it guides the user to Settings if they want to learn new topics.
       */}
      <div className="bg-primary/10 border border-primary/20 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium text-primary">Today's Balance</span>
          </div>
          {/* Only shown when there are new problems — helps users know what topic comes up */}
          {currentTopic && (
            <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded-full font-mono">
              Next: {currentTopic}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-background/50 rounded-lg p-3 text-center">
            {/* `text-medium` is a custom Tailwind color mapped to the "medium" difficulty color */}
            <p className="text-2xl font-mono font-bold text-medium">{dueCount}</p>
            <p className="text-xs text-muted-foreground">Reviews Due</p>
          </div>
          <div className="bg-background/50 rounded-lg p-3 text-center">
            <p className="text-2xl font-mono font-bold text-easy">{newCount}</p>
            <p className="text-xs text-muted-foreground">New Problems</p>
          </div>
        </div>
        {/* Nudge only shown when all today's items are reviews with no new problems */}
        {newCount === 0 && dueCount > 0 && (
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Increase "New Problems Per Day" in Settings to guarantee new problems.
          </p>
        )}
      </div>

      {/* ── Average Solve Time ───────────────────────────────────────────────
          Only rendered if the user has at least one timing data point.
          Shows per-difficulty averages using `totalTimeSpent / count` across all
          reviews for each difficulty tier.
          `formatTime` converts raw seconds to a "MM:SS" string.
       */}
      {(timeStats.Easy > 0 || timeStats.Medium > 0 || timeStats.Hard > 0) && (
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 mb-3">
            <Timer className="w-4 h-4 text-muted-foreground" />
            <h3 className="text-sm font-medium text-muted-foreground">Average Solve Time</h3>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-xl font-mono font-bold text-easy">
                {/* '--:--' shown when there's no data for a given difficulty */}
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

      {/* ── Today's Problem List ─────────────────────────────────────────────
          The core interactive section. Each problem renders as a ProblemCard.

          Header row shows:
            - A dynamic title ("All Done!" vs "Problems Left")
            - Review/new count breakdown
            - Easy/Medium/Hard difficulty badge counts

          When the queue is empty:
            - Shows a congratulations message
            - If eligible, shows a "Get a bonus problem" button

          Each card:
            - Gets a staggered animation delay (index * 50ms) for visual polish
            - The first card (index === 0) is auto-expanded so the user can
              start working immediately without an extra click
            - `showWeek` prop tells ProblemCard to display the scheduled week
       */}
      <div>
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <h2 className="text-xl font-mono font-semibold">
            {dailyStats.remainingCount === 0 ? "All Done!" : "Problems Left"}
          </h2>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {dueCount > 0 && <span>{dueCount} review{dueCount > 1 ? 's' : ''}</span>}
            {dueCount > 0 && newCount > 0 && <span>·</span>}
            {newCount > 0 && <span>{newCount} new</span>}
          </div>
          {/* Difficulty badges are only rendered if that difficulty is represented today */}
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
          // Empty state — all problems completed for today
          <div className="text-center py-12 bg-card rounded-xl border border-border">
            <CheckCircle className="w-12 h-12 mx-auto text-easy mb-4" />
            <h3 className="text-lg font-medium mb-2">All done for today!</h3>
            <p className="text-muted-foreground mb-4">
              Great job! Come back tomorrow or explore all problems.
            </p>
            {/* Bonus problem button — only shown when canRequestBonusProblem is true,
                which requires all planned problems to be done AND more problems exist */}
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
          </div>
        ) : (
          // Problem card list with staggered fade-in animation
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
                  onRemoveFromToday={() => onRemoveFromToday(problem.id)}
                  showWeek
                  // Only the first card starts expanded — avoids overwhelming the user
                  isExpanded={index === 0}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Topic Progress Strip ─────────────────────────────────────────────
          Renders a progress bar per topic (e.g., "Arrays & Hashing", "Trees", etc.)
          showing what percentage of problems in that topic have been attempted.
          Uses `allProblems` (not `todaysProblems`) to show the full picture.
       */}
      <TopicProgressStats problems={allProblems} />

      {/* ── Overall Progress Panel ───────────────────────────────────────────
          A wide gradient progress bar showing overall completion, plus a 4-up
          grid breaking down counts by status: Not Started / In Progress / Mastered / Retired.
          Uses `stats` (global) rather than `dailyStats` (today-only).
       */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-lg font-mono font-semibold mb-4">Overall Progress</h3>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground">Problems Attempted</span>
              <span className="font-mono">{stats.completed} / {stats.total}</span>
            </div>
            {/* Gradient bar: width is % of total problems attempted */}
            <div className="h-3 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-easy transition-all duration-500"
                style={{ width: `${(stats.completed / stats.total) * 100}%` }}
              />
            </div>
          </div>
          {/* Status breakdown grid */}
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
