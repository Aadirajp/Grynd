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

export type PlanDayType =
  | 'warmup'
  | 'learn'
  | 'oop'
  | 'revision_needs'
  | 'revision_spaced'
  | 'anchored_log';

export interface AnchoredEarlyItem {
  id: string;
  kind: 'video' | 'drill' | 'supp_video';
  title: string;
  topic: string;
  completedDate: string; // YYYY-MM-DD (IST)
  youtubeUrl: string;
  leetcodeUrl: string;
  questionTitle: string;
  video?: CurriculumVideo;
  drill?: DrillItem;
  suppVideo?: SupplementaryVideo;
}

export interface ScheduledDay {
  planIndex: number; // 1-based chronological plan/log day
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
  earlyCompletedItems: AnchoredEarlyItem[];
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
  baselineFinishDate: string;
  daysAhead: number;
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

/**
 * Signed calendar day difference: (target - other) in days.
 * Positive when target is later than other.
 */
export function diffCalendarDays(laterStr: string, earlierStr: string): number {
  const a = parseLocalDate(laterStr);
  const b = parseLocalDate(earlierStr);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((a.getTime() - b.getTime()) / msPerDay);
}

export function formatShortDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

/**
 * Short uppercase badge date (e.g. "DEC 17") for COMPLETED EARLY tags.
 */
export function formatBadgeDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const anchor = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, 6, 30, 0));
  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    month: 'short',
    day: '2-digit',
  }).formatToParts(anchor);
  const month = (parts.find((p) => p.type === 'month')?.value ?? '').toUpperCase();
  const day = parts.find((p) => p.type === 'day')?.value ?? '';
  return `${month} ${day}`;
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

function buildAnchoredLookup(curriculum: CurriculumData): Map<string, Omit<AnchoredEarlyItem, 'completedDate'>> {
  const map = new Map<string, Omit<AnchoredEarlyItem, 'completedDate'>>();

  for (const w of curriculum.warmupDays) {
    if (w.video) {
      const firstDrill = w.drills[0];
      map.set(w.video.id, {
        id: w.video.id,
        kind: 'supp_video',
        title: w.video.title,
        topic: w.topic,
        youtubeUrl: w.video.youtubeUrl,
        leetcodeUrl: firstDrill?.leetcodeUrl ?? 'https://leetcode.com/problemset/',
        questionTitle: firstDrill?.questionTitle ?? 'LeetCode Practice',
        suppVideo: w.video,
      });
    }
    for (const d of w.drills) {
      map.set(d.id, {
        id: d.id,
        kind: 'drill',
        title: d.title,
        topic: w.topic,
        youtubeUrl: d.youtubeUrl,
        leetcodeUrl: d.leetcodeUrl,
        questionTitle: d.questionTitle,
        drill: d,
      });
    }
  }

  const oop = curriculum.oopPitStop;
  const firstCheck = oop.checklist[0];
  map.set(oop.video.id, {
    id: oop.video.id,
    kind: 'supp_video',
    title: oop.video.title,
    topic: oop.topic,
    youtubeUrl: oop.video.youtubeUrl,
    leetcodeUrl: firstCheck?.leetcodeUrl ?? 'https://leetcode.com/problems/design-linked-list/',
    questionTitle: firstCheck?.questionTitle ?? 'LC #707: Design Linked List',
    suppVideo: oop.video,
  });
  for (const c of oop.checklist) {
    map.set(c.id, {
      id: c.id,
      kind: 'drill',
      title: c.title,
      topic: oop.topic,
      youtubeUrl: c.youtubeUrl,
      leetcodeUrl: c.leetcodeUrl,
      questionTitle: c.questionTitle,
      drill: c,
    });
  }

  for (const v of curriculum.videos) {
    map.set(v.id, {
      id: v.id,
      kind: 'video',
      title: v.title,
      topic: v.topic,
      youtubeUrl: v.youtubeUrl,
      leetcodeUrl: v.practiceLink?.url ?? v.leetcodeUrl,
      questionTitle: v.questionTitle,
      video: v,
    });
  }

  return map;
}

