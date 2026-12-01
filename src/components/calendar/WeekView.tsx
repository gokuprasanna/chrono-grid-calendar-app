import React, { useEffect, useMemo, useRef } from 'react';
import { addDays, format, isSameDay } from 'date-fns';
import { CalendarEvent, CalendarSettings, Deadline, Timetable } from '@/types/calendar';
import { deadlinesOn } from '@/lib/deadlines';
import { DeadlineChip } from './DeadlineChip';
import { expandEvents, formatHour, getWeekDays, occursOn } from '@/lib/dates';
import { scrollToRow, slotsAtHour } from '@/lib/timetable';

interface WeekViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  settings: CalendarSettings;
  timetable?: Timetable;
  onEventSelect: (event: CalendarEvent) => void;
  onCreateEvent: (date: Date) => void;
  onDaySelect: (date: Date) => void;
  deadlines?: Deadline[];
  onDeadlineSelect?: (deadline: Deadline) => void;
}

const HOURS = Array.from({ length: 24 }, (_, h) => h);

/** Hour-by-hour week. Events sit in the hour they start. */
export const WeekView: React.FC<WeekViewProps> = ({
  currentDate,
  events,
  settings,
  timetable,
  onEventSelect,
  onCreateEvent,
  onDaySelect,
  deadlines = [],
  onDeadlineSelect = () => undefined,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const days = useMemo(
    () => getWeekDays(currentDate, settings.weekStartsOn, settings.showWeekends),
    [currentDate, settings.weekStartsOn, settings.showWeekends],
  );
  const occurrences = useMemo(
    () => expandEvents(events, days[0], addDays(days[days.length - 1], 1)),
    [events, days],
  );
  const showSlots = settings.timetable.showInCalendar && timetable;
  const today = new Date();
  const gridTemplate = `3rem repeat(${days.length}, minmax(0, 1fr))`;

  // Start scrolled to the working day rather than midnight.
  useEffect(() => {
    scrollToRow(scrollRef.current, '[data-hour="7"]');
  }, []);

  const allDay = days.map((d) => occurrences.filter((o) => o.event.allDay && occursOn(o, d)));
  const dayDeadlines = days.map((d) => deadlinesOn(deadlines, d));
  const hasAllDay = allDay.some((list) => list.length > 0) || dayDeadlines.some((list) => list.length > 0);

  return (
    <div ref={scrollRef} className="relative h-full overflow-auto">
      <div className="min-w-full">
        <div data-sticky className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur border-b border-cyan-400/20">
          <div className="grid" style={{ gridTemplateColumns: gridTemplate }}>
            <div />
            {days.map((date) => {
              const isToday = isSameDay(date, today);
              return (
                <button
                  key={date.toISOString()}
                  onClick={() => onDaySelect(date)}
                  className="py-1.5 text-center hover:bg-cyan-400/10"
                >
                  <div className="text-[10px] md:text-xs uppercase text-cyan-300">{format(date, 'EEE')}</div>
                  <div
                    className={`mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold ${
                      isToday ? 'bg-cyan-400 text-slate-900' : 'text-white'
                    }`}
                  >
                    {date.getDate()}
                  </div>
                </button>
              );
            })}
          </div>

          {hasAllDay && (
            <div className="grid border-t border-cyan-400/10" style={{ gridTemplateColumns: gridTemplate }}>
              <div className="text-[9px] text-slate-400 text-right pr-1 pt-1">all-day</div>
              {allDay.map((list, i) => (
                <div key={i} className="p-0.5 space-y-0.5 min-w-0">
                  {dayDeadlines[i].map((d) => (
                    <DeadlineChip key={d.id} deadline={d} onSelect={onDeadlineSelect} className="text-[10px] md:text-xs" />
                  ))}
                  {list.map((o) => (
                    <button
                      key={o.key}
                      onClick={() => onEventSelect(o.event)}
                      className="block w-full truncate rounded px-1 text-left text-[10px] md:text-xs text-white"
                      style={{ backgroundColor: o.event.color || '#00bcd4' }}
                    >
                      {o.event.title}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        {HOURS.map((hour) => (
          <div
            key={hour}
            data-hour={hour}
            className="grid border-b border-cyan-400/10"
            style={{ gridTemplateColumns: gridTemplate }}
          >
            <div className="pr-1 pt-1 text-right text-[10px] md:text-xs text-cyan-400/80">
              {formatHour(hour, settings.timeFormat)}
            </div>
            {days.map((date) => {
              const cellOccs = occurrences.filter(
                (o) => !o.event.allDay && isSameDay(o.start, date) && o.start.getHours() === hour,
              );
              const slots = showSlots ? slotsAtHour(timetable, date.getDay(), hour) : [];
              const isToday = isSameDay(date, today);
              return (
                <div
                  key={date.toISOString()}
                  onClick={() => {
                    const d = new Date(date);
                    d.setHours(hour, 0, 0, 0);
                    onCreateEvent(d);
                  }}
                  className={`relative min-h-[48px] md:min-h-[56px] min-w-0 p-0.5 border-l border-cyan-400/10 cursor-pointer hover:bg-cyan-400/10 ${
                    isToday ? 'bg-cyan-400/5' : ''
                  }`}
                >
                  {slots.map((slot) => (
                    <div
                      key={slot.id}
                      className="mb-0.5 truncate rounded border border-dashed px-1 text-[9px] md:text-[11px] text-white/70"
                      style={{ borderColor: slot.color || '#0099ff' }}
                    >
                      {slot.subject}
                    </div>
                  ))}
                  {cellOccs.map((o) => (
                    <div
                      key={o.key}
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEventSelect(o.event);
                      }}
                      className="mb-0.5 truncate rounded px-1 py-0.5 text-[10px] md:text-xs text-white hover:opacity-80"
                      style={{ backgroundColor: o.event.color || '#00bcd4' }}
                    >
                      {o.event.title}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
