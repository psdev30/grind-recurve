/**
 * WeeklySummaryView.tsx
 *
 * A week-over-week analytics panel showing review activity for the past 8 weeks.
 * This is the "Weekly" tab in the main navigation.
 *
 * Sections:
 *  1. Summary cards — this week's problem count, total time spent, and average score,
 *     each with a trend indicator vs. last week.
 *  2. Bar chart — horizontal progress bars for all 8 weeks, oldest at top, newest at bottom.
 *  3. Insights — conditional text snippets that call out notable trends
 *     (improvement, decline, or a practice gap).
 *
 * Week boundaries use Monday as the start of the week (`weekStartsOn: 1`).
 *
 * Limitation: ReviewData doesn't carry difficulty information, so the `byDifficulty`
 * breakdown inside WeekData is computed but never rendered in this version.
 */

import { useMemo } from 'react';
import { TrendingUp, TrendingDown, Minus, Calendar, Target, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ReviewData } from '@/hooks/useProblemsStore';
import { formatTime } from '@/lib/spacedRepetition';
import { startOfWeek, endOfWeek, subWeeks, isWithinInterval, format, parseISO } from 'date-fns';

/**
 * Props for WeeklySummaryView.
 *
 * @prop reviewDataMap - All problem review data keyed by numeric problem ID.
 *                      The view reads `lastReviewed`, `reviewCount`, `score`,
 *                      and `timeSpentSeconds` from each entry.
 */
interface WeeklySummaryViewProps {
  reviewDataMap: Record<number, ReviewData>;
}

/**
 * Aggregated statistics for a single ISO week (Monday–Sunday).
 *
 * @prop weekStart       - Monday of this week (Date object)
 * @prop weekEnd         - Sunday of this week (Date object)
 * @prop label           - Human-readable label: "This Week", "Last Week", or "MMM d"
 * @prop problemsSolved  - Number of distinct problems whose `lastReviewed` falls in this week
 * @prop totalReviews    - Sum of `reviewCount` across those problems (total attempts, not unique)
 * @prop avgScore        - Average review score (1–5) for problems reviewed this week; 0 if none
 * @prop totalTime       - Sum of `timeSpentSeconds` for this week's reviews
 * @prop byDifficulty    - Breakdown by difficulty (populated but not yet rendered)
 */
interface WeekData {
  weekStart: Date;
  weekEnd: Date;
  label: string;
  problemsSolved: number;
  totalReviews: number;
  avgScore: number;
  totalTime: number;
  byDifficulty: { easy: number; medium: number; hard: number };
}

/**
 * WeeklySummaryView — week-over-week analytics.
 *
 * No local state — the view is purely computed from `reviewDataMap` via useMemo.
 */
