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

interface RawPlanDay {
  planIndex: number;
  weekNumber: number;
  dayOfWeek: number;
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
}

export function buildPlanSequence(
  curriculum: CurriculumData,
  progress: UserProgressState
): RawPlanDay[] {
  const plan: RawPlanDay[] = [];
  const dailyLoad = progress.daily_load;
  const revisionSet = new Set(progress.revision_ids);
  const completedSet = new Set(progress.completed_ids);

  // Days 1-3: Custom Warm-Up & Sheryians Gap Fill
  for (const w of curriculum.warmupDays) {
    const trackableIds = [
      ...(w.video ? [w.video.id] : []),
      ...w.drills.map((d) => d.id),
    ];
    plan.push({
      planIndex: plan.length + 1,
      weekNumber: 1,
      dayOfWeek: w.dayNumber,
      dayType: 'warmup',
      title: w.title,
      subtitle: w.subtitle,
      topic: w.topic,
      phase: w.phase,
      videos: [],
      customDay: w,
      trackableIds,
    });
  }

  // Day 4 onward: 5 Learning Days + 2 Revision Days per 7-day cycle
  const videos = curriculum.videos;
  let cursor = 0;
  let oopInserted = false;
  let planDayCounter = 4;

  const weekProblemsHistory: CurriculumVideo[][] = [[]];
  let currentWeekProblems: CurriculumVideo[] = [];

  while (cursor < videos.length || !oopInserted) {
    const weekNumber = Math.floor((planDayCounter - 1) / 7) + 1;
    const dayOfWeek = ((planDayCounter - 1) % 7) + 1;

    if (dayOfWeek <= 5) {
      const nextVideo = videos[cursor];
      if (
        !oopInserted &&
        nextVideo &&
        nextVideo.index >= curriculum.oopPitStop.insertBeforeVideoIndex
      ) {
        oopInserted = true;
        const oop = curriculum.oopPitStop;
        plan.push({
          planIndex: plan.length + 1,
          weekNumber,
          dayOfWeek,
          dayType: 'oop',
          title: oop.title,
          subtitle: oop.subtitle,
          topic: oop.topic,
          phase: oop.phase,
          videos: [],
          oopPitStop: oop,
          trackableIds: [oop.video.id, ...oop.checklist.map((c) => c.id)],
        });
      } else {
        const batch: CurriculumVideo[] = [];
        while (batch.length < dailyLoad && cursor < videos.length) {
          const candidate = videos[cursor];
          if (
            !oopInserted &&
            candidate.index >= curriculum.oopPitStop.insertBeforeVideoIndex
          ) {
            break;
          }
          batch.push(candidate);
          cursor++;
        }

        if (batch.length > 0) {
          for (const v of batch) {
            if (v.kind === 'problem') {
              currentWeekProblems.push(v);
            }
          }
          const primaryTopic = batch[0].topic;
          const primaryPhase = batch[0].phase;
          const startIdx = batch[0].index;
          const endIdx = batch[batch.length - 1].index;
          plan.push({
            planIndex: plan.length + 1,
            weekNumber,
            dayOfWeek,
            dayType: 'learn',
            title:
              startIdx === endIdx
                ? `Session #${startIdx}: ${primaryTopic}`
                : `Sessions #${startIdx}–#${endIdx}: ${primaryTopic}`,
            subtitle: `${batch.length} video${batch.length > 1 ? 's' : ''} scheduled at ${dailyLoad}/day load.`,
            topic: primaryTopic,
            phase: primaryPhase,
            videos: batch,
            trackableIds: batch.map((v) => v.id),
          });
        }
      }
    } else if (dayOfWeek === 6) {
      const weekFlagged = currentWeekProblems.filter((v) => revisionSet.has(v.id));
      const anyFlagged =
        weekFlagged.length > 0
          ? weekFlagged
          : videos.filter((v) => revisionSet.has(v.id)).slice(0, 4);

      plan.push({
        planIndex: plan.length + 1,
        weekNumber,
        dayOfWeek,
        dayType: 'revision_needs',
        title: `Week ${weekNumber} Revision I: Flagged Problems`,
        subtitle:
          anyFlagged.length > 0
            ? 'Re-solve every problem marked Needs Revision from scratch.'
            : 'No problems flagged this week — review notes or clear backlog.',
        topic: 'Revision I',
        phase: currentWeekProblems[0]?.phase ?? 'basics',
        videos: [],
        revisionPoolVideos: anyFlagged,
        trackableIds: anyFlagged.map((v) => `rev1-w${weekNumber}-${v.id}`),
      });
    } else {
      weekProblemsHistory[weekNumber - 1] = currentWeekProblems;
      currentWeekProblems = [];

      const twoWeeksAgo = weekProblemsHistory[weekNumber - 3] ?? [];
      const threeWeeksAgo = weekProblemsHistory[weekNumber - 4] ?? [];
      let spacedCandidates = [...threeWeeksAgo, ...twoWeeksAgo];

      if (spacedCandidates.length === 0) {
        spacedCandidates = weekProblemsHistory
          .slice(0, Math.max(1, weekNumber - 1))
          .flat()
          .filter((v) => completedSet.has(v.id));
      }

      const spacedPool: CurriculumVideo[] = [];
      if (spacedCandidates.length <= 4) {
        spacedPool.push(...spacedCandidates);
      } else {
        const step = spacedCandidates.length / 4;
        for (let i = 0; i < 4; i++) {
          spacedPool.push(spacedCandidates[Math.floor(i * step)]);
        }
      }

      plan.push({
        planIndex: plan.length + 1,
        weekNumber,
        dayOfWeek,
        dayType: 'revision_spaced',
        title: `Week ${weekNumber} Revision II: Spaced Repetition`,
        subtitle:
          spacedPool.length > 0
            ? '3–4 older problems from 2–3 weeks back to lock in pattern recall.'
            : 'Spaced repetition activates once earlier weeks accumulate solved problems.',
        topic: 'Revision II',
        phase: spacedPool[0]?.phase ?? 'basics',
        videos: [],
        revisionPoolVideos: spacedPool,
        trackableIds: spacedPool.map((v) => `rev2-w${weekNumber}-${v.id}`),
      });
    }

    planDayCounter++;
    if (planDayCounter > 1000) break;
  }

  return plan;
}

