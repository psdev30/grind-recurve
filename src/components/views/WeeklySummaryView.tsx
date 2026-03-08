import { useMemo } from 'react';
import { TrendingUp, TrendingDown, Minus, Calendar, Target, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ReviewData } from '@/hooks/useProblemsStore';
import { formatTime } from '@/lib/spacedRepetition';
import { startOfWeek, endOfWeek, subWeeks, isWithinInterval, format, parseISO } from 'date-fns';

interface WeeklySummaryViewProps {
  reviewDataMap: Record<number, ReviewData>;
}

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

export const WeeklySummaryView = ({ reviewDataMap }: WeeklySummaryViewProps) => {
  const weeksData = useMemo(() => {
    const now = new Date();
    const weeks: WeekData[] = [];

    // Get last 8 weeks
    for (let i = 0; i < 8; i++) {
      const weekStart = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
      const weekEnd = endOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
      
      let problemsSolved = 0;
      let totalReviews = 0;
      let scoreSum = 0;
      let scoreCount = 0;
      let totalTime = 0;
      const byDifficulty = { easy: 0, medium: 0, hard: 0 };

      Object.values(reviewDataMap).forEach((review) => {
        const reviewDate = parseISO(review.lastReviewed);
        if (isWithinInterval(reviewDate, { start: weekStart, end: weekEnd })) {
          problemsSolved++;
          totalReviews += review.reviewCount;
          scoreSum += review.score;
          scoreCount++;
          totalTime += review.timeSpentSeconds || 0;
          
          // We don't have difficulty in ReviewData, but we can track raw counts
        }
      });

      weeks.push({
        weekStart,
        weekEnd,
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

  const currentWeek = weeksData[0];
  const lastWeek = weeksData[1];
  
  const problemsTrend = currentWeek.problemsSolved - lastWeek.problemsSolved;
  const scoreTrend = currentWeek.avgScore - lastWeek.avgScore;

  const maxProblems = Math.max(...weeksData.map(w => w.problemsSolved), 1);

  const getTrendIcon = (value: number) => {
    if (value > 0) return <TrendingUp className="w-4 h-4 text-green-500" />;
    if (value < 0) return <TrendingDown className="w-4 h-4 text-red-500" />;
    return <Minus className="w-4 h-4 text-muted-foreground" />;
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                <span className={`text-sm ${problemsTrend >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {problemsTrend >= 0 ? '+' : ''}{problemsTrend}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Time Spent
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-foreground">
                {formatTime(currentWeek.totalTime)}
              </span>
            </div>
          </CardContent>
        </Card>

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

      {/* Weekly Chart */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-foreground">
            Weekly Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {weeksData.slice().reverse().map((week, index) => (
              <div key={index} className="flex items-center gap-4">
                <span className="text-sm text-muted-foreground w-24 shrink-0">
                  {week.label}
                </span>
                <div className="flex-1">
                  <Progress 
                    value={(week.problemsSolved / maxProblems) * 100} 
                    className="h-6"
                  />
                </div>
                <span className="text-sm font-mono text-foreground w-8 text-right">
                  {week.problemsSolved}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Improvement Insights */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-foreground">
            Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            {problemsTrend > 0 && (
              <div className="flex items-center gap-2 text-green-500">
                <TrendingUp className="w-4 h-4" />
                <span>You solved {problemsTrend} more problems than last week!</span>
              </div>
            )}
            {problemsTrend < 0 && (
              <div className="flex items-center gap-2 text-amber-500">
                <TrendingDown className="w-4 h-4" />
                <span>You solved {Math.abs(problemsTrend)} fewer problems than last week</span>
              </div>
            )}
            {scoreTrend > 0.5 && (
              <div className="flex items-center gap-2 text-green-500">
                <TrendingUp className="w-4 h-4" />
                <span>Your average score improved by {scoreTrend.toFixed(1)} points!</span>
              </div>
            )}
            {currentWeek.totalTime > lastWeek.totalTime && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>You practiced {formatTime(currentWeek.totalTime - lastWeek.totalTime)} more this week</span>
              </div>
            )}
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
