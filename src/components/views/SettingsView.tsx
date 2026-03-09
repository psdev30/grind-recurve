/**
 * SettingsView.tsx
 *
 * The settings panel for the app. This is the "Settings" tab in the main navigation.
 * Purely presentational — receives current settings and callbacks as props and
 * renders sliders + informational panels. No local state.
 *
 * Sections:
 *  1. Algorithm explanation — a read-only info box explaining the SM-2 scoring system
 *     and the resulting interval tiers (so users know what their score choice means).
 *  2. New Problems Per Day slider (0–5) — controls how many unseen problems are
 *     introduced into the daily queue each day.
 *  3. Max Reviews Per Day slider (1–15) — caps how many overdue problems appear each day.
 *  4. Data Backup info — tells the user how to export/import data (handled in Header).
 *  5. Reset to Defaults button — resets settings back to their default values.
 *
 * The sliders update instantly (no "Save" button) via the `onUpdate` callback,
 * which persists the change to Supabase and local state in useSettings.
 */

import { Settings } from '@/hooks/useSettings';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { RotateCcw, Info, BookOpen, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

/**
 * Props for SettingsView.
 *
 * @prop settings  - The current settings values (dailyNewProblems, maxReviewsPerDay).
 * @prop onUpdate  - Called immediately when a slider changes with a partial Settings update.
 * @prop onReset   - Called when the user clicks "Reset to Defaults".
 */
interface SettingsViewProps {
  settings: Settings;
  onUpdate: (updates: Partial<Settings>) => void;
  onReset: () => void;
}

/**
 * SettingsView — the settings configuration panel.
 *
 * Changes take effect immediately (live sliders) with no confirmation step, to keep
 * the interaction fast. The reset button shows a toast confirmation after firing.
 */
export const SettingsView = ({ settings, onUpdate, onReset }: SettingsViewProps) => {
  /**
   * Wraps the `onReset` prop call with a success toast so the user gets immediate
   * feedback that their settings have been restored to defaults.
   */
  const handleReset = () => {
    onReset();
    toast.success('Settings reset to defaults');
  };

  return (
    <div className="space-y-8 max-w-2xl">
      {/* Page heading */}
      <div>
        <h2 className="text-xl font-mono font-semibold mb-2">Settings</h2>
        <p className="text-muted-foreground text-sm">
          Customize your daily problem schedule.
        </p>
      </div>

      {/* ── Algorithm Explanation ────────────────────────────────────────────
          Read-only info panel that explains the SM-2 scoring tiers to the user.
          This is important UX context — without knowing what "score 3" means,
          users might rate every problem 5 and miss the spaced-repetition benefits.

          The intervals shown here match those in spacedRepetition.ts:
            - Score 1–2 (fail): 14-day penalty interval
            - Score 3 (struggled): 21 → 45 days → grows
            - Score 4 (solid): 45 → 120 days → grows
            - Score 5 (perfect): 90 → 240 days → grows fast
       */}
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
          {/* Score tier descriptions — keep in sync with spacedRepetition.ts */}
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

      {/* ── New Problems Per Day ─────────────────────────────────────────────
          Controls `dailyNewProblems` (0–5).
          Setting 0 means pure review mode — no new problems until the user raises it.
          The default is 1, which balances steady progress with manageable review load.
          onValueChange receives an array from the Slider component; we destructure [value].
       */}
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
          {/* Min/current/max labels below the slider */}
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">None (0)</span>
            <span className="font-mono font-bold text-foreground">
              {settings.dailyNewProblems} problem{settings.dailyNewProblems !== 1 ? 's' : ''}
            </span>
            <span className="text-muted-foreground">Aggressive (5)</span>
          </div>
        </div>
      </div>

      {/* ── Max Reviews Per Day ──────────────────────────────────────────────
          Controls `maxReviewsPerDay` (1–15).
          This caps how many overdue problems show up in a single day's queue.
          When a user falls behind (e.g. missed a week), this setting prevents
          an overwhelming queue — the oldest problems are shown first.
          Raising this cap helps "burn down" a backlog faster.
       */}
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

      {/* ── Data Backup Info ─────────────────────────────────────────────────
          Informational panel only — the actual Export/Import buttons live in the
          Header component (top-right of every page). This section just tells the
          user where to find them and what data is included in an export.
       */}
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

      {/* ── Reset to Defaults ────────────────────────────────────────────────
          Resets `dailyNewProblems` and `maxReviewsPerDay` to their default values
          (1 and 5 respectively, as defined in useSettings.ts).
          Uses outline variant to keep it visually secondary to the sliders above.
       */}
      <Button onClick={handleReset} variant="outline" className="text-muted-foreground">
        <RotateCcw className="w-4 h-4 mr-2" />
        Reset to Defaults
      </Button>
    </div>
  );
};
