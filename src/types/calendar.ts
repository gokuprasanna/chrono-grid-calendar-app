
/**
 * Calendar application type definitions
 * These types define the structure of all calendar-related data
 */

export type ViewType = 'month' | 'week' | 'day' | 'timetable' | 'deadlines';

export type TimeFormat = '12h' | '24h';

export type ThemeType = 'sci-fi' | 'cyberpunk' | 'retro' | 'starwars' | 'startrek' | 'minimal';

export interface Calendar {
  id: string;
  name: string;
  description: string;
  color: string;
  isDefault: boolean;
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  calendarId: string;
  title: string;
  description?: string;
  startTime: string; // ISO; for all-day events, local midnight of the first day
  endTime: string; // ISO; for all-day events, local end of the last day
  allDay: boolean;
  color?: string;
  isRecurring: boolean;
  recurrenceRule?: RecurrenceRule;
  hasTimer: boolean;
  timerDuration?: number; // in minutes
  createdAt: string;
}

export interface RecurrenceRule {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval: number;
  endDate?: string; // yyyy-MM-dd, inclusive
  daysOfWeek?: number[]; // 0-6, Sunday = 0
}

export interface TimetableSlot {
  id: string;
  day: number; // 0-6, Sunday = 0
  startTime: string; // HH:mm format
  endTime: string; // HH:mm format
  subject: string;
  location?: string;
  instructor?: string;
  color?: string;
}

export interface Timetable {
  id: string;
  name: string;
  description?: string;
  slots: TimetableSlot[];
  isActive: boolean;
  createdAt: string;
}

export interface CalendarSettings {
  theme: ThemeType;
  defaultView: ViewType;
  weekStartsOn: number; // 0-6, Sunday = 0
  timeFormat: TimeFormat;
  showWeekNumbers: boolean;
  showWeekends: boolean;
  notifications: {
    enabled: boolean;
    defaultReminder: number; // minutes before event
  };
  timetable: {
    showInCalendar: boolean;
    activeTimetableId?: string;
  };
  backupReminder: boolean; // nudge to export when the last backup is a week old
  deadlines: {
    showInCalendar: boolean;
    reminders: boolean; // a week before, the day before and on the day
  };
}

export type DeadlineKind =
  | 'paper'
  | 'abstract'
  | 'grant'
  | 'review'
  | 'assignment'
  | 'exam'
  | 'thesis'
  | 'application'
  | 'other';

export type DeadlineStatus = 'todo' | 'in_progress' | 'done';

export type DeadlinePriority = 'low' | 'normal' | 'high';

/** Something due: a paper submission, grant, assignment, exam, review... */
export interface Deadline {
  id: string;
  title: string;
  kind: DeadlineKind;
  due: string; // ISO; when hasTime is false, local 23:59 of the due day
  hasTime: boolean;
  priority: DeadlinePriority;
  status: DeadlineStatus;
  link?: string; // submission portal, course page...
  notes?: string;
  createdAt: string;
  completedAt?: string;
}
