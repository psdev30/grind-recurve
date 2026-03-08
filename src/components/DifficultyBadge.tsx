import { Difficulty } from '@/data/neetcode150';
import { cn } from '@/lib/utils';

interface DifficultyBadgeProps {
  difficulty: Difficulty;
  className?: string;
}

export const DifficultyBadge = ({ difficulty, className }: DifficultyBadgeProps) => {
  const variants: Record<Difficulty, string> = {
    Easy: 'bg-easy/20 text-easy border-easy/30',
    Medium: 'bg-medium/20 text-medium border-medium/30',
    Hard: 'bg-hard/20 text-hard border-hard/30',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-mono font-medium border',
        variants[difficulty],
        className
      )}
    >
      {difficulty}
    </span>
  );
};
