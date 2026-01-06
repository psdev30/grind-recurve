import { useState } from 'react';
import { Topic, getTopicOrder } from '@/data/neetcode150';
import { ProblemWithReview } from '@/hooks/useProblemsStore';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';

interface TopicProgressStatsProps {
  problems: ProblemWithReview[];
}

interface TopicStats {
  topic: Topic;
  total: number;
  completed: number;
  mastered: number;
  inProgress: number;
}

export const TopicProgressStats = ({ problems }: TopicProgressStatsProps) => {
  const [isOpen, setIsOpen] = useState(false);
  
  // Calculate stats per topic
  const topicStatsMap = new Map<Topic, TopicStats>();
  
  problems.forEach(problem => {
    const existing = topicStatsMap.get(problem.topic) || {
      topic: problem.topic,
      total: 0,
      completed: 0,
      mastered: 0,
      inProgress: 0,
    };
    
    existing.total++;
    
    if (problem.status === 'mastered') {
      existing.mastered++;
      existing.completed++;
    } else if (problem.status === 'upcoming' || problem.status === 'due') {
      existing.inProgress++;
      existing.completed++;
    } else if (problem.status === 'retired') {
      existing.completed++;
    }
    
    topicStatsMap.set(problem.topic, existing);
  });
  
  // Sort by curriculum order
  const sortedStats = Array.from(topicStatsMap.values())
    .sort((a, b) => getTopicOrder(a.topic) - getTopicOrder(b.topic));

  const overallCompleted = sortedStats.reduce((sum, s) => sum + s.completed, 0);
  const overallTotal = sortedStats.reduce((sum, s) => sum + s.total, 0);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <div className="bg-card rounded-xl border border-border p-4">
        <CollapsibleTrigger className="w-full">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-primary" />
              <h3 className="font-mono font-semibold">Topic Progress</h3>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm text-muted-foreground">
                {overallCompleted}/{overallTotal}
              </span>
              <ChevronDown className={cn(
                "w-4 h-4 text-muted-foreground transition-transform duration-200",
                isOpen && "rotate-180"
              )} />
            </div>
          </div>
          
          {/* Summary progress bar always visible */}
          <Progress 
            value={overallTotal > 0 ? (overallCompleted / overallTotal) * 100 : 0} 
            className="h-2 mt-3"
          />
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <div className="space-y-3 mt-4 pt-4 border-t border-border">
            {sortedStats.map(stat => {
              const percentage = Math.round((stat.completed / stat.total) * 100);
              const isComplete = stat.completed === stat.total;
              
              return (
                <div key={stat.topic} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className={`font-medium truncate mr-2 ${isComplete ? 'text-easy' : 'text-foreground'}`}>
                      {stat.topic}
                    </span>
                    <span className="text-muted-foreground font-mono text-xs whitespace-nowrap">
                      {stat.completed}/{stat.total}
                    </span>
                  </div>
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