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
        <div className="stamp-enter px-4 py-3.5 border-b border-[#1E1916] bg-[#271F1B] text-[#F2ECE0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10px] font-bold uppercase tracking-[0.1em]">
              <span className="px-1.5 py-0.5 bg-[#C85A32] text-[#F2ECE0] rounded-[2px]">
                DAILY QUOTA LOCKED // PUSH AHEAD?
              </span>
              <span className="px-1.5 py-0.5 border border-[#C9821E] text-[#C9821E] rounded-[2px]">
                +75 BONUS XP PER TASK
              </span>
            </div>
            <p className="font-mono-tech text-[11px] leading-relaxed text-[#EAE2D3]">
              DAILY QUOTA SECURED (+1 STREAK). Your climber is resting at Camp. Pull tomorrow&apos;s next video/drill forward now to earn{' '}
              <strong className="text-[#C9821E]">+75 BONUS XP</strong> and pull your{' '}
              <strong className="text-[#F2ECE0]">EST. FINISH</strong> date closer.
            </p>
            {nextBonusCandidate && (
              <span className="font-mono-tech text-[10px] text-[#CFC4AF] truncate">
                NEXT UP: {getCandidateTitle(nextBonusCandidate)} ({nextBonusCandidate.sourceDayTitle})
              </span>
            )}
          </div>

          {nextBonusCandidate && (
            <button
              type="button"
              onClick={() => onPullNextBonusTask(nextBonusCandidate)}
              className="px-3.5 py-2 font-mono-tech text-[11px] font-bold uppercase tracking-[0.06em] border border-[#F2ECE0] bg-[#C9821E] text-[#1E1916] hover:bg-[#C85A32] hover:text-[#F2ECE0] rounded-[2px] transition-colors duration-[120ms] cursor-pointer shrink-0"
            >
              Pull Next Task (+75 XP)
            </button>
          )}
        </div>
      )}

      {/* Pulled Bonus Push Tasks (rendered directly inside Today's list) */}
      {pushedBonusItems.length > 0 && (
        <div className="border-b border-[#1E1916] bg-[#EAE2D3]/65">
          <div className="px-4 py-1.5 border-b border-[#C2B59F] bg-[#EAE2D3] font-mono-tech text-[10px] font-bold uppercase tracking-[0.1em] text-[#C85A32] flex items-center justify-between">
            <span>BONUS ASCENT QUEUE // PULLED AHEAD ({pushedBonusItems.length})</span>
            <span className="text-[#C9821E]">+75 BONUS XP EACH</span>
          </div>
          {pushedBonusItems.map((item) => {
            if (item.kind === 'video') {
              return (
                <div key={`bonus-${item.id}`} className="relative border-b border-[#C2B59F] last:border-b-0">
                  <div className="px-3.5 pt-2 flex items-center gap-2 font-mono-tech text-[9px] font-bold uppercase tracking-[0.08em]">
                    <span className="px-1.5 py-0.5 bg-[#C85A32] text-[#F2ECE0] rounded-[2px]">
                      BONUS PUSH
                    </span>
                    <span className="px-1.5 py-0.5 border border-[#C9821E] text-[#C9821E] bg-[#F2ECE0] rounded-[2px]">
                      +75 BONUS XP
                    </span>
                    <span className="text-[#66594E]">{item.sourceDayTitle}</span>
                  </div>
                  <TaskRow
                    video={item.video}
                    isCompleted={completedSet.has(item.video.id)}
                    needsRevision={revisionSet.has(item.video.id)}
                    onToggleComplete={() => onToggleComplete(item.video.id, true)}
                    onToggleRevision={() => onToggleRevision(item.video.id)}
                  />
                </div>
              );
            }

            if (item.kind === 'supp_video') {
              const done = completedSet.has(item.suppVideo.id);
              return (
                <div
                  key={`bonus-${item.id}`}
                  className={`px-4 py-3 border-b border-[#C2B59F] last:border-b-0 flex flex-wrap items-center justify-between gap-3 ${
                    done ? 'bg-[#EAE2D3]/80' : 'bg-[#F2ECE0]'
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
                        <span className="px-1.5 py-0.5 bg-[#C85A32] text-[#F2ECE0] rounded-[2px]">
                          BONUS PUSH
                        </span>
                        <span className="px-1.5 py-0.5 border border-[#C9821E] text-[#C9821E] bg-[#F2ECE0] rounded-[2px]">
                          +75 BONUS XP
                        </span>
                      </div>
                      <a
                        href={item.suppVideo.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`font-heading text-[14px] font-semibold underline decoration-[#C85A32] underline-offset-2 ${
                          done ? 'line-through text-[#66594E]' : 'text-[#1E1916]'
                        }`}
                      >
                        {item.suppVideo.title} ↗
                      </a>
                      <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10px]">
                        <a
                          href={item.leetcodeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-0.5 border border-[#2B6E6E] bg-[#F2ECE0] text-[#2B6E6E] hover:bg-[#2B6E6E] hover:text-[#F2ECE0] rounded-[2px] font-semibold"
                        >
                          {item.questionTitle} ↗
                        </a>
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tech text-[11px] px-2 py-0.5 border border-[#1E1916] bg-[#F2ECE0] rounded-[2px]">
                    {item.suppVideo.durationFormatted}
                  </span>
                </div>
              );
            }

            const done = completedSet.has(item.drill.id);
            return (
              <div
                key={`bonus-${item.id}`}
                className={`flex items-start gap-3 px-4 py-3 border-b border-[#C2B59F] last:border-b-0 ${
                  done ? 'bg-[#EAE2D3]/80' : 'bg-[#F2ECE0]'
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
                    <span className="px-1.5 py-0.5 bg-[#C85A32] text-[#F2ECE0] rounded-[2px]">
                      BONUS PUSH
                    </span>
                    <span className="px-1.5 py-0.5 border border-[#C9821E] text-[#C9821E] bg-[#F2ECE0] rounded-[2px]">
                      +75 BONUS XP
                    </span>
                    <span className="text-[#66594E]">{item.sourceDayTitle}</span>
                  </div>
                  <span
                    className={`font-heading text-[13px] font-semibold ${
                      done ? 'line-through text-[#66594E]' : 'text-[#1E1916]'
                    }`}
                  >
                    {item.drill.title}
                  </span>
                  <p className="font-mono-tech text-[11px] text-[#66594E]">
                    {item.drill.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono-tech text-[10px]">
                    <a
                      href={item.drill.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 border border-[#C2B59F] bg-[#EAE2D3] text-[#1E1916] hover:border-[#C85A32] hover:text-[#C85A32] rounded-[2px]"
                    >
                      Watch Lecture ↗
                    </a>
                    <a
                      href={item.drill.leetcodeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 border border-[#2B6E6E] bg-[#F2ECE0] text-[#2B6E6E] hover:bg-[#2B6E6E] hover:text-[#F2ECE0] rounded-[2px] font-semibold"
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
        <div className="px-4 py-2 bg-[#EAE2D3]/70 border-b border-[#C2B59F] font-mono-tech text-[11px] text-[#1E1916] flex items-center justify-between gap-2">
          <span>
            AUTO-ADJUSTED: {schedule.autoSkippedDates.length} incomplete past day
            {schedule.autoSkippedDates.length > 1 ? 's' : ''} shifted forward without piling tasks.
          </span>
          <span className="text-[#C85A32] font-semibold">NO OVERFLOW</span>
        </div>
      )}

      {/* Skipped Today State */}
      {schedule.todaySkipped ? (
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F2ECE0]">
          <div className="flex flex-col gap-1">
            <p className="font-mono-tech text-[12px] text-[#1E1916] font-semibold">
              Rest buffer engaged for today. All uncompleted sessions shifted +1 calendar day.
            </p>
            {day && (
              <p className="font-mono-tech text-[11px] text-[#66594E]">
                Next session ({day.title}) is scheduled for {formatShortDate(day.date)}.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleSkipToday}
            className="draft-btn px-3 py-1.5 text-[11px] font-mono-tech uppercase tracking-[0.06em] bg-[#1E1916] text-[#F2ECE0] shrink-0"
          >
            Resume Today
          </button>
        </div>
      ) : !day ? (
        <div className="p-6 font-mono-tech text-[12px] text-[#1E1916]">
          Summit reached. All scheduled sessions are complete.
        </div>
      ) : day.dayType === 'warmup' && day.customDay ? (
        <div>
          <div className="px-4 py-2.5 border-b border-[#C2B59F] bg-[#F2ECE0] font-mono-tech text-[11px] text-[#66594E]">
            {day.customDay.subtitle}
          </div>

          {day.customDay.video && (
            <div className="px-4 py-3 border-b border-[#C2B59F] bg-[#EAE2D3]/45 flex flex-wrap items-center justify-between gap-3">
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
                    className="font-heading text-[14px] font-semibold text-[#1E1916] underline decoration-[#C85A32] underline-offset-2"
                  >
                    {day.customDay.video.title} ↗
                  </a>
                  <span className="font-mono-tech text-[10px] text-[#66594E]">
                    SHERYIANS AI SCHOOL // CHAPTER TIMESTAMPED
                  </span>
                </div>
              </div>
              <span className="font-mono-tech text-[11px] px-2 py-0.5 border border-[#1E1916] bg-[#F2ECE0] rounded-[2px]">
                {day.customDay.video.durationFormatted}
              </span>
            </div>
          )}

          {day.customDay.drills.map((drill, i) => {
            const done = completedSet.has(drill.id);
            return (
              <div
                key={drill.id}
                className={`flex items-start justify-between gap-3 px-4 py-3 border-b border-[#C2B59F] last:border-b-0 ${
                  done ? 'bg-[#EAE2D3]/65' : 'bg-[#F2ECE0]'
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
                      <span className="font-mono-tech text-[10px] font-bold text-[#C85A32]">
                        DRILL 0{i + 1}
                      </span>
                      <span
                        className={`font-heading text-[13px] font-semibold ${
                          done ? 'line-through text-[#66594E]' : 'text-[#1E1916]'
                        }`}
                      >
                        {drill.title}
                      </span>
                      {done && (
                        <span className="stamp-enter px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase border border-[#C9821E] bg-[#C9821E] text-[#F2ECE0] rounded-[2px]">
                          +25 XP
                        </span>
                      )}
                    </div>
                    <p className="font-mono-tech text-[11px] text-[#66594E]">
                      {drill.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono-tech text-[10px]">
                      <a
                        href={drill.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-0.5 border border-[#C2B59F] bg-[#EAE2D3] text-[#1E1916] hover:border-[#C85A32] hover:text-[#C85A32] rounded-[2px] transition-colors duration-[120ms]"
                      >
                        Watch Lecture ↗
                      </a>
                      <a
                        href={drill.leetcodeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-0.5 border border-[#2B6E6E] bg-[#F2ECE0] text-[#2B6E6E] hover:bg-[#2B6E6E] hover:text-[#F2ECE0] rounded-[2px] font-semibold transition-colors duration-[120ms]"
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
          <div className="px-4 py-2.5 border-b border-[#C2B59F] bg-[#271F1B] text-[#F2ECE0] font-mono-tech text-[11px]">
            CHECKPOINT // {day.oopPitStop.subtitle}
          </div>
          <div className="px-4 py-3 border-b border-[#C2B59F] bg-[#EAE2D3]/45 flex flex-wrap items-center justify-between gap-3">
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
                  className="font-heading text-[14px] font-semibold text-[#1E1916] underline decoration-[#C85A32] underline-offset-2"
                >
                  {day.oopPitStop.video.title} ↗
                </a>
                <span className="font-mono-tech text-[10px] text-[#66594E]">
                  PRE-LINKED LIST REQUIREMENT // CLASSES, __init__, self
                </span>
              </div>
            </div>
            <span className="font-mono-tech text-[11px] px-2 py-0.5 border border-[#1E1916] bg-[#F2ECE0] rounded-[2px]">
              {day.oopPitStop.video.durationFormatted}
            </span>
          </div>
          {day.oopPitStop.checklist.map((item, i) => {
            const done = completedSet.has(item.id);
            return (
              <div
                key={item.id}
                className={`flex items-start gap-3 px-4 py-3 border-b border-[#C2B59F] last:border-b-0 ${
                  done ? 'bg-[#EAE2D3]/65' : 'bg-[#F2ECE0]'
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
                    <span className="font-mono-tech text-[10px] font-bold text-[#C85A32]">
                      OOP DRILL 0{i + 1}
                    </span>
                    <span
                      className={`font-heading text-[13px] font-semibold ${
                        done ? 'line-through text-[#66594E]' : 'text-[#1E1916]'
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>
                  <p className="font-mono-tech text-[11px] text-[#66594E]">
                    {item.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono-tech text-[10px]">
                    <a
                      href={item.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 border border-[#C2B59F] bg-[#EAE2D3] text-[#1E1916] hover:border-[#C85A32] hover:text-[#C85A32] rounded-[2px]"
                    >
                      Watch Lecture ↗
                    </a>
                    <a
                      href={item.leetcodeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 border border-[#2B6E6E] bg-[#F2ECE0] text-[#2B6E6E] hover:bg-[#2B6E6E] hover:text-[#F2ECE0] rounded-[2px] font-semibold"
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
          <div className="px-4 py-2 border-b border-[#C2B59F] bg-[#F2ECE0] font-mono-tech text-[11px] text-[#66594E]">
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
          <div className="px-4 py-2.5 border-b border-[#C2B59F] bg-[#F2ECE0] font-mono-tech text-[11px] text-[#66594E]">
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
            <div className="p-5 font-mono-tech text-[12px] text-[#66594E]">
              Zero pending revision items for this cycle. Use this slot to benchmark runtime on earlier LeetCode problems.
            </div>
          )}
        </div>
      )}
    </section>
  );
}
