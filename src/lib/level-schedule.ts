import type { Level } from './types';

// Fixed overall mission timeline (never extends even if individual levels slip)
// Seeded on 12 Dec 2026 with final milestone at +200 days (30 Jun 2027, ~6.5 months)
export const MISSION_START_ISO = '2026-12-12T00:00:00+05:30';
export const MISSION_END_ISO = '2027-06-30T23:59:59+05:30';
export const MISSION_TOTAL_DAYS = 200;

export interface LevelScheduleSpec {
  levelNumber: number;
  durationDays: number;
  plannedDeadlineIso: string;
}

export const LEVEL_SCHEDULES: LevelScheduleSpec[] = [
  { levelNumber: 1, durationDays: 1, plannedDeadlineIso: '2026-12-13T23:59:59+05:30' },
  { levelNumber: 2, durationDays: 2, plannedDeadlineIso: '2026-12-14T23:59:59+05:30' },
  { levelNumber: 3, durationDays: 3, plannedDeadlineIso: '2026-12-17T23:59:59+05:30' },
  { levelNumber: 4, durationDays: 2, plannedDeadlineIso: '2026-12-19T23:59:59+05:30' },
  { levelNumber: 5, durationDays: 3, plannedDeadlineIso: '2026-12-22T23:59:59+05:30' },
  { levelNumber: 6, durationDays: 5, plannedDeadlineIso: '2026-12-27T23:59:59+05:30' },
  { levelNumber: 7, durationDays: 5, plannedDeadlineIso: '2027-01-01T23:59:59+05:30' },
  { levelNumber: 8, durationDays: 5, plannedDeadlineIso: '2027-01-06T23:59:59+05:30' },
  { levelNumber: 9, durationDays: 5, plannedDeadlineIso: '2027-01-11T23:59:59+05:30' },
  { levelNumber: 10, durationDays: 15, plannedDeadlineIso: '2027-01-26T23:59:59+05:30' },
  { levelNumber: 11, durationDays: 15, plannedDeadlineIso: '2027-02-10T23:59:59+05:30' },
  { levelNumber: 12, durationDays: 15, plannedDeadlineIso: '2027-02-25T23:59:59+05:30' },
  { levelNumber: 13, durationDays: 15, plannedDeadlineIso: '2027-03-12T23:59:59+05:30' },
  { levelNumber: 14, durationDays: 20, plannedDeadlineIso: '2027-04-01T23:59:59+05:30' },
  { levelNumber: 15, durationDays: 20, plannedDeadlineIso: '2027-04-21T23:59:59+05:30' },
  { levelNumber: 16, durationDays: 30, plannedDeadlineIso: '2027-05-21T23:59:59+05:30' },
  { levelNumber: 17, durationDays: 40, plannedDeadlineIso: '2027-06-30T23:59:59+05:30' },
];

const MS_PER_DAY = 86_400_000;

export function getLevelSchedule(levelNumber: number): LevelScheduleSpec {
  return (
    LEVEL_SCHEDULES.find((s) => s.levelNumber === levelNumber) || {
      levelNumber,
      durationDays: 2,
      plannedDeadlineIso: MISSION_END_ISO,
    }
  );
}

/**
 * Starts a fresh level timer for `durationDays` starting from `startedAt`,
 * always capped at the fixed grand mission deadline (`MISSION_END_ISO`).
 */
export function computeFreshLevelDeadline(levelNumber: number, startedAt: Date = new Date()): string {
  const { durationDays } = getLevelSchedule(levelNumber);
  const targetMs = startedAt.getTime() + durationDays * MS_PER_DAY;
  const missionEndMs = new Date(MISSION_END_ISO).getTime();
  return new Date(Math.min(targetMs, missionEndMs)).toISOString();
}

export function formatIstShortDate(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getIstCalendarDayUtcMs(isoOrDate: string | Date): number {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);

  const year = Number(parts.find((p) => p.type === 'year')?.value || 2026);
  const month = Number(parts.find((p) => p.type === 'month')?.value || 1);
  const day = Number(parts.find((p) => p.type === 'day')?.value || 1);
  return Date.UTC(year, month - 1, day);
}

export function diffCalendarDaysIst(fromIsoOrDate: string | Date, toIsoOrDate: string | Date): number {
  return Math.round((getIstCalendarDayUtcMs(toIsoOrDate) - getIstCalendarDayUtcMs(fromIsoOrDate)) / MS_PER_DAY);
}

export interface LevelTimingSummary {
  durationDays: number;
  plannedDeadlineIso: string;
  plannedDateLabel: string;
  currentDeadlineLabel: string;
  startedDateLabel: string;
  delayDays: number;
  isBehind: boolean;
  delayBadgeText: string;
  missionEndDateLabel: string;
  missionDaysRemaining: number;
  missionDaysElapsed: number;
}

export function getLevelTimingSummary(level: Level, nowMs: number = Date.now()): LevelTimingSummary {
  const schedule = getLevelSchedule(level.level_number);
  const nowDate = new Date(nowMs);
  const plannedMs = new Date(schedule.plannedDeadlineIso).getTime();
  const missionEndMs = new Date(MISSION_END_ISO).getTime();

  // Derive when the current level's timer started:
  // use `updated_at` when distinct from `created_at`, otherwise infer from deadline - durationDays.
  const deadlineMs = new Date(level.deadline).getTime();
  const createdMs = level.created_at ? new Date(level.created_at).getTime() : NaN;
  const updatedMs = level.updated_at ? new Date(level.updated_at).getTime() : NaN;
  let startedMs = !Number.isNaN(deadlineMs)
    ? deadlineMs - schedule.durationDays * MS_PER_DAY
    : nowMs;

  if (!Number.isNaN(updatedMs) && (Number.isNaN(createdMs) || Math.abs(updatedMs - createdMs) > 60_000)) {
    startedMs = updatedMs;
  }

  // How far behind/ahead vs the level's original planned target date
  const calendarDiff = diffCalendarDaysIst(schedule.plannedDeadlineIso, nowDate);
  let delayBadgeText = 'Time Par (On Track)';
  let isBehind = false;

  if (calendarDiff > 0) {
    isBehind = true;
    delayBadgeText = `${calendarDiff} din peeche`;
  } else if (calendarDiff === 0 && nowMs > plannedMs) {
    const hrs = Math.max(1, Math.floor((nowMs - plannedMs) / 3_600_000));
    isBehind = true;
    delayBadgeText = `${hrs} ghante peeche`;
  } else if (calendarDiff < 0) {
    delayBadgeText = `${Math.abs(calendarDiff)} din aage`;
  }

  return {
    durationDays: schedule.durationDays,
    plannedDeadlineIso: schedule.plannedDeadlineIso,
    plannedDateLabel: formatIstShortDate(schedule.plannedDeadlineIso),
    currentDeadlineLabel: formatIstShortDate(level.deadline),
    startedDateLabel: formatIstShortDate(new Date(startedMs)),
    delayDays: Math.max(0, calendarDiff),
    isBehind,
    delayBadgeText,
    missionEndDateLabel: formatIstShortDate(MISSION_END_ISO),
    missionDaysRemaining: Math.max(0, Math.ceil((missionEndMs - nowMs) / MS_PER_DAY)),
    missionDaysElapsed: Math.max(1, diffCalendarDaysIst(MISSION_START_ISO, nowDate) + 1),
  };
}
