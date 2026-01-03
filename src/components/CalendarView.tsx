import { useMemo } from 'react';
import { ReviewData } from '@/lib/spacedRepetition';
import { cn } from '@/lib/utils';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, subMonths, addMonths, getDay } from 'date-fns';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';

interface CalendarViewProps {
  reviewDataMap: Record<number, ReviewData>;
}

export const CalendarView = ({ reviewDataMap }: CalendarViewProps) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const reviewsByDate = useMemo(() => {
    const byDate: Record<string, { count: number; problems: number[] }> = {};
    
    Object.values(reviewDataMap).forEach(review => {
      // Validate lastReviewed exists and is a valid date
      if (!review.lastReviewed || typeof review.lastReviewed !== 'string') return;
      
      try {
        const date = new Date(review.lastReviewed);
        // Check if date is valid
        if (isNaN(date.getTime())) return;
        
        const dateKey = format(date, 'yyyy-MM-dd');
        if (!byDate[dateKey]) {
          byDate[dateKey] = { count: 0, problems: [] };
        }
        byDate[dateKey].count++;
        byDate[dateKey].problems.push(review.problemId);
      } catch (e) {
        // Skip invalid dates
        console.warn('Invalid date in review:', review.lastReviewed);
      }
    });
    
    return byDate;
  }, [reviewDataMap]);

  const streak = useMemo(() => {
    let currentStreak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let checkDate = new Date(today);
    
    // Check if practiced today
    const todayKey = format(today, 'yyyy-MM-dd');
    if (!reviewsByDate[todayKey]) {
      // Check yesterday
      checkDate.setDate(checkDate.getDate() - 1);
    }
    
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

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDayOfWeek = getDay(monthStart);

  const getIntensity = (count: number): string => {
    if (count === 0) return 'bg-secondary';
    if (count <= 2) return 'bg-easy/30';
    if (count <= 4) return 'bg-easy/50';
    if (count <= 6) return 'bg-easy/70';
    return 'bg-easy';
  };

  return (
    <div className="space-y-6">
      {/* Streak */}
      <div className="flex items-center justify-center gap-3 p-4 bg-card rounded-xl border border-border">
        <Flame className={cn("w-8 h-8", streak > 0 ? "text-medium" : "text-muted-foreground")} />
        <div className="text-center">
          <p className="text-3xl font-mono font-bold">{streak}</p>
          <p className="text-sm text-muted-foreground">Day Streak</p>
        </div>
      </div>

      {/* Calendar */}
      <div className="bg-card rounded-xl border border-border p-4">
        {/* Header */}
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

        {/* Day labels */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-xs text-muted-foreground py-1">
              {day}
            </div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 gap-1">
          {/* Empty cells for days before month starts */}
          {Array.from({ length: startDayOfWeek }).map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square" />
          ))}
          
          {days.map(day => {
            const dateKey = format(day, 'yyyy-MM-dd');
            const dayData = reviewsByDate[dateKey];
            const count = dayData?.count || 0;
            const isToday = isSameDay(day, new Date());
            
            return (
              <div
                key={dateKey}
                className={cn(
                  "aspect-square rounded-md flex items-center justify-center text-xs font-mono relative transition-colors",
                  getIntensity(count),
                  isToday && "ring-2 ring-primary ring-offset-1 ring-offset-background"
                )}
                title={count > 0 ? `${count} problems on ${format(day, 'MMM d')}` : undefined}
              >
                <span className={cn(count > 0 && "text-foreground font-medium")}>
                  {format(day, 'd')}
                </span>
              </div>
            );
          })}
        </div>

        {/* Legend */}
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

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-card rounded-xl border border-border p-4 text-center">
          <p className="text-2xl font-mono font-bold text-foreground">
            {Object.keys(reviewsByDate).length}
          </p>
          <p className="text-xs text-muted-foreground">Active Days</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4 text-center">
          <p className="text-2xl font-mono font-bold text-foreground">
            {Object.values(reviewsByDate).reduce((sum, d) => sum + d.count, 0)}
          </p>
          <p className="text-xs text-muted-foreground">Total Reviews</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4 text-center">
          <p className="text-2xl font-mono font-bold text-foreground">
            {Object.keys(reviewDataMap).length}
          </p>
          <p className="text-xs text-muted-foreground">Problems Tried</p>
        </div>
      </div>
    </div>
  );
};
