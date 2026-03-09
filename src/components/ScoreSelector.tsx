/**
 * ScoreSelector.tsx
 *
 * A row of five numbered buttons (1–5) that lets the user rate their recall
 * quality after attempting a problem. The score is the primary input to the
 * SM-2 spaced-repetition algorithm: lower scores shorten the next review
 * interval while higher scores extend it.
 *
 * Score semantics (mirrors standard SM-2 / Anki conventions):
 *   1 — Forgot completely   → short interval (14 days cap in this app)
 *   2 — Hard recall         → short interval (14 days cap)
 *   3 — Recalled with effort → medium interval (21d → 45d → grows)
 *   4 — Good recall          → longer interval (45d → 120d → grows)
 *   5 — Perfect recall       → longest interval (90d → 240d → grows fast)
 *
 * Visual design:
 *   - Unselected buttons are styled with the neutral secondary background.
 *   - The selected button scales up (scale-110), gains a shadow, and is
 *     coloured using the app's semantic colour tokens: `bg-hard` for scores
 *     1-2 (red), `bg-medium` for 3 (amber), and `bg-easy` for 4-5 (green).
 *     This creates an immediate colour-coded mental model: red = struggled,
 *     green = aced it.
 *   - The `text-background` class on selected buttons ensures the label is
 *     legible against the coloured background regardless of theme.
 */

import { cn } from '@/lib/utils';

/**
 * Props for ScoreSelector.
 *
 * @prop value    - The currently selected score (1-5), or undefined if none.
 * @prop onChange - Called with the newly selected score when a button is clicked.
 * @prop disabled - When true, all buttons are non-interactive (used to prevent
 *                  re-scoring after submission, though currently not wired up).
 */
interface ScoreSelectorProps {
  value?: number;
  onChange: (score: number) => void;
  disabled?: boolean;
}

/**
 * Static score metadata array.
 * Each entry defines the numeric value, the button label, a tooltip description,
 * and the Tailwind background colour class used when that button is selected.
 * Opacity variants (e.g. bg-hard/70) create a subtle gradient across the spectrum
 * so the colour transition from red → amber → green feels smooth.
 */
const scores = [
  { value: 1, label: '1', description: 'Forgot completely', color: 'bg-hard hover:bg-hard/80' },
  { value: 2, label: '2', description: 'Hard recall', color: 'bg-hard/70 hover:bg-hard/60' },
  { value: 3, label: '3', description: 'With effort', color: 'bg-medium hover:bg-medium/80' },
  { value: 4, label: '4', description: 'Good recall', color: 'bg-easy/70 hover:bg-easy/60' },
  { value: 5, label: '5', description: 'Perfect', color: 'bg-easy hover:bg-easy/80' },
];

/**
 * ScoreSelector
 *
 * Renders a horizontal strip of five score buttons above a "Forgot → Perfect"
 * legend. The selected button is visually elevated (scaled and shadowed) and
 * coloured with the app's semantic difficulty palette.
 */
export const ScoreSelector = ({ value, onChange, disabled }: ScoreSelectorProps) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        {scores.map((score) => (
          <button
            key={score.value}
            onClick={() => onChange(score.value)}
            disabled={disabled}
            className={cn(
              // Base sizing and shape — square buttons with monospace label
              'relative w-10 h-10 rounded-lg font-mono font-bold text-sm transition-all duration-200',
              // Keyboard accessibility: visible focus ring offset from the button edge
              'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background',
              // Selected state: apply the score's semantic colour, scale up, and add shadow
              value === score.value
                ? cn(score.color, 'text-background scale-110 shadow-lg')
                // Unselected state: neutral secondary background
                : 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
              // Disabled state: reduce opacity and change cursor to indicate non-interactivity
              disabled && 'opacity-50 cursor-not-allowed'
            )}
            // Tooltip shows the human-readable description on hover
            title={score.description}
          >
            {score.label}
          </button>
        ))}
      </div>

      {/* Scale legend — anchored to the left and right ends of the button row
          to reinforce the "Forgot = bad, Perfect = good" mental model */}
      <div className="flex justify-between text-xs text-muted-foreground font-mono">
        <span>Forgot</span>
        <span>Perfect</span>
      </div>
    </div>
  );
};
