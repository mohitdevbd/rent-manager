import { cn } from '@/lib/utils';

type Status = 'paid' | 'partial' | 'pending' | 'overdue' | 'available' | 'occupied' | 'active' | 'inactive';

interface StatusBadgeProps {
  status: Status;
}

const statusStyles: Record<Status, string> = {
  paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  partial: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  overdue: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  available: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  occupied: 'bg-primary/10 text-primary',
  active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  inactive: 'bg-muted text-muted-foreground',
};

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  return (
    <span className={cn(
      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
      statusStyles[status]
    )}>
      {status}
    </span>
  );
};
