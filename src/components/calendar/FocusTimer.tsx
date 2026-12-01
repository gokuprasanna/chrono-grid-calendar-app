import React, { useEffect, useState } from 'react';
import { Timer, X } from 'lucide-react';
import { notify } from '@/hooks/useReminders';

export interface ActiveTimer {
  title: string;
  endsAt: number; // epoch ms
}

interface FocusTimerProps {
  timer: ActiveTimer;
  onDone: () => void;
}

const pad = (n: number) => n.toString().padStart(2, '0');

/** Floating countdown for an event's focus timer. Survives reloads (state lives in Index). */
export const FocusTimer: React.FC<FocusTimerProps> = ({ timer, onDone }) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const left = Math.max(0, Math.round((timer.endsAt - now) / 1000));

  useEffect(() => {
    if (left === 0) {
      void notify('Timer finished', timer.title);
      onDone();
    }
  }, [left, timer.title, onDone]);

  const h = Math.floor(left / 3600);
  const m = Math.floor((left % 3600) / 60);
  const s = left % 60;

  return (
    <div className="fixed left-4 bottom-safe-6 z-50 flex items-center gap-2 rounded-full bg-slate-900/90 border border-cyan-400/50 pl-3 pr-1 py-1 shadow-lg backdrop-blur">
      <Timer className="w-4 h-4 text-cyan-300" />
      <span className="max-w-[9rem] truncate text-sm text-white">{timer.title}</span>
      <span className="font-mono text-sm text-cyan-300 tabular-nums">
        {h > 0 ? `${h}:` : ''}{pad(m)}:{pad(s)}
      </span>
      <button
        onClick={onDone}
        className="rounded-full p-1.5 text-slate-400 hover:text-white hover:bg-white/10"
        aria-label="Stop timer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
