/**
 * TopicProgressStats.tsx
 *
 * A collapsible panel that summarises the user's completion progress broken down
 * by NeetCode curriculum topic (e.g. "Arrays & Hashing", "Two Pointers", "Graphs").
 *
 * Layout:
 *   - Always-visible header row: a CheckCircle icon, "Topic Progress" label,
 *     overall completed/total count, and a summary progress bar.
 *   - Collapsible body: one progress row per topic, sorted in curriculum order
 *     (matching NeetCode's recommended learning sequence via getTopicOrder).
 *
 * "Completed" definition:
 *   A problem counts as completed (and contributes to the progress bar) when its
 *   status is anything other than "new". Specifically:
 *     - mastered  → completed + mastered
 *     - upcoming  → completed + inProgress (reviewed but not yet mastered)
 *     - due       → completed + inProgress (overdue, but has been attempted)
 *     - retired   → completed (archived by the user)
 *     - new       → not completed (never attempted)
 *
 * This means the progress bar reflects "touched" problems rather than only
 * fully mastered ones, giving a more motivating progress signal during early stages.
 *
 * Topics whose label turns green (text-easy) when stat.completed === stat.total
 * visually call out fully-finished topic groups.
 */

import { useState } from 'react';
import { Topic, getTopicOrder } from '@/data/neetcode150';
import { ProblemWithReview } from '@/hooks/useProblemsStore';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';

/**
 * Props for TopicProgressStats.
 *
 * @prop problems - The full list of problems with their computed review state.
 *                  The component derives all statistics from this array — no
 *                  pre-computed data is needed from the parent.
 */
interface TopicProgressStatsProps {
  problems: ProblemWithReview[];
}

/**
 * Aggregated statistics for a single topic group.
 *
 * @prop topic      - The topic name (e.g. "Sliding Window").
 * @prop total      - Total number of problems in this topic.
 * @prop completed  - Problems that have been attempted at least once (see module docstring).
 * @prop mastered   - Problems with status === 'mastered'.
 * @prop inProgress - Problems that are in the active review cycle (upcoming or due).
 */
interface TopicStats {
  topic: Topic;
  total: number;
  completed: number;
  mastered: number;
  inProgress: number;
}

/**
 * TopicProgressStats
 *
 * Aggregates per-topic progress from the full problem list, sorts by curriculum
 * order, and renders an expandable progress breakdown.
 */
export const TopicProgressStats = ({ problems }: TopicProgressStatsProps) => {
  /** Controls whether the per-topic breakdown is visible */
  const [isOpen, setIsOpen] = useState(false);

  // ---------------------------------------------------------------------------
  // Aggregate stats per topic
  //
  // We use a Map (keyed by topic string) to accumulate counts as we iterate
  // through all problems. This is O(n) in the number of problems and produces
  // one TopicStats object per unique topic.
  // ---------------------------------------------------------------------------
  const topicStatsMap = new Map<Topic, TopicStats>();

  problems.forEach(problem => {
    // Initialise the entry for this topic if it hasn't been seen yet
    const existing = topicStatsMap.get(problem.topic) || {
      topic: problem.topic,
      total: 0,
      completed: 0,
      mastered: 0,
      inProgress: 0,
    };

    existing.total++;

    if (problem.status === 'mastered') {
      // Mastered: counts as both completed and mastered
      existing.mastered++;
      existing.completed++;
    } else if (problem.status === 'upcoming' || problem.status === 'due') {
      // In the active review cycle (reviewed at least once but not yet mastered)
      existing.inProgress++;
      existing.completed++;
    } else if (problem.status === 'retired') {
      // Retired: the user archived it — counts as completed but not mastered
      existing.completed++;
    }
    // status === 'new': never attempted, contributes only to total

    topicStatsMap.set(problem.topic, existing);
  });

  // Sort topics by the curriculum's recommended learning order.
  // getTopicOrder returns a numeric index that mirrors NeetCode's sequence
  // (Arrays first, then Two Pointers, Sliding Window, ... Graphs last).
  const sortedStats = Array.from(topicStatsMap.values())
    .sort((a, b) => getTopicOrder(a.topic) - getTopicOrder(b.topic));

  // Overall totals for the always-visible summary bar
  const overallCompleted = sortedStats.reduce((sum, s) => sum + s.completed, 0);
  const overallTotal     = sortedStats.reduce((sum, s) => sum + s.total, 0);

  return (
    // Collapsible from shadcn/ui — controlled via isOpen / setIsOpen
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="bg-card rounded-xl border border-border p-4">
        {/* The entire header row is the collapse trigger for a large click target */}
        <CollapsibleTrigger className="w-full">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-primary" />
              <h3 className="font-mono font-semibold">Topic Progress</h3>
            </div>
            <div className="flex items-center gap-3">
              {/* Overall count — always visible at a glance */}
              <span className="font-mono text-sm text-muted-foreground">
                {overallCompleted}/{overallTotal}
              </span>
              {/* Chevron rotates 180° when open to indicate the panel is expanded */}
              <ChevronDown className={cn(
                "w-4 h-4 text-muted-foreground transition-transform duration-200",
                isOpen && "rotate-180"
              )} />
            </div>
          </div>

          {/* Summary progress bar — always visible even when collapsed.
              Shows overall completion at a glance without requiring expansion. */}
          <Progress
            value={overallTotal > 0 ? (overallCompleted / overallTotal) * 100 : 0}
            className="h-2 mt-3"
          />
        </CollapsibleTrigger>

        {/* Per-topic breakdown — only rendered when the panel is open */}
        <CollapsibleContent>
          <div className="space-y-3 mt-4 pt-4 border-t border-border">
            {sortedStats.map(stat => {
              // Percentage for this topic's progress bar (rounded for display)
              const percentage = Math.round((stat.completed / stat.total) * 100);
              // Flag topics where every problem has been completed (attempted at least once)
              const isComplete = stat.completed === stat.total;

              return (
                <div key={stat.topic} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    {/* Topic name turns green when fully complete as a motivational cue */}
                    <span className={`font-medium truncate mr-2 ${isComplete ? 'text-easy' : 'text-foreground'}`}>
                      {stat.topic}
                    </span>
                    {/* Compact count — monospace for alignment across rows */}
                    <span className="text-muted-foreground font-mono text-xs whitespace-nowrap">
                      {stat.completed}/{stat.total}
                    </span>
                  </div>
                  {/* Thin progress bar for this topic */}
                  <Progress
                    value={percentage}
                    className="h-2"
                  />
                </div>
              );
            })}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
};
