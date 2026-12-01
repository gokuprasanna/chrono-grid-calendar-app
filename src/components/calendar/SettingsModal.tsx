import React, { useRef, useState } from 'react';
import { Bell, Calendar, Database, Download, Grid3X3, Palette, Upload } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { CalendarSettings, ThemeType, Timetable, ViewType } from '@/types/calendar';
import { themes } from '@/utils/themes';
import { formatDistanceToNow } from 'date-fns';
import { WEEKDAY_LONG } from '@/lib/dates';
import { BackupData, parseBackup } from '@/lib/backup';

interface SettingsModalProps {
  settings: CalendarSettings;
  timetables: Timetable[];
  onSave: (settings: CalendarSettings) => void;
  onExport: () => void;
  lastBackup: Date | null;
  onImport: (backup: BackupData) => void;
  onClose: () => void;
}

type Tab = 'general' | 'appearance' | 'alerts' | 'timetable' | 'data';

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'general', label: 'General', icon: Calendar },
  { id: 'appearance', label: 'Theme', icon: Palette },
  { id: 'alerts', label: 'Alerts', icon: Bell },
  { id: 'timetable', label: 'Timetable', icon: Grid3X3 },
  { id: 'data', label: 'Backup', icon: Database },
];

const selectClass = 'h-10 w-full rounded-md border border-white/20 bg-slate-700/60 px-3 text-white';

const Row: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({ label, hint, children }) => (
  <div className="flex items-center justify-between gap-4">
    <div>
      <div className="text-sm font-medium text-white">{label}</div>
      {hint && <div className="text-xs text-slate-400">{hint}</div>}
    </div>
    {children}
  </div>
);

