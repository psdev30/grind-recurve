import { cn } from '@/lib/utils';

interface StatsCardProps {
  label: string;
  value: number | string;
  subtitle?: string;
  icon?: React.ReactNode;
  color?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
  className?: string;
}

export const StatsCard = ({ label, value, subtitle, icon, color = 'default', className }: StatsCardProps) => {
  const colors = {
    default: 'border-border',
    primary: 'border-primary/30 bg-primary/5',
    success: 'border-easy/30 bg-easy/5',
    warning: 'border-medium/30 bg-medium/5',
    danger: 'border-hard/30 bg-hard/5',
  };

  const textColors = {
    default: 'text-foreground',
    primary: 'text-primary',
    success: 'text-easy',
    warning: 'text-medium',
    danger: 'text-hard',
  };

  return (
    <div
      className={cn(
        'rounded-xl border p-4 transition-all duration-300 hover:scale-[1.02]',
        colors[color],
        className
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        {icon && <span className={textColors[color]}>{icon}</span>}
      </div>
      <p className={cn('text-3xl font-mono font-bold mt-1', textColors[color])}>
        {value}
      </p>
      {subtitle && (
        <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
      )}
    </div>
  );
};
