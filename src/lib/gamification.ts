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