const notificationsSupported = () => typeof window !== 'undefined' && 'Notification' in window;

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  timetables,
  onSave,
  onExport,
  lastBackup,
  onImport,
  onClose,
}) => {
  const [local, setLocal] = useState<CalendarSettings>(settings);
  const [tab, setTab] = useState<Tab>('general');
  const [importError, setImportError] = useState('');
  const [permission, setPermission] = useState(notificationsSupported() ? Notification.permission : 'denied');
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof CalendarSettings>(key: K, value: CalendarSettings[K]) =>
    setLocal((prev) => ({ ...prev, [key]: value }));

  const setNotifications = async (enabled: boolean) => {
    if (enabled && notificationsSupported() && Notification.permission === 'default') {
      setPermission(await Notification.requestPermission());
    }
    setLocal((prev) => ({ ...prev, notifications: { ...prev.notifications, enabled } }));
  };

  const setDeadlines = async (patch: Partial<CalendarSettings['deadlines']>) => {
    if (patch.reminders && notificationsSupported() && Notification.permission === 'default') {
      setPermission(await Notification.requestPermission());
    }
    setLocal((prev) => ({ ...prev, deadlines: { ...prev.deadlines, ...patch } }));
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const backup = parseBackup(await file.text());
      const summary = `${backup.events.length} events, ${backup.deadlines?.length ?? 0} deadlines, ${backup.calendars.length} calendars, ${backup.timetables.length} timetables`;
      if (window.confirm(`Replace everything on this device with the backup (${summary})?`)) {
        onImport(backup);
        onClose();
      }
    } catch (err) {
      setImportError((err as Error).message);
    }
  };

  const content = () => {
    switch (tab) {
      case 'general':
        return (
          <div className="space-y-4">
            <div>
              <label htmlFor="defaultView" className="text-sm font-medium text-white mb-1.5 block">Open in</label>
              <select
                id="defaultView"
                value={local.defaultView}
                onChange={(e) => set('defaultView', e.target.value as ViewType)}
                className={selectClass}
              >
                <option value="month">Month view</option>
                <option value="week">Week view</option>
                <option value="day">Day view</option>
                <option value="timetable">Timetable</option>
                <option value="deadlines">Deadlines</option>
              </select>
            </div>
            <div>
              <label htmlFor="weekStart" className="text-sm font-medium text-white mb-1.5 block">Week starts on</label>
              <select
                id="weekStart"
                value={local.weekStartsOn}
                onChange={(e) => set('weekStartsOn', parseInt(e.target.value))}
                className={selectClass}
              >
                {WEEKDAY_LONG.map((d, i) => (
                  <option key={d} value={i}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="timeFormat" className="text-sm font-medium text-white mb-1.5 block">Time format</label>
              <select
                id="timeFormat"
                value={local.timeFormat}
                onChange={(e) => set('timeFormat', e.target.value as CalendarSettings['timeFormat'])}
                className={selectClass}
              >
                <option value="12h">12-hour (2:30 PM)</option>
                <option value="24h">24-hour (14:30)</option>
              </select>
            </div>
            <Row label="Show weekends">
              <Switch checked={local.showWeekends} onCheckedChange={(v) => set('showWeekends', v)} />
            </Row>
            <Row label="Show week numbers" hint="In month view">
              <Switch checked={local.showWeekNumbers} onCheckedChange={(v) => set('showWeekNumbers', v)} />
            </Row>
            <Row label="Show deadlines in calendar" hint="Flags on the due day in month, week and day views">
              <Switch
                checked={local.deadlines.showInCalendar}
                onCheckedChange={(v) => void setDeadlines({ showInCalendar: v })}
              />
            </Row>
          </div>
        );

      case 'appearance':
        return (
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(themes).map(([key, theme]) => (
              <button
                key={key}
                onClick={() => set('theme', key as ThemeType)}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  local.theme === key ? 'border-cyan-400 bg-cyan-400/20' : 'border-white/20 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="text-white font-medium text-sm">{theme.name}</div>
                <div className="text-white/60 text-xs mt-0.5">{theme.description}</div>
              </button>
            ))}
          </div>
        );

      case 'alerts':
        return (
          <div className="space-y-4">
            <Row label="Event reminders">
              <Switch checked={local.notifications.enabled} onCheckedChange={setNotifications} />
            </Row>
            <div>
              <label htmlFor="reminder" className="text-sm font-medium text-white mb-1.5 block">Remind me</label>
              <select
                id="reminder"
                value={local.notifications.defaultReminder}
                onChange={(e) =>
                  setLocal((prev) => ({
                    ...prev,
                    notifications: { ...prev.notifications, defaultReminder: parseInt(e.target.value) },
                  }))
                }
                className={selectClass}
                disabled={!local.notifications.enabled}
              >
                <option value={0}>When it starts</option>
                <option value={5}>5 minutes before</option>
                <option value={15}>15 minutes before</option>
                <option value={30}>30 minutes before</option>
                <option value={60}>1 hour before</option>
              </select>
            </div>
            <Row label="Deadline reminders" hint="A week before, the day before and on the day">
              <Switch checked={local.deadlines.reminders} onCheckedChange={(v) => void setDeadlines({ reminders: v })} />
            </Row>
            <p className="text-xs text-slate-400 leading-relaxed">
              Reminders fire while ChronoGrid is open. On iPhone, system notifications need the app added to your
              Home Screen (iOS 16.4+)
              {permission === 'denied' && local.notifications.enabled
                ? '. Notifications are blocked, so reminders will show inside the app only.'
                : '.'}
            </p>
          </div>
        );

      case 'timetable':
        return (
          <div className="space-y-4">
            <Row label="Show timetable in calendar" hint="Adds slots to week and day views">
              <Switch
                checked={local.timetable.showInCalendar}
                onCheckedChange={(v) => setLocal((prev) => ({ ...prev, timetable: { ...prev.timetable, showInCalendar: v } }))}
              />
            </Row>
            <div>
              <label htmlFor="activeTt" className="text-sm font-medium text-white mb-1.5 block">Active timetable</label>
              <select
                id="activeTt"
                value={local.timetable.activeTimetableId ?? ''}
                onChange={(e) =>
                  setLocal((prev) => ({
                    ...prev,
                    timetable: { ...prev.timetable, activeTimetableId: e.target.value || undefined },
                  }))
                }
                className={selectClass}
              >
                <option value="">None</option>
                {timetables.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>
        );

      case 'data':
        return (
          <div className="space-y-4">
            <p className="text-sm text-slate-300 leading-relaxed">
              Everything is stored only on this device. Save a backup to Files or iCloud Drive now and then, or use
              one to move your calendar to another phone or browser.
            </p>
            <p className="text-sm text-white">
              Last backup:{' '}
              <span className={lastBackup ? 'text-cyan-300' : 'text-amber-300'}>
                {lastBackup ? formatDistanceToNow(lastBackup, { addSuffix: true }) : 'never'}
              </span>
            </p>
            <Button onClick={onExport} className="w-full bg-cyan-500 hover:bg-cyan-600 text-slate-900">
              <Download className="w-4 h-4 mr-2" />
              Export backup
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setImportError('');
                fileRef.current?.click();
              }}
              className="w-full border-white/20 bg-transparent text-white hover:bg-white/10"
            >
              <Upload className="w-4 h-4 mr-2" />
              Restore from backup…
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleFile} />
            {importError && <p className="text-sm text-red-400">{importError}</p>}
            <Row label="Weekly reminder" hint="Show a banner when the last backup is a week old">
              <Switch checked={local.backupReminder} onCheckedChange={(v) => set('backupReminder', v)} />
            </Row>
          </div>
        );
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="bg-slate-800 border-cyan-400/30 text-white sm:max-w-xl"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-cyan-300">Settings</DialogTitle>
          <DialogDescription className="sr-only">Calendar preferences</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-5 gap-1 rounded-lg bg-slate-900/60 p-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex flex-col items-center gap-0.5 rounded-md py-1.5 text-[11px] font-medium transition-colors ${
                tab === id ? 'bg-cyan-400 text-slate-900' : 'text-cyan-300 hover:bg-white/10'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="min-h-[220px]">{content()}</div>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} className="text-cyan-300 hover:text-white">
            Cancel
          </Button>
          <Button
            onClick={() => {
              onSave(local);
              onClose();
            }}
            className="bg-cyan-500 hover:bg-cyan-600 text-slate-900"
          >
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
