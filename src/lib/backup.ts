import type { Calendar, CalendarEvent, CalendarSettings, Deadline, Timetable } from '@/types/calendar';
import { toDateInput } from '@/lib/dates';

export interface BackupData {
  app: 'chronogrid';
  version: 1;
  exportedAt: string;
  calendars: Calendar[];
  events: CalendarEvent[];
  timetables: Timetable[];
  deadlines?: Deadline[]; // missing in backups made before deadlines existed
  settings: CalendarSettings;
}

export function makeBackup(data: Omit<BackupData, 'app' | 'version' | 'exportedAt'>): BackupData {
  return { app: 'chronogrid', version: 1, exportedAt: new Date().toISOString(), ...data };
}

/** Validate an imported file. Throws a readable message on bad input. */
export function parseBackup(text: string): BackupData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  const b = raw as Partial<BackupData>;
  if (!b || b.app !== 'chronogrid') throw new Error('That file is not a ChronoGrid backup.');
  if (!Array.isArray(b.calendars) || !Array.isArray(b.events) || !Array.isArray(b.timetables) || !b.settings) {
    throw new Error('The backup is missing data.');
  }
  if (b.deadlines !== undefined && !Array.isArray(b.deadlines)) throw new Error('The backup is missing data.');
  return b as BackupData;
}

/**
 * Hand the backup to the user. On iPhone the share sheet is the reliable
 * way to save a file (to Files, AirDrop, Mail...); elsewhere, download it.
 * Resolves true if the file was handed off, false if the user cancelled.
 * Call it straight from a tap: Safari only opens the share sheet then.
 */
export async function shareBackup(backup: BackupData): Promise<boolean> {
  const name = `chronogrid-backup-${toDateInput(new Date(backup.exportedAt))}.json`;
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'ChronoGrid backup' });
      return true;
    } catch (err) {
      if ((err as DOMException).name === 'AbortError') return false;
      // fall through to download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
