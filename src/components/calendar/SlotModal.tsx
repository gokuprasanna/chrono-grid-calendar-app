import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TimetableSlot } from '@/types/calendar';
import { WEEKDAY_LONG, hhmmToMinutes } from '@/lib/dates';
import { SLOT_COLORS } from '@/lib/timetable';

interface SlotModalProps {
  slot: TimetableSlot | Omit<TimetableSlot, 'id'>;
  onSave: (slot: Omit<TimetableSlot, 'id'>) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const fieldClass = 'bg-slate-700/60 border-cyan-400/30 text-white';

/** Add or edit one timetable slot. */
export const SlotModal: React.FC<SlotModalProps> = ({ slot, onSave, onDelete, onClose }) => {
  const [day, setDay] = useState(slot.day);
  const [startTime, setStartTime] = useState(slot.startTime);
  const [endTime, setEndTime] = useState(slot.endTime);
  const [subject, setSubject] = useState(slot.subject);
  const [location, setLocation] = useState(slot.location ?? '');
  const [instructor, setInstructor] = useState(slot.instructor ?? '');
  const [color, setColor] = useState(slot.color ?? SLOT_COLORS[0]);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return setError('Give the slot a name.');
    if (hhmmToMinutes(endTime) <= hhmmToMinutes(startTime)) return setError('The slot ends before it starts.');
    onSave({
      day,
      startTime,
      endTime,
      subject: subject.trim(),
      location: location.trim() || undefined,
      instructor: instructor.trim() || undefined,
      color,
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="bg-slate-800 border-cyan-400/30 text-white"
        onOpenAutoFocus={(e) => onDelete && e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-cyan-300">{onDelete ? 'Edit slot' : 'New slot'}</DialogTitle>
          <DialogDescription className="sr-only">Timetable slot details</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="subject" className="text-cyan-300">Name</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Linear Algebra"
              className={fieldClass}
              autoFocus={!onDelete}
            />
          </div>

          <div>
            <Label htmlFor="day" className="text-cyan-300">Day</Label>
            <select
              id="day"
              value={day}
              onChange={(e) => setDay(parseInt(e.target.value))}
              className={`h-10 w-full rounded-md border px-3 ${fieldClass}`}
            >
              {WEEKDAY_LONG.map((name, i) => (
                <option key={name} value={i}>{name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="slot-start" className="text-cyan-300">Starts</Label>
              <Input id="slot-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={fieldClass} />
            </div>
            <div>
              <Label htmlFor="slot-end" className="text-cyan-300">Ends</Label>
              <Input id="slot-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={fieldClass} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="location" className="text-cyan-300">Location</Label>
              <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Room 101" className={fieldClass} />
            </div>
            <div>
              <Label htmlFor="instructor" className="text-cyan-300">With</Label>
              <Input id="instructor" value={instructor} onChange={(e) => setInstructor(e.target.value)} placeholder="Dr. Smith" className={fieldClass} />
            </div>
          </div>

          <div>
            <Label className="text-cyan-300">Colour</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {SLOT_COLORS.map((c) => (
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

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex items-center gap-2 pt-2">
            {onDelete && (
              <Button type="button" variant="destructive" onClick={onDelete}>
                Delete
              </Button>
            )}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="ghost" onClick={onClose} className="text-cyan-300 hover:text-white">
                Cancel
              </Button>
              <Button type="submit" className="bg-cyan-500 hover:bg-cyan-600 text-slate-900">
                Save
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
