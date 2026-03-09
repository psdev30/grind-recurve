/**
 * DifficultyBadge.tsx
 *
 * A small inline pill that displays a problem's LeetCode difficulty level
 * (Easy, Medium, or Hard) with the app's semantic colour system:
 *
 *   Easy   → green tones  (bg-easy / text-easy)
 *   Medium → amber tones  (bg-medium / text-medium)
 *   Hard   → red tones    (bg-hard / text-hard)
 *
 * The colours map to CSS custom properties defined in the global stylesheet
 * (tailwind.config / index.css) so they respond correctly to dark / midnight
 * theme switches without any additional logic here.
 *
 * Used in: ProblemCard (collapsed header row).
 */

import { Difficulty } from '@/data/neetcode150';
import { cn } from '@/lib/utils';

/**
 * Props for DifficultyBadge.
 *
 * @prop difficulty - One of the three LeetCode difficulty strings ("Easy" |
 *                    "Medium" | "Hard"), sourced from the neetcode150 dataset.
 * @prop className  - Optional extra Tailwind classes to merge onto the badge
 *                    (e.g. for spacing overrides in different layout contexts).
 */
interface DifficultyBadgeProps {
  difficulty: Difficulty;
  className?: string;
}

/**
 * DifficultyBadge
 *
 * Renders a styled <span> badge. The variant map is a plain Record so the
 * TypeScript compiler guarantees exhaustive coverage of all Difficulty values —
 * if a new difficulty were added to the union type, this component would produce
 * a type error rather than silently falling back to unstyled output.
 *
 * Style anatomy:
 *   - bg-{color}/20  : Translucent fill (20% opacity) — visible but not distracting.
 *   - text-{color}   : Full-opacity text in the same semantic hue.
 *   - border-{color}/30 : Slightly more opaque border to define the pill edge.
 *   - font-mono      : Monospace font so the difficulty text aligns consistently
 *                       with other monospace elements (scores, intervals, etc.).
 */
export const DifficultyBadge = ({ difficulty, className }: DifficultyBadgeProps) => {
  // Each difficulty maps to a set of Tailwind classes for bg, text, and border colour.
  // Using a Record ensures the map stays exhaustive with respect to the Difficulty type.
  const variants: Record<Difficulty, string> = {
    Easy: 'bg-easy/20 text-easy border-easy/30',
    Medium: 'bg-medium/20 text-medium border-medium/30',
    Hard: 'bg-hard/20 text-hard border-hard/30',
  };

  return (
    <span
      className={cn(
        // Base pill shape — rounded-md with small horizontal padding
        'inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-mono font-medium border',
        // Colour classes determined by the difficulty prop
        variants[difficulty],
        className
      )}
    >
      {difficulty}
    </span>
  );
};
