import { Settings, useSettings } from '@/hooks/useSettings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { RotateCcw, Zap, Info, Calendar, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface SettingsViewProps {
  settings: Settings;
  onUpdate: (updates: Partial<Settings>) => void;
  onReset: () => void;
  onApplyIntervalMultiplier?: (multiplier: number) => void;
}

export const SettingsView = ({ settings, onUpdate, onReset, onApplyIntervalMultiplier }: SettingsViewProps) => {
  const handleReset = () => {
    onReset();
    toast.success('Settings reset to defaults');
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-xl font-mono font-semibold mb-2">Settings</h2>
        <p className="text-muted-foreground text-sm">
          Customize how the smart problem selection works.
        </p>
      </div>

      {/* Effort System Explanation */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-start gap-3 mb-4">
          <Info className="w-5 h-5 text-primary mt-0.5" />
          <div>
            <h3 className="font-mono font-semibold">How Effort Points Work</h3>
            <p className="text-sm text-muted-foreground mt-1">
              The system uses effort points to balance your daily workload instead of a fixed problem count.
            </p>
          </div>
        </div>
        
        <div className="grid gap-4 text-sm">
          <div className="grid grid-cols-3 gap-4 p-3 bg-secondary/50 rounded-lg">
            <div className="text-center">
              <p className="text-2xl font-mono font-bold text-easy">1</p>
              <p className="text-xs text-muted-foreground">Easy</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-mono font-bold text-medium">2</p>
              <p className="text-xs text-muted-foreground">Medium</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-mono font-bold text-hard">4</p>
              <p className="text-xs text-muted-foreground">Hard</p>
            </div>
          </div>
          
          <div className="space-y-2 text-muted-foreground">
            <p><span className="text-foreground font-medium">New problems:</span> Cost {settings.newProblemMultiplier}x more effort (learning overhead)</p>
            <p><span className="text-foreground font-medium">Low scores (≤2):</span> Cost {settings.lowScoreMultiplier}x more effort (needs more focus)</p>
            <p><span className="text-foreground font-medium">Due reviews:</span> Always included first, regardless of budget</p>
          </div>

          <div className="p-3 bg-primary/10 rounded-lg">
            <p className="text-foreground">
              <span className="font-medium">Example with {settings.dailyEffortBudget} point budget:</span>
            </p>
            <ul className="mt-2 space-y-1 text-muted-foreground">
              <li>• {Math.floor(settings.dailyEffortBudget / 4)} Hard problems, OR</li>
              <li>• {Math.floor(settings.dailyEffortBudget / 2)} Medium problems, OR</li>
              <li>• {settings.dailyEffortBudget} Easy problems, OR</li>
              <li>• A balanced mix (e.g., 1 Hard + 2 Medium = 8 pts)</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Daily Effort Budget */}
      <div className="bg-card rounded-xl border border-border p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-warning" />
          <h3 className="font-mono font-semibold">Daily Effort Budget</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          Maximum effort points to spend on new problems each day. Lower = fewer problems, higher = more problems.
        </p>
        <div className="space-y-3">
          <Slider
            value={[settings.dailyEffortBudget]}
            onValueChange={([value]) => onUpdate({ dailyEffortBudget: value })}
            min={4}
            max={16}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Light (4)</span>
            <span className="font-mono font-bold text-foreground">{settings.dailyEffortBudget} points</span>
            <span className="text-muted-foreground">Heavy (16)</span>
          </div>
        </div>
      </div>

      {/* Minimum New Problems */}
      <div className="bg-card rounded-xl border border-border p-6 space-y-4">
        <h3 className="font-mono font-semibold">Minimum New Problems Per Day</h3>
        <p className="text-sm text-muted-foreground">
          Guarantee at least this many new problems daily, even when you have reviews. This ensures you keep making progress on new patterns/topics.
        </p>
        <div className="space-y-3">
          <Slider
            value={[settings.minNewProblemsPerDay]}
            onValueChange={([value]) => onUpdate({ minNewProblemsPerDay: value })}
            min={0}
            max={5}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">None (0)</span>
            <span className="font-mono font-bold text-foreground">{settings.minNewProblemsPerDay} problem{settings.minNewProblemsPerDay !== 1 ? 's' : ''}</span>
            <span className="text-muted-foreground">Many (5)</span>
          </div>
        </div>
      </div>

      {/* Interval Multiplier */}
      <div className="bg-card rounded-xl border border-border p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          <h3 className="font-mono font-semibold">Review Interval Spacing</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          Multiply all review intervals by this factor. Higher values = longer gaps between reviews, 
          helping prevent memorization and testing true pattern understanding.
        </p>
        <div className="space-y-3">
          <Slider
            value={[settings.intervalMultiplier]}
            onValueChange={([value]) => onUpdate({ intervalMultiplier: value })}
            min={0.5}
            max={3}
            step={0.25}
            className="w-full"
          />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Frequent (0.5x)</span>
            <span className="font-mono font-bold text-foreground">{settings.intervalMultiplier}x</span>
            <span className="text-muted-foreground">Sparse (3x)</span>
          </div>
        </div>
        <div className="p-3 bg-secondary/50 rounded-lg text-sm text-muted-foreground">
          <p className="font-medium text-foreground mb-2">Example intervals at {settings.intervalMultiplier}x:</p>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <p className="text-xs">Score 3 (1st)</p>
              <p className="font-mono text-foreground">{Math.round(7 * settings.intervalMultiplier)} days</p>
            </div>
            <div>
              <p className="text-xs">Score 4 (1st)</p>
              <p className="font-mono text-foreground">{Math.round(14 * settings.intervalMultiplier)} days</p>
            </div>
            <div>
              <p className="text-xs">Score 5 (1st)</p>
              <p className="font-mono text-foreground">{Math.round(28 * settings.intervalMultiplier)} days</p>
            </div>
          </div>
        </div>
        
        {/* Apply to existing problems */}
        {onApplyIntervalMultiplier && settings.intervalMultiplier !== 1.0 && (
          <div className="pt-2 border-t border-border/50">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-primary hover:text-primary hover:border-primary"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Apply {settings.intervalMultiplier}x to Existing Problems
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Apply interval multiplier to existing problems?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will reschedule all your existing problems by multiplying their current intervals by {settings.intervalMultiplier}x. 
                    Your daily plan will be regenerated. This cannot be undone easily.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onApplyIntervalMultiplier(settings.intervalMultiplier)}
                  >
                    Apply {settings.intervalMultiplier}x
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <p className="text-xs text-muted-foreground mt-2">
              Use this to apply your current spacing preference to problems you've already reviewed.
            </p>
          </div>
        )}
      </div>

      {/* Difficulty Limits */}
      <div className="bg-card rounded-xl border border-border p-6 space-y-4">
        <h3 className="font-mono font-semibold">Daily Difficulty Limits</h3>
        <p className="text-sm text-muted-foreground">
          Maximum number of each difficulty per day (prevents burnout from too many hard problems).
        </p>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-muted-foreground mb-2 block">Max Hard per day</label>
            <Input
              type="number"
              min={0}
              max={5}
              value={settings.maxHardPerDay}
              onChange={(e) => onUpdate({ maxHardPerDay: parseInt(e.target.value) || 0 })}
              className="font-mono bg-secondary border-0"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-2 block">Max Medium per day</label>
            <Input
              type="number"
              min={0}
              max={10}
              value={settings.maxMediumPerDay}
              onChange={(e) => onUpdate({ maxMediumPerDay: parseInt(e.target.value) || 0 })}
              className="font-mono bg-secondary border-0"
            />
          </div>
        </div>
      </div>

      {/* Multipliers */}
      <div className="bg-card rounded-xl border border-border p-6 space-y-4">
        <h3 className="font-mono font-semibold">Effort Multipliers</h3>
        <p className="text-sm text-muted-foreground">
          Adjust how much extra effort is assigned to certain problem types.
        </p>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-muted-foreground mb-2 block">New problem multiplier</label>
            <Input
              type="number"
              min={1}
              max={3}
              step={0.1}
              value={settings.newProblemMultiplier}
              onChange={(e) => onUpdate({ newProblemMultiplier: parseFloat(e.target.value) || 1 })}
              className="font-mono bg-secondary border-0"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-2 block">Low score (≤2) multiplier</label>
            <Input
              type="number"
              min={1}
              max={3}
              step={0.1}
              value={settings.lowScoreMultiplier}
              onChange={(e) => onUpdate({ lowScoreMultiplier: parseFloat(e.target.value) || 1 })}
              className="font-mono bg-secondary border-0"
            />
          </div>
        </div>
      </div>

      {/* Import/Export Info */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-mono font-semibold mb-2">Data Backup</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Use the <strong>Export</strong> and <strong>Import</strong> buttons in the header to backup your progress.
        </p>
        <div className="text-sm text-muted-foreground space-y-2">
          <p><strong>What's exported:</strong></p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>All problem review history (scores, dates)</li>
            <li>Notes and complexity annotations</li>
            <li>Time tracking data</li>
          </ul>
          <p className="mt-3"><strong>To restore on another device:</strong></p>
          <ol className="list-decimal list-inside space-y-1 ml-2">
            <li>Export your data as JSON</li>
            <li>Transfer the file to your new device</li>
            <li>Click Import and select the JSON file</li>
          </ol>
        </div>
      </div>

      {/* Reset */}
      <Button onClick={handleReset} variant="outline" className="text-muted-foreground">
        <RotateCcw className="w-4 h-4 mr-2" />
        Reset to Defaults
      </Button>
    </div>
  );
};
