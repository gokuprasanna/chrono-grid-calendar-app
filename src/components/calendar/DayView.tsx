import React, { useEffect, useMemo, useRef } from 'react';
import { addDays, isSameDay, startOfDay } from 'date-fns';
import { Timer } from 'lucide-react';
import { CalendarEvent, CalendarSettings, Deadline, Timetable } from '@/types/calendar';
import { deadlinesOn } from '@/lib/deadlines';
import { DeadlineChip } from './DeadlineChip';
import { expandEvents, formatHHmm, formatHour, occurrenceTimeLabel, occursOn } from '@/lib/dates';
import { scrollToRow, slotsAtHour } from '@/lib/timetable';

interface DayViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  settings: CalendarSettings;
  timetable?: Timetable;
  onEventSelect: (event: CalendarEvent) => void;
  onCreateEvent: (date: Date) => void;
  deadlines?: Deadline[];
  onDeadlineSelect?: (deadline: Deadline) => void;
}

const HOURS = Array.from({ length: 24 }, (_, h) => h);

/** Detailed single day. */
export const DayView: React.FC<DayViewProps> = ({
  currentDate,
  events,
  settings,
  timetable,
  onEventSelect,
  onCreateEvent,
  deadlines = [],
  onDeadlineSelect = () => undefined,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const dayStart = startOfDay(currentDate);
  const occurrences = useMemo(
    () => expandEvents(events, dayStart, addDays(dayStart, 1)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events, dayStart.getTime()],
  );
  const isToday = isSameDay(currentDate, new Date());
  const currentHour = new Date().getHours();
  const showSlots = settings.timetable.showInCalendar && timetable;
  const allDay = occurrences.filter((o) => o.event.allDay && occursOn(o, currentDate));
  const dayDeadlines = deadlinesOn(deadlines, currentDate);

  useEffect(() => {
    const target = isToday ? Math.max(0, currentHour - 1) : 7;
    scrollToRow(scrollRef.current, `[data-hour="${target}"]`);
  }, [isToday, currentHour, dayStart.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={scrollRef} className="relative h-full overflow-auto">
      {(allDay.length > 0 || dayDeadlines.length > 0) && (
        <div data-sticky className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur border-b border-cyan-400/20 p-2 space-y-1">
          {dayDeadlines.map((d) => (
            <DeadlineChip key={d.id} deadline={d} onSelect={onDeadlineSelect} className="gap-2 rounded-md px-3 py-1.5 text-sm font-medium" />
          ))}
          {allDay.map((o) => (
            <button
              key={o.key}
              onClick={() => onEventSelect(o.event)}
              className="block w-full truncate rounded-md px-3 py-1.5 text-left text-sm font-medium text-white"
              style={{ backgroundColor: o.event.color || '#00bcd4' }}
            >
              {o.event.title}
            </button>
          ))}
        </div>
      )}

      <div className="divide-y divide-cyan-400/10">
        {HOURS.map((hour) => {
          const hourOccs = occurrences.filter(
            (o) => !o.event.allDay && isSameDay(o.start, currentDate) && o.start.getHours() === hour,
          );
          const slots = showSlots ? slotsAtHour(timetable, currentDate.getDay(), hour) : [];
          const isCurrentHour = isToday && hour === currentHour;

          return (
            <div
              key={hour}
              data-hour={hour}
              className={`flex ${isCurrentHour ? 'bg-cyan-400/10' : ''}`}
            >
              <div className="w-16 md:w-20 shrink-0 pt-2 pr-2 text-right">
                <span className={`text-xs font-medium ${isCurrentHour ? 'text-cyan-300' : 'text-cyan-400/80'}`}>
                  {formatHour(hour, settings.timeFormat)}
                </span>
              </div>

              <div
                className="flex-1 min-w-0 min-h-[60px] p-1.5 space-y-1 border-l border-cyan-400/10 cursor-pointer hover:bg-cyan-400/5"
                onClick={() => {
                  const d = new Date(currentDate);
                  d.setHours(hour, 0, 0, 0);
                  onCreateEvent(d);
                }}
              >
                {slots.map((slot) => (
                  <div
                    key={slot.id}
                    className="rounded-md border border-dashed px-2 py-1 text-xs text-white/75"
                    style={{ borderColor: slot.color || '#0099ff' }}
                  >
                    <span className="font-medium">{slot.subject}</span>
                    <span className="opacity-70">
                      {' · '}
                      {formatHHmm(slot.startTime, settings.timeFormat)}–{formatHHmm(slot.endTime, settings.timeFormat)}
                      {slot.location ? ` · ${slot.location}` : ''}
                    </span>
                  </div>
                ))}

                {hourOccs.map((o) => (
                  <div
                    key={o.key}
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEventSelect(o.event);
                    }}
                    className="rounded-lg px-3 py-2 text-white hover:opacity-90"
                    style={{ backgroundColor: o.event.color || '#00bcd4' }}
                  >
                    <div className="font-medium truncate">{o.event.title}</div>
                    <div className="text-xs opacity-90 flex items-center gap-2">
                      <span>{occurrenceTimeLabel(o, settings.timeFormat)}</span>
                      {o.event.hasTimer && (
                        <span className="inline-flex items-center gap-0.5">
                          <Timer className="w-3 h-3" />
                          {o.event.timerDuration ?? 0}m
                        </span>
                      )}
                    </div>
                    {o.event.description && (
                      <div className="text-xs opacity-80 mt-0.5 line-clamp-2">{o.event.description}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
