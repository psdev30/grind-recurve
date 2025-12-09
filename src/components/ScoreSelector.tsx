import { cn } from '@/lib/utils';

interface ScoreSelectorProps {
  value?: number;
  onChange: (score: number) => void;
  disabled?: boolean;
}

const scores = [
  { value: 1, label: '1', description: 'Forgot completely', color: 'bg-hard hover:bg-hard/80' },
  { value: 2, label: '2', description: 'Hard recall', color: 'bg-hard/70 hover:bg-hard/60' },
  { value: 3, label: '3', description: 'With effort', color: 'bg-medium hover:bg-medium/80' },
  { value: 4, label: '4', description: 'Good recall', color: 'bg-easy/70 hover:bg-easy/60' },
  { value: 5, label: '5', description: 'Perfect', color: 'bg-easy hover:bg-easy/80' },
];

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
              'relative w-10 h-10 rounded-lg font-mono font-bold text-sm transition-all duration-200',
              'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background',
              value === score.value
                ? cn(score.color, 'text-background scale-110 shadow-lg')
                : 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
              disabled && 'opacity-50 cursor-not-allowed'
            )}
            title={score.description}
          >
            {score.label}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground font-mono">
        <span>Forgot</span>
        <span>Perfect</span>
      </div>
    </div>
  );
};
