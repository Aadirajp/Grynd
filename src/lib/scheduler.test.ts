import { describe, expect, it } from 'vitest';
import curriculumJson from '../data/curriculum.json';
import type { CurriculumData, UserProgressState } from '../types/curriculum';
import {
  addDays,
  buildSchedule,
  DEFAULT_START_DATE,
  formatISTHeaderDate,
  getISTDateString,
  getNextBonusCandidate,
} from './scheduler';
import { computeExpeditionSummary } from './gamification';

const curriculum = curriculumJson as CurriculumData;

function makeProgress(overrides: Partial<UserProgressState> = {}): UserProgressState {
  return {
    completed_ids: [],
    revision_ids: [],
    skipped_dates: [],
    daily_load: 3,
    start_date: '2026-12-17',
    ...overrides,
  };
}

describe('GRYND Scheduler Engine', () => {
  it('assigns Warm-Up Days 1-3 before starting curriculum videos on Day 4', () => {
    const schedule = buildSchedule(curriculum, makeProgress(), '2026-12-17');
    expect(schedule.days[0].dayType).toBe('warmup');
    expect(schedule.days[1].dayType).toBe('warmup');
    expect(schedule.days[2].dayType).toBe('warmup');
    expect(schedule.days[3].dayType).toBe('learn');
    expect(schedule.days[3].videos[0].index).toBe(1);
    expect(schedule.days[3].videos).toHaveLength(3);
  });

  it('inserts OOP Pit Stop strictly before Linked List video #55', () => {
    const schedule = buildSchedule(curriculum, makeProgress({ daily_load: 3 }), '2026-12-17');
    const oopIdx = schedule.days.findIndex((d) => d.dayType === 'oop');
    expect(oopIdx).toBeGreaterThan(3);

    const beforeOop = schedule.days
      .slice(0, oopIdx)
      .flatMap((d) => d.videos.map((v) => v.index));
    const afterOop = schedule.days
      .slice(oopIdx + 1)
      .flatMap((d) => d.videos.map((v) => v.index));

    expect(Math.max(...beforeOop)).toBe(54);
    expect(afterOop[0]).toBe(55);
  });

