/**
 * StatsCard.tsx
 *
 * A generic summary tile used in the dashboard / stats section to display a
 * single numeric (or string) metric with an optional icon, subtitle, and
 * colour theme. Multiple StatsCards are laid out in a responsive grid to give
 * the user an at-a-glance overview of their review progress.
 *
 * Example usages in the app:
 *   - "Total Problems" with a neutral (default) colour
 *   - "Due Today" with a danger colour (red) when there are pending reviews
 *   - "Mastered" with a success colour (green)
 *   - "Streak" with a primary accent colour
 *
 * The component is intentionally generic — it has no knowledge of spaced
 * repetition concepts and can display any label/value pair the parent provides.
 */

import { cn } from '@/lib/utils';

/**
 * Props for StatsCard.
 *
 * @prop label    - Short descriptor shown above the value (e.g. "Due Today").
 * @prop value    - The metric to display prominently (number or formatted string).
 * @prop subtitle - Optional secondary line below the value for additional context
 *                  (e.g. "of 150 total").
 * @prop icon     - Optional React node (typically a Lucide icon) rendered in the
 *                  top-right of the card, coloured to match the chosen theme.
 * @prop color    - Semantic colour theme controlling border and text tones.
 *                  Defaults to 'default' (neutral).
 * @prop className - Additional Tailwind classes for layout overrides.
 */
interface StatsCardProps {
  label: string;
  value: number | string;
  subtitle?: string;
  icon?: React.ReactNode;
  color?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
  className?: string;
}

/**
 * StatsCard
 *
 * Renders a bordered tile with a large, monospace metric value. The `color` prop
 * controls both the border/background tint and the text colour of the value and
 * icon, mapping semantic names to the app's custom CSS colour tokens (easy, medium,
 * hard, primary) so the visual language stays consistent with DifficultyBadge and
 * StatusBadge.
 *
 * The subtle `hover:scale-[1.02]` transform gives the grid a tactile feel without
 * being distracting — the cards are informational and not individually clickable.
 */
export const StatsCard = ({ label, value, subtitle, icon, color = 'default', className }: StatsCardProps) => {
  // Border and background tint classes per colour theme.
  // Using bg-{color}/5 gives a very light wash so the card interior is barely tinted —
  // just enough to group the card visually without overwhelming the metric value.
  const colors = {
    default: 'border-border',
    primary: 'border-primary/30 bg-primary/5',
    success: 'border-easy/30 bg-easy/5',
    warning: 'border-medium/30 bg-medium/5',
    danger:  'border-hard/30 bg-hard/5',
  };

  // Text colour for the large value and the icon — matches the border hue so
  // the whole card reads as a cohesive coloured unit.
  const textColors = {
    default: 'text-foreground',
    primary: 'text-primary',
    success: 'text-easy',
    warning: 'text-medium',
    danger:  'text-hard',
  };

  return (
    <div
      className={cn(
        'rounded-xl border p-4 transition-all duration-300 hover:scale-[1.02]',
        colors[color],
        className
      )}
    >
      {/* Header row: label on the left, optional icon on the right */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        {/* Icon is coloured using the same semantic text colour as the value */}
        {icon && <span className={textColors[color]}>{icon}</span>}
      </div>

      {/* Primary metric — large monospace number for quick scanning */}
      <p className={cn('text-3xl font-mono font-bold mt-1', textColors[color])}>
        {value}
      </p>

      {/* Optional subtitle — lighter, smaller text below the metric */}
      {subtitle && (
        <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
      )}
    </div>
  );
};
