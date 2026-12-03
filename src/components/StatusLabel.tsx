import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, FileCheck2, MinusCircle } from 'lucide-react';
import type { TaskStatus } from '../types/portal';

interface StatusLabelProps {
  status: TaskStatus;
  compact?: boolean;
}

const STATUS_MAP: Record<
  TaskStatus,
  { label: string; colorClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  Evaluated: {
    label: 'Evaluated',
    colorClass: 'text-emerald-700 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
  Submitted: {
    label: 'Awaiting evaluation',
    colorClass: 'text-sky-700 dark:text-sky-400',
    Icon: FileCheck2,
  },
  Late: {
    label: 'Submitted late',
    colorClass: 'text-amber-700 dark:text-amber-400',
    Icon: Clock,
  },
  Overdue: {
    label: 'Overdue',
    colorClass: 'text-red-700 dark:text-red-400',
    Icon: AlertTriangle,
  },
  Pending: {
    label: 'Not submitted',
    colorClass: 'text-zinc-500 dark:text-zinc-400',
    Icon: MinusCircle,
  },
  U: {
    label: 'U grade',
    colorClass: 'text-red-700 dark:text-red-400',
    Icon: AlertTriangle,
  },
};

export const StatusLabel: React.FC<StatusLabelProps> = ({ status, compact = false }) => {
  const cfg = STATUS_MAP[status];
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${cfg.colorClass}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{compact && status === 'Submitted' ? 'Submitted' : cfg.label}</span>
    </span>
  );
};
