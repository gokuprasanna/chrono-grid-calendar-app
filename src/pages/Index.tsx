import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { addHours, isSameDay, setHours, startOfHour } from 'date-fns';
import { Plus } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { CalendarHeader } from '@/components/calendar/CalendarHeader';
import { CalendarSidebar } from '@/components/calendar/CalendarSidebar';
import { MonthView } from '@/components/calendar/MonthView';
import { WeekView } from '@/components/calendar/WeekView';
import { DayView } from '@/components/calendar/DayView';
import { TimetableView } from '@/components/calendar/TimetableView';
import { EventDraft, EventModal } from '@/components/calendar/EventModal';
import { SettingsModal } from '@/components/calendar/SettingsModal';
import { TimetableModal } from '@/components/calendar/TimetableModal';
import { SlotModal } from '@/components/calendar/SlotModal';
import { DeadlinesView } from '@/components/calendar/DeadlinesView';
import { DeadlineDraft, DeadlineModal } from '@/components/calendar/DeadlineModal';
import { dueWithin } from '@/lib/deadlines';
import { useDeadlineReminders } from '@/hooks/useDeadlineReminders';
import { SLOT_COLORS } from '@/lib/timetable';
import { ActiveTimer, FocusTimer } from '@/components/calendar/FocusTimer';
import { newId, useLocalStorage } from '@/hooks/useLocalStorage';
import { notify, useReminders } from '@/hooks/useReminders';
import { useBackupReminder } from '@/hooks/useBackupReminder';
import { BackupBanner } from '@/components/calendar/BackupBanner';
import { BackupData, makeBackup, shareBackup } from '@/lib/backup';
import {
  Calendar,
  CalendarEvent,
  CalendarSettings,
  Deadline,
  Timetable,
  TimetableSlot,
  ViewType,
} from '@/types/calendar';
import { getThemeConfig } from '@/utils/themes';

const DEFAULT_SETTINGS: CalendarSettings = {
  theme: 'sci-fi',
  defaultView: 'month',
  weekStartsOn: 0,
  timeFormat: '12h',
  showWeekNumbers: false,
  showWeekends: true,
  notifications: { enabled: false, defaultReminder: 15 },
  timetable: { showInCalendar: false },
  backupReminder: true,
  deadlines: { showInCalendar: true, reminders: true },
};

const DEFAULT_CALENDAR: Calendar = {
  id: 'default',
  name: 'Main Calendar',
  description: 'Your primary calendar',
  color: '#00ff88',
  isDefault: true,
  createdAt: new Date(0).toISOString(),
};

/** Fill in fields that older saved settings may be missing. */
const withDefaults = (s: Partial<CalendarSettings> | null | undefined): CalendarSettings => ({
  ...DEFAULT_SETTINGS,
  ...s,
  notifications: { ...DEFAULT_SETTINGS.notifications, ...s?.notifications },
  timetable: { ...DEFAULT_SETTINGS.timetable, ...s?.timetable },
  deadlines: { ...DEFAULT_SETTINGS.deadlines, ...s?.deadlines },
});

type EventModalState = { event: CalendarEvent | null; initialStart?: Date } | null;
type SlotModalState = { slot: TimetableSlot | Omit<TimetableSlot, 'id'>; id?: string } | null;
type TimetableModalState = { timetable: Timetable | null } | null;
type DeadlineModalState = { deadline: Deadline | null; initialDue?: Date } | null;

