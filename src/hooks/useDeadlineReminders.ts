import { useEffect, useRef } from 'react';
import { startOfDay, subDays } from 'date-fns';
import type { Deadline, TimeFormat } from '@/types/calendar';
import { notify } from '@/hooks/useReminders';
import { countdown, dueDate, formatDue, isDone } from '@/lib/deadlines';

const FIRED_KEY = 'chronogrid_deadline_alerts';
const CHECK_EVERY_MS = 5 * 60_000;

/** When to nudge: a week before, the day before, and on the day (from the morning). */
const milestones = (due: Date) => [
  { id: 'week', at: startOfDay(subDays(due, 7)) },
  { id: 'day', at: startOfDay(subDays(due, 1)) },
  { id: 'today', at: startOfDay(due) },
];

function loadFired(): string[] {
  try {
    return JSON.parse(localStorage.getItem(FIRED_KEY) ?? '[]');
  } catch {
    return [];
  }
}

/**
 * Remind about approaching deadlines while the app is open. Only the latest
 * milestone that has passed fires, so opening the app after a while gives
 * one alert per deadline rather than a pile.
 */
export function useDeadlineReminders(deadlines: Deadline[], enabled: boolean, timeFormat: TimeFormat) {
  const ref = useRef(deadlines);
  ref.current = deadlines;

  useEffect(() => {
    if (!enabled) return;

    const check = () => {
      const now = new Date();
      const fired = new Set(loadFired());
      let changed = false;

      for (const d of ref.current) {
        const due = dueDate(d);
        if (isDone(d) || isNaN(due.getTime()) || due < now) continue;
        // Key on the due time too, so moving a deadline re-arms its alerts.
        // Milestones already past when the deadline was added are skipped,
        // so adding one due in two days doesn't alert straight away.
        const created = new Date(d.createdAt);
        const keys = milestones(due)
          .filter((m) => m.at <= now && !(m.at < created))
          .map((m) => `${d.id}:${d.due}:${m.id}`);
        if (keys.length === 0) continue;
        const latest = keys[keys.length - 1];
        if (!fired.has(latest)) {
          void notify(`${d.title}: ${countdown(d, now).label.toLowerCase()}`, `Due ${formatDue(d, timeFormat, now)}`);
        }
        for (const k of keys) {
          if (!fired.has(k)) {
            fired.add(k);
            changed = true;
          }
        }
      }

      if (changed) localStorage.setItem(FIRED_KEY, JSON.stringify([...fired].slice(-500)));
    };

    check();
    const id = window.setInterval(check, CHECK_EVERY_MS);
    const onVisible = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, timeFormat]);
}
