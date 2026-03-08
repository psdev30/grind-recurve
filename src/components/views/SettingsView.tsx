import { Settings } from '@/hooks/useSettings';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { RotateCcw, Info, BookOpen, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

interface SettingsViewProps {
  settings: Settings;
  onUpdate: (updates: Partial<Settings>) => void;
  onReset: () => void;
}

export const SettingsView = ({ settings, onUpdate, onReset }: SettingsViewProps) => {
  const handleReset = () => {
    onReset();
    toast.success('Settings reset to defaults');
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-xl font-mono font-semibold mb-2">Settings</h2>
        <p className="text-muted-foreground text-sm">
          Customize your daily problem schedule.
        </p>
      </div>

      {/* Algorithm explanation */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="flex items-start gap-3 mb-4">
          <Info className="w-5 h-5 text-primary mt-0.5 shrink-0" />
          <div>
            <h3 className="font-mono font-semibold">How the Algorithm Works</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Reviews are scheduled to be infrequent — the goal is pattern intuition, not solution memorization.
            </p>
          </div>
        </div>

        <div className="grid gap-3 text-sm">
          <div className="p-3 bg-secondary/50 rounded-lg space-y-2 text-muted-foreground">
            <p><span className="text-foreground font-medium">Score 1–2 (fail):</span> See again in 14 days — time to study before retrying</p>
            <p><span className="text-foreground font-medium">Score 3 (struggled):</span> 21 days → 45 days → grows from there</p>
            <p><span className="text-foreground font-medium">Score 4 (solid):</span> 45 days → 4 months → grows from there</p>
            <p><span className="text-foreground font-medium">Score 5 (perfect):</span> 90 days → 8 months → eventually years</p>
          </div>
          <p className="text-xs text-muted-foreground">
            Each successful review stretches the interval further using your ease factor (how naturally the problem comes to you).
          </p>
        </div>
      </div>

      {/* New problems per day */}
      <div className="bg-card rounded-xl border border-border p-6 space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-primary" />
          <h3 className="font-mono font-semibold">New Problems Per Day</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          How many unseen problems to introduce each day. Keep this low — you'll still have reviews on top.
        </p>
        <div className="space-y-3">
          <Slider
            value={[settings.dailyNewProblems]}
            onValueChange={([value]) => onUpdate({ dailyNewProblems: value })}
            min={0}
            max={5}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">None (0)</span>
            <span className="font-mono font-bold text-foreground">
              {settings.dailyNewProblems} problem{settings.dailyNewProblems !== 1 ? 's' : ''}
            </span>
            <span className="text-muted-foreground">Aggressive (5)</span>
          </div>
        </div>
      </div>

      {/* Max reviews per day */}
      <div className="bg-card rounded-xl border border-border p-6 space-y-4">
        <div className="flex items-center gap-2">
          <RefreshCw className="w-5 h-5 text-warning" />
          <h3 className="font-mono font-semibold">Max Reviews Per Day</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          Maximum overdue problems shown per day. If you have more overdue than this cap, the oldest are shown first.
          Raise this to burn down debt faster.
        </p>
        <div className="space-y-3">
          <Slider
            value={[settings.maxReviewsPerDay]}
            onValueChange={([value]) => onUpdate({ maxReviewsPerDay: value })}
            min={1}
            max={15}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Easy (1)</span>
            <span className="font-mono font-bold text-foreground">{settings.maxReviewsPerDay} reviews</span>
            <span className="text-muted-foreground">Aggressive (15)</span>
          </div>
        </div>
      </div>

      {/* Data Backup */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-mono font-semibold mb-2">Data Backup</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Use the <strong>Export</strong> and <strong>Import</strong> buttons in the header to back up your progress.
          Progress is also synced to the cloud when you're signed in.
        </p>
        <div className="text-sm text-muted-foreground space-y-2">
          <p><strong>What's exported:</strong> review history, scores, notes, time tracking, code solutions.</p>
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
