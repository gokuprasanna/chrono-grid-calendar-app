import React from 'react';
import { addDays, addMonths, addWeeks, format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Menu, Plus, Settings } from 'lucide-react';
import { ViewType, Calendar, Timetable } from '@/types/calendar';
import { getWeekDays } from '@/lib/dates';

interface CalendarHeaderProps {
  currentDate: Date;
  viewType: ViewType;
  weekStartsOn: number;
  showWeekends: boolean;
  activeCalendar?: Calendar;
  activeTimetable?: Timetable;
  onDateChange: (date: Date) => void;
  onViewChange: (view: ViewType) => void;
  onCreateEvent: () => void;
  onOpenMenu: () => void;
  onOpenSettings: () => void;
  /** Open deadlines that are overdue or due within a week (badge on the tab). */
  deadlinesDueSoon: number;
}

const VIEWS: { id: ViewType; label: string }[] = [
  { id: 'month', label: 'Month' },
  { id: 'week', label: 'Week' },
  { id: 'day', label: 'Day' },
  { id: 'timetable', label: 'Timetable' },
  { id: 'deadlines', label: 'Deadlines' },
];

/** Top bar: title, date navigation and the view switcher. */
export const CalendarHeader: React.FC<CalendarHeaderProps> = ({
  currentDate,
  viewType,
  weekStartsOn,
  showWeekends,
  activeCalendar,
  activeTimetable,
  onDateChange,
  onViewChange,
  onCreateEvent,
  onOpenMenu,
  onOpenSettings,
  deadlinesDueSoon,
}) => {
  const shift = (dir: 1 | -1) => {
    switch (viewType) {
      case 'month':
        return onDateChange(addMonths(currentDate, dir));
      case 'week':
        return onDateChange(addWeeks(currentDate, dir));
      case 'day':
        return onDateChange(addDays(currentDate, dir));
    }
  };

  const title = (() => {
    switch (viewType) {
      case 'month':
        return format(currentDate, 'MMM yyyy');
      case 'week': {
        const days = getWeekDays(currentDate, weekStartsOn, showWeekends);
        const first = days[0];
        const last = days[days.length - 1];
        if (first.getMonth() === last.getMonth()) {
          return `${format(first, 'MMM d')} – ${format(last, 'd')}`;
        }
        if (first.getFullYear() === last.getFullYear()) {
          return `${format(first, 'MMM d')} – ${format(last, 'MMM d')}`;
        }
        return `${format(first, 'MMM d, yy')} – ${format(last, 'MMM d, yy')}`;
      }
      case 'day':
        return format(currentDate, 'EEE, MMM d');
      case 'timetable':
        return activeTimetable?.name ?? 'Timetable';
      case 'deadlines':
        return 'Deadlines';
    }
  })();

  const subtitle =
    viewType === 'timetable'
      ? 'Weekly schedule'
      : viewType === 'deadlines'
        ? deadlinesDueSoon > 0
          ? `${deadlinesDueSoon} due within a week`
          : 'Nothing due this week'
        : activeCalendar?.name ?? 'Calendar';
  const canNavigate = viewType !== 'timetable' && viewType !== 'deadlines';

  return (
    <header className="pt-safe bg-slate-900/70 backdrop-blur-md border-b border-cyan-400/30 shrink-0">
      <div className="flex items-center gap-0.5 px-1.5 py-2 md:gap-2 md:px-4 md:py-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenMenu}
          className="md:hidden text-cyan-300 hover:text-white hover:bg-cyan-400/10"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </Button>

        <div className="min-w-0 flex-1 px-1">
          <h1 className="text-base md:text-xl font-bold text-white truncate">{title}</h1>
          <p className="text-xs md:text-sm text-cyan-300 truncate">{subtitle}</p>
        </div>

        {canNavigate && (
          <>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => shift(-1)}
              className="text-cyan-300 hover:text-white hover:bg-cyan-400/10"
              aria-label="Previous"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onDateChange(new Date())}
              className="border-cyan-400/50 bg-transparent text-cyan-300 hover:bg-cyan-400/10 hover:text-white h-8 px-2"
            >
              Today
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => shift(1)}
              className="text-cyan-300 hover:text-white hover:bg-cyan-400/10"
              aria-label="Next"
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </>
        )}

        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenSettings}
          className="text-cyan-300 hover:text-white hover:bg-cyan-400/10"
          aria-label="Settings"
        >
          <Settings className="w-5 h-5" />
        </Button>

        <Button
          onClick={onCreateEvent}
          className="hidden md:inline-flex ml-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          {viewType === 'deadlines' ? 'New Deadline' : 'New Event'}
        </Button>
      </div>

      <div className="px-2 pb-2 md:px-4 md:pb-3">
        <div className="grid grid-cols-5 bg-slate-800/70 rounded-lg p-1 md:inline-grid md:w-auto">
          {VIEWS.map((view) => (
            <button
              key={view.id}
              onClick={() => onViewChange(view.id)}
              className={`relative px-0.5 py-1.5 md:px-4 rounded-md text-xs min-[400px]:text-[13px] md:text-sm font-medium transition-colors ${
                viewType === view.id
                  ? 'bg-cyan-400 text-slate-900'
                  : 'text-cyan-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              {view.label}
              {view.id === 'deadlines' && deadlinesDueSoon > 0 && (
                <span
                  className="absolute -top-1 -right-0.5 min-w-4 h-4 rounded-full bg-amber-400 px-1 text-[10px] font-bold leading-4 text-slate-900"
                  aria-label={`${deadlinesDueSoon} due soon`}
                >
                  {deadlinesDueSoon}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
};