function getNextUnconsumedWarmup(
  curriculum: CurriculumData,
  excludedSet: Set<string>,
  consumedWarmupIds: Set<string>
): CustomDaySpec | null {
  for (const w of curriculum.warmupDays) {
    if (consumedWarmupIds.has(w.id)) continue;
    const hasVideo = w.video && !excludedSet.has(w.video.id);
    const remainingDrills = w.drills.filter((d) => !excludedSet.has(d.id));
    if (hasVideo || remainingDrills.length > 0) {
      return {
        ...w,
        // Preserve full customDay shape if video or any drill remains; filter only already-completed items
        drills: remainingDrills,
      };
    }
  }
  return null;
}

function getRemainingOop(
  curriculum: CurriculumData,
  excludedSet: Set<string>,
  oopAlreadyConsumed: boolean
): OopPitStopSpec | null {
  if (oopAlreadyConsumed) return null;
  const oop = curriculum.oopPitStop;
  const videoDone = excludedSet.has(oop.video.id);
  const remainingChecklist = oop.checklist.filter((c) => !excludedSet.has(c.id));
  if (videoDone && remainingChecklist.length === 0) {
    return null;
  }
  return {
    ...oop,
    checklist: remainingChecklist,
  };
}

function computeBaselineFinishDate(
  curriculum: CurriculumData,
  progress: UserProgressState,
  todayStr: string
): string {
  const baselineProgress: UserProgressState = {
    completed_ids: [],
    completed_dates: {},
    focus_logs: {},
    revision_ids: [],
    skipped_dates: progress.skipped_dates,
    daily_load: progress.daily_load,
    start_date: progress.start_date,
  };
  const skippedSet = new Set(baselineProgress.skipped_dates);
  const rawPlan = buildPlanSequence(curriculum, baselineProgress);

  let currentDate = baselineProgress.start_date || DEFAULT_START_DATE;
  let guard = 0;
  let lastDate = currentDate;

  for (let i = 0; i < rawPlan.length; i++) {
    while (skippedSet.has(currentDate) && guard < 1500) {
      currentDate = addDays(currentDate, 1);
      guard++;
    }
    while (currentDate < todayStr && guard < 1500) {
      currentDate = addDays(currentDate, 1);
      while (skippedSet.has(currentDate) && guard < 1500) {
        currentDate = addDays(currentDate, 1);
        guard++;
      }
      guard++;
    }
    lastDate = currentDate;
    currentDate = addDays(currentDate, 1);
    guard++;
  }

  return lastDate;
}

