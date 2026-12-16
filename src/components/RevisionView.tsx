import { useMemo } from 'react';
import type { CurriculumData, UserProgressState } from '../types/curriculum';
import type { ScheduleSummary } from '../lib/scheduler';
import { TaskRow } from './TaskRow';

interface RevisionViewProps {
  curriculum: CurriculumData;
  schedule: ScheduleSummary;
  progress: UserProgressState;
  comebackCount: number;
  onToggleComplete: (id: string) => void;
  onToggleRevision: (id: string) => void;
}

export function RevisionView({
  curriculum,
  schedule,
  progress,
  comebackCount,
  onToggleComplete,
  onToggleRevision,
}: RevisionViewProps) {
  const completedSet = new Set(progress.completed_ids);
  const revisionSet = new Set(progress.revision_ids);

  const needsRevisionVideos = useMemo(
    () => curriculum.videos.filter((v) => revisionSet.has(v.id)),
    [curriculum.videos, progress.revision_ids]
  );

  const spacedPoolVideos = useMemo(() => {
    const completedProblems = curriculum.videos.filter(
      (v) => v.kind === 'problem' && completedSet.has(v.id) && !revisionSet.has(v.id)
    );
    return completedProblems.slice(0, 8);
  }, [curriculum.videos, progress.completed_ids, progress.revision_ids]);

  const nextRev1 = schedule.days.find(
    (d) => d.dayType === 'revision_needs' && !d.isPast
  );
  const nextRev2 = schedule.days.find(
    (d) => d.dayType === 'revision_spaced' && !d.isPast
  );

  return (
    <section
      className="flex flex-col gap-4"
      aria-label="Revision Queue and Spaced Repetition"
    >
      {/* Needs Revision Queue */}
      <div className="border border-[#332722] rounded-[3px] bg-[#F4F1EA] overflow-hidden">
        <div className="px-4 py-3 bg-[#ECE7DC] border-b border-[#332722] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[#7A6C61]">
              DAY 6 QUEUE // NEEDS REVISION
            </span>
            <h3 className="font-heading text-[15px] font-bold text-[#332722]">
              Flagged Problems to Re-Solve from Scratch ({needsRevisionVideos.length})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-tech text-[10px] font-bold px-2 py-0.5 border border-[#C9821E] bg-[#F2ECE0] text-[#C9821E] rounded-[2px]">
              REVISED &amp; LOCKED: {comebackCount}
            </span>
            {nextRev1 && (
              <span className="font-mono-tech text-[10px] px-2 py-0.5 border border-[#2B6E6E] bg-[#F2ECE0] text-[#2B6E6E] rounded-[2px]">
                NEXT REV DAY 1: {nextRev1.date}
              </span>
            )}
          </div>
        </div>

        {needsRevisionVideos.length > 0 ? (
          needsRevisionVideos.map((v) => (
            <TaskRow
              key={v.id}
              video={v}
              isCompleted={completedSet.has(v.id)}
              needsRevision={true}
              revisionMode={true}
              onToggleComplete={() => onToggleComplete(v.id)}
              onToggleRevision={() => onToggleRevision(v.id)}
            />
          ))
        ) : (
          <div className="p-5 font-mono-tech text-[12px] text-[#7A6C61]">
            Queue clear. Toggle any problem&apos;s button to &ldquo;Revise (+15 XP)&rdquo; to stage it for Week Day 6, then clear it here for a +35 XP Comeback Lock.
          </div>
        )}
      </div>

      {/* Spaced Repetition Pool */}
      <div className="border border-[#332722] rounded-[3px] bg-[#F4F1EA] overflow-hidden">
        <div className="px-4 py-3 bg-[#ECE7DC] border-b border-[#332722] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[#7A6C61]">
              DAY 7 QUEUE // SPACED REPETITION
            </span>
            <h3 className="font-heading text-[15px] font-bold text-[#332722]">
              Completed Problems Ready for Recall ({spacedPoolVideos.length})
            </h3>
          </div>
          {nextRev2 && (
            <span className="font-mono-tech text-[10px] px-2 py-0.5 border border-[#332722] bg-[#F4F1EA] rounded-[2px]">
              NEXT REV DAY 2: {nextRev2.date}
            </span>
          )}
        </div>

        {spacedPoolVideos.length > 0 ? (
          spacedPoolVideos.map((v) => (
            <TaskRow
              key={v.id}
              video={v}
              isCompleted={completedSet.has(v.id)}
              needsRevision={revisionSet.has(v.id)}
              onToggleComplete={() => onToggleComplete(v.id)}
              onToggleRevision={() => onToggleRevision(v.id)}
            />
          ))
        ) : (
          <div className="p-5 font-mono-tech text-[12px] text-[#7A6C61]">
            Complete problem videos in Today or Roadmap to populate your Day 7 spaced-repetition archive.
          </div>
        )}
      </div>
    </section>
  );
}