export const WeeklySummaryView = ({ reviewDataMap }: WeeklySummaryViewProps) => {
  /**
   * Computes aggregated stats for the past 8 calendar weeks (i=0 = current week).
   *
   * For each week:
   *  - Determines the Monday–Sunday interval using date-fns.
   *  - Scans all review entries and checks if `lastReviewed` falls within that interval.
   *  - Accumulates problem count, review counts, scores, and time.
   *
   * Note: `problemsSolved` is the count of problems reviewed (not unique lifetime problems),
   * because a single problem can be reviewed multiple times across weeks and we want to
   * count the activity in the current week, not unique IDs.
   */
  const weeksData = useMemo(() => {
    const now = new Date();
    const weeks: WeekData[] = [];

    // Build data for the last 8 weeks, most recent first (i=0 = current week)
    for (let i = 0; i < 8; i++) {
      // weekStartsOn: 1 means Monday (0 = Sunday in date-fns convention)
      const weekStart = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
      const weekEnd = endOfWeek(subWeeks(now, i), { weekStartsOn: 1 });

      let problemsSolved = 0;
      let totalReviews = 0;
      let scoreSum = 0;
      let scoreCount = 0;
      let totalTime = 0;
      const byDifficulty = { easy: 0, medium: 0, hard: 0 };

      Object.values(reviewDataMap).forEach((review) => {
        // parseISO is safe for ISO 8601 strings; avoids timezone ambiguity from `new Date(str)`
        const reviewDate = parseISO(review.lastReviewed);
        if (isWithinInterval(reviewDate, { start: weekStart, end: weekEnd })) {
          problemsSolved++;
          totalReviews += review.reviewCount;
          scoreSum += review.score;
          scoreCount++;
          totalTime += review.timeSpentSeconds || 0;

          // byDifficulty is populated but ReviewData has no difficulty field —
          // the difficulty lives on the Problem object, not the review row.
          // This would need a join to populate. Left as-is for future use.
        }
      });

      weeks.push({
        weekStart,
        weekEnd,
        // Label the two most recent weeks specially; older weeks show "MMM d" (e.g. "Feb 24")
        label: i === 0 ? 'This Week' : i === 1 ? 'Last Week' : format(weekStart, 'MMM d'),
        problemsSolved,
        totalReviews,
        avgScore: scoreCount > 0 ? scoreSum / scoreCount : 0,
        totalTime,
        byDifficulty,
      });
    }

    return weeks;
  }, [reviewDataMap]);

  // Index 0 = current week, index 1 = last week
  const currentWeek = weeksData[0];
  const lastWeek = weeksData[1];

  // Trend deltas: positive = improvement, negative = decline, zero = flat
  const problemsTrend = currentWeek.problemsSolved - lastWeek.problemsSolved;
  const scoreTrend = currentWeek.avgScore - lastWeek.avgScore;

  // Normalize bar widths: the week with the most problems gets a 100% bar
  const maxProblems = Math.max(...weeksData.map(w => w.problemsSolved), 1);

  /**
   * Returns the appropriate trend icon for a numeric delta.
   * Positive → green TrendingUp, Negative → red TrendingDown, Zero → Minus.
   */
  const getTrendIcon = (value: number) => {
    if (value > 0) return <TrendingUp className="w-4 h-4 text-green-500" />;
    if (value < 0) return <TrendingDown className="w-4 h-4 text-red-500" />;
    return <Minus className="w-4 h-4 text-muted-foreground" />;
  };

  return (
    <div className="space-y-6">
      {/* ── Summary Cards ────────────────────────────────────────────────────
          Three cards side by side (stacks to 1 column on mobile).
          Each shows the current week's value plus a trend arrow vs. last week.
       */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Problems solved this week with trend vs. last week */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Target className="w-4 h-4" />
              This Week
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-foreground">
                {currentWeek.problemsSolved}
              </span>
              <span className="text-muted-foreground mb-1">problems</span>
              <div className="ml-auto flex items-center gap-1">
                {getTrendIcon(problemsTrend)}
                {/* Show "+" prefix for positive trends, no prefix for negative (already has "-") */}
                <span className={`text-sm ${problemsTrend >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {problemsTrend >= 0 ? '+' : ''}{problemsTrend}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Total time spent this week — no trend shown (could be added) */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Time Spent
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2">
              {/* formatTime converts raw seconds to "MM:SS" or "H:MM:SS" */}
              <span className="text-3xl font-bold text-foreground">
                {formatTime(currentWeek.totalTime)}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Average score this week out of 5, with trend vs. last week */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Avg Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-foreground">
                {currentWeek.avgScore.toFixed(1)}
              </span>
              <span className="text-muted-foreground mb-1">/5</span>
              <div className="ml-auto flex items-center gap-1">
                {getTrendIcon(scoreTrend)}
                <span className={`text-sm ${scoreTrend >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {scoreTrend >= 0 ? '+' : ''}{scoreTrend.toFixed(1)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Weekly Bar Chart ─────────────────────────────────────────────────
          Horizontal bar chart showing the last 8 weeks oldest-first (we reverse
          the array so "This Week" appears at the bottom — most recent = most prominent).
          Each bar's width is proportional to that week's problem count relative
          to the most productive week (maxProblems = 100%).
       */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-foreground">
            Weekly Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {/* Reverse so oldest week is at top, current week at bottom */}
            {weeksData.slice().reverse().map((week, index) => (
              <div key={index} className="flex items-center gap-4">
                {/* Week label: "This Week", "Last Week", or "MMM d" */}
                <span className="text-sm text-muted-foreground w-24 shrink-0">
                  {week.label}
                </span>
                <div className="flex-1">
                  {/* Progress bar width = (this week's count / max count) * 100% */}
                  <Progress
                    value={(week.problemsSolved / maxProblems) * 100}
                    className="h-6"
                  />
                </div>
                {/* Raw count label on the right, monospace for alignment */}
                <span className="text-sm font-mono text-foreground w-8 text-right">
                  {week.problemsSolved}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ── Insights Panel ───────────────────────────────────────────────────
          Conditional text snippets that call out notable week-over-week changes.
          Each insight is only rendered if the relevant condition is true, so
          inactive states produce no output (no "nothing to report" clutter).

          Conditions checked:
           - More problems than last week → positive reinforcement
           - Fewer problems → gentle nudge
           - Score improved by > 0.5 points → highlight the improvement
           - More time spent → note the extra practice
           - Zero problems this week → motivational fallback message
       */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-foreground">
            Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            {/* Solved more problems this week */}
            {problemsTrend > 0 && (
              <div className="flex items-center gap-2 text-green-500">
                <TrendingUp className="w-4 h-4" />
                <span>You solved {problemsTrend} more problems than last week!</span>
              </div>
            )}
            {/* Solved fewer problems this week — amber (warning) instead of red to stay encouraging */}
            {problemsTrend < 0 && (
              <div className="flex items-center gap-2 text-amber-500">
                <TrendingDown className="w-4 h-4" />
                <span>You solved {Math.abs(problemsTrend)} fewer problems than last week</span>
              </div>
            )}
            {/* Score meaningfully improved (> 0.5 to avoid noise from tiny fluctuations) */}
            {scoreTrend > 0.5 && (
              <div className="flex items-center gap-2 text-green-500">
                <TrendingUp className="w-4 h-4" />
                <span>Your average score improved by {scoreTrend.toFixed(1)} points!</span>
              </div>
            )}
            {/* Spent more time practising — neutral colour; it's an observation, not praise/critique */}
            {currentWeek.totalTime > lastWeek.totalTime && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>You practiced {formatTime(currentWeek.totalTime - lastWeek.totalTime)} more this week</span>
              </div>
            )}
            {/* Fallback: no problems solved this week at all */}
            {currentWeek.problemsSolved === 0 && (
              <div className="text-muted-foreground">
                No problems solved this week yet. Keep practicing!
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
