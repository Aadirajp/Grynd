import { useMemo, useState } from 'react';
import { formatShortDate, type ScheduleSummary } from '../lib/scheduler';
import type { CurriculumData, PhaseId, UserProgressState } from '../types/curriculum';
import { TaskRow } from './TaskRow';

export type RoadmapSubView = 'schedule' | 'all_videos';

interface RoadmapViewProps {
  curriculum: CurriculumData;
  schedule: ScheduleSummary;
  progress: UserProgressState;
  phaseFilter: PhaseId | 'all';
  onChangePhaseFilter: (phase: PhaseId | 'all') => void;
  subView: RoadmapSubView;
  onChangeSubView: (sub: RoadmapSubView) => void;
  onToggleComplete: (id: string) => void;
  onMarkManyComplete: (ids: string[]) => void;
  onToggleRevision: (id: string) => void;
}

export function RoadmapView({
  curriculum,
  schedule,
  progress,
  phaseFilter,
  onChangePhaseFilter,
  subView,
  onChangeSubView,
  onToggleComplete,
  onMarkManyComplete,
  onToggleRevision,
}: RoadmapViewProps) {
  const [query, setQuery] = useState('');
  const [watchFilter, setWatchFilter] = useState<'all' | 'unwatched' | 'watched'>('all');
  const [catchUpUpTo, setCatchUpUpTo] = useState('15');
  const [bulkOpenMobile, setBulkOpenMobile] = useState(false);
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({});

  const completedSet = new Set(progress.completed_ids);
  const revisionSet = new Set(progress.revision_ids);

  const filteredDays = useMemo(() => {
    const q = query.trim().toLowerCase();
    return schedule.days.filter((day) => {
      if (phaseFilter !== 'all' && day.phase !== phaseFilter) {
        return false;
      }
      if (!q) return true;
      if (
        day.title.toLowerCase().includes(q) ||
        day.topic.toLowerCase().includes(q)
      ) {
        return true;
      }
      return day.videos.some(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          (v.practiceLink?.title.toLowerCase().includes(q) ?? false) ||
          (v.practiceLink?.number?.includes(q) ?? false)
      );
    });
  }, [schedule.days, phaseFilter, query]);

  const filteredVideos = useMemo(() => {
    const q = query.trim().toLowerCase();
    return curriculum.videos.filter((v) => {
      if (phaseFilter !== 'all' && v.phase !== phaseFilter) return false;
      const done = completedSet.has(v.id);
      if (watchFilter === 'watched' && !done) return false;
      if (watchFilter === 'unwatched' && done) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.topic.toLowerCase().includes(q) ||
        String(v.index).includes(q) ||
        (v.practiceLink?.title.toLowerCase().includes(q) ?? false) ||
        (v.practiceLink?.number?.includes(q) ?? false)
      );
    });
  }, [curriculum.videos, phaseFilter, watchFilter, query, progress.completed_ids]);

  const toggleExpand = (planIndex: number) => {
    setExpandedDays((prev) => ({
      ...prev,
      [planIndex]: !prev[planIndex],
    }));
  };

  const handleBulkMarkUpTo = () => {
    const n = Math.max(1, Math.min(curriculum.totalVideos, parseInt(catchUpUpTo, 10) || 0));
    if (n <= 0) return;
    const ids = curriculum.videos.slice(0, n).map((v) => v.id);
    onMarkManyComplete(ids);
  };

  const handleMarkWarmupDone = () => {
    const ids = curriculum.warmupDays.flatMap((w) => [
      ...(w.video ? [w.video.id] : []),
      ...w.drills.map((d) => d.id),
    ]);
    onMarkManyComplete(ids);
  };

  return (
    <section
      className="border border-[#332722] rounded-[3px] bg-[#F4F1EA] overflow-hidden"
      aria-label="Full Curriculum Roadmap"
    >
      {/* Top Mode & Filter Bar */}
      <div className="px-3.5 md:px-4 py-3 bg-[#EAE2D3] border-b border-[#1E1916] flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="inline-flex border border-[#1E1916] rounded-[2px] overflow-hidden bg-[#F2ECE0]">
              <button
                type="button"
                onClick={() => onChangeSubView('schedule')}
                className={`px-2.5 py-1 text-[10px] font-mono-tech uppercase tracking-[0.06em] cursor-pointer transition-colors duration-[120ms] ${
                  subView === 'schedule'
                    ? 'bg-[#1E1916] text-[#F2ECE0] font-semibold'
                    : 'bg-[#F2ECE0] text-[#1E1916] hover:bg-[#EAE2D3]'
                }`}
              >
                Schedule ({filteredDays.length})
              </button>
              <button
                type="button"
                onClick={() => onChangeSubView('all_videos')}
                className={`px-2.5 py-1 text-[10px] font-mono-tech uppercase tracking-[0.06em] border-l border-[#1E1916] cursor-pointer transition-colors duration-[120ms] ${
                  subView === 'all_videos'
                    ? 'bg-[#1E1916] text-[#F2ECE0] font-semibold'
                    : 'bg-[#F2ECE0] text-[#1E1916] hover:bg-[#EAE2D3]'
                }`}
              >
                All Videos ({curriculum.totalVideos})
              </button>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-0.5 sm:pb-0">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'basics', label: 'S Basics' },
                  { id: 'foundations', label: 'M Foundations' },
                  { id: 'advanced', label: 'L Advanced' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onChangePhaseFilter(f.id)}
                  className={`px-2 py-0.5 text-[10px] font-mono-tech uppercase tracking-[0.05em] border rounded-[2px] cursor-pointer whitespace-nowrap shrink-0 transition-colors duration-[120ms] ${
                    phaseFilter === f.id
                      ? 'border-[#1E1916] bg-[#1E1916] text-[#F2ECE0]'
                      : 'border-[#C2B59F] bg-[#F2ECE0] text-[#1E1916] hover:border-[#1E1916]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter topic, video #, or LC#..."
            aria-label="Filter roadmap"
            className="px-2.5 py-1.5 md:py-1 text-[11px] font-mono-tech bg-[#F2ECE0] border border-[#1E1916] rounded-[2px] text-[#1E1916] placeholder:text-[#66594E] w-full sm:w-60 focus:outline-none"
          />
        </div>

        {/* Bulk Catch-Up Bar when viewing All Videos (#001-#230) */}
        {subView === 'all_videos' && (
          <div className="pt-2 border-t border-[#C2B59F] flex flex-col gap-2 font-mono-tech text-[11px]">
            <div className="flex items-center justify-between gap-2 md:hidden">
              <button
                type="button"
                onClick={() => setBulkOpenMobile((v) => !v)}
                className="px-2 py-1 text-[10px] uppercase tracking-[0.06em] border border-[#1E1916] bg-[#F2ECE0] text-[#1E1916] rounded-[2px] cursor-pointer"
              >
                {bulkOpenMobile ? 'Hide Bulk Catch-Up ▴' : 'Bulk Mark Watched (#1–#N) ▾'}
              </button>
              <div className="inline-flex border border-[#C2B59F] rounded-[2px] overflow-hidden bg-[#F2ECE0]">
                {(['all', 'unwatched', 'watched'] as const).map((wf, idx) => (
                  <button
                    key={wf}
                    type="button"
                    onClick={() => setWatchFilter(wf)}
                    className={`px-2 py-1 text-[10px] uppercase cursor-pointer ${
                      idx > 0 ? 'border-l border-[#C2B59F]' : ''
                    } ${
                      watchFilter === wf
                        ? 'bg-[#1E1916] text-[#F2ECE0] font-semibold'
                        : 'text-[#1E1916]'
                    }`}
                  >
                    {wf}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`${
                bulkOpenMobile ? 'flex' : 'hidden md:flex'
              } flex-wrap items-center justify-between gap-2.5`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] uppercase tracking-[0.08em] text-[#66594E]">
                  WATCHED EARLIER:
                </span>
                <label className="inline-flex items-center gap-1.5 text-[#1E1916]">
                  <span>#001 to #</span>
                  <input
                    type="number"
                    min={1}
                    max={curriculum.totalVideos}
                    value={catchUpUpTo}
                    onChange={(e) => setCatchUpUpTo(e.target.value)}
                    className="w-16 px-1.5 py-0.5 text-[11px] bg-[#F2ECE0] border border-[#1E1916] rounded-[2px] text-[#1E1916]"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleBulkMarkUpTo}
                  className="px-2.5 py-1 text-[10px] uppercase tracking-[0.05em] border border-[#1E1916] bg-[#1E1916] text-[#F2ECE0] rounded-[2px] cursor-pointer hover:bg-[#271F1B]"
                >
                  Mark Watched
                </button>
                <button
                  type="button"
                  onClick={handleMarkWarmupDone}
                  className="px-2.5 py-1 text-[10px] uppercase tracking-[0.05em] border border-[#1E1916] bg-[#F2ECE0] text-[#1E1916] rounded-[2px] cursor-pointer hover:bg-[#EAE2D3]"
                >
                  Mark Warm-Up Days 1–3 Done
                </button>
              </div>

              <div className="hidden md:inline-flex border border-[#C2B59F] rounded-[2px] overflow-hidden bg-[#F2ECE0]">
                {(['all', 'unwatched', 'watched'] as const).map((wf, idx) => (
                  <button
                    key={wf}
                    type="button"
                    onClick={() => setWatchFilter(wf)}
                    className={`px-2 py-0.5 text-[10px] uppercase cursor-pointer ${
                      idx > 0 ? 'border-l border-[#C2B59F]' : ''
                    } ${
                      watchFilter === wf
                        ? 'bg-[#1E1916] text-[#F2ECE0] font-semibold'
                        : 'text-[#1E1916] hover:bg-[#EAE2D3]'
                    }`}
                  >
                    {wf}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Body: All Videos Flat Checklist OR Schedule By Day */}
      {subView === 'all_videos' ? (
        <div>
          {filteredVideos.length > 0 ? (
            filteredVideos.map((v) => (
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
              No videos match the active filter.
            </div>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[#C8BFAF]">
          {filteredDays.map((day) => {
            const isOpen =
              Boolean(expandedDays[day.planIndex]) ||
              day.isToday ||
              query.trim().length > 0;
            const doneCount = day.trackableIds.filter((id) =>
              completedSet.has(id)
            ).length;
            const totalCount = day.trackableIds.length;

            return (
              <div key={day.planIndex} className="bg-[#F4F1EA]">
                <button
                  type="button"
                  onClick={() => toggleExpand(day.planIndex)}
                  className={`w-full px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer transition-colors duration-[120ms] ${
                    day.isToday
                      ? 'bg-[#3D2F29] text-[#F4F1EA]'
                      : day.isComplete
                      ? 'bg-[#ECE7DC]/70 text-[#332722]'
                      : 'bg-[#F4F1EA] text-[#332722] hover:bg-[#ECE7DC]/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2.5 font-mono-tech text-[11px]">
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold rounded-[2px] border ${
                        day.isToday
                          ? 'border-[#F2ECE0] bg-[#C85A32] text-[#F2ECE0]'
                          : 'border-[#1E1916] bg-[#F2ECE0] text-[#1E1916]'
                      }`}
                    >
                      {day.isToday
                        ? 'TODAY'
                        : `D${String(day.planIndex).padStart(2, '0')}`}
                    </span>
                    <span className={day.isToday ? 'text-[#CFC4AF]' : 'text-[#66594E]'}>
                      {formatShortDate(day.date)}
                    </span>
                    <span className="font-heading font-semibold text-[13px]">
                      {day.title}
                    </span>
                    {day.dayType === 'oop' && (
                      <span className="px-1.5 py-0.5 text-[9px] uppercase tracking-[0.08em] bg-[#C85A32] text-[#F2ECE0] rounded-[2px]">
                        OOP PIT STOP
                      </span>
                    )}
                    {(day.dayType === 'revision_needs' ||
                      day.dayType === 'revision_spaced') && (
                      <span className="px-1.5 py-0.5 text-[9px] uppercase tracking-[0.08em] border border-[#2B6E6E] text-[#2B6E6E] bg-[#F2ECE0] rounded-[2px]">
                        REVISION
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 font-mono-tech text-[11px]">
                    <span>
                      {doneCount}/{totalCount}
                    </span>
                    <span className="text-[10px]">{isOpen ? '[-]' : '[+]'}</span>
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-[#C8BFAF] bg-[#F4F1EA]">
                    {day.dayType === 'learn' &&
                      day.videos.map((v) => (
                        <TaskRow
                          key={v.id}
                          video={v}
                          isCompleted={completedSet.has(v.id)}
                          needsRevision={revisionSet.has(v.id)}
                          onToggleComplete={() => onToggleComplete(v.id)}
                          onToggleRevision={() => onToggleRevision(v.id)}
                        />
                      ))}

                    {day.dayType === 'warmup' && day.customDay && (
                      <div className="px-4 py-2.5 flex flex-col gap-2">
                        {day.customDay.video && (
                          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#C8BFAF]">
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={completedSet.has(day.customDay.video.id)}
                                onChange={() =>
                                  onToggleComplete(day.customDay!.video!.id)
                                }
                                aria-label={`Mark ${day.customDay.video.title} complete`}
                                className="draft-checkbox"
                              />
                              <a
                                href={day.customDay.video.youtubeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-mono-tech text-[12px] underline text-[#332722]"
                              >
                                {day.customDay.video.title} ↗
                              </a>
                            </div>
                            <span className="font-mono-tech text-[10px] text-[#7A6C61]">
                              {day.customDay.video.durationFormatted}
                            </span>
                          </div>
                        )}
                        {day.customDay.drills.map((d) => (
                          <div
                            key={d.id}
                            className="flex items-start gap-2.5 font-mono-tech text-[11px]"
                          >
                            <input
                              type="checkbox"
                              checked={completedSet.has(d.id)}
                              onChange={() => onToggleComplete(d.id)}
                              aria-label={`Mark ${d.title} complete`}
                              className="draft-checkbox mt-0.5"
                            />
                            <div className="flex flex-wrap items-center gap-2">
                              <span>
                                <strong>{d.title}:</strong>{' '}
                                <span className="text-[#7A6C61]">{d.description}</span>
                              </span>
                              <a
                                href={d.youtubeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-1.5 py-0.5 text-[10px] border border-[#C8BFAF] bg-[#ECE7DC] text-[#332722] hover:border-[#332722] rounded-[2px]"
                              >
                                YT ↗
                              </a>
                              <a
                                href={d.leetcodeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-1.5 py-0.5 text-[10px] border border-[#332722] bg-[#F4F1EA] text-[#332722] hover:bg-[#332722] hover:text-[#F4F1EA] rounded-[2px]"
                              >
                                {d.questionTitle} ↗
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {day.dayType === 'oop' && day.oopPitStop && (
                      <div className="px-4 py-2.5 flex flex-col gap-2 font-mono-tech text-[11px]">
                        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#C8BFAF]">
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={completedSet.has(day.oopPitStop.video.id)}
                              onChange={() =>
                                onToggleComplete(day.oopPitStop!.video.id)
                              }
                              aria-label="Mark OOP Pit Stop video complete"
                              className="draft-checkbox"
                            />
                            <a
                              href={day.oopPitStop.video.youtubeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline text-[#332722]"
                            >
                              {day.oopPitStop.video.title} ↗
                            </a>
                          </div>
                          <span className="text-[10px] text-[#7A6C61]">
                            {day.oopPitStop.video.durationFormatted}
                          </span>
                        </div>
                        {day.oopPitStop.checklist.map((c) => (
                          <div key={c.id} className="flex items-start gap-2.5">
                            <input
                              type="checkbox"
                              checked={completedSet.has(c.id)}
                              onChange={() => onToggleComplete(c.id)}
                              aria-label={`Mark ${c.title} complete`}
                              className="draft-checkbox mt-0.5"
                            />
                            <div className="flex flex-wrap items-center gap-2">
                              <span>
                                <strong>{c.title}:</strong>{' '}
                                <span className="text-[#7A6C61]">{c.description}</span>
                              </span>
                              <a
                                href={c.youtubeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-1.5 py-0.5 text-[10px] border border-[#C8BFAF] bg-[#ECE7DC] text-[#332722] hover:border-[#332722] rounded-[2px]"
                              >
                                YT ↗
                              </a>
                              <a
                                href={c.leetcodeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-1.5 py-0.5 text-[10px] border border-[#332722] bg-[#F4F1EA] text-[#332722] hover:bg-[#332722] hover:text-[#F4F1EA] rounded-[2px]"
                              >
                                {c.questionTitle} ↗
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {(day.dayType === 'revision_needs' ||
                      day.dayType === 'revision_spaced') && (
                      <div>
                        {day.revisionPoolVideos &&
                        day.revisionPoolVideos.length > 0 ? (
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
                                onToggleComplete={() => onToggleComplete(revTaskId)}
                                onToggleRevision={() => onToggleRevision(v.id)}
                              />
                            );
                          })
                        ) : (
                          <div className="px-4 py-2.5 font-mono-tech text-[11px] text-[#7A6C61]">
                            {day.subtitle}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
