/**
 * CalendarView.tsx
 *
 * A GitHub-style activity calendar showing the user's review history at a glance.
 * This is the "Calendar" tab in the main navigation.
 *
 * Features:
 *  - Month navigator (previous / next month buttons).
 *  - Each day cell is shaded based on how many problems were reviewed that day
 *    (5 intensity levels from 0 to 6+ problems).
 *  - Today's cell gets a primary-coloured ring to make it easy to locate.
 *  - Streak counter: consecutive calendar days on which at least one problem was reviewed.
 *    If the user hasn't reviewed today yet, the streak starts counting from yesterday
 *    so it doesn't break mid-day before they've opened the app.
 *  - Summary stats at the bottom: active days, total reviews, problems tried.
 *
 * Data:
 *  - Receives the raw `reviewDataMap` (problemId → ReviewData) from Index.tsx.
 *  - Computes `reviewsByDate` from `lastReviewed` timestamps; robust against
 *    invalid/missing date values.
 */

import { useMemo } from 'react';
import { ReviewData } from '@/lib/spacedRepetition';
import { cn } from '@/lib/utils';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, subMonths, addMonths, getDay } from 'date-fns';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

/**
 * Props for CalendarView.
 *
 * @prop reviewDataMap - All problem review data keyed by numeric problem ID.
 *                      CalendarView only reads `lastReviewed` and `problemId`
 *                      from each entry — it doesn't need SM-2 fields.
 */
interface CalendarViewProps {
  reviewDataMap: Record<number, ReviewData>;
}

/**
 * CalendarView — the activity calendar component.
 *
 * Local state:
 *  - `currentMonth` — a Date object representing which month is being displayed.
 *    Only the year and month matter; the day is irrelevant.
 */
