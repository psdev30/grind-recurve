/**
 * StatusBadge.tsx
 *
 * Renders a small inline pill conveying the scheduling state of a problem within
 * the spaced-repetition queue. The five possible statuses and their meanings are:
 *
 *   new       — The problem has never been attempted. No reviewData exists yet.
 *   due       — The problem's nextReview date is today or in the past (overdue).
 *               Shown in red tones to signal urgency.
 *   upcoming  — The problem has been reviewed and is scheduled for a future date.
 *               Shown with the primary accent colour.
 *   mastered  — The problem has achieved a long enough interval to be considered
 *               well-learned (threshold determined by the store / algorithm).
 *               Shown in green tones.
 *   retired   — The user has manually archived the problem from the active queue.
 *               Shown in neutral/muted tones since it no longer needs attention.
 *
 * The Status type is exported from this file so parent components and the store
 * can reference it as a single source of truth.
 *
 * Used in: ProblemCard (collapsed header row).
 */

import { cn } from '@/lib/utils';

/**
 * The five possible scheduling states for any problem in the review queue.
 * Derived by the useProblemsStore hook based on the problem's reviewData and
 * the current date.
 */
export type Status = 'new' | 'due' | 'upcoming' | 'mastered' | 'retired';

/**
 * Props for StatusBadge.
 *
 * @prop status    - The scheduling state of the problem.
 * @prop className - Optional Tailwind overrides (e.g. margin, size adjustments).
 */
interface StatusBadgeProps {
  status: Status;
  className?: string;
}

/**
 * StatusBadge
 *
 * Maps each status to a set of background, text, and human-readable label values,
 * then renders a styled <span>. The label is user-facing text (e.g. "Scheduled"
 * instead of the internal "upcoming" key) so the UI speaks in plain English.
 *
 * Colour logic:
 *   - due      → hard (red): overdue problems demand attention.
 *   - upcoming → primary: scheduled problems are in good standing.
 *   - mastered → easy (green): well-learned problems are a success state.
 *   - retired  → secondary/muted: archived, no action required.
 *   - new      → muted: neutral; the user hasn't started this problem yet.
 */
export const StatusBadge = ({ status, className }: StatusBadgeProps) => {
  // Each status maps to its background colour class, text colour class, and display label.
  const variants: Record<Status, { bg: string; text: string; label: string }> = {
    new:      { bg: 'bg-muted',      text: 'text-muted-foreground', label: 'New' },
    due:      { bg: 'bg-hard/20',    text: 'text-hard',             label: 'Due' },
    upcoming: { bg: 'bg-primary/20', text: 'text-primary',          label: 'Scheduled' },
    mastered: { bg: 'bg-easy/20',    text: 'text-easy',             label: 'Mastered' },
    retired:  { bg: 'bg-secondary',  text: 'text-muted-foreground', label: 'Retired' },
  };

  const { bg, text, label } = variants[status];

  return (
    <span
      className={cn(
        // Slightly smaller pill than DifficultyBadge (px-2 vs px-2.5, no border)
        // to create a visual hierarchy: difficulty is the primary attribute,
        // status is secondary information.
        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
        bg,
        text,
        className
      )}
    >
      {label}
    </span>
  );
};
