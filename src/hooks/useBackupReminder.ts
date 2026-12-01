import { useCallback, useEffect, useState } from 'react';
import { differenceInCalendarDays } from 'date-fns';

const LAST_KEY = 'chronogrid_last_backup';
const FIRST_SEEN_KEY = 'chronogrid_first_seen';
const SNOOZE_KEY = 'chronogrid_backup_snooze';

export const BACKUP_EVERY_DAYS = 7;
const SNOOZE_DAYS = 2;

const readDate = (key: string): Date | null => {
  const v = localStorage.getItem(key);
  const d = v ? new Date(v) : null;
  return d && !isNaN(d.getTime()) ? d : null;
};

/**
 * Tracks when the user last exported a backup and whether to nudge them.
 * The clock starts on first launch, so a new install isn't nagged at once.
 */
export function useBackupReminder(hasData: boolean, enabled: boolean) {
  const [lastBackup, setLastBackup] = useState<Date | null>(() => readDate(LAST_KEY));
  const [snoozeUntil, setSnoozeUntil] = useState<Date | null>(() => readDate(SNOOZE_KEY));
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!localStorage.getItem(FIRST_SEEN_KEY)) localStorage.setItem(FIRST_SEEN_KEY, new Date().toISOString());

    // Ask the browser not to clear our storage when the device is low on space.
    void navigator.storage?.persist?.().catch(() => undefined);

    // Re-check when the app comes back to the foreground (it can stay open for days).
    const onVisible = () => document.visibilityState === 'visible' && setNow(new Date());
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const since = lastBackup ?? readDate(FIRST_SEEN_KEY) ?? now;
  const daysSince = differenceInCalendarDays(now, since);
  const snoozed = snoozeUntil !== null && snoozeUntil > now;
  const due = enabled && hasData && !snoozed && daysSince >= BACKUP_EVERY_DAYS;

  const markBackedUp = useCallback(() => {
    const d = new Date();
    localStorage.setItem(LAST_KEY, d.toISOString());
    localStorage.removeItem(SNOOZE_KEY);
    setLastBackup(d);
    setSnoozeUntil(null);
    setNow(d);
  }, []);

  const snooze = useCallback(() => {
    const until = new Date(Date.now() + SNOOZE_DAYS * 86_400_000);
    localStorage.setItem(SNOOZE_KEY, until.toISOString());
    setSnoozeUntil(until);
  }, []);

  return { due, lastBackup, daysSinceBackup: lastBackup ? daysSince : null, markBackedUp, snooze };
}
