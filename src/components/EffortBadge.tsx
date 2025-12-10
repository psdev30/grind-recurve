import { Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface EffortBadgeProps {
  baseEffort: number;
  actualEffort: number;
  isNew: boolean;
  isLowScore: boolean;
  className?: string;
}

export const EffortBadge = ({ baseEffort, actualEffort, isNew, isLowScore, className }: EffortBadgeProps) => {
  const hasMultiplier = actualEffort > baseEffort;
  
  const getBreakdown = () => {
    const parts = [`Base: ${baseEffort} pts`];
    if (isNew) parts.push('× 1.5 (new problem)');
    if (isLowScore) parts.push('× 1.3 (needs practice)');
    parts.push(`= ${actualEffort.toFixed(1)} pts`);
    return parts;
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span 
          className={cn(
            'inline-flex items-center gap-1 text-xs font-mono cursor-help',
            hasMultiplier ? 'text-warning' : 'text-muted-foreground',
            className
          )}
        >
          <Zap className="w-3 h-3" />
          {actualEffort.toFixed(1)}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" className="font-mono text-xs">
        <div className="space-y-1">
          {getBreakdown().map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      </TooltipContent>
    </Tooltip>
  );
};
