import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  endOfDay,
  format,
  isSameDay,
  startOfDay,
  startOfWeek,
} from 'date-fns';
import type { CalendarEvent, TimeFormat } from '@/types/calendar';

/** One concrete appearance of an event (recurring events have many). */
export interface Occurrence {
  key: string;
  event: CalendarEvent;
  start: Date;
  end: Date;
}

export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Value for <input type="datetime-local"> in the device's local time. */
export const toDateTimeInput = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm");

/** Value for <input type="date"> in the device's local time. */
export const toDateInput = (d: Date) => format(d, 'yyyy-MM-dd');

/**
 * Parse a date or datetime-local input value as local time.
 * (`new Date('2025-05-26')` would be UTC midnight, which lands on the
 * previous day west of Greenwich.)
 */
export function fromInput(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(value);
  if (!m) return new Date(value);
  const [, y, mo, d, h = '0', mi = '0'] = m;
  return new Date(+y, +mo - 1, +d, +h, +mi);
}

export const formatTime = (d: Date, fmt: TimeFormat) =>
  format(d, fmt === '24h' ? 'HH:mm' : 'h:mm a');

export function formatHour(hour: number, fmt: TimeFormat): string {
  if (fmt === '24h') return `${hour.toString().padStart(2, '0')}:00`;
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** "HH:mm" (timetable slot times) to minutes after midnight. */
export const hhmmToMinutes = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

export function formatHHmm(t: string, fmt: TimeFormat): string {
  const mins = hhmmToMinutes(t);
  const d = new Date(2000, 0, 1, Math.floor(mins / 60), mins % 60);
  return formatTime(d, fmt);
}

/** Days of the week containing `date`, honouring the user's settings. */
export function getWeekDays(date: Date, weekStartsOn: number, showWeekends: boolean): Date[] {
  const start = startOfWeek(date, { weekStartsOn: weekStartsOn as WeekStart });
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  return showWeekends ? days : days.filter((d) => d.getDay() !== 0 && d.getDay() !== 6);
}

/** Weekday indexes (0 = Sunday) in display order. */
export function orderedWeekdays(weekStartsOn: number, showWeekends: boolean): number[] {
  const days = Array.from({ length: 7 }, (_, i) => (weekStartsOn + i) % 7);
  return showWeekends ? days : days.filter((d) => d !== 0 && d !== 6);
}

const MAX_ITERATIONS = 20000;

/**
 * Expand events (including recurring ones) into the occurrences that overlap
 * [rangeStart, rangeEnd).
 */
export function expandEvents(events: CalendarEvent[], rangeStart: Date, rangeEnd: Date): Occurrence[] {
  const out: Occurrence[] = [];

  for (const event of events) {
    const start = new Date(event.startTime);
    const end = new Date(event.endTime);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) continue;
    const duration = Math.max(0, end.getTime() - start.getTime());

    const push = (occStart: Date) => {
      const occEnd = new Date(occStart.getTime() + duration);
      // Zero-length events still count on their own day.
      if (occStart < rangeEnd && (occEnd > rangeStart || occStart >= rangeStart)) {
        out.push({ key: `${event.id}:${occStart.getTime()}`, event, start: occStart, end: occEnd });
      }
    };

    const rule = event.isRecurring ? event.recurrenceRule : undefined;
    if (!rule) {
      push(start);
      continue;
    }

    const interval = Math.max(1, Math.floor(rule.interval || 1));
    const until = rule.endDate ? endOfDay(fromInput(rule.endDate)) : null;
    const stop = (d: Date) => d >= rangeEnd || (until !== null && d > until);

    if (rule.frequency === 'weekly' && rule.daysOfWeek && rule.daysOfWeek.length > 0) {
      const days = [...rule.daysOfWeek].sort((a, b) => a - b);
      const firstWeek = startOfWeek(start, { weekStartsOn: 0 });
      for (let n = 0; n < MAX_ITERATIONS; n++) {
        const weekBase = addWeeks(firstWeek, n * interval);
        if (stop(weekBase)) break;
        for (const dow of days) {
          const day = addDays(weekBase, dow);
          const occStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(),
            start.getHours(), start.getMinutes(), start.getSeconds());
          if (occStart < start || stop(occStart)) continue;
          push(occStart);
        }
      }
      continue;
    }

    const step = { daily: addDays, weekly: addWeeks, monthly: addMonths, yearly: addYears }[rule.frequency];
    for (let n = 0; n < MAX_ITERATIONS; n++) {
      const occStart = step(start, n * interval);
      if (stop(occStart)) break;
      push(occStart);
    }
  }

  return out.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/** Does this occurrence appear on `day` (e.g. in a month cell)? */
export function occursOn(o: Occurrence, day: Date): boolean {
  const dayStart = startOfDay(day);
  const dayEnd = endOfDay(day);
  return o.start <= dayEnd && (o.end > dayStart || isSameDay(o.start, day));
}

/** Time label for an occurrence: "All day" or "9:00 AM – 10:00 AM". */
export function occurrenceTimeLabel(o: Occurrence, fmt: TimeFormat): string {
  if (o.event.allDay) return 'All day';
  return `${formatTime(o.start, fmt)} – ${formatTime(o.end, fmt)}`;
}
