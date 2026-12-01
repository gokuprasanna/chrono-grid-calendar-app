import React from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface BackupBannerProps {
  daysSinceBackup: number | null;
  onBackup: () => void;
  onDismiss: () => void;
}

/** Weekly nudge to save a backup. One tap opens the iOS share sheet. */
export const BackupBanner: React.FC<BackupBannerProps> = ({ daysSinceBackup, onBackup, onDismiss }) => (
  <div className="mx-2 mt-2 md:mx-4 flex items-center gap-3 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2">
    <ShieldCheck className="h-5 w-5 shrink-0 text-amber-300" />
    <div className="min-w-0 flex-1 text-sm">
      <div className="font-medium text-white">Time for a backup</div>
      <div className="text-xs text-amber-100/80">
        {daysSinceBackup === null ? 'You haven’t saved one yet.' : `Last one was ${daysSinceBackup} days ago.`}
      </div>
    </div>
    <button
      onClick={onBackup}
      className="shrink-0 rounded-md bg-amber-400 px-3 py-1.5 text-sm font-semibold text-slate-900 active:scale-95"
    >
      Back up
    </button>
    <button
      onClick={onDismiss}
      className="shrink-0 rounded-md p-1.5 text-amber-200/70 hover:text-white"
      aria-label="Remind me later"
    >
      <X className="h-4 w-4" />
    </button>
  </div>
);