export function buildSchedule(
  curriculum: CurriculumData,
  progress: UserProgressState,
  todayStr: string = getISTDateString()
): ScheduleSummary {
  const completedSet = new Set(progress.completed_ids);
  const revisionSet = new Set(progress.revision_ids);
  const skippedSet = new Set(progress.skipped_dates);
  const completedDatesMap = progress.completed_dates ?? {};
  const startDate = progress.start_date || DEFAULT_START_DATE;
  const dailyLoad = progress.daily_load;

  const lookupMap = buildAnchoredLookup(curriculum);

  // Resolve effective IST completion date for every completed ID.
  // Items completed before actual-date tracking fall back to startDate when today > startDate,
  // or todayStr when today === startDate so current-day tests remain anchored cleanly.
  const defaultLegacyDate = todayStr > startDate ? startDate : todayStr;
  const effectiveDateOf = new Map<string, string>();
  const anchoredByDate = new Map<string, AnchoredEarlyItem[]>();

  for (const id of completedSet) {
    const rawDate = completedDatesMap[id];
    const effDate =
      typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
        ? rawDate
        : defaultLegacyDate;
    effectiveDateOf.set(id, effDate);

    const meta = lookupMap.get(id);
    if (meta) {
      const bucket = anchoredByDate.get(effDate) ?? [];
      bucket.push({ ...meta, completedDate: effDate });
      anchoredByDate.set(effDate, bucket);
    }
  }

  const completedBeforeTodaySet = new Set<string>();
  const completedThroughTodaySet = new Set<string>();
  for (const [id, effDate] of effectiveDateOf.entries()) {
    if (effDate < todayStr) {
      completedBeforeTodaySet.add(id);
    }
    if (effDate <= todayStr) {
      completedThroughTodaySet.add(id);
    }
  }

  const scheduledDays: ScheduledDay[] = [];
  const autoSkippedDates: string[] = [];

  // Step 1: Historical past days (< todayStr) strictly anchored by actual completion date.
  const allAnchoredDatesBeforeToday = Array.from(anchoredByDate.keys())
    .filter((d) => d < todayStr)
    .sort();
  const minScanDate =
    allAnchoredDatesBeforeToday.length > 0 && allAnchoredDatesBeforeToday[0] < startDate
      ? allAnchoredDatesBeforeToday[0]
      : startDate;

  let scanDate = minScanDate;
  let pastPostWarmupCount = 0;
  const allWarmupItemIds = new Set(
    curriculum.warmupDays.flatMap((w) => [
      ...(w.video ? [w.video.id] : []),
      ...w.drills.map((d) => d.id),
    ])
  );

  let pastGuard = 0;
  while (scanDate < todayStr && pastGuard < 1500) {
    const anchoredItems = anchoredByDate.get(scanDate) ?? [];
    if (anchoredItems.length > 0) {
      const anchoredVideos = anchoredItems
        .map((x) => x.video)
        .filter((v): v is CurriculumVideo => Boolean(v));
      const hasMainVideos = anchoredVideos.length > 0;
      const hasWarmupOnly = anchoredItems.every((x) => allWarmupItemIds.has(x.id));
      const firstTopic = anchoredItems[0].topic;
      const firstPhase: PhaseId =
        anchoredVideos[0]?.phase ??
        (hasWarmupOnly ? 'basics' : 'foundations');

      if (hasMainVideos) {
        pastPostWarmupCount++;
      }

      const planIdx = scheduledDays.length + 1;
      const weekNumber = Math.floor((planIdx - 1) / 7) + 1;
      const dayOfWeek = ((planIdx - 1) % 7) + 1;

      scheduledDays.push({
        planIndex: planIdx,
        weekNumber,
        dayOfWeek,
        date: scanDate,
        dayType: 'anchored_log',
        title: `Completed ${formatShortDate(scanDate)} (${anchoredItems.length} item${
          anchoredItems.length > 1 ? 's' : ''
        })`,
        subtitle: `Actual IST completion anchor · ${anchoredItems.length} unit${
          anchoredItems.length > 1 ? 's' : ''
        } locked.`,
        topic: firstTopic,
        phase: firstPhase,
        videos: anchoredVideos,
        earlyCompletedItems: anchoredItems,
        trackableIds: anchoredItems.map((x) => x.id),
        isComplete: true,
        isToday: false,
        isPast: true,
      });
    } else if (scanDate >= startDate && !skippedSet.has(scanDate)) {
      autoSkippedDates.push(scanDate);
    }

    scanDate = addDays(scanDate, 1);
    pastGuard++;
  }

  // Step 2: Assign Today's slot + dynamically compress all remaining uncompleted tasks from Tomorrow onward.
  const todaySkipped = skippedSet.has(todayStr);

  // Track which warmups / OOP / videos remain as of the start of Today (excluding strictly < todayStr)
  // and once Today's slot is emitted, advance remaining horizon excluding everything completed <= todayStr.
  let activeHorizonExcluded = new Set(completedBeforeTodaySet);
  const consumedWarmups = new Set<string>();
  let consumedOop = false;

  // Build ordered uncompleted video cursor starting from what wasn't completed before today
  let currentDate = todayStr;
  let guard = 0;

  while (skippedSet.has(currentDate) && guard < 1500) {
    currentDate = addDays(currentDate, 1);
    guard++;
  }

  // Advance video cursor sequentially using activeHorizonExcluded
  let videoCursorIdx = 0;
  let oopEmitted = false;
  let cycleDayCounter = Math.max(4, 4 + pastPostWarmupCount);
  const weekProblemsHistory: CurriculumVideo[][] = [];
  for (let w = 0; w < Math.floor((cycleDayCounter - 1) / 7); w++) {
    weekProblemsHistory.push([]);
  }
  let currentWeekProblems: CurriculumVideo[] = [];

  const getNextRemainingVideoIdx = (startFrom: number, excluded: Set<string>): number => {
    let idx = startFrom;
    while (idx < curriculum.videos.length && excluded.has(curriculum.videos[idx].id)) {
      idx++;
    }
    return idx;
  };

  // Seed initial week problems from completed videos so spaced repetition remains populated
  for (const v of curriculum.videos) {
    if (v.kind === 'problem' && completedBeforeTodaySet.has(v.id)) {
      currentWeekProblems.push(v);
    }
  }

  const pushDayAndAdvance = (
    rawDay: Omit<ScheduledDay, 'date' | 'isComplete' | 'isToday' | 'isPast' | 'earlyCompletedItems'>,
    earlyItems: AnchoredEarlyItem[],
    slotDate: string
  ) => {
    const isComplete =
      rawDay.trackableIds.length > 0
        ? rawDay.trackableIds.every((id) => completedSet.has(id))
        : slotDate < todayStr;

    scheduledDays.push({
      ...rawDay,
      date: slotDate,
      earlyCompletedItems: earlyItems,
      isComplete,
      isToday: slotDate === todayStr,
      isPast: slotDate < todayStr,
    });
  };

  let slotGuard = 0;
  while (slotGuard < 1000) {
    while (skippedSet.has(currentDate) && guard < 1500) {
      currentDate = addDays(currentDate, 1);
      guard++;
    }

    const isEmittingTodaySlot = currentDate === todayStr;

    // 2a. Remaining Warm-up days come first
    const nextWarmup = getNextUnconsumedWarmup(
      curriculum,
      activeHorizonExcluded,
      consumedWarmups
    );

    if (nextWarmup) {
      consumedWarmups.add(nextWarmup.id);
      const specVideo =
        nextWarmup.video && !activeHorizonExcluded.has(nextWarmup.video.id)
          ? nextWarmup.video
          : undefined;
      const trackableIds = [
        ...(specVideo ? [specVideo.id] : []),
        ...nextWarmup.drills.map((d) => d.id),
      ];
      const baseSet = new Set(trackableIds);
      const earlyTodayItems = isEmittingTodaySlot
        ? (anchoredByDate.get(todayStr) ?? []).filter((item) => !baseSet.has(item.id))
        : [];

      const planIdx = scheduledDays.length + 1;
      const customDayClean: CustomDaySpec = specVideo
        ? { ...nextWarmup, video: specVideo }
        : { ...nextWarmup, video: nextWarmup.video };

      pushDayAndAdvance(
        {
          planIndex: planIdx,
          weekNumber: 1,
          dayOfWeek: nextWarmup.dayNumber,
          dayType: 'warmup',
          title: nextWarmup.title,
          subtitle: nextWarmup.subtitle,
          topic: nextWarmup.topic,
          phase: nextWarmup.phase,
          videos: [],
          customDay: customDayClean,
          trackableIds,
        },
        earlyTodayItems,
        currentDate
      );

      // After emitting Today's slot, switch future horizon to exclude ALL items completed <= todayStr!
      if (isEmittingTodaySlot) {
        activeHorizonExcluded = new Set(completedThroughTodaySet);
      }

      currentDate = addDays(currentDate, 1);
      slotGuard++;
      continue;
    }

    // 2b. Check whether any curriculum videos or OOP pit stop still remain
    videoCursorIdx = getNextRemainingVideoIdx(videoCursorIdx, activeHorizonExcluded);
    const remainingOop = getRemainingOop(curriculum, activeHorizonExcluded, consumedOop);
    const hasRemainingVideos = videoCursorIdx < curriculum.videos.length;

    if (!hasRemainingVideos && !remainingOop) {
      break;
    }

    const weekNumber = Math.floor((cycleDayCounter - 1) / 7) + 1;
    const dayOfWeek = ((cycleDayCounter - 1) % 7) + 1;

    if (dayOfWeek <= 5) {
      const nextVideo = curriculum.videos[videoCursorIdx];
      if (
        remainingOop &&
        (!nextVideo || nextVideo.index >= curriculum.oopPitStop.insertBeforeVideoIndex)
      ) {
        consumedOop = true;
        oopEmitted = true;
        const oop = remainingOop;
        const includeOopVideo = !activeHorizonExcluded.has(oop.video.id);
        const trackableIds = [
          ...(includeOopVideo ? [oop.video.id] : []),
          ...oop.checklist.map((c) => c.id),
        ];
        const baseSet = new Set(trackableIds);
        const earlyTodayItems = isEmittingTodaySlot
          ? (anchoredByDate.get(todayStr) ?? []).filter((item) => !baseSet.has(item.id))
          : [];

        pushDayAndAdvance(
          {
            planIndex: scheduledDays.length + 1,
            weekNumber,
            dayOfWeek,
            dayType: 'oop',
            title: oop.title,
            subtitle: oop.subtitle,
            topic: oop.topic,
            phase: oop.phase,
            videos: [],
            oopPitStop: oop,
            trackableIds,
          },
          earlyTodayItems,
          currentDate
        );

        if (isEmittingTodaySlot) {
          activeHorizonExcluded = new Set(completedThroughTodaySet);
        }

        currentDate = addDays(currentDate, 1);
        cycleDayCounter++;
        slotGuard++;
        continue;
      }

      // Pack up to `dailyLoad` remaining uncompleted videos (stopping cleanly before OOP Pit Stop)
      const batch: CurriculumVideo[] = [];
      let scanIdx = videoCursorIdx;
      while (batch.length < dailyLoad && scanIdx < curriculum.videos.length) {
        const candidate = curriculum.videos[scanIdx];
        if (activeHorizonExcluded.has(candidate.id)) {
          scanIdx++;
          continue;
        }
        if (
          remainingOop &&
          !oopEmitted &&
          candidate.index >= curriculum.oopPitStop.insertBeforeVideoIndex
        ) {
          break;
        }
        batch.push(candidate);
        scanIdx++;
      }
      videoCursorIdx = scanIdx;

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
        const trackableIds = batch.map((v) => v.id);
        const baseSet = new Set(trackableIds);
        const earlyTodayItems = isEmittingTodaySlot
          ? (anchoredByDate.get(todayStr) ?? []).filter((item) => !baseSet.has(item.id))
          : [];

        pushDayAndAdvance(
          {
            planIndex: scheduledDays.length + 1,
            weekNumber,
            dayOfWeek,
            dayType: 'learn',
            title:
              startIdx === endIdx
                ? `Session #${startIdx}: ${primaryTopic}`
                : `Sessions #${startIdx}–#${endIdx}: ${primaryTopic}`,
            subtitle: `${batch.length} video${
              batch.length > 1 ? 's' : ''
            } scheduled at ${dailyLoad}/day load.`,
            topic: primaryTopic,
            phase: primaryPhase,
            videos: batch,
            trackableIds,
          },
          earlyTodayItems,
          currentDate
        );

        if (isEmittingTodaySlot) {
          activeHorizonExcluded = new Set(completedThroughTodaySet);
        }

        currentDate = addDays(currentDate, 1);
        cycleDayCounter++;
        slotGuard++;
        continue;
      }
    } else if (dayOfWeek === 6) {
      const weekFlagged = currentWeekProblems.filter((v) => revisionSet.has(v.id));
      const anyFlagged =
        weekFlagged.length > 0
          ? weekFlagged
          : curriculum.videos.filter((v) => revisionSet.has(v.id)).slice(0, 4);
      const trackableIds = anyFlagged.map((v) => `rev1-w${weekNumber}-${v.id}`);
      const baseSet = new Set(trackableIds);
      const earlyTodayItems = isEmittingTodaySlot
        ? (anchoredByDate.get(todayStr) ?? []).filter((item) => !baseSet.has(item.id))
        : [];

      pushDayAndAdvance(
        {
          planIndex: scheduledDays.length + 1,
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
          trackableIds,
        },
        earlyTodayItems,
        currentDate
      );

      if (isEmittingTodaySlot) {
        activeHorizonExcluded = new Set(completedThroughTodaySet);
      }

      currentDate = addDays(currentDate, 1);
      cycleDayCounter++;
      slotGuard++;
      continue;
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

      const trackableIds = spacedPool.map((v) => `rev2-w${weekNumber}-${v.id}`);
      const baseSet = new Set(trackableIds);
      const earlyTodayItems = isEmittingTodaySlot
        ? (anchoredByDate.get(todayStr) ?? []).filter((item) => !baseSet.has(item.id))
        : [];

      pushDayAndAdvance(
        {
          planIndex: scheduledDays.length + 1,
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
          trackableIds,
        },
        earlyTodayItems,
        currentDate
      );

      if (isEmittingTodaySlot) {
        activeHorizonExcluded = new Set(completedThroughTodaySet);
      }

      currentDate = addDays(currentDate, 1);
      cycleDayCounter++;
      slotGuard++;
      continue;
    }

    currentDate = addDays(currentDate, 1);
    cycleDayCounter++;
    slotGuard++;
  }

  // Edge case: if all curriculum items are already done AND Today wasn't emitted yet,
  // still expose Today's anchored completions if any were completed on todayStr.
  if (!scheduledDays.some((d) => d.date === todayStr) && anchoredByDate.has(todayStr)) {
    const todayAnchored = anchoredByDate.get(todayStr)!;
    const anchoredVideos = todayAnchored
      .map((x) => x.video)
      .filter((v): v is CurriculumVideo => Boolean(v));
    const planIdx = scheduledDays.length + 1;
    scheduledDays.push({
      planIndex: planIdx,
      weekNumber: Math.floor((planIdx - 1) / 7) + 1,
      dayOfWeek: ((planIdx - 1) % 7) + 1,
      date: todayStr,
      dayType: 'anchored_log',
      title: `Completed Today (${todayAnchored.length} item${todayAnchored.length > 1 ? 's' : ''})`,
      subtitle: 'All curriculum items complete — anchored on IST completion date.',
      topic: todayAnchored[0]?.topic ?? 'Ascent Complete',
      phase: anchoredVideos[0]?.phase ?? 'advanced',
      videos: anchoredVideos,
      earlyCompletedItems: todayAnchored,
      trackableIds: todayAnchored.map((x) => x.id),
      isComplete: true,
      isToday: true,
      isPast: false,
    });
  }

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

  // Consecutive calendar-day streak up to todayStr
  const completedByCalendarDate = new Map<string, boolean>();
  for (const d of scheduledDays) {
    if (d.date <= todayStr && d.trackableIds.length > 0) {
      completedByCalendarDate.set(
        d.date,
        (completedByCalendarDate.get(d.date) ?? false) || d.isComplete
      );
    }
  }
  let streakDays = 0;
  let streakCursor = todayStr;
  if (completedByCalendarDate.get(todayStr)) {
    streakDays++;
    streakCursor = addDays(todayStr, -1);
  } else {
    streakCursor = addDays(todayStr, -1);
  }
  while (streakCursor >= minScanDate) {
    if (completedByCalendarDate.get(streakCursor)) {
      streakDays++;
      streakCursor = addDays(streakCursor, -1);
    } else {
      break;
    }
  }

  const estimatedFinishDate =
    scheduledDays.length > 0
      ? scheduledDays[scheduledDays.length - 1].date
      : todayStr;
  const baselineFinishDate = computeBaselineFinishDate(curriculum, progress, todayStr);
  const daysAhead = Math.max(0, diffCalendarDays(baselineFinishDate, estimatedFinishDate));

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
    baselineFinishDate,
    daysAhead,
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
