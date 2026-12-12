import type {
  CurriculumData,
  CurriculumVideo,
  CustomDaySpec,
  DrillItem,
  OopPitStopSpec,
  PhaseId,
  SupplementaryVideo,
  UserProgressState,
} from '../types/curriculum';

export const DEFAULT_START_DATE = '2026-12-17';
export const IST_TIMEZONE = 'Asia/Kolkata';

export type PlanDayType = 'warmup' | 'learn' | 'oop' | 'revision_needs' | 'revision_spaced';

export interface ScheduledDay {
  planIndex: number; // 1-based plan day
  weekNumber: number; // 1-based week
  dayOfWeek: number; // 1..7
  date: string; // YYYY-MM-DD (IST)
  dayType: PlanDayType;
  title: string;
  subtitle: string;
  topic: string;
  phase: PhaseId;
  videos: CurriculumVideo[];
  customDay?: CustomDaySpec;
  oopPitStop?: OopPitStopSpec;
  revisionPoolVideos?: CurriculumVideo[];
  trackableIds: string[];
  isComplete: boolean;
  isToday: boolean;
  isPast: boolean;
}

export interface ScheduleSummary {
  days: ScheduledDay[];
  todayStr: string;
  todayHeaderLabel: string;
  todayDay: ScheduledDay | null;
  todaySkipped: boolean;
  autoSkippedDates: string[];
  estimatedFinishDate: string;
  completedVideoCount: number;
  totalVideoCount: number;
  completedTotalUnits: number;
  totalAscentUnits: number;
  elevationPercent: number;
  watchTimeDoneSeconds: number;
  watchTimeLeftSeconds: number;
  streakDays: number;
  activeTopic: string;
  activePhase: PhaseId;
}

/**
 * Resolves the calendar date (YYYY-MM-DD) in IST (Asia/Kolkata) using Intl.DateTimeFormat('en-IN').
 */
export function getISTDateString(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '12';
  const day = parts.find((p) => p.type === 'day')?.value ?? '17';
  return `${year}-${month}-${day}`;
}

export const getTodayLocalDate = getISTDateString;

/**
 * Formats a YYYY-MM-DD date string as "THU, DEC 17, 2026" in IST.
 */
export function formatISTHeaderDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  // Noon IST (06:30 UTC) ensures the IST calendar date matches (y, m, d)
  const anchor = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, 6, 30, 0));
  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).formatToParts(anchor);

  const weekday = (parts.find((p) => p.type === 'weekday')?.value ?? '').toUpperCase();
  const month = (parts.find((p) => p.type === 'month')?.value ?? '').toUpperCase();
  const day = parts.find((p) => p.type === 'day')?.value ?? '';
  const year = parts.find((p) => p.type === 'year')?.value ?? '';
  return `${weekday}, ${month} ${day}, ${year}`;
}

/**
 * Computes milliseconds remaining until the next 12:00:01 AM IST rollover.
 */
export function getMsUntilNextISTMidnight(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(now);

  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '0') % 24;
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const s = Number(parts.find((p) => p.type === 'second')?.value ?? '0');

  const elapsedMsToday = ((h * 60 + m) * 60 + s) * 1000 + now.getMilliseconds();
  const oneDayMs = 24 * 60 * 60 * 1000;
  return Math.max(1000, oneDayMs - elapsedMsToday + 1000);
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, offset: number): string {
  const dt = parseLocalDate(dateStr);
  dt.setDate(dt.getDate() + offset);
  return formatLocalDate(dt);
}

export function formatShortDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

export function formatHoursMinutes(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (hrs === 0) return `${mins}m`;
  return `${hrs}h ${String(mins).padStart(2, '0')}m`;
}

export function getAllTrackableUnits(curriculum: CurriculumData): string[] {
  const warmupIds = curriculum.warmupDays.flatMap((w) => [
    ...(w.video ? [w.video.id] : []),
    ...w.drills.map((d) => d.id),
  ]);
  const oopIds = [
    curriculum.oopPitStop.video.id,
    ...curriculum.oopPitStop.checklist.map((c) => c.id),
  ];
  const videoIds = curriculum.videos.map((v) => v.id);
  return [...warmupIds, ...oopIds, ...videoIds];
}

