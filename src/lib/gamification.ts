import type { CurriculumData, MilestoneKey, UserProgressState } from '../types/curriculum';

export interface RidgeCheckpoint {
  key: MilestoneKey | 'SUMMIT';
  thresholdPct: number;
  cleared: boolean;
}

export interface ExpeditionSummary {
  totalXp: number;
  soloMasteryCount: number;
  soloMasteryXp: number;
  reviseCount: number;
  comebackCount: number;
  bonusCount: number;
  focusSessionsCount: number;
  focusMinutesTotal: number;
  rankTitle: string;
  checkpoints: RidgeCheckpoint[];
  latestClearedCheckpoint: RidgeCheckpoint | null;
}

export const RIDGE_CHECKPOINTS: { key: MilestoneKey | 'SUMMIT'; thresholdPct: number }[] = [
  { key: 'WARMUP', thresholdPct: 0.4 },
  { key: 'ARRAYS', thresholdPct: 14 },
  { key: 'STRINGS', thresholdPct: 28 },
  { key: 'HASHING', thresholdPct: 42 },
  { key: 'RECURSION', thresholdPct: 56 },
  { key: 'LINKED LISTS', thresholdPct: 70 },
  { key: 'TREES', thresholdPct: 84 },
  { key: 'GRAPHS', thresholdPct: 96 },
  { key: 'SUMMIT', thresholdPct: 100 },
];

export function getExpeditionRank(elevationPercent: number): string {
  if (elevationPercent >= 100) return 'SUMMIT ARCHITECT';
  if (elevationPercent >= 80) return 'HIGH-ALTITUDE LEAD';
  if (elevationPercent >= 55) return 'RIDGE SURVEYOR';
  if (elevationPercent >= 30) return 'SLOPE NAVIGATOR';
  if (elevationPercent >= 10) return 'ASCENT DRAFTER';
  if (elevationPercent > 0) return 'TRAILHEAD INITIATE';
  return 'BASE CAMP // READY';
}

export function computeExpeditionSummary(
  curriculum: CurriculumData,
  progress: UserProgressState,
  elevationPercent: number,
  comebackIds: string[],
  bonusVideoIds: string[]
): ExpeditionSummary {
  const completedSet = new Set(progress.completed_ids);
  const revisionSet = new Set(progress.revision_ids);
  const bonusSet = new Set(bonusVideoIds);

  let totalXp = 0;
  let soloMasteryCount = 0;
  let soloMasteryXp = 0;
  let reviseCount = 0;
  let bonusCount = 0;

  // Warm-Up & OOP drills/videos: +25 XP each when completed
  for (const w of curriculum.warmupDays) {
    if (completedSet.has(w.video.id)) totalXp += 25;
    for (const d of w.drills) {
      if (completedSet.has(d.id)) totalXp += 25;
    }
  }
  if (completedSet.has(curriculum.oopPitStop.video.id)) totalXp += 25;
  for (const c of curriculum.oopPitStop.checklist) {
    if (completedSet.has(c.id)) totalXp += 25;
  }

  // Curriculum videos
  for (const v of curriculum.videos) {
    if (!completedSet.has(v.id)) continue;
    totalXp += 25;

    if (v.kind === 'problem') {
      if (revisionSet.has(v.id)) {
        reviseCount++;
        totalXp += 15; // +15 XP initial revise credit (+35 XP delta when cleared later)
      } else {
        soloMasteryCount++;
        soloMasteryXp += 50;
        totalXp += 50; // +50 XP Solo Mastery bonus
      }
    }

    if (bonusSet.has(v.id)) {
      bonusCount++;
      totalXp += 75; // +75 BONUS XP for pulling & completing a bonus task
    }
  }

  // Also award +75 BONUS XP for any Warm-Up/OOP bonus drills completed ahead of schedule
  for (const bid of bonusSet) {
    if (!bid.startsWith('v-') && completedSet.has(bid)) {
      bonusCount++;
      totalXp += 75;
    }
  }

  // Deep-work Focus Timer sessions: +25 XP per logged focus block
  let focusSessionsCount = 0;
  let focusMinutesTotal = 0;
  for (const entry of Object.values(progress.focus_logs ?? {})) {
    if (!entry) continue;
    const sess = Number(entry.sessions) || 0;
    const mins = Number(entry.minutes) || 0;
    focusSessionsCount += sess;
    focusMinutesTotal += mins;
    totalXp += sess * 25;
  }

  const checkpoints: RidgeCheckpoint[] = RIDGE_CHECKPOINTS.map((cp) => ({
    key: cp.key,
    thresholdPct: cp.thresholdPct,
    cleared: elevationPercent >= cp.thresholdPct,
  }));

  const clearedList = checkpoints.filter((c) => c.cleared);
  const latestClearedCheckpoint =
    clearedList.length > 0 ? clearedList[clearedList.length - 1] : null;

  return {
    totalXp,
    soloMasteryCount,
    soloMasteryXp,
    reviseCount,
    comebackCount: comebackIds.length,
    bonusCount,
    focusSessionsCount,
    focusMinutesTotal,
    rankTitle: getExpeditionRank(elevationPercent),
    checkpoints,
    latestClearedCheckpoint,
  };
}
