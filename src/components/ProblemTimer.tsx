/**
 * ProblemTimer.tsx
 *
 * A simple stopwatch component embedded in the Practice tab of ProblemCard.
 * It tracks elapsed seconds while the user is working on a problem and reports
 * the running total to the parent via the `onTimeUpdate` callback on every tick.
 * The final value reported when the user submits a review becomes the
 * `timeSpentSeconds` field stored in the review history.
 *
 * State machine:
 *   stopped (isRunning = false) → play button → running (isRunning = true)
 *   running → pause button → stopped
 *   any state → reset button → stopped, seconds = 0
 *
 * Implementation notes:
 *   - The interval is set up inside a useEffect that depends only on `isRunning`.
 *     When isRunning flips to false the cleanup function clears the interval,
 *     effectively pausing the clock.
 *   - `onTimeUpdate` is stored in a ref (onTimeUpdateRef) so that the setInterval
 *     callback always calls the latest version of the prop without needing to be
 *     listed in the effect's dependency array. If it were listed, the interval
 *     would be torn down and re-created every time the parent re-renders (once per
 *     second), which would cause the displayed time to occasionally skip a tick.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { formatTime } from '@/lib/spacedRepetition';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

/**
 * Props for ProblemTimer.
 *
 * @prop onTimeUpdate - Called with the updated elapsed seconds on every tick (once
 *                      per second while running) and immediately on reset (with 0).
 *                      The parent uses this to keep its `timeSpent` state in sync.
 * @prop initialTime  - Starting value in seconds (defaults to 0). Useful if the
 *                      parent wants to pre-populate the timer (currently unused).
 */
interface ProblemTimerProps {
  onTimeUpdate: (seconds: number) => void;
  initialTime?: number;
}

/**
 * ProblemTimer
 *
 * A stopwatch with Play/Pause and Reset controls. Visual state changes when
 * running: the display shifts from a neutral secondary background to a
 * translucent primary-coloured pill to make it obvious the clock is ticking.
 */
export const ProblemTimer = ({ onTimeUpdate, initialTime = 0 }: ProblemTimerProps) => {
  /** Current elapsed time in whole seconds */
  const [seconds, setSeconds] = useState(initialTime);

  /** Whether the interval is currently ticking */
  const [isRunning, setIsRunning] = useState(false);

  /**
   * Ref that always holds the latest `onTimeUpdate` callback.
   * Using a ref instead of including `onTimeUpdate` in the effect dependency
   * array prevents the interval from being torn down and re-created whenever
   * the parent re-renders (which happens every second due to the state update).
   * Without this pattern the timer could stutter or drift under rapid re-renders.
   */
  const onTimeUpdateRef = useRef(onTimeUpdate);

  // Keep the ref in sync with the latest prop value on every render
  useEffect(() => {
    onTimeUpdateRef.current = onTimeUpdate;
  }, [onTimeUpdate]);

  /**
   * Core tick effect.
   *
   * When isRunning becomes true, a 1-second interval is registered. On each tick:
   *   1. The seconds counter is incremented by 1.
   *   2. The parent is notified via onTimeUpdateRef.current so it can track
   *      the elapsed time without needing to subscribe to a separate state update.
   *
   * The functional updater form (`prev => prev + 1`) is used so the setter always
   * operates on the latest seconds value, not a stale closure capture.
   *
   * When isRunning becomes false (pause or reset), the cleanup function runs and
   * clears the interval, freezing the display at the current elapsed time.
   */
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isRunning) {
      interval = setInterval(() => {
        setSeconds(prev => {
          const newTime = prev + 1;
          // Notify the parent with the new value inside the updater function
          // so the callback always receives the accurate incremented value
          onTimeUpdateRef.current(newTime);
          return newTime;
        });
      }, 1000);
    }

    // Cleanup: clear the interval when the component unmounts or isRunning changes
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning]); // Only depends on isRunning — not on the callback (handled via ref)

  /**
   * Toggles between running and paused states.
   * Wrapped in useCallback to keep the reference stable across re-renders
   * (no functional benefit here since it isn't in any dependency array, but
   * it's good practice for event handlers passed to child components).
   */
  const handleToggle = useCallback(() => {
    setIsRunning(prev => !prev);
  }, []);

  /**
   * Resets the timer to zero and stops it.
   * Also calls onTimeUpdateRef.current(0) immediately so the parent's `timeSpent`
   * state is reset in sync — without this, submitting a review after a reset
   * would record the pre-reset time.
   */
  const handleReset = useCallback(() => {
    setSeconds(0);
    setIsRunning(false);
    onTimeUpdateRef.current(0);
  }, []);

  return (
    <div className="flex items-center gap-3">
      {/* Time display — switches to a primary-tinted style while running so the
          user has a clear visual cue that the clock is active */}
      <div
        className={cn(
          'font-mono text-2xl font-bold min-w-[80px] text-center px-3 py-1.5 rounded-lg',
          isRunning ? 'bg-primary/20 text-primary' : 'bg-secondary text-foreground'
        )}
      >
        {/* formatTime converts raw seconds to MM:SS format (e.g. 125 → "2:05") */}
        {formatTime(seconds)}
      </div>

      <div className="flex gap-1">
        {/* Play/Pause toggle — icon switches based on isRunning state */}
        <Button
          variant="ghost"
          size="icon"
          onClick={handleToggle}
          className={cn(
            'h-9 w-9',
            // Keep the button coloured while running so the user knows it's active
            isRunning && 'text-primary hover:text-primary'
          )}
        >
          {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </Button>

        {/* Reset — always visible; stops and zeroes the timer */}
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
