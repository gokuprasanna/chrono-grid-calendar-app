import React, { useMemo } from 'react';
import { addDays, endOfMonth, getWeek, isSameDay, isSameMonth, startOfMonth, startOfWeek } from 'date-fns';
import { CalendarEvent, CalendarSettings, Deadline } from '@/types/calendar';
import { deadlinesOn } from '@/lib/deadlines';
import { DeadlineChip } from './DeadlineChip';
import { WEEKDAY_SHORT, WeekStart, expandEvents, occursOn, orderedWeekdays } from '@/lib/dates';

interface MonthViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  settings: CalendarSettings;
  onEventSelect: (event: CalendarEvent) => void;
  onDaySelect: (date: Date) => void;
  deadlines?: Deadline[];
  onDeadlineSelect?: (deadline: Deadline) => void;
}

/** Month grid. Tapping a day opens it in Day view; tapping an event edits it. */
export const MonthView: React.FC<MonthViewProps> = ({
  currentDate,
  events,
  settings,
  onEventSelect,
  onDaySelect,
  deadlines = [],
  onDeadlineSelect = () => undefined,
}) => {
  const { weekStartsOn, showWeekends, showWeekNumbers } = settings;

  const weeks = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(currentDate), { weekStartsOn: weekStartsOn as WeekStart });
    const monthEnd = endOfMonth(currentDate);
    const rows: Date[][] = [];
    for (let cursor = gridStart; cursor <= monthEnd; cursor = addDays(cursor, 7)) {
      const week = Array.from({ length: 7 }, (_, i) => addDays(cursor, i));
      rows.push(showWeekends ? week : week.filter((d) => d.getDay() !== 0 && d.getDay() !== 6));
    }
    return rows;
  }, [currentDate, weekStartsOn, showWeekends]);

  const occurrences = useMemo(() => {
    const first = weeks[0][0];
    const lastWeek = weeks[weeks.length - 1];
    return expandEvents(events, first, addDays(lastWeek[lastWeek.length - 1], 1));
  }, [events, weeks]);

  const dayNames = orderedWeekdays(weekStartsOn, showWeekends).map((d) => WEEKDAY_SHORT[d]);
  const cols = dayNames.length;
  const gridTemplate = `${showWeekNumbers ? '2rem ' : ''}repeat(${cols}, minmax(0, 1fr))`;
  const today = new Date();

  return (
    <div className="p-2 md:p-4">
      <div className="bg-slate-900/40 backdrop-blur-sm rounded-lg border border-cyan-400/20 overflow-hidden">
        <div className="grid bg-slate-800/60" style={{ gridTemplateColumns: gridTemplate }}>
          {showWeekNumbers && <div className="py-2 text-center text-[10px] text-slate-400">Wk</div>}
          {dayNames.map((day) => (
            <div key={day} className="py-2 text-center text-xs md:text-sm text-cyan-300 font-medium">
              <span className="md:hidden">{day.charAt(0)}</span>
              <span className="hidden md:inline">{day}</span>
            </div>
          ))}
        </div>

        {weeks.map((week) => (
          <div key={week[0].toISOString()} className="grid" style={{ gridTemplateColumns: gridTemplate }}>
            {showWeekNumbers && (
              <div className="pt-1.5 text-center text-[10px] text-slate-500 border-b border-cyan-400/10">
                {getWeek(week[0], { weekStartsOn: weekStartsOn as WeekStart })}
              </div>
            )}
            {week.map((date) => {
              const dayOccs = occurrences.filter((o) => occursOn(o, date));
              const dayDeadlines = deadlinesOn(deadlines, date);
              const shownOccs = dayOccs.slice(0, Math.max(0, 3 - dayDeadlines.length));
              const hidden = dayDeadlines.length + dayOccs.length - Math.min(3, dayDeadlines.length) - shownOccs.length;
              const inMonth = isSameMonth(date, currentDate);
              const isToday = isSameDay(date, today);

              return (
                <button
                  key={date.toISOString()}
                  onClick={() => onDaySelect(date)}
                  className={`flex flex-col justify-start min-w-0 overflow-hidden min-h-[84px] md:min-h-[112px] p-1 md:p-2 text-left border-b border-r border-cyan-400/10 last:border-r-0 transition-colors hover:bg-cyan-400/10 ${
                    inMonth ? 'bg-slate-900/10' : 'bg-slate-950/30'
                  }`}
                >
                  <div className="flex justify-center md:justify-start mb-1">
                    <span
                      className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs md:text-sm font-medium ${
                        isToday
                          ? 'bg-cyan-400 text-slate-900'
                          : inMonth
                            ? 'text-white'
                            : 'text-slate-500'
                      }`}
                    >
                      {date.getDate()}
                    </span>
                  </div>

                  <div className="w-full min-w-0 space-y-0.5 md:space-y-1">
                    {dayDeadlines.slice(0, 3).map((d) => (
                      <DeadlineChip
                        key={d.id}
                        deadline={d}
                        onSelect={onDeadlineSelect}
                        compact
                        className="py-px text-[10px] leading-tight md:text-xs md:py-0.5"
                      />
                    ))}
                    {shownOccs.map((o) => (
                      <div
                        key={o.key}
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEventSelect(o.event);
                        }}
                        className="truncate rounded px-1 py-px text-[10px] leading-tight md:text-xs md:py-0.5 text-white hover:opacity-80"
                        style={{ backgroundColor: o.event.color || '#00bcd4' }}
                      >
                        {o.event.title}
                      </div>
                    ))}
                    {hidden > 0 && (
                      <div className="text-[10px] md:text-xs text-cyan-400 font-medium px-1">
                        +{hidden}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
