import { differenceInCalendarDays, differenceInMinutes, format, isSameDay } from 'date-fns';
import type { Deadline, DeadlineKind, TimeFormat } from '@/types/calendar';
import { formatTime } from '@/lib/dates';

export const DEADLINE_KINDS: { id: DeadlineKind; label: string; color: string }[] = [
  { id: 'paper', label: 'Paper', color: '#a78bfa' },
  { id: 'abstract', label: 'Abstract', color: '#38bdf8' },
  { id: 'grant', label: 'Grant', color: '#34d399' },
  { id: 'review', label: 'Review', color: '#f472b6' },
  { id: 'assignment', label: 'Assignment', color: '#fbbf24' },
  { id: 'exam', label: 'Exam', color: '#f87171' },
  { id: 'thesis', label: 'Thesis', color: '#818cf8' },
  { id: 'application', label: 'Application', color: '#2dd4bf' },
  { id: 'other', label: 'Other', color: '#94a3b8' },
];

const KIND_BY_ID = Object.fromEntries(DEADLINE_KINDS.map((k) => [k.id, k]));

export const kindInfo = (kind: DeadlineKind) => KIND_BY_ID[kind] ?? KIND_BY_ID.other;

export const dueDate = (d: Deadline) => new Date(d.due);

export const isDone = (d: Deadline) => d.status === 'done';

export const isOverdue = (d: Deadline, now = new Date()) => !isDone(d) && dueDate(d) < now;

/** "Fri, Dec 12" or "Fri, Dec 12 · 5:00 PM" (the year is added when it isn't this year). */
export function formatDue(d: Deadline, fmt: TimeFormat, now = new Date()): string {
  const due = dueDate(d);
  const date = format(due, due.getFullYear() === now.getFullYear() ? 'EEE, MMM d' : 'EEE, MMM d, yyyy');
  return d.hasTime ? `${date} · ${formatTime(due, fmt)}` : date;
}

export type Urgency = 'overdue' | 'soon' | 'upcoming' | 'done';

/** How much time is left, in words, with an urgency level for colouring. */
export function countdown(d: Deadline, now = new Date()): { label: string; urgency: Urgency } {
  if (isDone(d)) return { label: 'Done', urgency: 'done' };
  const due = dueDate(d);
  const days = differenceInCalendarDays(due, now);

  if (due < now) {
    if (days === 0) return { label: 'Overdue', urgency: 'overdue' };
    const n = -days;
    return { label: `${n} day${n === 1 ? '' : 's'} overdue`, urgency: 'overdue' };
  }
  if (days === 0) {
    if (d.hasTime) {
      const mins = differenceInMinutes(due, now);
      if (mins < 60) return { label: `In ${Math.max(1, mins)} min`, urgency: 'soon' };
      const h = Math.floor(mins / 60);
      return { label: `In ${h} hour${h === 1 ? '' : 's'}`, urgency: 'soon' };
    }
    return { label: 'Due today', urgency: 'soon' };
  }
  if (days === 1) return { label: 'Tomorrow', urgency: 'soon' };
  if (days < 60) return { label: `In ${days} days`, urgency: days <= 3 ? 'soon' : 'upcoming' };
  const months = Math.round(days / 30);
  return { label: `In ${months} months`, urgency: 'upcoming' };
}

export const URGENCY_CLASS: Record<Urgency, string> = {
  overdue: 'text-red-400',
  soon: 'text-amber-300',
  upcoming: 'text-cyan-300',
  done: 'text-emerald-400',
};

/** Not-done deadlines that are overdue or due within `days` days. */
export const dueWithin = (deadlines: Deadline[], days: number, now = new Date()) =>
  deadlines.filter((d) => !isDone(d) && differenceInCalendarDays(dueDate(d), now) < days);

export const deadlinesOn = (deadlines: Deadline[], day: Date) =>
  deadlines.filter((d) => isSameDay(dueDate(d), day));

export const byDue = (a: Deadline, b: Deadline) => dueDate(a).getTime() - dueDate(b).getTime();
