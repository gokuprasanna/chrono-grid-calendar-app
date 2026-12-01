import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Timetable } from '@/types/calendar';

interface TimetableModalProps {
  timetable?: Timetable | null;
  onSave: (data: { name: string; description?: string }) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const fieldClass = 'bg-slate-700/60 border-cyan-400/30 text-white placeholder:text-white/40';

/** Name/describe a timetable. Slots are edited directly on the timetable grid. */
export const TimetableModal: React.FC<TimetableModalProps> = ({ timetable, onSave, onDelete, onClose }) => {
  const [name, setName] = useState(timetable?.name ?? '');
  const [description, setDescription] = useState(timetable?.description ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), description: description.trim() || undefined });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="bg-slate-800 border-cyan-400/30 text-white"
        onOpenAutoFocus={(e) => timetable && e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-cyan-300">{timetable ? 'Edit timetable' : 'New timetable'}</DialogTitle>
          <DialogDescription className="text-slate-400">
            {timetable ? `${timetable.slots.length} slots` : 'You can add slots on the timetable grid afterwards.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="tt-name" className="text-cyan-300">Name</Label>
            <Input
              id="tt-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Spring semester"
              className={fieldClass}
              autoFocus={!timetable}
            />
          </div>
          <div>
            <Label htmlFor="tt-desc" className="text-cyan-300">Description</Label>
            <Textarea
              id="tt-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional"
              rows={2}
              className={fieldClass}
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            {onDelete && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => window.confirm(`Delete "${timetable?.name}" and all its slots?`) && onDelete()}
              >
                Delete
              </Button>
            )}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="ghost" onClick={onClose} className="text-cyan-300 hover:text-white">
                Cancel
              </Button>
              <Button type="submit" disabled={!name.trim()} className="bg-cyan-500 hover:bg-cyan-600 text-slate-900">
                Save
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
