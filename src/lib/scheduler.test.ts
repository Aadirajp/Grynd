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
    completed_dates: {},
    focus_logs: {},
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

  it('recalculates total schedule length when daily_load changes (2 vs 3 vs 4)', () => {
    const s2 = buildSchedule(curriculum, makeProgress({ daily_load: 2 }), '2026-12-17');
    const s3 = buildSchedule(curriculum, makeProgress({ daily_load: 3 }), '2026-12-17');
    const s4 = buildSchedule(curriculum, makeProgress({ daily_load: 4 }), '2026-12-17');

    expect(s2.estimatedFinishDate > s3.estimatedFinishDate).toBe(true);
    expect(s3.estimatedFinishDate > s4.estimatedFinishDate).toBe(true);
  });

  it('shifts all remaining days forward by +1 when today is skipped without piling tasks', () => {
    const base = buildSchedule(curriculum, makeProgress(), '2026-12-17');
    const skipped = buildSchedule(
      curriculum,
      makeProgress({ skipped_dates: ['2026-12-17'] }),
      '2026-12-17'
    );

    expect(skipped.todaySkipped).toBe(true);
    expect(skipped.days[0].date).toBe('2026-12-18');
    expect(skipped.estimatedFinishDate).toBe(addDays(base.estimatedFinishDate, 1));
  });

  it('auto-adjusts past incomplete days forward onto today without piling missed tasks', () => {
    const schedule = buildSchedule(
      curriculum,
      makeProgress({ start_date: '2026-12-15' }),
      '2026-12-17'
    );

    // Since Day 1 was incomplete on Dec 15 & Dec 16, it shifts cleanly onto today (Dec 17)
    expect(schedule.autoSkippedDates).toEqual(['2026-12-15', '2026-12-16']);
    expect(schedule.days[0].date).toBe('2026-12-17');
    expect(schedule.days[0].planIndex).toBe(1);
    expect(schedule.days[1].date).toBe('2026-12-18');
  });

  it('populates Revision Day 1 with Needs Revision problems and Day 7 with spaced repetition', () => {
    const flagged = ['v-007', 'v-017'];
    const completed = ['v-007', 'v-008', 'v-017', 'v-018'];
    const schedule = buildSchedule(
      curriculum,
      makeProgress({ revision_ids: flagged, completed_ids: completed }),
      '2026-12-17'
    );

    const rev1 = schedule.days.find((d) => d.dayType === 'revision_needs');
    const rev2 = schedule.days.find(
      (d) => d.dayType === 'revision_spaced' && d.weekNumber >= 4
    );
    expect(rev1).toBeDefined();
    expect(rev1!.revisionPoolVideos!.map((v) => v.id)).toEqual(['v-007', 'v-017']);
    expect(rev2).toBeDefined();
    expect(rev2!.revisionPoolVideos!.length).toBeGreaterThan(0);
  });

  it('compresses EST. FINISH when earlier videos are already marked watched', () => {
    const base = buildSchedule(curriculum, makeProgress(), '2026-12-17');
    const priorWatched = curriculum.videos.slice(0, 15).map((v) => v.id);
    const caughtUp = buildSchedule(
      curriculum,
      makeProgress({ completed_ids: priorWatched }),
      '2026-12-17'
    );

    expect(caughtUp.completedVideoCount).toBe(15);
    expect(caughtUp.estimatedFinishDate < base.estimatedFinishDate).toBe(true);
  });

  it('resolves IST dates cleanly and advances elevation on Day 1 drill completion', () => {
    expect(DEFAULT_START_DATE).toBe('2026-12-17');
    // 2026-12-16 19:00 UTC is 2026-12-17 00:30 IST
    const utcEvening = new Date('2026-12-16T19:00:00Z');
    const istDate = getISTDateString(utcEvening);
    expect(istDate).toBe('2026-12-17');
    expect(formatISTHeaderDate(istDate)).toBe('THU, DEC 17, 2026');

    const withOneDrill = buildSchedule(
      curriculum,
      makeProgress({ completed_ids: ['d1-prime'] }),
      '2026-12-17'
    );
    expect(withOneDrill.todayHeaderLabel).toBe('THU, DEC 17, 2026 // DAY 1 OF ASCENT');
    expect(withOneDrill.completedTotalUnits).toBe(1);
    expect(withOneDrill.elevationPercent).toBeGreaterThan(0);
  });

  it('guarantees 100% of videos, drills, and OOP items have valid http/https YouTube and LeetCode URLs', () => {
    const assertHttpUrl = (u: string | undefined | null) => {
      expect(typeof u).toBe('string');
      expect(u).toMatch(/^https?:\/\//);
      expect(u).not.toBe('#');
    };

    for (const v of curriculum.videos) {
      assertHttpUrl(v.youtubeUrl);
      assertHttpUrl(v.leetcodeUrl);
      expect(v.questionTitle.trim().length).toBeGreaterThan(0);
      if (v.practiceLink) {
        assertHttpUrl(v.practiceLink.url);
      }
    }

    for (const w of curriculum.warmupDays) {
      assertHttpUrl(w.video.youtubeUrl);
      for (const d of w.drills) {
        assertHttpUrl(d.youtubeUrl);
        assertHttpUrl(d.leetcodeUrl);
        expect(d.questionTitle.trim().length).toBeGreaterThan(0);
      }
    }

    assertHttpUrl(curriculum.oopPitStop.video.youtubeUrl);
    for (const c of curriculum.oopPitStop.checklist) {
      assertHttpUrl(c.youtubeUrl);
      assertHttpUrl(c.leetcodeUrl);
      expect(c.questionTitle.trim().length).toBeGreaterThan(0);
    }
  });

  it('computes XP, Solo Mastery (+50) vs Revise (+15), Bonus (+75), and Ridge Checkpoints', () => {
    // v-007 is a LeetCode problem (Palindrome Number); v-001 is a Concept video
    const expSolo = computeExpeditionSummary(
      curriculum,
      makeProgress({ completed_ids: ['v-001', 'v-007'], revision_ids: [] }),
      15,
      ['v-007'],
      ['v-007']
    );
    // v-001 (25) + v-007 (25 base + 50 solo + 75 bonus) = 175 XP
    expect(expSolo.totalXp).toBe(175);
    expect(expSolo.soloMasteryCount).toBe(1);
    expect(expSolo.comebackCount).toBe(1);
    expect(expSolo.latestClearedCheckpoint?.key).toBe('ARRAYS');

    const expRevise = computeExpeditionSummary(
      curriculum,
      makeProgress({ completed_ids: ['v-007'], revision_ids: ['v-007'] }),
      0.5,
      [],
      []
    );
    // v-007 (25 base + 15 revise) = 40 XP
    expect(expRevise.totalXp).toBe(40);
    expect(expRevise.reviseCount).toBe(1);
  });

  it('pulls next uncompleted bonus task sequentially from tomorrow when Today is locked', () => {
    const day1Ids = [
      curriculum.warmupDays[0].video.id,
      ...curriculum.warmupDays[0].drills.map((d) => d.id),
    ];
    const progress = makeProgress({ completed_ids: day1Ids });
    const schedule = buildSchedule(curriculum, progress, '2026-12-17');

    const firstBonus = getNextBonusCandidate(curriculum, schedule, progress, []);
    expect(firstBonus).not.toBeNull();
    expect(firstBonus!.id).toBe(curriculum.warmupDays[1].video.id);

    const secondBonus = getNextBonusCandidate(curriculum, schedule, progress, [firstBonus!.id]);
    expect(secondBonus).not.toBeNull();
    expect(secondBonus!.id).toBe(curriculum.warmupDays[1].drills[0].id);
  });

  it('anchors extra tasks completed today onto todayStr and compresses future days with zero ghost gaps', () => {
    const base = buildSchedule(curriculum, makeProgress(), '2026-12-17');
    const day1Ids = [
      curriculum.warmupDays[0].video.id,
      ...curriculum.warmupDays[0].drills.map((d) => d.id),
    ];
    // Complete all of Day 1 PLUS all of Day 2 AND Videos #1–#4 on 2026-12-17
    const day2Ids = [
      curriculum.warmupDays[1].video.id,
      ...curriculum.warmupDays[1].drills.map((d) => d.id),
    ];
    const extraVideos = ['v-001', 'v-002', 'v-003', 'v-004'];
    const allDoneToday = [...day1Ids, ...day2Ids, ...extraVideos];
    const completedDates = Object.fromEntries(allDoneToday.map((id) => [id, '2026-12-17']));

    const compressed = buildSchedule(
      curriculum,
      makeProgress({ completed_ids: allDoneToday, completed_dates: completedDates }),
      '2026-12-17'
    );

    // Day 1 on 2026-12-17 holds Day 1 base + Day 2 items + Videos #1-#4 anchored to 2026-12-17
    expect(compressed.todayDay?.date).toBe('2026-12-17');
    expect(compressed.todayDay?.earlyCompletedItems.map((i) => i.id)).toEqual([
      ...day2Ids,
      ...extraVideos,
    ]);

    // Tomorrow (2026-12-18) skips completed Day 2 and jumps straight to Warm-Up Day 03
    expect(compressed.days[1].date).toBe('2026-12-18');
    expect(compressed.days[1].customDay?.id).toBe('warmup-day-3');

    // First learn day (2026-12-19) skips v-001..v-004 and packs #5-#7 cleanly at daily_load = 3
    expect(compressed.days[2].date).toBe('2026-12-19');
    expect(compressed.days[2].dayType).toBe('learn');
    expect(compressed.days[2].videos.map((v) => v.index)).toEqual([5, 6, 7]);

    // EST. FINISH pulls earlier relative to baseline
    expect(compressed.estimatedFinishDate < base.estimatedFinishDate).toBe(true);
    expect(compressed.daysAhead).toBeGreaterThanOrEqual(2);
  });

  it('re-enters an unchecked item cleanly back into the uncompleted queue and updates EST. FINISH', () => {
    const day1Ids = [
      curriculum.warmupDays[0].video.id,
      ...curriculum.warmupDays[0].drills.map((d) => d.id),
    ];
    const allIds = [...day1Ids, 'v-001', 'v-002', 'v-003'];
    const datesWithV2 = Object.fromEntries(allIds.map((id) => [id, '2026-12-17']));
    const sChecked = buildSchedule(
      curriculum,
      makeProgress({ completed_ids: allIds, completed_dates: datesWithV2 }),
      '2026-12-17'
    );

    // First learn day starts at #4 when #1..#3 were done
    const learnWith3 = sChecked.days.find((d) => d.dayType === 'learn');
    expect(learnWith3?.videos.map((v) => v.index)).toEqual([4, 5, 6]);

    // Now uncheck v-002 (remove from completed_ids and completed_dates)
    const datesWithoutV2 = { ...datesWithV2 };
    delete datesWithoutV2['v-002'];
    const sUnchecked = buildSchedule(
      curriculum,
      makeProgress({
        completed_ids: allIds.filter((id) => id !== 'v-002'),
        completed_dates: datesWithoutV2,
      }),
      '2026-12-17'
    );

    const learnAfterUncheck = sUnchecked.days.find((d) => d.dayType === 'learn');
    expect(learnAfterUncheck?.videos.map((v) => v.index)).toEqual([2, 4, 5]);
  });

  it('preserves historical anchored days on past calendar dates when opening on the next day', () => {
    const day1Ids = [
      curriculum.warmupDays[0].video.id,
      ...curriculum.warmupDays[0].drills.map((d) => d.id),
    ];
    const day2Ids = [
      curriculum.warmupDays[1].video.id,
      ...curriculum.warmupDays[1].drills.map((d) => d.id),
    ];
    const doneOnDec17 = [...day1Ids, ...day2Ids, 'v-001'];
    const completedDates = Object.fromEntries(doneOnDec17.map((id) => [id, '2026-12-17']));

    // User opens GRYND on 2026-12-18 (next day)
    const nextDaySchedule = buildSchedule(
      curriculum,
      makeProgress({ completed_ids: doneOnDec17, completed_dates: completedDates }),
      '2026-12-18'
    );

    // Dec 17 stays anchored with all 13 items completed on Dec 17
    expect(nextDaySchedule.days[0].date).toBe('2026-12-17');
    expect(nextDaySchedule.days[0].dayType).toBe('anchored_log');
    expect(nextDaySchedule.days[0].trackableIds).toHaveLength(doneOnDec17.length);

    // Today (2026-12-18) is Warm-Up Day 03, followed by Sessions #2-#4 on Dec 19
    expect(nextDaySchedule.todayDay?.date).toBe('2026-12-18');
    expect(nextDaySchedule.todayDay?.customDay?.id).toBe('warmup-day-3');
    expect(nextDaySchedule.days[2].videos.map((v) => v.index)).toEqual([2, 3, 4]);
  });

  it('awards +25 XP per logged focus session and summarizes focus totals', () => {
    const exp = computeExpeditionSummary(
      curriculum,
      makeProgress({
        focus_logs: {
          '2026-12-16': { minutes: 50, sessions: 2 },
          '2026-12-17': { minutes: 25, sessions: 1 },
        },
      }),
      0,
      [],
      []
    );
    expect(exp.focusSessionsCount).toBe(3);
    expect(exp.focusMinutesTotal).toBe(75);
    expect(exp.totalXp).toBe(75);
  });
});