export function buildSchedule(
  curriculum: CurriculumData,
  progress: UserProgressState,
  todayStr: string = getISTDateString()
): ScheduleSummary {
  const completedSet = new Set(progress.completed_ids);
  const skippedSet = new Set(progress.skipped_dates);
  const rawPlan = buildPlanSequence(curriculum, progress);

  const scheduledDays: ScheduledDay[] = [];
  const autoSkippedDates: string[] = [];

  let currentDate = progress.start_date || DEFAULT_START_DATE;
  let guard = 0;

  for (const raw of rawPlan) {
    while (skippedSet.has(currentDate) && guard < 1500) {
      currentDate = addDays(currentDate, 1);
      guard++;
    }

    const isComplete =
      raw.trackableIds.length > 0
        ? raw.trackableIds.every((id) => completedSet.has(id))
        : currentDate < todayStr;

    // Auto-skip past uncompleted days so missed work shifts forward without piling up onto today
    while (currentDate < todayStr && !isComplete && guard < 1500) {
      if (!skippedSet.has(currentDate)) {
        autoSkippedDates.push(currentDate);
      }
      currentDate = addDays(currentDate, 1);
      while (skippedSet.has(currentDate) && guard < 1500) {
        currentDate = addDays(currentDate, 1);
        guard++;
      }
      guard++;
    }

    scheduledDays.push({
      ...raw,
      date: currentDate,
      isComplete,
      isToday: currentDate === todayStr,
      isPast: currentDate < todayStr,
    });

    if (!(isComplete && currentDate > todayStr)) {
      currentDate = addDays(currentDate, 1);
    }
    guard++;
  }

  const todaySkipped = skippedSet.has(todayStr);
  const todayDay =
    scheduledDays.find((d) => d.date === todayStr) ??
    scheduledDays.find((d) => !d.isComplete && d.date >= todayStr) ??
    scheduledDays[scheduledDays.length - 1] ??
    null;

  // Video-specific counts
  const completedVideos = curriculum.videos.filter((v) => completedSet.has(v.id));
  const completedVideoCount = completedVideos.length;
  const totalVideoCount = curriculum.totalVideos;

  // Total ascent units (230 videos + Warm-Up drills/video + OOP Pit Stop)
  // ensures every Day 1 drill toggle immediately advances Overall Elevation % & the climber!
  const allUnits = getAllTrackableUnits(curriculum);
  const totalAscentUnits = allUnits.length;
  const completedTotalUnits = allUnits.filter((id) => completedSet.has(id)).length;
  const elevationPercent =
    totalAscentUnits > 0 ? (completedTotalUnits / totalAscentUnits) * 100 : 0;

  // Watch time across curriculum videos + supplementary Sheryians videos
  const supplementaryVideos = [
    ...curriculum.warmupDays.flatMap((w) => (w.video ? [w.video] : [])),
    curriculum.oopPitStop.video,
  ];
  const suppDoneSec = supplementaryVideos
    .filter((sv) => completedSet.has(sv.id))
    .reduce((sum, sv) => sum + sv.durationSeconds, 0);
  const suppTotalSec = supplementaryVideos.reduce(
    (sum, sv) => sum + sv.durationSeconds,
    0
  );

  const watchTimeDoneSeconds =
    completedVideos.reduce((sum, v) => sum + v.durationSeconds, 0) + suppDoneSec;
  const watchTimeLeftSeconds = Math.max(
    0,
    curriculum.totalDurationSeconds + suppTotalSec - watchTimeDoneSeconds
  );

  // Streak calculation
  let streakDays = 0;
  const completedOrTodayDays = scheduledDays.filter(
    (d) => d.date <= todayStr && d.trackableIds.length > 0
  );
  for (let i = completedOrTodayDays.length - 1; i >= 0; i--) {
    const day = completedOrTodayDays[i];
    if (day.isComplete) {
      streakDays++;
    } else if (day.date === todayStr) {
      continue;
    } else {
      break;
    }
  }

  const estimatedFinishDate =
    scheduledDays.length > 0
      ? scheduledDays[scheduledDays.length - 1].date
      : todayStr;

  const activeTopic = todayDay?.topic ?? 'Ascent Complete';
  const activePhase = todayDay?.phase ?? 'advanced';

  const istDateFmt = formatISTHeaderDate(todayStr);
  const dayLabel = todaySkipped
    ? todayDay
      ? `SKIPPED (+1D) · NEXT: DAY ${todayDay.planIndex}`
      : 'SKIPPED (+1D)'
    : todayDay
    ? `DAY ${todayDay.planIndex} OF ASCENT`
    : 'SUMMIT COMPLETE';

  return {
    days: scheduledDays,
    todayStr,
    todayHeaderLabel: `${istDateFmt} // ${dayLabel}`,
    todayDay,
    todaySkipped,
    autoSkippedDates,
    estimatedFinishDate,
    completedVideoCount,
    totalVideoCount,
    completedTotalUnits,
    totalAscentUnits,
    elevationPercent,
    watchTimeDoneSeconds,
    watchTimeLeftSeconds,
    streakDays,
    activeTopic,
    activePhase,
  };
}

