import React, { useEffect, useMemo, useRef } from 'react';
import { MapPin, Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CalendarSettings, Timetable, TimetableSlot } from '@/types/calendar';
import { WEEKDAY_SHORT, formatHHmm, formatHour, hhmmToMinutes, orderedWeekdays } from '@/lib/dates';
import { scrollToRow } from '@/lib/timetable';

interface TimetableViewProps {
  timetable?: Timetable;
  settings: CalendarSettings;
  onCreateTimetable: () => void;
  onEditTimetable: (timetable: Timetable) => void;
  onAddSlot: (day: number, hour: number) => void;
  onEditSlot: (slot: TimetableSlot) => void;
}

const ROW_PX = 52; // height of one hour
const HOURS = Array.from({ length: 24 }, (_, h) => h);

/** Weekly timetable grid. Tap an empty hour to add a slot, tap a slot to edit it. */
export const TimetableView: React.FC<TimetableViewProps> = ({
  timetable,
  settings,
  onCreateTimetable,
  onEditTimetable,
  onAddSlot,
  onEditSlot,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const days = orderedWeekdays(settings.weekStartsOn, settings.showWeekends);
  const gridTemplate = `3rem repeat(${days.length}, minmax(0, 1fr))`;

  // Scroll to the first slot of the week (or 8 AM when empty).
  const firstHour = useMemo(() => {
    if (!timetable || timetable.slots.length === 0) return 8;
    return Math.floor(Math.min(...timetable.slots.map((s) => hhmmToMinutes(s.startTime))) / 60);
  }, [timetable]);

  useEffect(() => {
    scrollToRow(scrollRef.current, `[data-hour="${firstHour}"]`);
  }, [firstHour, timetable?.id]);

  if (!timetable) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="max-w-sm text-center space-y-4">
          <p className="text-white text-lg font-semibold">No timetable yet</p>
          <p className="text-slate-300 text-sm">
            Set up a repeating weekly schedule (classes, shifts, gym) and optionally show it inside your calendar.
          </p>
          <Button onClick={onCreateTimetable} className="bg-cyan-500 hover:bg-cyan-600 text-slate-900">
            <Plus className="w-4 h-4 mr-2" />
            Create timetable
          </Button>
        </div>
      </div>
    );
  }

  const slotsByDay = (day: number) => timetable.slots.filter((s) => s.day === day);

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-cyan-400/20 bg-slate-900/40">
        <p className="flex-1 min-w-0 truncate text-sm text-slate-300">
          {timetable.slots.length === 0 ? 'Tap an hour to add your first slot' : `${timetable.slots.length} slots`}
        </p>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onEditTimetable(timetable)}
          className="text-cyan-300 hover:text-white hover:bg-cyan-400/10"
        >
          <Pencil className="w-4 h-4 mr-1" />
          Edit
        </Button>
        <Button
          size="sm"
          onClick={() => onAddSlot(days[0] === 0 && days.length > 1 ? days[1] : days[0], 9)}
          className="bg-cyan-500 hover:bg-cyan-600 text-slate-900"
        >
          <Plus className="w-4 h-4 mr-1" />
          Slot
        </Button>
      </div>

      <div ref={scrollRef} className="relative flex-1 overflow-auto">
        <div data-sticky className="sticky top-0 z-20 grid bg-slate-900/95 backdrop-blur border-b border-cyan-400/20" style={{ gridTemplateColumns: gridTemplate }}>
          <div />
          {days.map((d) => (
            <div key={d} className="py-2 text-center text-xs font-medium uppercase text-cyan-300">
              {WEEKDAY_SHORT[d]}
            </div>
          ))}
        </div>

        <div className="grid" style={{ gridTemplateColumns: gridTemplate }}>
          {/* Hour labels */}
          <div>
            {HOURS.map((h) => (
              <div
                key={h}
                data-hour={h}
                className="pr-1 pt-0.5 text-right text-[10px] md:text-xs text-cyan-400/80 border-b border-cyan-400/10"
                style={{ height: ROW_PX }}
              >
                {formatHour(h, settings.timeFormat)}
              </div>
            ))}
          </div>

          {/* Day columns */}
          {days.map((day) => (
            <div key={day} className="relative border-l border-cyan-400/10 min-w-0">
              {HOURS.map((h) => (
                <button
                  key={h}
                  onClick={() => onAddSlot(day, h)}
                  className="block w-full border-b border-cyan-400/10 hover:bg-cyan-400/10"
                  style={{ height: ROW_PX }}
                  aria-label={`Add slot ${WEEKDAY_SHORT[day]} ${formatHour(h, settings.timeFormat)}`}
                />
              ))}

              {slotsByDay(day).map((slot) => {
                const start = hhmmToMinutes(slot.startTime);
                const end = Math.max(start + 15, hhmmToMinutes(slot.endTime));
                return (
                  <button
                    key={slot.id}
                    onClick={() => onEditSlot(slot)}
                    className="absolute inset-x-0.5 flex flex-col justify-start overflow-hidden rounded-md p-1 text-left text-white shadow hover:brightness-110"
                    style={{
                      top: (start / 60) * ROW_PX,
                      height: ((end - start) / 60) * ROW_PX - 2,
                      backgroundColor: slot.color || '#0099ff',
                    }}
                  >
                    <div className="[overflow-wrap:anywhere] text-[10px] md:text-xs font-semibold leading-tight">{slot.subject}</div>
                    <div className="hidden md:block truncate text-[11px] opacity-80">
                      {formatHHmm(slot.startTime, settings.timeFormat)}–{formatHHmm(slot.endTime, settings.timeFormat)}
                    </div>
                    {slot.location && (
                      <div className="truncate text-[9px] md:text-[11px] opacity-80 flex items-center gap-0.5">
                        <MapPin className="hidden md:inline w-3 h-3 shrink-0" />
                        {slot.location}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
