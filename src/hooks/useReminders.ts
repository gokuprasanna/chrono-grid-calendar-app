import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import type { CalendarEvent, CalendarSettings } from '@/types/calendar';
import { expandEvents, formatTime } from '@/lib/dates';

const FIRED_KEY = 'chronogrid_fired_reminders';
const CHECK_EVERY_MS = 30_000;

/** Show a toast, plus a system notification when the user has allowed them. */
export async function notify(title: string, body: string) {
  toast(title, { description: body, duration: 10_000 });
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    // iOS only supports notifications through the service worker.
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.showNotification(title, { body, icon: 'pwa-192x192.png', tag: title });
    } else {
      new Notification(title, { body });
    }
  } catch {
    /* the toast is enough */
  }
}

function loadFired(): string[] {
  try {
    return JSON.parse(localStorage.getItem(FIRED_KEY) ?? '[]');
  } catch {
    return [];
  }
}

/**
 * Remind about upcoming timed events while the app is open.
 * (A web app can't schedule alerts while it is closed without a push server.)
 */
export function useReminders(events: CalendarEvent[], settings: CalendarSettings) {
  const eventsRef = useRef(events);
  eventsRef.current = events;
  const { enabled, defaultReminder } = settings.notifications;
  const timeFormat = settings.timeFormat;

  useEffect(() => {
    if (!enabled) return;

    const check = () => {
      const now = Date.now();
      const lead = defaultReminder * 60_000;
      const upcoming = expandEvents(eventsRef.current, new Date(now - 60_000), new Date(now + lead + 60_000));
      const fired = new Set(loadFired());
      let changed = false;

      for (const o of upcoming) {
        if (o.event.allDay) continue;
        const start = o.start.getTime();
        const remindAt = start - lead;
        if (now < remindAt || now > start + 60_000 || fired.has(o.key)) continue;
        fired.add(o.key);
        changed = true;
        const when = defaultReminder === 0 || now >= start ? 'Starting now' : `At ${formatTime(o.start, timeFormat)}`;
        void notify(o.event.title, when);
      }

      if (changed) localStorage.setItem(FIRED_KEY, JSON.stringify([...fired].slice(-300)));
    };

    check();
    const id = window.setInterval(check, CHECK_EVERY_MS);
    const onVisible = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, defaultReminder, timeFormat]);
}