export type BonusCandidate =
  | {
      id: string;
      kind: 'video';
      sourceDayIndex: number;
      sourceDayTitle: string;
      video: CurriculumVideo;
    }
  | {
      id: string;
      kind: 'drill';
      sourceDayIndex: number;
      sourceDayTitle: string;
      drill: DrillItem;
      topic: string;
    }
  | {
      id: string;
      kind: 'supp_video';
      sourceDayIndex: number;
      sourceDayTitle: string;
      suppVideo: SupplementaryVideo;
      topic: string;
      leetcodeUrl: string;
      questionTitle: string;
    };

/**
 * Finds the next uncompleted video or drill from upcoming scheduled days
 * (excluding tasks already in Today's base quota or already pulled as Bonus Push).
 */
export function getNextBonusCandidate(
  curriculum: CurriculumData,
  schedule: ScheduleSummary,
  progress: UserProgressState,
  alreadyPulledIds: string[]
): BonusCandidate | null {
  const completedSet = new Set(progress.completed_ids);
  const pulledSet = new Set(alreadyPulledIds);
  const todayIds = new Set(schedule.todayDay?.trackableIds ?? []);
  const minPlanIdx = schedule.todayDay?.planIndex ?? 0;

  for (const day of schedule.days) {
    if (day.planIndex <= minPlanIdx) continue;

    if (day.dayType === 'learn') {
      for (const v of day.videos) {
        if (!completedSet.has(v.id) && !pulledSet.has(v.id) && !todayIds.has(v.id)) {
          return {
            id: v.id,
            kind: 'video',
            sourceDayIndex: day.planIndex,
            sourceDayTitle: day.title,
            video: v,
          };
        }
      }
    } else if (day.dayType === 'warmup' && day.customDay) {
      const sv = day.customDay.video;
      if (sv && !completedSet.has(sv.id) && !pulledSet.has(sv.id) && !todayIds.has(sv.id)) {
        const firstDrill = day.customDay.drills[0];
        return {
          id: sv.id,
          kind: 'supp_video',
          sourceDayIndex: day.planIndex,
          sourceDayTitle: day.title,
          suppVideo: sv,
          topic: day.topic,
          leetcodeUrl: firstDrill?.leetcodeUrl ?? 'https://leetcode.com/problemset/',
          questionTitle: firstDrill?.questionTitle ?? 'LeetCode Practice',
        };
      }
      for (const d of day.customDay.drills) {
        if (!completedSet.has(d.id) && !pulledSet.has(d.id) && !todayIds.has(d.id)) {
          return {
            id: d.id,
            kind: 'drill',
            sourceDayIndex: day.planIndex,
            sourceDayTitle: day.title,
            drill: d,
            topic: day.topic,
          };
        }
      }
    } else if (day.dayType === 'oop' && day.oopPitStop) {
      const sv = day.oopPitStop.video;
      if (!completedSet.has(sv.id) && !pulledSet.has(sv.id) && !todayIds.has(sv.id)) {
        const firstCheck = day.oopPitStop.checklist[0];
        return {
          id: sv.id,
          kind: 'supp_video',
          sourceDayIndex: day.planIndex,
          sourceDayTitle: day.title,
          suppVideo: sv,
          topic: day.topic,
          leetcodeUrl: firstCheck?.leetcodeUrl ?? 'https://leetcode.com/problems/design-linked-list/',
          questionTitle: firstCheck?.questionTitle ?? 'LC #707: Design Linked List',
        };
      }
      for (const c of day.oopPitStop.checklist) {
        if (!completedSet.has(c.id) && !pulledSet.has(c.id) && !todayIds.has(c.id)) {
          return {
            id: c.id,
            kind: 'drill',
            sourceDayIndex: day.planIndex,
            sourceDayTitle: day.title,
            drill: c,
            topic: day.topic,
          };
        }
      }
    }
  }

  // Fallback: any uncompleted curriculum video not yet pulled
  for (const v of curriculum.videos) {
    if (!completedSet.has(v.id) && !pulledSet.has(v.id) && !todayIds.has(v.id)) {
      return {
        id: v.id,
        kind: 'video',
        sourceDayIndex: 0,
        sourceDayTitle: 'Next Curriculum Video',
        video: v,
      };
    }
  }
  return null;
}
