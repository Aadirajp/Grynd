import {
  formatShortDate,
  type BonusCandidate,
  type ScheduleSummary,
} from '../lib/scheduler';
import type { UserProgressState } from '../types/curriculum';
import type { StampToast } from '../hooks/useGryndStore';
import { TaskRow } from './TaskRow';

interface TodayViewProps {
  schedule: ScheduleSummary;
  progress: UserProgressState;
  isTodayGoalLocked: boolean;
  lastStamp: StampToast | null;
  pushedBonusItems: BonusCandidate[];
  nextBonusCandidate: BonusCandidate | null;
  onPullNextBonusTask: (candidate: BonusCandidate) => void;
  onToggleComplete: (id: string, isBonus?: boolean) => void;
  onToggleRevision: (id: string) => void;
  onToggleSkipToday: () => void;
  onOpenEarlierChecklist: () => void;
}

function getCandidateTitle(c: BonusCandidate): string {
  if (c.kind === 'video') return c.video.title;
  if (c.kind === 'supp_video') return c.suppVideo.title;
  return c.drill.title;
}

export function TodayView({
  schedule,
  progress,
  isTodayGoalLocked,
  lastStamp,
  pushedBonusItems,
  nextBonusCandidate,
  onPullNextBonusTask,
  onToggleComplete,
  onToggleRevision,
  onToggleSkipToday,
  onOpenEarlierChecklist,
}: TodayViewProps) {
  const completedSet = new Set(progress.completed_ids);
  const revisionSet = new Set(progress.revision_ids);
  const day = schedule.todayDay;

  const todayDoneCount = day
    ? day.trackableIds.filter((id) => completedSet.has(id)).length
    : 0;
  const todayTotalCount = day ? day.trackableIds.length : 0;
  const unitNoun =
    day?.dayType === 'warmup' || day?.dayType === 'oop'
      ? day.customDay?.video || day.oopPitStop
        ? 'items'
        : 'drills'
      : 'videos';

  return (
    <section
      className="border border-[#1E1916] rounded-[3px] bg-[#F2ECE0] overflow-hidden"
      aria-label="Today's Schedule"
    >
      {/* Header Bar */}
      <div className="px-4 py-3 bg-[#EAE2D3] border-b border-[#1E1916] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] font-bold uppercase tracking-[0.1em] text-[#C85A32]">
            <span>{schedule.todayHeaderLabel}</span>
            {day && (
              <span className="text-[#66594E] font-normal">
                · WEEK {day.weekNumber}
              </span>
            )}
            {day && (
              <span className="px-1.5 py-0.5 text-[9px] bg-[#C85A32] text-[#F2ECE0] rounded-[2px]">
                {day.topic.toUpperCase()}
              </span>
            )}
            {isTodayGoalLocked && (
              <span className="stamp-enter px-2 py-0.5 text-[10px] bg-[#2B6E6E] text-[#F2ECE0] rounded-[2px]">
                DAILY GOAL LOCKED // STREAK +1
              </span>
            )}
          </div>
          <h3 className="font-heading text-[16px] font-bold text-[#1E1916]">
            {schedule.todaySkipped
              ? 'Today Marked Skipped (+1 Day Shift Active)'
              : day?.title ?? 'All Curriculum Sessions Complete'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenEarlierChecklist}
            className="font-mono-tech text-[10px] uppercase tracking-[0.06em] px-2.5 py-1 border border-[#1E1916] bg-[#F2ECE0] text-[#1E1916] hover:bg-[#1E1916] hover:text-[#F2ECE0] rounded-[2px] transition-colors duration-[120ms] cursor-pointer"
          >
            + Tick Earlier Videos
          </button>
          {day && !schedule.todaySkipped && (
            <span
              className={`font-mono-tech text-[11px] px-2.5 py-1 border rounded-[2px] ${
                isTodayGoalLocked
                  ? 'border-[#1E1916] bg-[#2B6E6E] text-[#F2ECE0] stamp-enter'
                  : 'border-[#1E1916] bg-[#F2ECE0] text-[#1E1916]'
              }`}
            >
              <strong>
                {todayDoneCount} / {todayTotalCount}
              </strong>{' '}
              {unitNoun} done today
            </span>
          )}
        </div>
      </div>

      {/* Live Tactile Ink-Stamp Confirmation Strip */}
      {lastStamp && (
        <div
          key={lastStamp.seq}
          className={`stamp-enter px-4 py-1.5 border-b border-[#C2B59F] font-mono-tech text-[11px] flex items-center justify-between gap-2 ${
            lastStamp.tone === 'espresso'
              ? 'bg-[#271F1B] text-[#F2ECE0]'
              : lastStamp.tone === 'ochre'
              ? 'bg-[#C9821E] text-[#F2ECE0]'
              : 'bg-[#C85A32] text-[#F2ECE0]'
