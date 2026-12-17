import { useState } from 'react';
import {
  formatBadgeDate,
  formatShortDate,
  type BonusCandidate,
  type ScheduleSummary,
} from '../lib/scheduler';
import type { UserProgressState } from '../types/curriculum';
import type { StampToast } from '../hooks/useGryndStore';
import type { FocusTimerController, LinkableTaskOption } from '../hooks/useFocusTimer';
import { FocusTimerPanel } from './FocusTimerPanel';
import { TaskRow } from './TaskRow';

interface TodayViewProps {
  schedule: ScheduleSummary;
  progress: UserProgressState;
  isTodayGoalLocked: boolean;
  lastStamp: StampToast | null;
  pushedBonusItems: BonusCandidate[];
  nextBonusCandidate: BonusCandidate | null;
  focusTimer: FocusTimerController;
  linkableTasks: LinkableTaskOption[];
  todayFocusMinutes: number;
  todayFocusSessions: number;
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
  focusTimer,
  linkableTasks,
  todayFocusMinutes,
  todayFocusSessions,
  onPullNextBonusTask,
  onToggleComplete,
  onToggleRevision,
  onToggleSkipToday,
  onOpenEarlierChecklist,
}: TodayViewProps) {
  const [showAllEarly, setShowAllEarly] = useState(false);
  const [mobileTimerOpen, setMobileTimerOpen] = useState(false);
  const completedSet = new Set(progress.completed_ids);
  const revisionSet = new Set(progress.revision_ids);
  const day = schedule.todayDay;
  const pushedIdSet = new Set(pushedBonusItems.map((b) => b.id));
  const extraEarlyItems = (day?.earlyCompletedItems ?? []).filter(
    (item) => !pushedIdSet.has(item.id)
  );
  const visibleEarlyItems = showAllEarly
    ? extraEarlyItems
    : extraEarlyItems.slice(0, 6);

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
      className="border border-[var(--border-strong)] rounded-[3px] bg-[var(--bg-paper)] overflow-hidden"
      aria-label="Today's Schedule"
    >
      {/* Header Bar */}
      <div className="px-3.5 md:px-4 py-3 bg-[var(--bg-panel)] border-b border-[var(--border-strong)] flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 font-mono-tech text-[10px] md:text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--accent-terracotta)]">
            <span>{schedule.todayHeaderLabel}</span>
            {day && (
              <span className="hidden sm:inline px-1.5 py-0.5 text-[9px] bg-[var(--accent-terracotta)] text-[#F2ECE0] rounded-[2px]">
                {day.topic.toUpperCase()}
              </span>
            )}
          </div>

          {day && !schedule.todaySkipped && (
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {schedule.daysAhead > 0 && (
                <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.06em] px-2 py-0.5 border border-[var(--accent-amber)] bg-[var(--bg-paper)] text-[var(--accent-amber)] rounded-[2px]">
                  EST. FINISH: -{schedule.daysAhead} DAY{schedule.daysAhead > 1 ? 'S' : ''} AHEAD
                </span>
              )}
              <span
                className={`font-mono-tech text-[10px] md:text-[11px] px-2 py-0.5 border rounded-[2px] ${
                  isTodayGoalLocked
                    ? 'border-[var(--border-strong)] bg-[var(--accent-teal)] text-[#F2ECE0] stamp-enter'
                    : 'border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)]'
                }`}
              >
                <strong>
                  {todayDoneCount} / {todayTotalCount}
                </strong>{' '}
                {unitNoun}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-[15px] md:text-[16px] font-bold text-[var(--ink-primary)] leading-snug">
            {schedule.todaySkipped
              ? 'Today Marked Skipped (+1 Day Shift Active)'
              : day?.title ?? 'All Curriculum Sessions Complete'}
          </h3>

          <button
            type="button"
            onClick={onOpenEarlierChecklist}
            className="font-mono-tech text-[10px] uppercase tracking-[0.05em] px-2.5 py-1 border border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--ink-primary)] hover:text-[var(--ink-inverted)] rounded-[2px] transition-colors duration-[120ms] cursor-pointer shrink-0"
          >
            + Tick Earlier Videos
          </button>
        </div>
      </div>

      {/* Mobile Top-Drawer Focus Timer Trigger (44px+ tap target, never overlaps bottom nav) */}
      <div className="md:hidden border-b border-[var(--border-strong)] bg-[var(--bg-elevated)]">
        <div className="px-3.5 py-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobileTimerOpen((prev) => !prev)}
            className={`flex-1 min-h-[44px] px-3 py-2 flex items-center justify-between gap-2 border rounded-[2px] font-mono-tech text-[11px] font-bold uppercase tracking-[0.06em] tabular-nums cursor-pointer transition-colors duration-[120ms] ${
              focusTimer.status === 'running'
                ? 'border-[var(--border-strong)] bg-[var(--accent-terracotta)] text-[#F2ECE0]'
                : 'border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)]'
            }`}
          >
            <span>
              FOCUS // {focusTimer.compactClock}
            </span>
            <span className="text-[10px] opacity-90">
              {mobileTimerOpen
                ? 'HIDE ▴'
                : focusTimer.status === 'running'
                ? 'ACTIVE ▾'
                : 'OPEN ▾'}
            </span>
          </button>

          <button
            type="button"
            onClick={focusTimer.startPause}
            className={`min-h-[44px] px-3.5 py-2 border border-[var(--border-strong)] rounded-[2px] font-mono-tech text-[11px] font-bold uppercase tracking-[0.06em] cursor-pointer ${
              focusTimer.status === 'running'
                ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)]'
                : 'bg-[var(--accent-amber)] text-[#121110]'
            }`}
          >
            {focusTimer.status === 'running'
              ? 'Pause'
              : focusTimer.status === 'paused'
              ? 'Resume'
              : 'Start'}
          </button>
        </div>

        {mobileTimerOpen && (
          <div className="px-3 pb-3">
            <FocusTimerPanel
              timer={focusTimer}
              linkableTasks={linkableTasks}
              todayFocusMinutes={todayFocusMinutes}
              todayFocusSessions={todayFocusSessions}
              onClose={() => setMobileTimerOpen(false)}
              compactHeader
            />
          </div>
        )}
      </div>

      {/* Live Tactile Ink-Stamp Confirmation Strip */}
      {lastStamp && (
        <div
          key={lastStamp.seq}
          className={`stamp-enter px-4 py-1.5 border-b border-[var(--border-hairline)] font-mono-tech text-[11px] flex items-center justify-between gap-2 ${
            lastStamp.tone === 'espresso'
              ? 'bg-[var(--bg-espresso)] text-[var(--ink-espresso-text)]'
              : lastStamp.tone === 'ochre'
              ? 'bg-[var(--accent-amber)] text-[#121110]'
              : 'bg-[var(--accent-terracotta)] text-[#F2ECE0]'
          }`}
        >
          <span className="font-bold uppercase tracking-[0.08em]">
            STAMP // {lastStamp.label}
          </span>
          <span className="text-[10px] uppercase tracking-[0.06em]">
            {lastStamp.detail}
          </span>
        </div>
      )}

      {/* Daily Quota Cleared — Push Ahead Expedition Banner (Top of Today Task List) */}
      {isTodayGoalLocked && (
        <div className="stamp-enter px-4 py-3.5 border-b border-[var(--border-strong)] bg-[var(--bg-espresso)] text-[var(--ink-espresso-text)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10px] font-bold uppercase tracking-[0.1em]">
              <span className="px-1.5 py-0.5 bg-[var(--accent-terracotta)] text-[#F2ECE0] rounded-[2px]">
                DAILY QUOTA LOCKED // PUSH AHEAD?
              </span>
              <span className="px-1.5 py-0.5 border border-[var(--accent-amber)] text-[var(--accent-amber)] rounded-[2px]">
                +75 BONUS XP PER TASK
              </span>
            </div>
            <p className="font-mono-tech text-[11px] leading-relaxed text-[var(--ink-espresso-text)]">
              DAILY QUOTA SECURED (+1 STREAK). Your climber is resting at Camp. Pull tomorrow&apos;s next video/drill forward now to earn{' '}
              <strong className="text-[var(--accent-amber)]">+75 BONUS XP</strong> and pull your{' '}
              <strong className="text-[var(--ink-espresso-text)]">EST. FINISH</strong> date closer.
            </p>
            {nextBonusCandidate && (
              <span className="font-mono-tech text-[10px] text-[var(--ink-espresso-muted)] truncate">
                NEXT UP: {getCandidateTitle(nextBonusCandidate)} ({nextBonusCandidate.sourceDayTitle})
              </span>
            )}
          </div>

          {nextBonusCandidate && (
            <button
              type="button"
              onClick={() => onPullNextBonusTask(nextBonusCandidate)}
              className="px-3.5 py-2 font-mono-tech text-[11px] font-bold uppercase tracking-[0.06em] border border-[var(--border-strong)] bg-[var(--accent-amber)] text-[#121110] hover:bg-[var(--accent-terracotta)] hover:text-[#F2ECE0] rounded-[2px] transition-colors duration-[120ms] cursor-pointer shrink-0"
            >
              Pull Next Task (+75 XP)
            </button>
          )}
        </div>
      )}

      {/* Pulled Bonus Push Tasks (rendered directly inside Today's list) */}
      {pushedBonusItems.length > 0 && (
        <div className="border-b border-[var(--border-strong)] bg-[var(--bg-done)]">
          <div className="px-4 py-1.5 border-b border-[var(--border-hairline)] bg-[var(--bg-panel)] font-mono-tech text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--accent-terracotta)] flex items-center justify-between">
            <span>BONUS ASCENT QUEUE // PULLED AHEAD ({pushedBonusItems.length})</span>
            <span className="text-[var(--accent-amber)]">+75 BONUS XP EACH</span>
          </div>
          {pushedBonusItems.map((item) => {
            if (item.kind === 'video') {
              const isDone = completedSet.has(item.video.id);
              const badgeDate = formatBadgeDate(
                progress.completed_dates?.[item.video.id] ?? schedule.todayStr
              );
              return (
                <div key={`bonus-${item.id}`} className="relative border-b border-[var(--border-hairline)] last:border-b-0">
                  <div className="px-3.5 pt-2 flex flex-wrap items-center gap-2 font-mono-tech text-[9px] font-bold uppercase tracking-[0.08em]">
                    <span className="px-1.5 py-0.5 bg-[var(--accent-terracotta)] text-[#F2ECE0] rounded-[2px]">
                      BONUS PUSH
                    </span>
                    <span className="px-1.5 py-0.5 border border-[var(--accent-amber)] text-[var(--accent-amber)] bg-[var(--bg-paper)] rounded-[2px]">
                      +75 BONUS XP
                    </span>
                    <span className="text-[var(--ink-secondary)]">{item.sourceDayTitle}</span>
                  </div>
                  <TaskRow
                    video={item.video}
                    isCompleted={isDone}
                    needsRevision={revisionSet.has(item.video.id)}
                    completedEarlyLabel={isDone ? `COMPLETED EARLY • ${badgeDate}` : undefined}
                    onToggleComplete={() => onToggleComplete(item.video.id, true)}
                    onToggleRevision={() => onToggleRevision(item.video.id)}
                  />
                </div>
              );
            }

            if (item.kind === 'supp_video') {
              const done = completedSet.has(item.suppVideo.id);
              const badgeDate = formatBadgeDate(
                progress.completed_dates?.[item.suppVideo.id] ?? schedule.todayStr
              );
              return (
                <div
                  key={`bonus-${item.id}`}
                  className={`px-4 py-3 border-b border-[var(--border-hairline)] last:border-b-0 flex flex-wrap items-center justify-between gap-3 ${
                    done ? 'bg-[var(--bg-done)]' : 'bg-[var(--bg-paper)]'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => onToggleComplete(item.suppVideo.id, true)}
                      aria-label={`Mark ${item.suppVideo.title} complete`}
                      className="draft-checkbox mt-0.5"
                    />
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[9px] font-bold uppercase">
                        <span className="px-1.5 py-0.5 bg-[var(--accent-terracotta)] text-[#F2ECE0] rounded-[2px]">
                          BONUS PUSH
                        </span>
                        <span className="px-1.5 py-0.5 border border-[var(--accent-amber)] text-[var(--accent-amber)] bg-[var(--bg-paper)] rounded-[2px]">
                          +75 BONUS XP
                        </span>
                        {done && (
                          <span className="px-1.5 py-0.5 border border-[var(--accent-teal)] text-[var(--accent-teal)] bg-[var(--bg-panel)] rounded-[2px]">
                            COMPLETED EARLY • {badgeDate}
                          </span>
                        )}
                      </div>
                      <a
                        href={item.suppVideo.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`font-heading text-[14px] font-semibold underline decoration-[var(--accent-terracotta)] underline-offset-2 ${
                          done ? 'line-through text-[var(--ink-secondary)]' : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        {item.suppVideo.title} ↗
                      </a>
                      <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10px]">
                        <a
                          href={item.leetcodeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-0.5 border border-[var(--accent-teal)] bg-[var(--bg-paper)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal)] hover:text-[var(--ink-inverted)] rounded-[2px] font-semibold"
                        >
                          {item.questionTitle} ↗
                        </a>
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tech text-[11px] px-2 py-0.5 border border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)] rounded-[2px]">
                    {item.suppVideo.durationFormatted}
                  </span>
                </div>
              );
            }

            const done = completedSet.has(item.drill.id);
            const badgeDate = formatBadgeDate(
              progress.completed_dates?.[item.drill.id] ?? schedule.todayStr
            );
            return (
              <div
                key={`bonus-${item.id}`}
                className={`flex items-start gap-3 px-4 py-3 border-b border-[var(--border-hairline)] last:border-b-0 ${
                  done ? 'bg-[var(--bg-done)]' : 'bg-[var(--bg-paper)]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => onToggleComplete(item.drill.id, true)}
                  aria-label={`Mark ${item.drill.title} complete`}
                  className="draft-checkbox mt-0.5"
                />
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[9px] font-bold uppercase">
                    <span className="px-1.5 py-0.5 bg-[var(--accent-terracotta)] text-[#F2ECE0] rounded-[2px]">
                      BONUS PUSH
                    </span>
                    <span className="px-1.5 py-0.5 border border-[var(--accent-amber)] text-[var(--accent-amber)] bg-[var(--bg-paper)] rounded-[2px]">
                      +75 BONUS XP
                    </span>
                    {done && (
                      <span className="px-1.5 py-0.5 border border-[var(--accent-teal)] text-[var(--accent-teal)] bg-[var(--bg-panel)] rounded-[2px]">
                        COMPLETED EARLY • {badgeDate}
                      </span>
                    )}
                    <span className="text-[var(--ink-secondary)]">{item.sourceDayTitle}</span>
                  </div>
                  <span
                    className={`font-heading text-[13px] font-semibold ${
                      done ? 'line-through text-[var(--ink-secondary)]' : 'text-[var(--ink-primary)]'
                    }`}
                  >
                    {item.drill.title}
                  </span>
                  <p className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">
                    {item.drill.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono-tech text-[10px]">
                    <a
                      href={item.drill.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--ink-primary)] hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)] rounded-[2px]"
                    >
                      Watch Lecture ↗
                    </a>
                    <a
                      href={item.drill.leetcodeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 border border-[var(--accent-teal)] bg-[var(--bg-paper)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal)] hover:text-[var(--ink-inverted)] rounded-[2px] font-semibold"
                    >
                      {item.drill.questionTitle} ↗
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Auto-Skip Notice */}
      {schedule.autoSkippedDates.length > 0 && (
        <div className="px-4 py-2 bg-[var(--bg-done)] border-b border-[var(--border-hairline)] font-mono-tech text-[11px] text-[var(--ink-primary)] flex items-center justify-between gap-2">
          <span>
            AUTO-ADJUSTED: {schedule.autoSkippedDates.length} incomplete past day
            {schedule.autoSkippedDates.length > 1 ? 's' : ''} shifted forward without piling tasks.
          </span>
          <span className="text-[var(--accent-terracotta)] font-semibold">NO OVERFLOW</span>
        </div>
      )}

      {/* Skipped Today State */}
      {schedule.todaySkipped ? (
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--bg-paper)]">
          <div className="flex flex-col gap-1">
            <p className="font-mono-tech text-[12px] text-[var(--ink-primary)] font-semibold">
              Rest buffer engaged for today. All uncompleted sessions shifted +1 calendar day.
            </p>
            {day && (
              <p className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">
                Next session ({day.title}) is scheduled for {formatShortDate(day.date)}.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleSkipToday}
            className="draft-btn px-3 py-1.5 text-[11px] font-mono-tech uppercase tracking-[0.06em] bg-[var(--ink-primary)] text-[var(--ink-inverted)] shrink-0"
          >
            Resume Today
          </button>
        </div>
      ) : !day ? (
        <div className="p-6 font-mono-tech text-[12px] text-[var(--ink-primary)]">
          Summit reached. All scheduled sessions are complete.
        </div>
      ) : day.dayType === 'warmup' && day.customDay ? (
        <div>
          <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-paper)] font-mono-tech text-[11px] text-[var(--ink-secondary)]">
            {day.customDay.subtitle}
          </div>

          {day.customDay.video && day.trackableIds.includes(day.customDay.video.id) && (
            <div className="px-4 py-3 border-b border-[var(--border-hairline)] bg-[var(--bg-hover)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={completedSet.has(day.customDay.video.id)}
                  onChange={() => onToggleComplete(day.customDay!.video!.id)}
                  aria-label={`Mark ${day.customDay.video.title} complete`}
                  className="draft-checkbox"
                />
                <div className="flex flex-col">
                  <a
                    href={day.customDay.video.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-heading text-[14px] font-semibold text-[var(--ink-primary)] underline decoration-[var(--accent-terracotta)] underline-offset-2"
                  >
                    {day.customDay.video.title} ↗
                  </a>
                  <span className="font-mono-tech text-[10px] text-[var(--ink-secondary)]">
                    SHERYIANS AI SCHOOL // CHAPTER TIMESTAMPED
                  </span>
                </div>
              </div>
              <span className="font-mono-tech text-[11px] px-2 py-0.5 border border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)] rounded-[2px]">
                {day.customDay.video.durationFormatted}
              </span>
            </div>
          )}

          {day.customDay.drills.map((drill, i) => {
            const done = completedSet.has(drill.id);
            return (
              <div
                key={drill.id}
                className={`flex items-start justify-between gap-3 px-4 py-3 border-b border-[var(--border-hairline)] last:border-b-0 ${
                  done ? 'bg-[var(--bg-done)]' : 'bg-[var(--bg-paper)]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => onToggleComplete(drill.id)}
                    aria-label={`Mark ${drill.title} complete`}
                    className="draft-checkbox mt-0.5"
                  />
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tech text-[10px] font-bold text-[var(--accent-terracotta)]">
                        DRILL 0{i + 1}
                      </span>
                      <span
                        className={`font-heading text-[13px] font-semibold ${
                          done ? 'line-through text-[var(--ink-secondary)]' : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        {drill.title}
                      </span>
                      {done && (
                        <span className="stamp-enter px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase border border-[var(--accent-amber)] bg-[var(--accent-amber)] text-[#121110] rounded-[2px]">
                          +25 XP
                        </span>
                      )}
                    </div>
                    <p className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">
                      {drill.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 font-mono-tech text-[10px]">
                      <a
                        href={drill.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--ink-primary)] hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)] rounded-[2px] transition-colors duration-[120ms]"
                      >
                        Watch Lecture ↗
                      </a>
                      <a
                        href={drill.leetcodeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 border border-[var(--accent-teal)] bg-[var(--bg-paper)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal)] hover:text-[var(--ink-inverted)] rounded-[2px] font-semibold transition-colors duration-[120ms]"
                      >
                        {drill.questionTitle} ↗
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : day.dayType === 'oop' && day.oopPitStop ? (
        <div>
          <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-espresso)] text-[var(--ink-espresso-text)] font-mono-tech text-[11px]">
            CHECKPOINT // {day.oopPitStop.subtitle}
          </div>
          {day.trackableIds.includes(day.oopPitStop.video.id) && (
          <div className="px-4 py-3 border-b border-[var(--border-hairline)] bg-[var(--bg-hover)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={completedSet.has(day.oopPitStop.video.id)}
                onChange={() => onToggleComplete(day.oopPitStop!.video.id)}
                aria-label="Mark OOP Pit Stop video complete"
                className="draft-checkbox"
              />
              <div className="flex flex-col">
                <a
                  href={day.oopPitStop.video.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-heading text-[14px] font-semibold text-[var(--ink-primary)] underline decoration-[var(--accent-terracotta)] underline-offset-2"
                >
                  {day.oopPitStop.video.title} ↗
                </a>
                <span className="font-mono-tech text-[10px] text-[var(--ink-secondary)]">
                  PRE-LINKED LIST REQUIREMENT // CLASSES, __init__, self
                </span>
              </div>
            </div>
            <span className="font-mono-tech text-[11px] px-2 py-0.5 border border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)] rounded-[2px]">
              {day.oopPitStop.video.durationFormatted}
            </span>
          </div>
          )}
          {day.oopPitStop.checklist.map((item, i) => {
            const done = completedSet.has(item.id);
            return (
              <div
                key={item.id}
                className={`flex items-start gap-3 px-4 py-3 border-b border-[var(--border-hairline)] last:border-b-0 ${
                  done ? 'bg-[var(--bg-done)]' : 'bg-[var(--bg-paper)]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => onToggleComplete(item.id)}
                  aria-label={`Mark ${item.title} complete`}
                  className="draft-checkbox mt-0.5"
                />
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tech text-[10px] font-bold text-[var(--accent-terracotta)]">
                      OOP DRILL 0{i + 1}
                    </span>
                    <span
                      className={`font-heading text-[13px] font-semibold ${
                        done ? 'line-through text-[var(--ink-secondary)]' : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>
                  <p className="font-mono-tech text-[11px] text-[var(--ink-secondary)]">
                    {item.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono-tech text-[10px]">
                    <a
                      href={item.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--ink-primary)] hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)] rounded-[2px]"
                    >
                      Watch Lecture ↗
                    </a>
                    <a
                      href={item.leetcodeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 border border-[var(--accent-teal)] bg-[var(--bg-paper)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal)] hover:text-[var(--ink-inverted)] rounded-[2px] font-semibold"
                    >
                      {item.questionTitle} ↗
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : day.dayType === 'learn' ? (
        <div>
          <div className="px-4 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-paper)] font-mono-tech text-[11px] text-[var(--ink-secondary)]">
            {day.subtitle}
          </div>
          {day.videos.map((v) => (
            <TaskRow
              key={v.id}
              video={v}
              isCompleted={completedSet.has(v.id)}
              needsRevision={revisionSet.has(v.id)}
              onToggleComplete={() => onToggleComplete(v.id)}
              onToggleRevision={() => onToggleRevision(v.id)}
            />
          ))}
        </div>
      ) : (
        <div>
          <div className="px-4 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-paper)] font-mono-tech text-[11px] text-[var(--ink-secondary)]">
            {day.subtitle}
          </div>
          {day.revisionPoolVideos && day.revisionPoolVideos.length > 0 ? (
            day.revisionPoolVideos.map((v) => {
              const revTaskId =
                day.dayType === 'revision_needs'
                  ? `rev1-w${day.weekNumber}-${v.id}`
                  : `rev2-w${day.weekNumber}-${v.id}`;
              return (
                <TaskRow
                  key={revTaskId}
                  video={v}
                  isCompleted={completedSet.has(revTaskId)}
                  needsRevision={revisionSet.has(v.id)}
                  revisionMode={day.dayType === 'revision_needs'}
                  onToggleComplete={() => onToggleComplete(revTaskId)}
                  onToggleRevision={() => onToggleRevision(v.id)}
                />
              );
            })
          ) : (
            <div className="p-5 font-mono-tech text-[12px] text-[var(--ink-secondary)]">
              Zero pending revision items for this cycle. Use this slot to benchmark runtime on earlier LeetCode problems.
            </div>
          )}
        </div>
      )}

      {/* Extra Tasks Completed Early Today & Anchored Here (via Roadmap / Catch-up) */}
      {extraEarlyItems.length > 0 && (
        <div className="border-t border-[var(--border-strong)] bg-[var(--bg-done)]">
          <div className="px-4 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-panel)] flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px]">
            <span className="font-bold uppercase tracking-[0.1em] text-[var(--accent-teal)]">
              ANCHORED EARLY TO {formatBadgeDate(schedule.todayStr)} ({extraEarlyItems.length})
            </span>
            <span className="text-[var(--ink-secondary)]">
              FUTURE QUEUE COMPRESSED AUTOMATICALLY
            </span>
          </div>

          {visibleEarlyItems.map((item) => {
            if (item.kind === 'video' && item.video) {
              return (
                <TaskRow
                  key={`early-${item.id}`}
                  video={item.video}
                  isCompleted={completedSet.has(item.id)}
                  needsRevision={revisionSet.has(item.id)}
                  completedEarlyLabel={`COMPLETED EARLY • ${formatBadgeDate(item.completedDate)}`}
                  onToggleComplete={() => onToggleComplete(item.id)}
                  onToggleRevision={() => onToggleRevision(item.id)}
                />
              );
            }

            return (
              <div
                key={`early-${item.id}`}
                className="flex items-start gap-3 px-4 py-3 border-b border-[var(--border-hairline)] last:border-b-0 bg-[var(--bg-done)]"
              >
                <input
                  type="checkbox"
                  checked={completedSet.has(item.id)}
                  onChange={() => onToggleComplete(item.id)}
                  aria-label={`Uncheck ${item.title}`}
                  className="draft-checkbox mt-0.5"
                />
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-tech text-[9px] font-bold uppercase tracking-[0.06em] px-1.5 py-0.5 border border-[var(--accent-teal)] bg-[var(--bg-panel)] text-[var(--accent-teal)] rounded-[2px]">
                      COMPLETED EARLY • {formatBadgeDate(item.completedDate)}
                    </span>
                    <span className="font-heading text-[13px] font-semibold line-through text-[var(--ink-secondary)]">
                      {item.title}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10px]">
                    <a
                      href={item.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--ink-primary)] hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)] rounded-[2px]"
                    >
                      Watch Lecture ↗
                    </a>
                    <a
                      href={item.leetcodeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 border border-[var(--accent-teal)] bg-[var(--bg-paper)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal)] hover:text-[var(--ink-inverted)] rounded-[2px] font-semibold"
                    >
                      {item.questionTitle} ↗
                    </a>
                  </div>
                </div>
              </div>
            );
          })}

          {extraEarlyItems.length > 6 && (
            <div className="px-4 py-2 bg-[var(--bg-panel)] border-t border-[var(--border-hairline)] flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllEarly((prev) => !prev)}
                className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.08em] px-3 py-1 border border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--ink-primary)] hover:text-[var(--ink-inverted)] rounded-[2px] cursor-pointer"
              >
                {showAllEarly
                  ? 'Collapse Early Completions ▴'
                  : `+ Show All ${extraEarlyItems.length} Completed-Early Items ▾`}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
