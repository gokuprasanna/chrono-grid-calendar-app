import React, { useState } from 'react';
import { addHours, endOfDay, startOfDay } from 'date-fns';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Timer } from 'lucide-react';
import { CalendarEvent, RecurrenceRule } from '@/types/calendar';
import { WEEKDAY_SHORT, fromInput, toDateInput, toDateTimeInput } from '@/lib/dates';

export type EventDraft = Omit<CalendarEvent, 'id' | 'createdAt' | 'calendarId'>;

interface EventModalProps {
  event?: CalendarEvent | null;
  /** Suggested start for a new event (the tapped hour or day). */
  initialStart?: Date;
  onSave: (eventData: EventDraft) => void;
  onDelete?: () => void;
  onStartTimer?: (event: CalendarEvent) => void;
  onClose: () => void;
}

type Repeat = 'none' | RecurrenceRule['frequency'];

const COLOR_OPTIONS = ['#00bcd4', '#4caf50', '#ff9800', '#f44336', '#9c27b0', '#3f51b5', '#795548', '#607d8b'];
const UNIT: Record<RecurrenceRule['frequency'], string> = { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year' };

const fieldClass = 'bg-slate-700/60 border-cyan-400/30 text-white';
const selectClass = `h-10 w-full rounded-md border px-3 ${fieldClass}`;

/** Create or edit an event. For recurring events, edits apply to the whole series. */
export const EventModal: React.FC<EventModalProps> = ({ event, initialStart, onSave, onDelete, onStartTimer, onClose }) => {
  const [title, setTitle] = useState(event?.title ?? '');
  const [description, setDescription] = useState(event?.description ?? '');
  const [allDay, setAllDay] = useState(event?.allDay ?? false);
  const [start, setStart] = useState<Date>(() => {
    if (event) return new Date(event.startTime);
    return initialStart ?? addHours(new Date(), 1);
  });
  const [end, setEnd] = useState<Date>(() => {
    if (event) return new Date(event.endTime);
    return addHours(initialStart ?? addHours(new Date(), 1), 1);
  });
  const [color, setColor] = useState(event?.color ?? COLOR_OPTIONS[0]);
  const [hasTimer, setHasTimer] = useState(event?.hasTimer ?? false);
  const [timerDuration, setTimerDuration] = useState(event?.timerDuration ?? 25);
  const rule = event?.isRecurring ? event.recurrenceRule : undefined;
  const [repeat, setRepeat] = useState<Repeat>(rule?.frequency ?? 'none');
  const [interval, setRepeatInterval] = useState(rule?.interval ?? 1);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(rule?.daysOfWeek ?? [start.getDay()]);
  const [repeatUntil, setRepeatUntil] = useState(rule?.endDate ?? '');
  const [error, setError] = useState('');

  // Keep the event's length when the start moves.
  const changeStart = (value: string) => {
    if (!value) return;
    const next = fromInput(value);
    const length = end.getTime() - start.getTime();
    setStart(next);
    setEnd(new Date(next.getTime() + Math.max(length, 0)));
  };

  const changeEnd = (value: string) => {
    if (value) setEnd(fromInput(value));
  };

  const toggleDay = (d: number) =>
    setDaysOfWeek((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('Give the event a title.');

    const startTime = allDay ? startOfDay(start) : start;
    const endTime = allDay ? endOfDay(end) : end;
    if (endTime < startTime) return setError('The event ends before it starts.');
    if (repeat === 'weekly' && daysOfWeek.length === 0) return setError('Pick at least one day to repeat on.');

    onSave({
      title: title.trim(),
      description: description.trim() || undefined,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      allDay,
      color,
      hasTimer,
      timerDuration: hasTimer ? timerDuration : undefined,
      isRecurring: repeat !== 'none',
      recurrenceRule:
        repeat === 'none'
          ? undefined
          : {
              frequency: repeat,
              interval: Math.max(1, interval),
              daysOfWeek: repeat === 'weekly' ? daysOfWeek : undefined,
              endDate: repeatUntil || undefined,
            },
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="bg-slate-800 border-cyan-400/30 text-white"
        onOpenAutoFocus={(e) => event && e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-cyan-300">{event ? 'Edit event' : 'New event'}</DialogTitle>
          <DialogDescription className="sr-only">Event details</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="title" className="text-cyan-300">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What's happening?"
              className={fieldClass}
              autoFocus={!event}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="allDay" className="text-cyan-300">All day</Label>
            <Switch id="allDay" checked={allDay} onCheckedChange={setAllDay} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="start" className="text-cyan-300">Starts</Label>
              <Input
                id="start"
                type={allDay ? 'date' : 'datetime-local'}
                value={allDay ? toDateInput(start) : toDateTimeInput(start)}
                onChange={(e) => changeStart(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div>
              <Label htmlFor="end" className="text-cyan-300">Ends</Label>
              <Input
                id="end"
                type={allDay ? 'date' : 'datetime-local'}
                value={allDay ? toDateInput(end) : toDateTimeInput(end)}
                onChange={(e) => changeEnd(e.target.value)}
                className={fieldClass}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="repeat" className="text-cyan-300">Repeat</Label>
            <select
              id="repeat"
              value={repeat}
              onChange={(e) => setRepeat(e.target.value as Repeat)}
              className={selectClass}
            >
              <option value="none">Never</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          {repeat !== 'none' && (
            <div className="space-y-3 rounded-lg border border-cyan-400/20 p-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-cyan-300">Every</span>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={99}
                  value={interval}
                  onChange={(e) => setRepeatInterval(parseInt(e.target.value) || 1)}
                  className={`w-20 ${fieldClass}`}
                />
                <span className="text-cyan-300">{UNIT[repeat]}{interval > 1 ? 's' : ''}</span>
              </div>

              {repeat === 'weekly' && (
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAY_SHORT.map((name, d) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleDay(d)}
                      className={`h-9 w-11 rounded-md text-xs font-medium ${
                        daysOfWeek.includes(d) ? 'bg-cyan-400 text-slate-900' : 'bg-slate-700/60 text-cyan-300'
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}

              <div>
                <Label htmlFor="until" className="text-cyan-300 text-xs">Until (optional)</Label>
                <Input
                  id="until"
                  type="date"
                  value={repeatUntil}
                  min={toDateInput(start)}
                  onChange={(e) => setRepeatUntil(e.target.value)}
                  className={fieldClass}
                />
              </div>
              {event?.isRecurring && (
                <p className="text-xs text-slate-400">Changes apply to every occurrence.</p>
              )}
            </div>
          )}

          <div>
            <Label htmlFor="description" className="text-cyan-300">Notes</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className={fieldClass}
            />
          </div>

          <div>
            <Label className="text-cyan-300">Colour</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full border-2 ${color === c ? 'border-white' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                  aria-label={`Colour ${c}`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="hasTimer" className="text-cyan-300">Focus timer</Label>
              <Switch id="hasTimer" checked={hasTimer} onCheckedChange={setHasTimer} />
            </div>
            {hasTimer && (
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={480}
                  value={timerDuration}
                  onChange={(e) => setTimerDuration(parseInt(e.target.value) || 25)}
                  className={`w-24 ${fieldClass}`}
                />
                <span className="text-sm text-cyan-300">minutes</span>
                {event && onStartTimer && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onStartTimer({ ...event, hasTimer: true, timerDuration })}
                    className="ml-auto border-cyan-400/50 bg-transparent text-cyan-300 hover:bg-cyan-400/10"
                  >
                    <Timer className="w-4 h-4 mr-1" />
                    Start now
                  </Button>
                )}
              </div>
            )}
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex items-center gap-2 pt-2">
            {onDelete && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  const msg = event?.isRecurring ? 'Delete every occurrence of this event?' : 'Delete this event?';
                  if (window.confirm(msg)) onDelete();
                }}
              >
                Delete
              </Button>
            )}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="ghost" onClick={onClose} className="text-cyan-300 hover:text-white">
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white"
              >
                {event ? 'Save' : 'Add'}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
