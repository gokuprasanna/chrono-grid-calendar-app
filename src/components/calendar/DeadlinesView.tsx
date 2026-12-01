import React, { useMemo, useState } from 'react';
import { differenceInCalendarDays } from 'date-fns';
import { Check, ExternalLink, Flag, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CalendarSettings, Deadline, DeadlineKind } from '@/types/calendar';
import {
  DEADLINE_KINDS,
  URGENCY_CLASS,
  byDue,
  countdown,
  dueDate,
  formatDue,
  isDone,
  kindInfo,
} from '@/lib/deadlines';

interface DeadlinesViewProps {
  deadlines: Deadline[];
  settings: CalendarSettings;
  onAdd: () => void;
  onEdit: (deadline: Deadline) => void;
  onToggleDone: (deadline: Deadline) => void;
}

/** Every deadline in one list: overdue first, then this week, then later. */
export const DeadlinesView: React.FC<DeadlinesViewProps> = ({ deadlines, settings, onAdd, onEdit, onToggleDone }) => {
  const [filter, setFilter] = useState<DeadlineKind | 'all'>('all');
  const [showDone, setShowDone] = useState(false);
  const now = new Date();

  const kindsInUse = useMemo(
    () => DEADLINE_KINDS.filter((k) => deadlines.some((d) => d.kind === k.id)),
    [deadlines],
  );
  const activeFilter = filter !== 'all' && kindsInUse.some((k) => k.id === filter) ? filter : 'all';
  const shown = deadlines.filter((d) => activeFilter === 'all' || d.kind === activeFilter);

  const open = shown.filter((d) => !isDone(d)).sort(byDue);
  const done = shown
    .filter(isDone)
    .sort((a, b) => (b.completedAt ?? b.due).localeCompare(a.completedAt ?? a.due));
  const sections = [
    { title: 'Overdue', items: open.filter((d) => dueDate(d) < now) },
    {
      title: 'Next 7 days',
      items: open.filter((d) => dueDate(d) >= now && differenceInCalendarDays(dueDate(d), now) < 7),
    },
    { title: 'Later', items: open.filter((d) => differenceInCalendarDays(dueDate(d), now) >= 7) },
  ].filter((s) => s.items.length > 0);

  if (deadlines.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <Flag className="h-12 w-12 text-cyan-400/70" />
        <div>
          <p className="text-lg font-semibold text-white">No deadlines yet</p>
          <p className="mt-1 max-w-xs text-sm text-slate-300">
            Track paper and grant submissions, reviews, assignments and exams, with a countdown for each.
          </p>
        </div>
        <Button onClick={onAdd} className="bg-gradient-to-r from-cyan-500 to-blue-500 text-white">
          <Plus className="mr-2 h-4 w-4" />
          Add deadline
        </Button>
      </div>
    );
  }

  const card = (d: Deadline) => {
    const kind = kindInfo(d.kind);
    const left = countdown(d, now);
    const finished = isDone(d);
    return (
      <li
        key={d.id}
        className="flex items-stretch overflow-hidden rounded-lg border border-cyan-400/15 bg-slate-900/50"
      >
        <span className="w-1 shrink-0" style={{ backgroundColor: kind.color }} />
        <button
          type="button"
          onClick={() => onToggleDone(d)}
          className="flex shrink-0 items-center pl-3 pr-1"
          aria-label={finished ? `Mark ${d.title} not done` : `Mark ${d.title} done`}
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
              finished ? 'border-emerald-400 bg-emerald-400 text-slate-900' : 'border-slate-500'
            }`}
          >
            {finished && <Check className="h-4 w-4" strokeWidth={3} />}
          </span>
        </button>
        <button type="button" onClick={() => onEdit(d)} className="min-w-0 flex-1 px-2 py-2.5 text-left">
          <div className="flex items-center gap-1.5">
            {d.priority === 'high' && !finished && (
              <span className="shrink-0 rounded bg-red-400/20 px-1 text-xs font-bold text-red-300" title="High priority">
                !
              </span>
            )}
            <span className={`truncate font-medium ${finished ? 'text-slate-400 line-through' : 'text-white'}`}>
              {d.title}
            </span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
            <span style={{ color: kind.color }}>{kind.label}</span>
            <span>{formatDue(d, settings.timeFormat, now)}</span>
            {d.status === 'in_progress' && (
              <span className="rounded bg-cyan-400/15 px-1.5 text-cyan-300">In progress</span>
            )}
          </div>
        </button>
        <div className="flex shrink-0 flex-col items-end justify-center gap-1 pr-3">
          <span className={`whitespace-nowrap text-xs font-semibold ${URGENCY_CLASS[left.urgency]}`}>{left.label}</span>
          {d.link && (
            <a
              href={d.link}
              target="_blank"
              rel="noreferrer"
              className="text-slate-400 hover:text-cyan-300"
              aria-label={`Open link for ${d.title}`}
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      </li>
    );
  };

  const chip = (id: DeadlineKind | 'all', label: string, color?: string) => (
    <button
      key={id}
      type="button"
      onClick={() => setFilter(id)}
      className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
        activeFilter === id ? 'bg-cyan-400 text-slate-900' : 'bg-slate-800/80 text-cyan-300'
      }`}
    >
      {color && <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: color }} />}
      {label}
    </button>
  );

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl space-y-5 p-3 pb-24 md:p-6">
        {kindsInUse.length > 1 && (
          <div className="-mx-3 flex gap-2 overflow-x-auto px-3 md:mx-0 md:flex-wrap md:px-0">
            {chip('all', 'All')}
            {kindsInUse.map((k) => chip(k.id, k.label, k.color))}
          </div>
        )}

        {sections.length === 0 && (
          <p className="py-6 text-center text-sm text-slate-300">
            Nothing outstanding{activeFilter !== 'all' ? ` for ${kindInfo(activeFilter).label.toLowerCase()}s` : ''}.
          </p>
        )}

        {sections.map((s) => (
          <section key={s.title}>
            <h2
              className={`mb-2 text-xs font-semibold uppercase tracking-wide ${
                s.title === 'Overdue' ? 'text-red-400' : 'text-cyan-300'
              }`}
            >
              {s.title} <span className="text-slate-500">{s.items.length}</span>
            </h2>
            <ul className="space-y-2">{s.items.map(card)}</ul>
          </section>
        ))}

        {done.length > 0 && (
          <section>
            <button
              type="button"
              onClick={() => setShowDone((v) => !v)}
              className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400 hover:text-cyan-300"
            >
              {showDone ? 'Hide' : 'Show'} done <span className="text-slate-500">{done.length}</span>
            </button>
            {showDone && <ul className="space-y-2">{done.map(card)}</ul>}
          </section>
        )}
      </div>
    </div>
  );
};
