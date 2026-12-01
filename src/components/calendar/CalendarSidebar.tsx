import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Grid3X3, Pencil, Plus, Settings, Trash2 } from 'lucide-react';
import { Calendar, Timetable } from '@/types/calendar';

interface CalendarSidebarProps {
  calendars: Calendar[];
  activeCalendarId: string;
  timetables: Timetable[];
  activeTimetableId?: string;
  onCalendarSelect: (calendarId: string) => void;
  onCreateCalendar: (calendar: Omit<Calendar, 'id' | 'createdAt'>) => void;
  onDeleteCalendar: (calendarId: string) => void;
  onTimetableSelect: (timetableId: string) => void;
  onCreateTimetable: () => void;
  onEditTimetable: (timetable: Timetable) => void;
  onOpenSettings: () => void;
}

const COLOR_OPTIONS = ['#00ff88', '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dda0dd', '#98d8c8'];

/** Calendar and timetable lists. A fixed column on desktop, a slide-out sheet on phones. */
export const CalendarSidebar: React.FC<CalendarSidebarProps> = ({
  calendars,
  activeCalendarId,
  timetables,
  activeTimetableId,
  onCalendarSelect,
  onCreateCalendar,
  onDeleteCalendar,
  onTimetableSelect,
  onCreateTimetable,
  onEditTimetable,
  onOpenSettings,
}) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCalendarName, setNewCalendarName] = useState('');
  const [newCalendarColor, setNewCalendarColor] = useState(COLOR_OPTIONS[0]);

  const handleCreateCalendar = () => {
    const name = newCalendarName.trim();
    if (!name) return;
    onCreateCalendar({ name, description: '', color: newCalendarColor, isDefault: false });
    setNewCalendarName('');
    setShowCreateForm(false);
  };

  return (
    <div className="h-full flex flex-col bg-slate-900/80 backdrop-blur-md text-white">
      <div className="p-4 border-b border-cyan-400/20">
        <p className="text-lg font-bold text-white">ChronoGrid</p>
        <p className="text-cyan-300/80 text-xs">Your data stays on this device</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Calendars */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-cyan-300">Calendars</h3>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowCreateForm((v) => !v)}
              className="h-8 w-8 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-400/10"
              aria-label="New calendar"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          {showCreateForm && (
            <div className="mb-3 p-3 bg-slate-800/70 rounded-lg border border-cyan-400/30">
              <Input
                placeholder="Calendar name"
                value={newCalendarName}
                onChange={(e) => setNewCalendarName(e.target.value)}
                className="mb-3 bg-slate-700/60 border-cyan-400/30 text-white"
                onKeyDown={(e) => e.key === 'Enter' && handleCreateCalendar()}
                autoFocus
              />
              <div className="flex flex-wrap gap-2 mb-3">
                {COLOR_OPTIONS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setNewCalendarColor(color)}
                    className={`w-7 h-7 rounded-full border-2 ${
                      newCalendarColor === color ? 'border-white' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={`Colour ${color}`}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleCreateCalendar} className="flex-1 bg-cyan-500 hover:bg-cyan-600">
                  Create
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setShowCreateForm(false)} className="text-cyan-400">
                  Cancel
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-1">
            {calendars.map((calendar) => (
              <div
                key={calendar.id}
                className={`group flex items-center rounded-lg transition-colors ${
                  activeCalendarId === calendar.id ? 'bg-cyan-400/20 ring-1 ring-cyan-400/50' : 'hover:bg-slate-800/70'
                }`}
              >
                <button
                  onClick={() => onCalendarSelect(calendar.id)}
                  className="flex-1 min-w-0 flex items-center gap-3 p-3 text-left"
                >
                  <span
                    className="w-3.5 h-3.5 shrink-0 rounded-full border-2 border-white/50"
                    style={{ backgroundColor: calendar.color }}
                  />
                  <span className="truncate font-medium">{calendar.name}</span>
                </button>
                {!calendar.isDefault && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      if (window.confirm(`Delete "${calendar.name}" and all of its events?`)) {
                        onDeleteCalendar(calendar.id);
                      }
                    }}
                    className="mr-1 h-8 w-8 text-slate-400 hover:text-red-400 hover:bg-red-400/10"
                    aria-label={`Delete ${calendar.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Timetables */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-cyan-300">Timetables</h3>
            <Button
              variant="ghost"
              size="icon"
              onClick={onCreateTimetable}
              className="h-8 w-8 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-400/10"
              aria-label="New timetable"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          {timetables.length === 0 && (
            <p className="text-sm text-slate-400 px-1">
              A timetable is a repeating weekly schedule, like classes or shifts.
            </p>
          )}

          <div className="space-y-1">
            {timetables.map((t) => (
              <div
                key={t.id}
                className={`flex items-center rounded-lg transition-colors ${
                  activeTimetableId === t.id ? 'bg-cyan-400/20 ring-1 ring-cyan-400/50' : 'hover:bg-slate-800/70'
                }`}
              >
                <button
                  onClick={() => onTimetableSelect(t.id)}
                  className="flex-1 min-w-0 flex items-center gap-3 p-3 text-left"
                >
                  <Grid3X3 className="w-4 h-4 shrink-0 text-cyan-400" />
                  <span className="truncate font-medium">{t.name}</span>
                  <span className="ml-auto text-xs text-slate-400 shrink-0">{t.slots.length}</span>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onEditTimetable(t)}
                  className="mr-1 h-8 w-8 text-slate-400 hover:text-cyan-300 hover:bg-cyan-400/10"
                  aria-label={`Edit ${t.name}`}
                >
                  <Pencil className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="p-3 border-t border-cyan-400/20 pb-safe">
        <Button
          variant="ghost"
          onClick={onOpenSettings}
          className="w-full justify-start text-cyan-300 hover:text-white hover:bg-cyan-400/10"
        >
          <Settings className="w-4 h-4 mr-2" />
          Settings
        </Button>
      </div>
    </div>
  );
};
