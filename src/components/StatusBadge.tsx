import { cn } from '@/lib/utils';

export type Status = 'new' | 'due' | 'upcoming' | 'mastered' | 'retired';

interface StatusBadgeProps {
  status: Status;
  className?: string;
}

export const StatusBadge = ({ status, className }: StatusBadgeProps) => {
  const variants: Record<Status, { bg: string; text: string; label: string }> = {
    new: { bg: 'bg-muted', text: 'text-muted-foreground', label: 'New' },
    due: { bg: 'bg-hard/20', text: 'text-hard', label: 'Due' },
    upcoming: { bg: 'bg-primary/20', text: 'text-primary', label: 'Scheduled' },
    mastered: { bg: 'bg-easy/20', text: 'text-easy', label: 'Mastered' },
    retired: { bg: 'bg-secondary', text: 'text-muted-foreground', label: 'Retired' },
  };

  const { bg, text, label } = variants[status];

  return (
    <span
      className={cn(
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
