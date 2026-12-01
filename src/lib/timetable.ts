import type { Timetable, TimetableSlot } from '@/types/calendar';
import { hhmmToMinutes } from '@/lib/dates';

export const SLOT_COLORS = ['#0099ff', '#00c875', '#ff0099', '#e6b800', '#ff6600', '#9900ff', '#00b8d9', '#ff3333'];

/** Slots on weekday `day` (0 = Sunday) that are running at some point during `hour`. */
export function slotsAtHour(timetable: Timetable | undefined, day: number, hour: number): TimetableSlot[] {
  if (!timetable) return [];
  const hourStart = hour * 60;
  return timetable.slots.filter((s) => {
    if (s.day !== day) return false;
    const start = hhmmToMinutes(s.startTime);
    // Only label the slot in the hour it starts, so long blocks aren't repeated.
    return start >= hourStart && start < hourStart + 60;
  });
}

/**
 * Scroll `container` so the element matching `selector` sits just below any
 * sticky header (marked with data-sticky). Avoids scrollIntoView, which on
 * iOS can also scroll the page itself.
 */
export function scrollToRow(container: HTMLElement | null, selector: string) {
  if (!container) return;
  const row = container.querySelector<HTMLElement>(selector);
  if (!row) return;
  const sticky = container.querySelector<HTMLElement>('[data-sticky]');
  container.scrollTop = row.offsetTop - (sticky?.offsetHeight ?? 0);
}
