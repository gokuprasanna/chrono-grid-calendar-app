import React from 'react';
import { Flag } from 'lucide-react';
import { Deadline } from '@/types/calendar';
import { isDone, kindInfo } from '@/lib/deadlines';

interface DeadlineChipProps {
  deadline: Deadline;
  onSelect: (deadline: Deadline) => void;
  className?: string;
  /** Hide the flag on phones, where month cells are tiny. */
  compact?: boolean;
}

/** A deadline as it appears inside the calendar views: outlined, with a flag. */
export const DeadlineChip: React.FC<DeadlineChipProps> = ({ deadline, onSelect, className = '', compact = false }) => {
  const color = kindInfo(deadline.kind).color;
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(deadline);
      }}
      onKeyDown={(e) => e.key === 'Enter' && onSelect(deadline)}
      className={`flex min-w-0 items-center gap-1 truncate rounded border bg-slate-900/70 px-1 text-white hover:opacity-80 ${
        isDone(deadline) ? 'opacity-50 line-through' : ''
      } ${className}`}
      style={{ borderColor: color }}
      title={`Deadline: ${deadline.title}`}
    >
      <Flag className={`h-2.5 w-2.5 shrink-0 md:h-3 md:w-3 ${compact ? 'hidden md:block' : ''}`} style={{ color }} />
      <span className="truncate">{deadline.title}</span>
    </div>
  );
};
