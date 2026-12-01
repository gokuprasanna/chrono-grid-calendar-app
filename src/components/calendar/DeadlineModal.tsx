import React, { useState } from 'react';
import { addDays, format } from 'date-fns';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Deadline, DeadlineKind, DeadlinePriority, DeadlineStatus } from '@/types/calendar';
import { fromInput, toDateInput } from '@/lib/dates';
import { DEADLINE_KINDS } from '@/lib/deadlines';

export type DeadlineDraft = Omit<Deadline, 'id' | 'createdAt'>;

interface DeadlineModalProps {
  deadline?: Deadline | null;
  /** Suggested due day for a new deadline. */
  initialDue?: Date;
  onSave: (draft: DeadlineDraft) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const fieldClass = 'bg-slate-700/60 border-cyan-400/30 text-white';
const selectClass = `h-10 w-full rounded-md border px-3 ${fieldClass}`;

const PRIORITIES: { id: DeadlinePriority; label: string }[] = [
  { id: 'low', label: 'Low' },
  { id: 'normal', label: 'Normal' },
  { id: 'high', label: 'High' },
];

/** Create or edit a deadline. */
export const DeadlineModal: React.FC<DeadlineModalProps> = ({ deadline, initialDue, onSave, onDelete, onClose }) => {
  const initial = deadline ? new Date(deadline.due) : initialDue ?? addDays(new Date(), 7);
  const [title, setTitle] = useState(deadline?.title ?? '');
  const [kind, setKind] = useState<DeadlineKind>(deadline?.kind ?? 'paper');
  const [date, setDate] = useState(toDateInput(initial));
  const [hasTime, setHasTime] = useState(deadline?.hasTime ?? false);
  const [time, setTime] = useState(deadline?.hasTime ? format(initial, 'HH:mm') : '17:00');
  const [priority, setPriority] = useState<DeadlinePriority>(deadline?.priority ?? 'normal');
  const [status, setStatus] = useState<DeadlineStatus>(deadline?.status ?? 'todo');
  const [link, setLink] = useState(deadline?.link ?? '');
  const [notes, setNotes] = useState(deadline?.notes ?? '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('Give the deadline a name.');
    if (!date) return setError('Pick a due date.');
    const due = fromInput(`${date}T${hasTime ? time || '17:00' : '23:59'}`);
    if (isNaN(due.getTime())) return setError('That due date is not valid.');

    let url = link.trim();
    if (url && !/^[a-z][a-z0-9+.-]*:/i.test(url)) url = `https://${url}`;

    onSave({
      title: title.trim(),
      kind,
      due: due.toISOString(),
      hasTime,
      priority,
      status,
      link: url || undefined,
      notes: notes.trim() || undefined,
      completedAt:
        status === 'done' ? deadline?.completedAt ?? new Date().toISOString() : undefined,
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="bg-slate-800 border-cyan-400/30 text-white"
        onOpenAutoFocus={(e) => deadline && e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-cyan-300">{deadline ? 'Edit deadline' : 'New deadline'}</DialogTitle>
          <DialogDescription className="sr-only">Deadline details</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <Label htmlFor="dl-title" className="text-cyan-300">What's due</Label>
            <Input
              id="dl-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. NeurIPS full paper"
              className={fieldClass}
              autoFocus={!deadline}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="dl-kind" className="text-cyan-300">Type</Label>
              <select id="dl-kind" value={kind} onChange={(e) => setKind(e.target.value as DeadlineKind)} className={selectClass}>
                {DEADLINE_KINDS.map((k) => (
                  <option key={k.id} value={k.id}>{k.label}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="dl-status" className="text-cyan-300">Status</Label>
              <select id="dl-status" value={status} onChange={(e) => setStatus(e.target.value as DeadlineStatus)} className={selectClass}>
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done / submitted</option>
              </select>
            </div>
          </div>

          <div>
            <Label htmlFor="dl-date" className="text-cyan-300">Due</Label>
            <Input id="dl-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} />
          </div>

          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="dl-hasTime" className="text-cyan-300">Specific time</Label>
            <div className="flex items-center gap-3">
              {hasTime && (
                <Input
                  id="dl-time"
                  type="time"
                  aria-label="Due time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className={`w-32 ${fieldClass}`}
                />
              )}
              <Switch id="dl-hasTime" checked={hasTime} onCheckedChange={setHasTime} />
            </div>
          </div>
          {hasTime && (
            <p className="-mt-2 text-xs text-slate-400">
              In this device's time zone. Convert "AoE" deadlines (UTC−12) to your local time.
            </p>
          )}

          <div>
            <Label className="text-cyan-300">Priority</Label>
            <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-700/60 p-1">
              {PRIORITIES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPriority(p.id)}
                  className={`rounded-md py-1.5 text-sm font-medium ${
                    priority === p.id
                      ? p.id === 'high'
                        ? 'bg-red-400 text-slate-900'
                        : 'bg-cyan-400 text-slate-900'
                      : 'text-cyan-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="dl-link" className="text-cyan-300">Link (optional)</Label>
            <Input
              id="dl-link"
              type="url"
              inputMode="url"
              autoCapitalize="none"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Submission portal, course page…"
              className={fieldClass}
            />
          </div>

          <div>
            <Label htmlFor="dl-notes" className="text-cyan-300">Notes</Label>
            <Textarea id="dl-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={fieldClass} />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex items-center gap-2 pt-2">
            {onDelete && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => window.confirm('Delete this deadline?') && onDelete()}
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
                {deadline ? 'Save' : 'Add'}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
