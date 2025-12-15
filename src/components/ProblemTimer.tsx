import { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { formatTime } from '@/lib/spacedRepetition';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface ProblemTimerProps {
  onTimeUpdate: (seconds: number) => void;
  initialTime?: number;
}

export const ProblemTimer = ({ onTimeUpdate, initialTime = 0 }: ProblemTimerProps) => {
  const [seconds, setSeconds] = useState(initialTime);
  const [isRunning, setIsRunning] = useState(false);
  const onTimeUpdateRef = useRef(onTimeUpdate);

  // Keep the ref updated
  useEffect(() => {
    onTimeUpdateRef.current = onTimeUpdate;
  }, [onTimeUpdate]);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (isRunning) {
      interval = setInterval(() => {
        setSeconds(prev => {
          const newTime = prev + 1;
          onTimeUpdateRef.current(newTime);
          return newTime;
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning]);

  const handleToggle = useCallback(() => {
    setIsRunning(prev => !prev);
  }, []);

  const handleReset = useCallback(() => {
    setSeconds(0);
    setIsRunning(false);
    onTimeUpdateRef.current(0);
  }, []);

  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          'font-mono text-2xl font-bold min-w-[80px] text-center px-3 py-1.5 rounded-lg',
          isRunning ? 'bg-primary/20 text-primary' : 'bg-secondary text-foreground'
        )}
      >
        {formatTime(seconds)}
      </div>
      <div className="flex gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleToggle}
          className={cn(
            'h-9 w-9',
            isRunning && 'text-primary hover:text-primary'
          )}
        >
          {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleReset}
          className="h-9 w-9 text-muted-foreground"
        >
          <RotateCcw className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};