const Index = () => {
  // Persisted data (keys unchanged from the original app so existing data loads).
  const [calendars, setCalendars] = useLocalStorage<Calendar[]>('user_calendars', []);
  const [activeCalendarId, setActiveCalendarId] = useLocalStorage<string>('active_calendar', '');
  const [events, setEvents] = useLocalStorage<CalendarEvent[]>('calendar_events', []);
  const [timetables, setTimetables] = useLocalStorage<Timetable[]>('calendar_timetables', []);
  const [deadlines, setDeadlines] = useLocalStorage<Deadline[]>('chronogrid_deadlines', []);
  const [storedSettings, setSettings] = useLocalStorage<CalendarSettings>('calendar_settings', DEFAULT_SETTINGS);
  const [activeTimer, setActiveTimer] = useLocalStorage<ActiveTimer | null>('chronogrid_timer', null);
  const settings = useMemo(() => withDefaults(storedSettings), [storedSettings]);

  // UI state
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [viewType, setViewType] = useState<ViewType>(() => settings.defaultView);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [eventModal, setEventModal] = useState<EventModalState>(null);
  const [slotModal, setSlotModal] = useState<SlotModalState>(null);
  const [timetableModal, setTimetableModal] = useState<TimetableModalState>(null);
  const [deadlineModal, setDeadlineModal] = useState<DeadlineModalState>(null);

  // Always have at least one calendar, and a valid active one.
  useEffect(() => {
    if (calendars.length === 0) {
      setCalendars([DEFAULT_CALENDAR]);
    } else if (!calendars.some((c) => c.id === activeCalendarId)) {
      setActiveCalendarId(calendars[0].id);
    }
  }, [calendars, activeCalendarId, setCalendars, setActiveCalendarId]);

  useReminders(events, settings);
  useDeadlineReminders(deadlines, settings.deadlines.reminders, settings.timeFormat);

  const hasData =
    events.length > 0 || deadlines.length > 0 || timetables.some((t) => t.slots.length > 0);
  const deadlinesDueSoon = dueWithin(deadlines, 7).length;
  const calendarDeadlines = settings.deadlines.showInCalendar ? deadlines : [];
  const openDeadline = (deadline: Deadline) => setDeadlineModal({ deadline });
  const backup = useBackupReminder(hasData, settings.backupReminder);

  const themeConfig = getThemeConfig(settings.theme) ?? getThemeConfig('sci-fi');
  const activeCalendar = calendars.find((c) => c.id === activeCalendarId);
  const activeEvents = useMemo(
    () => events.filter((e) => e.calendarId === activeCalendarId),
    [events, activeCalendarId],
  );
  const activeTimetable =
    timetables.find((t) => t.id === settings.timetable.activeTimetableId) ?? timetables[0];

  const setActiveTimetableId = (id: string | undefined) =>
    setSettings((prev) => {
      const s = withDefaults(prev);
      return { ...s, timetable: { ...s.timetable, activeTimetableId: id } };
    });

  // ---- Events ----
  const openNewEvent = (start?: Date) => {
    let initialStart = start;
    if (!initialStart) {
      const now = new Date();
      initialStart = isSameDay(currentDate, now)
        ? addHours(startOfHour(now), 1)
        : setHours(startOfHour(currentDate), 9);
    }
    setEventModal({ event: null, initialStart });
  };

  const saveEvent = (draft: EventDraft) => {
    const editing = eventModal?.event;
    if (editing) {
      setEvents((prev) => prev.map((e) => (e.id === editing.id ? { ...e, ...draft } : e)));
    } else {
      const created: CalendarEvent = {
        ...draft,
        id: newId(),
        calendarId: activeCalendarId,
        createdAt: new Date().toISOString(),
      };
      setEvents((prev) => [...prev, created]);
    }
    setEventModal(null);
  };

  const deleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    setEventModal(null);
  };

  // ---- Deadlines ----
  const openNewDeadline = () => {
    // From a calendar view, suggest the day being looked at (if it's not in the past).
    const today = new Date();
    const suggested = viewType !== 'deadlines' && currentDate > today ? currentDate : undefined;
    setDeadlineModal({ deadline: null, initialDue: suggested });
  };

  const saveDeadline = (draft: DeadlineDraft) => {
    const editing = deadlineModal?.deadline;
    if (editing) {
      setDeadlines((prev) => prev.map((d) => (d.id === editing.id ? { ...d, ...draft } : d)));
    } else {
      setDeadlines((prev) => [...prev, { ...draft, id: newId(), createdAt: new Date().toISOString() }]);
    }
    setDeadlineModal(null);
  };

  const deleteDeadline = (id: string) => {
    setDeadlines((prev) => prev.filter((d) => d.id !== id));
    setDeadlineModal(null);
  };

  const toggleDeadlineDone = (deadline: Deadline) =>
    setDeadlines((prev) =>
      prev.map((d) =>
        d.id !== deadline.id
          ? d
          : d.status === 'done'
            ? { ...d, status: 'todo', completedAt: undefined }
            : { ...d, status: 'done', completedAt: new Date().toISOString() },
      ),
    );

  // ---- Calendars ----
  const createCalendar = (data: Omit<Calendar, 'id' | 'createdAt'>) => {
    const cal: Calendar = { ...data, id: newId(), createdAt: new Date().toISOString() };
    setCalendars((prev) => [...prev, cal]);
    setActiveCalendarId(cal.id);
  };

  const deleteCalendar = (id: string) => {
    setCalendars((prev) => prev.filter((c) => c.id !== id));
    setEvents((prev) => prev.filter((e) => e.calendarId !== id));
  };

  // ---- Timetables ----
  const saveTimetable = ({ name, description }: { name: string; description?: string }) => {
    const editing = timetableModal?.timetable;
    if (editing) {
      setTimetables((prev) => prev.map((t) => (t.id === editing.id ? { ...t, name, description } : t)));
    } else {
      const tt: Timetable = { id: newId(), name, description, slots: [], isActive: true, createdAt: new Date().toISOString() };
      setTimetables((prev) => [...prev, tt]);
      setActiveTimetableId(tt.id);
      setViewType('timetable');
    }
    setTimetableModal(null);
  };

  const deleteTimetable = (id: string) => {
    setTimetables((prev) => prev.filter((t) => t.id !== id));
    if (settings.timetable.activeTimetableId === id) setActiveTimetableId(undefined);
    setTimetableModal(null);
  };

  const openNewSlot = (day: number, hour: number) => {
    const pad = (n: number) => n.toString().padStart(2, '0');
    const used = new Set(activeTimetable?.slots.map((s) => s.color));
    setSlotModal({
      slot: {
        day,
        startTime: `${pad(hour)}:00`,
        endTime: hour >= 23 ? '23:59' : `${pad(hour + 1)}:00`,
        subject: '',
        color: SLOT_COLORS.find((c) => !used.has(c)) ?? SLOT_COLORS[0],
      },
    });
  };

  const updateActiveSlots = (fn: (slots: TimetableSlot[]) => TimetableSlot[]) => {
    if (!activeTimetable) return;
    setTimetables((prev) => prev.map((t) => (t.id === activeTimetable.id ? { ...t, slots: fn(t.slots) } : t)));
  };

  const saveSlot = (data: Omit<TimetableSlot, 'id'>) => {
    const id = slotModal?.id;
    updateActiveSlots((slots) =>
      id ? slots.map((s) => (s.id === id ? { ...data, id } : s)) : [...slots, { ...data, id: newId() }],
    );
    setSlotModal(null);
  };

  const deleteSlot = (id: string) => {
    updateActiveSlots((slots) => slots.filter((s) => s.id !== id));
    setSlotModal(null);
  };

  // ---- Backup ----
  // Must run straight from a tap so Safari allows the share sheet.
  const exportData = async () => {
    const saved = await shareBackup(makeBackup({ calendars, events, timetables, deadlines, settings }));
    if (saved) {
      backup.markBackedUp();
      void notify('Backup saved', 'Keep it somewhere safe, like Files or iCloud Drive.');
    }
  };

  const importData = (b: BackupData) => {
    setCalendars(b.calendars);
    setEvents(b.events);
    setTimetables(b.timetables);
    setDeadlines(b.deadlines ?? []);
    setSettings(withDefaults(b.settings));
    setActiveCalendarId(b.calendars[0]?.id ?? '');
  };

  const stopTimer = useCallback(() => setActiveTimer(null), [setActiveTimer]);

  const showDay = (date: Date) => {
    setCurrentDate(date);
    setViewType('day');
  };

  const sidebar = (
    <CalendarSidebar
      calendars={calendars}
      activeCalendarId={activeCalendarId}
      timetables={timetables}
      activeTimetableId={viewType === 'timetable' ? activeTimetable?.id : undefined}
      onCalendarSelect={(id) => {
        setActiveCalendarId(id);
        if (viewType === 'timetable') setViewType(settings.defaultView === 'timetable' ? 'month' : settings.defaultView);
        setMenuOpen(false);
      }}
      onCreateCalendar={createCalendar}
      onDeleteCalendar={deleteCalendar}
      onTimetableSelect={(id) => {
        setActiveTimetableId(id);
        setViewType('timetable');
        setMenuOpen(false);
      }}
      onCreateTimetable={() => {
        setMenuOpen(false);
        setTimetableModal({ timetable: null });
      }}
      onEditTimetable={(t) => {
        setMenuOpen(false);
        setTimetableModal({ timetable: t });
      }}
      onOpenSettings={() => {
        setMenuOpen(false);
        setSettingsOpen(true);
      }}
    />
  );

  const view = (() => {
    switch (viewType) {
      case 'month':
        return (
          <MonthView
            currentDate={currentDate}
            events={activeEvents}
            settings={settings}
            onEventSelect={(event) => setEventModal({ event })}
            onDaySelect={showDay}
            deadlines={calendarDeadlines}
            onDeadlineSelect={openDeadline}
          />
        );
      case 'week':
        return (
          <WeekView
            currentDate={currentDate}
            events={activeEvents}
            settings={settings}
            timetable={activeTimetable}
            onEventSelect={(event) => setEventModal({ event })}
            onCreateEvent={openNewEvent}
            onDaySelect={showDay}
            deadlines={calendarDeadlines}
            onDeadlineSelect={openDeadline}
          />
        );
      case 'day':
        return (
          <DayView
            currentDate={currentDate}
            events={activeEvents}
            settings={settings}
            timetable={activeTimetable}
            onEventSelect={(event) => setEventModal({ event })}
            onCreateEvent={openNewEvent}
            deadlines={calendarDeadlines}
            onDeadlineSelect={openDeadline}
          />
        );
      case 'timetable':
        return (
          <TimetableView
            timetable={activeTimetable}
            settings={settings}
            onCreateTimetable={() => setTimetableModal({ timetable: null })}
            onEditTimetable={(t) => setTimetableModal({ timetable: t })}
            onAddSlot={openNewSlot}
            onEditSlot={(slot) => setSlotModal({ slot, id: slot.id })}
          />
        );
      case 'deadlines':
        return (
          <DeadlinesView
            deadlines={deadlines}
            settings={settings}
            onAdd={openNewDeadline}
            onEdit={openDeadline}
            onToggleDone={toggleDeadlineDone}
          />
        );
    }
  })();

  return (
    <div className={`relative h-dvh overflow-hidden ${themeConfig.gradients.main}`}>
      <div className={`pointer-events-none fixed inset-0 ${themeConfig.gradients.accent}`} />

      <div className="relative z-10 flex h-full pl-safe pr-safe">
        {/* Desktop sidebar */}
        <aside className="hidden md:block w-72 shrink-0 border-r border-cyan-400/30">{sidebar}</aside>

        {/* Phone sidebar */}
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent side="left" className="p-0 pt-safe w-[85vw] max-w-xs border-cyan-400/30 bg-slate-900 text-white">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            {sidebar}
          </SheetContent>
        </Sheet>

        <main className="flex-1 min-w-0 flex flex-col">
          <CalendarHeader
            currentDate={currentDate}
            viewType={viewType}
            weekStartsOn={settings.weekStartsOn}
            showWeekends={settings.showWeekends}
            activeCalendar={activeCalendar}
            activeTimetable={activeTimetable}
            onDateChange={setCurrentDate}
            onViewChange={setViewType}
            onCreateEvent={() => (viewType === 'deadlines' ? openNewDeadline() : openNewEvent())}
            onOpenMenu={() => setMenuOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            deadlinesDueSoon={deadlinesDueSoon}
          />
          {backup.due && (
            <BackupBanner daysSinceBackup={backup.daysSinceBackup} onBackup={exportData} onDismiss={backup.snooze} />
          )}
          <div className={`flex-1 min-h-0 pb-safe ${viewType === 'month' ? 'overflow-auto' : 'overflow-hidden'}`}>
            {view}
            {viewType === 'month' && <div className="h-20 md:hidden" />}
          </div>
        </main>
      </div>

      {/* Phone: floating "new" button */}
      {viewType !== 'timetable' && !(viewType === 'deadlines' && deadlines.length === 0) && (
        <button
          onClick={() => (viewType === 'deadlines' ? openNewDeadline() : openNewEvent())}
          className="md:hidden fixed right-4 bottom-safe-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 text-white shadow-lg shadow-cyan-500/30 active:scale-95 transition-transform"
          aria-label={viewType === 'deadlines' ? 'New deadline' : 'New event'}
        >
          <Plus className="h-7 w-7" />
        </button>
      )}

      {activeTimer && <FocusTimer timer={activeTimer} onDone={stopTimer} />}

      {eventModal && (
        <EventModal
          key={eventModal.event?.id ?? 'new'}
          event={eventModal.event}
          initialStart={eventModal.initialStart}
          onSave={saveEvent}
          onDelete={eventModal.event ? () => deleteEvent(eventModal.event!.id) : undefined}
          onStartTimer={(event) => {
            setActiveTimer({ title: event.title, endsAt: Date.now() + (event.timerDuration ?? 25) * 60_000 });
            setEventModal(null);
          }}
          onClose={() => setEventModal(null)}
        />
      )}

      {deadlineModal && (
        <DeadlineModal
          key={deadlineModal.deadline?.id ?? 'new'}
          deadline={deadlineModal.deadline}
          initialDue={deadlineModal.initialDue}
          onSave={saveDeadline}
          onDelete={deadlineModal.deadline ? () => deleteDeadline(deadlineModal.deadline!.id) : undefined}
          onClose={() => setDeadlineModal(null)}
        />
      )}

      {slotModal && (
        <SlotModal
          slot={slotModal.slot}
          onSave={saveSlot}
          onDelete={slotModal.id ? () => deleteSlot(slotModal.id!) : undefined}
          onClose={() => setSlotModal(null)}
        />
      )}

      {timetableModal && (
        <TimetableModal
          timetable={timetableModal.timetable}
          onSave={saveTimetable}
          onDelete={timetableModal.timetable ? () => deleteTimetable(timetableModal.timetable!.id) : undefined}
          onClose={() => setTimetableModal(null)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          timetables={timetables}
          onSave={setSettings}
          onExport={exportData}
          lastBackup={backup.lastBackup}
          onImport={importData}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
};

export default Index;