export const CalendarView = ({ reviewDataMap }: CalendarViewProps) => {
  // Default to the current month
  const [currentMonth, setCurrentMonth] = useState(new Date());

  /**
   * Aggregates review data by calendar date.
   *
   * Result shape: `{ "2026-03-07": { count: 3, problems: [1, 5, 12] } }`.
   * - `count` is the number of problems reviewed on that date.
   * - `problems` is the array of problem IDs (kept for potential tooltip expansion).
   *
   * Robustness:
   *  - Skips entries with missing or non-string `lastReviewed`.
   *  - Uses try/catch around `new Date(...)` to skip reviews with malformed ISO strings.
   *  - Logs a warning for any skipped invalid dates to aid debugging.
   */
  const reviewsByDate = useMemo(() => {
    const byDate: Record<string, { count: number; problems: number[] }> = {};

    Object.values(reviewDataMap).forEach(review => {
      // Skip rows that have no lastReviewed timestamp (e.g. notes-only saves)
      if (!review.lastReviewed || typeof review.lastReviewed !== 'string') return;

      try {
        const date = new Date(review.lastReviewed);
        // Guard against JS silently parsing garbage strings into NaN dates
        if (isNaN(date.getTime())) return;

        const dateKey = format(date, 'yyyy-MM-dd');
        if (!byDate[dateKey]) {
          byDate[dateKey] = { count: 0, problems: [] };
        }
        byDate[dateKey].count++;
        byDate[dateKey].problems.push(review.problemId);
      } catch (e) {
        // Skip and warn — we don't want one bad row to crash the calendar
        console.warn('Invalid date in review:', review.lastReviewed);
      }
    });

    return byDate;
  }, [reviewDataMap]);

  /**
   * Computes the current review streak in calendar days.
   *
   * Algorithm:
   *  1. Start checking from today.
   *  2. If today has no reviews yet (i.e. the user hasn't opened the app today),
   *     start checking from yesterday instead — this prevents the streak from
   *     resetting before the user gets a chance to review.
   *  3. Walk backwards day by day; increment the streak for each consecutive day
   *     that has at least one review.
   *  4. Stop as soon as a gap day is found.
   */
  const streak = useMemo(() => {
    let currentStreak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let checkDate = new Date(today);

    // If the user hasn't reviewed today yet, start streak count from yesterday
    const todayKey = format(today, 'yyyy-MM-dd');
    if (!reviewsByDate[todayKey]) {
      checkDate.setDate(checkDate.getDate() - 1);
    }

    // Walk back until we find a day with no reviews
    while (true) {
      const dateKey = format(checkDate, 'yyyy-MM-dd');
      if (reviewsByDate[dateKey]) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return currentStreak;
  }, [reviewsByDate]);

  // Compute the calendar grid dimensions for the currently displayed month
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  // Array of every Date in the month, used to render each day cell
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  // 0 = Sunday, 1 = Monday, …, 6 = Saturday — used to add blank leading cells
  const startDayOfWeek = getDay(monthStart);

  /**
   * Maps a review count to a Tailwind background class for GitHub-style heat shading.
   *
   * Levels:
   *  0        → bg-secondary (no activity)
   *  1–2      → bg-easy/30   (light)
   *  3–4      → bg-easy/50   (medium-light)
   *  5–6      → bg-easy/70   (medium-dark)
   *  7+       → bg-easy      (full intensity)
   *
   * `easy` is a custom Tailwind color defined in the theme (green-ish).
   */
  const getIntensity = (count: number): string => {
    if (count === 0) return 'bg-secondary';
    if (count <= 2) return 'bg-easy/30';
    if (count <= 4) return 'bg-easy/50';
    if (count <= 6) return 'bg-easy/70';
    return 'bg-easy';
  };

  return (
    <div className="space-y-6">
      {/* ── Streak Counter ───────────────────────────────────────────────────
          A central flame icon + number. The flame is orange/yellow when the
          streak is active; muted when the streak is 0.
       */}
      <div className="flex items-center justify-center gap-3 p-4 bg-card rounded-xl border border-border">
        {/* `text-medium` = the medium-difficulty color (orange-ish) */}
        <Flame className={cn("w-8 h-8", streak > 0 ? "text-medium" : "text-muted-foreground")} />
        <div className="text-center">
          <p className="text-3xl font-mono font-bold">{streak}</p>
          <p className="text-sm text-muted-foreground">Day Streak</p>
        </div>
      </div>

      {/* ── Calendar Grid ────────────────────────────────────────────────────*/}
      <div className="bg-card rounded-xl border border-border p-4">
        {/* Month navigation header */}
        <div className="flex items-center justify-between mb-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCurrentMonth(prev => subMonths(prev, 1))}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <h3 className="font-mono font-semibold">
            {format(currentMonth, 'MMMM yyyy')}
          </h3>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCurrentMonth(prev => addMonths(prev, 1))}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {/* Day-of-week header row */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-xs text-muted-foreground py-1">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar day cells */}
        <div className="grid grid-cols-7 gap-1">
          {/* Leading blank cells to align day 1 with its correct day-of-week column.
              e.g. if March 1 is a Saturday (index 6), we render 6 empty cells first. */}
          {Array.from({ length: startDayOfWeek }).map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square" />
          ))}

          {/* One cell per day in the month */}
          {days.map(day => {
            const dateKey = format(day, 'yyyy-MM-dd');
            const dayData = reviewsByDate[dateKey];
            const count = dayData?.count || 0;
            // Highlight today's date with a ring
            const isToday = isSameDay(day, new Date());

            return (
              <div
                key={dateKey}
                className={cn(
                  "aspect-square rounded-md flex items-center justify-center text-xs font-mono relative transition-colors",
                  getIntensity(count),
                  // Ring around today's date (regardless of review count)
                  isToday && "ring-2 ring-primary ring-offset-1 ring-offset-background"
                )}
                // Native tooltip: "N problems on Month D" — shown on hover
                title={count > 0 ? `${count} problems on ${format(day, 'MMM d')}` : undefined}
              >
                {/* Day number; bold when there's activity on that day */}
                <span className={cn(count > 0 && "text-foreground font-medium")}>
                  {format(day, 'd')}
                </span>
              </div>
            );
          })}
        </div>

        {/* Legend — matches the 5 intensity levels defined in getIntensity() */}
        <div className="flex items-center justify-center gap-2 mt-4 text-xs text-muted-foreground">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="w-3 h-3 rounded bg-secondary" />
            <div className="w-3 h-3 rounded bg-easy/30" />
            <div className="w-3 h-3 rounded bg-easy/50" />
            <div className="w-3 h-3 rounded bg-easy/70" />
            <div className="w-3 h-3 rounded bg-easy" />
          </div>
          <span>More</span>
        </div>
      </div>

      {/* ── Summary Stats ────────────────────────────────────────────────────
          Three aggregate numbers across all time (not scoped to the displayed month):
          - Active Days: number of distinct dates with at least one review.
          - Total Reviews: sum of review counts across all dates.
          - Problems Tried: number of distinct problem IDs with review data.
       */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-card rounded-xl border border-border p-4 text-center">
          <p className="text-2xl font-mono font-bold text-foreground">
            {Object.keys(reviewsByDate).length}
          </p>
          <p className="text-xs text-muted-foreground">Active Days</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4 text-center">
          <p className="text-2xl font-mono font-bold text-foreground">
            {/* Sum up the count across every day in the history */}
            {Object.values(reviewsByDate).reduce((sum, d) => sum + d.count, 0)}
          </p>
          <p className="text-xs text-muted-foreground">Total Reviews</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4 text-center">
          <p className="text-2xl font-mono font-bold text-foreground">
            {/* Number of unique problem IDs with any review data */}
            {Object.keys(reviewDataMap).length}
          </p>
          <p className="text-xs text-muted-foreground">Problems Tried</p>
        </div>
      </div>
    </div>
  );
};
