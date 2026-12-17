import { useMemo, useState } from 'react';
import { formatBadgeDate, formatShortDate, type ScheduleSummary } from '../lib/scheduler';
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
      if (
        day.earlyCompletedItems.some(
          (e) =>
            e.title.toLowerCase().includes(q) ||
            e.questionTitle.toLowerCase().includes(q)
        )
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
      className="border border-[var(--border-strong)] rounded-[3px] bg-[var(--bg-paper)] overflow-hidden"
      aria-label="Full Curriculum Roadmap"
    >
      {/* Top Mode & Filter Bar */}
      <div className="px-3.5 md:px-4 py-3 bg-[var(--bg-panel)] border-b border-[var(--border-strong)] flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="inline-flex border border-[var(--border-strong)] rounded-[2px] overflow-hidden bg-[var(--bg-paper)]">
              <button
                type="button"
                onClick={() => onChangeSubView('schedule')}
                className={`px-2.5 py-1 text-[10px] font-mono-tech uppercase tracking-[0.06em] cursor-pointer transition-colors duration-[120ms] ${
                  subView === 'schedule'
                    ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)] font-semibold'
                    : 'bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-panel)]'
                }`}
              >
                Schedule ({filteredDays.length})
              </button>
              <button
                type="button"
                onClick={() => onChangeSubView('all_videos')}
                className={`px-2.5 py-1 text-[10px] font-mono-tech uppercase tracking-[0.06em] border-l border-[var(--border-strong)] cursor-pointer transition-colors duration-[120ms] ${
                  subView === 'all_videos'
                    ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)] font-semibold'
                    : 'bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-panel)]'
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
                      ? 'border-[var(--border-strong)] bg-[var(--ink-primary)] text-[var(--ink-inverted)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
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
            className="px-2.5 py-1.5 md:py-1 text-[11px] font-mono-tech bg-[var(--bg-paper)] border border-[var(--border-strong)] rounded-[2px] text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)] w-full sm:w-60 focus:outline-none"
          />
        </div>

        {/* Bulk Catch-Up Bar when viewing All Videos (#001-#230) */}
        {subView === 'all_videos' && (
          <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-col gap-2 font-mono-tech text-[11px]">
            <div className="flex items-center justify-between gap-2 md:hidden">
              <button
                type="button"
                onClick={() => setBulkOpenMobile((v) => !v)}
                className="px-2 py-1 text-[10px] uppercase tracking-[0.06em] border border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)] rounded-[2px] cursor-pointer"
              >
                {bulkOpenMobile ? 'Hide Bulk Catch-Up ▴' : 'Bulk Mark Watched (#1–#N) ▾'}
              </button>
              <div className="inline-flex border border-[var(--border-hairline)] rounded-[2px] overflow-hidden bg-[var(--bg-paper)]">
                {(['all', 'unwatched', 'watched'] as const).map((wf, idx) => (
                  <button
                    key={wf}
                    type="button"
                    onClick={() => setWatchFilter(wf)}
                    className={`px-2 py-1 text-[10px] uppercase cursor-pointer ${
                      idx > 0 ? 'border-l border-[var(--border-hairline)]' : ''
                    } ${
                      watchFilter === wf
                        ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)] font-semibold'
                        : 'text-[var(--ink-primary)]'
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
                <span className="text-[10px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
                  WATCHED EARLIER:
                </span>
                <label className="inline-flex items-center gap-1.5 text-[var(--ink-primary)]">
                  <span>#001 to #</span>
                  <input
                    type="number"
                    min={1}
                    max={curriculum.totalVideos}
                    value={catchUpUpTo}
                    onChange={(e) => setCatchUpUpTo(e.target.value)}
                    className="w-16 px-1.5 py-0.5 text-[11px] bg-[var(--bg-paper)] border border-[var(--border-strong)] rounded-[2px] text-[var(--ink-primary)]"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleBulkMarkUpTo}
                  className="px-2.5 py-1 text-[10px] uppercase tracking-[0.05em] border border-[var(--border-strong)] bg-[var(--ink-primary)] text-[var(--ink-inverted)] rounded-[2px] cursor-pointer hover:opacity-90"
                >
                  Mark Watched
                </button>
                <button
                  type="button"
                  onClick={handleMarkWarmupDone}
                  className="px-2.5 py-1 text-[10px] uppercase tracking-[0.05em] border border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)] rounded-[2px] cursor-pointer hover:bg-[var(--bg-panel)]"
                >
                  Mark Warm-Up Days 1–3 Done
                </button>
              </div>

              <div className="hidden md:inline-flex border border-[var(--border-hairline)] rounded-[2px] overflow-hidden bg-[var(--bg-paper)]">
                {(['all', 'unwatched', 'watched'] as const).map((wf, idx) => (
                  <button
                    key={wf}
                    type="button"
                    onClick={() => setWatchFilter(wf)}
                    className={`px-2 py-0.5 text-[10px] uppercase cursor-pointer ${
                      idx > 0 ? 'border-l border-[var(--border-hairline)]' : ''
                    } ${
                      watchFilter === wf
                        ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)] font-semibold'
                        : 'text-[var(--ink-primary)] hover:bg-[var(--bg-panel)]'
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
            <div className="p-5 font-mono-tech text-[12px] text-[var(--ink-secondary)]">
              No videos match the active filter.
            </div>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-hairline)]">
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
              <div key={day.planIndex} className="bg-[var(--bg-paper)]">
                <button
                  type="button"
                  onClick={() => toggleExpand(day.planIndex)}
                  className={`w-full px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer transition-colors duration-[120ms] ${
                    day.isToday
                      ? 'bg-[var(--bg-espresso)] text-[var(--ink-espresso-text)]'
                      : day.isComplete
                      ? 'bg-[var(--bg-done)] text-[var(--ink-primary)]'
                      : 'bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2.5 font-mono-tech text-[11px]">
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold rounded-[2px] border ${
                        day.isToday
                          ? 'border-[var(--border-strong)] bg-[var(--accent-terracotta)] text-[#F2ECE0]'
                          : day.dayType === 'anchored_log'
                          ? 'border-[var(--accent-teal)] bg-[var(--bg-panel)] text-[var(--accent-teal)]'
                          : 'border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)]'
                      }`}
                    >
                      {day.isToday
                        ? 'TODAY'
                        : day.dayType === 'anchored_log'
                        ? 'LOCKED'
                        : `D${String(day.planIndex).padStart(2, '0')}`}
                    </span>
                    <span className={day.isToday ? 'text-[var(--ink-espresso-muted)]' : 'text-[var(--ink-secondary)]'}>
                      {formatShortDate(day.date)}
                    </span>
                    <span className="font-heading font-semibold text-[13px]">
                      {day.title}
                    </span>
                    {day.earlyCompletedItems.length > 0 && day.dayType !== 'anchored_log' && (
                      <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.06em] border border-[var(--accent-amber)] bg-[var(--bg-paper)] text-[var(--accent-amber)] rounded-[2px]">
                        +{day.earlyCompletedItems.length} EARLY
                      </span>
                    )}
                    {day.dayType === 'oop' && (
                      <span className="px-1.5 py-0.5 text-[9px] uppercase tracking-[0.08em] bg-[var(--accent-terracotta)] text-[#F2ECE0] rounded-[2px]">
                        OOP PIT STOP
                      </span>
                    )}
                    {(day.dayType === 'revision_needs' ||
                      day.dayType === 'revision_spaced') && (
                      <span className="px-1.5 py-0.5 text-[9px] uppercase tracking-[0.08em] border border-[var(--accent-teal)] text-[var(--accent-teal)] bg-[var(--bg-paper)] rounded-[2px]">
                        REVISION
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 font-mono-tech text-[11px]">
                    <span>
                      {doneCount}/{totalCount}
                      {day.dayType !== 'anchored_log' && day.earlyCompletedItems.length > 0
                        ? ` (+${day.earlyCompletedItems.length})`
                        : ''}
                    </span>
                    <span className="text-[10px]">{isOpen ? '[-]' : '[+]'}</span>
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-paper)]">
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
                        {day.customDay.video && day.trackableIds.includes(day.customDay.video.id) && (
                          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--border-hairline)]">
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
                                className="font-mono-tech text-[12px] underline text-[var(--ink-primary)]"
                              >
                                {day.customDay.video.title} ↗
                              </a>
                            </div>
                            <span className="font-mono-tech text-[10px] text-[var(--ink-secondary)]">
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
                              <span className="text-[var(--ink-primary)]">
                                <strong>{d.title}:</strong>{' '}
                                <span className="text-[var(--ink-secondary)]">{d.description}</span>
                              </span>
                              <a
                                href={d.youtubeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-1.5 py-0.5 text-[10px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] rounded-[2px]"
                              >
                                YT ↗
                              </a>
                              <a
                                href={d.leetcodeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-1.5 py-0.5 text-[10px] border border-[var(--accent-teal)] bg-[var(--bg-paper)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal)] hover:text-[var(--ink-inverted)] rounded-[2px]"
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
                        {day.trackableIds.includes(day.oopPitStop.video.id) && (
                        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--border-hairline)]">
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
                              className="underline text-[var(--ink-primary)]"
                            >
                              {day.oopPitStop.video.title} ↗
                            </a>
                          </div>
                          <span className="text-[10px] text-[var(--ink-secondary)]">
                            {day.oopPitStop.video.durationFormatted}
                          </span>
                        </div>
                        )}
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
                              <span className="text-[var(--ink-primary)]">
                                <strong>{c.title}:</strong>{' '}
                                <span className="text-[var(--ink-secondary)]">{c.description}</span>
                              </span>
                              <a
                                href={c.youtubeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-1.5 py-0.5 text-[10px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] rounded-[2px]"
                              >
                                YT ↗
                              </a>
                              <a
                                href={c.leetcodeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-1.5 py-0.5 text-[10px] border border-[var(--accent-teal)] bg-[var(--bg-paper)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal)] hover:text-[var(--ink-inverted)] rounded-[2px]"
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
                          <div className="px-4 py-2.5 font-mono-tech text-[11px] text-[var(--ink-secondary)]">
                            {day.subtitle}
                          </div>
                        )}
                      </div>
                    )}
                    {day.earlyCompletedItems.length > 0 && (
                      <div
                        className={
                          day.dayType === 'anchored_log'
                            ? ''
                            : 'border-t border-[var(--border-hairline)] bg-[var(--bg-done)]'
                        }
                      >
                        {day.dayType !== 'anchored_log' && (
                          <div className="px-4 py-1.5 border-b border-[var(--border-hairline)] bg-[var(--bg-panel)] font-mono-tech text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--accent-teal)]">
                            ANCHORED EARLY TO {formatBadgeDate(day.date)} ({day.earlyCompletedItems.length})
                          </div>
                        )}
                        {day.earlyCompletedItems.map((item) => {
                          const badgeText =
                            day.dayType === 'anchored_log'
                              ? `COMPLETED • ${formatBadgeDate(item.completedDate)}`
                              : `COMPLETED EARLY • ${formatBadgeDate(item.completedDate)}`;

                          if (item.kind === 'video' && item.video) {
                            return (
                              <TaskRow
                                key={`rm-early-${day.date}-${item.id}`}
                                video={item.video}
                                isCompleted={completedSet.has(item.id)}
                                needsRevision={revisionSet.has(item.id)}
                                completedEarlyLabel={badgeText}
                                onToggleComplete={() => onToggleComplete(item.id)}
                                onToggleRevision={() => onToggleRevision(item.id)}
                              />
                            );
                          }

                          return (
                            <div
                              key={`rm-early-${day.date}-${item.id}`}
                              className="flex items-start gap-2.5 px-4 py-2.5 border-b border-[var(--border-hairline)] last:border-b-0 font-mono-tech text-[11px]"
                            >
                              <input
                                type="checkbox"
                                checked={completedSet.has(item.id)}
                                onChange={() => onToggleComplete(item.id)}
                                aria-label={`Toggle ${item.title}`}
                                className="draft-checkbox mt-0.5"
                              />
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase border border-[var(--accent-teal)] bg-[var(--bg-panel)] text-[var(--accent-teal)] rounded-[2px]">
                                  {badgeText}
                                </span>
                                <span className="line-through text-[var(--ink-secondary)] font-semibold">
                                  {item.title}
                                </span>
                                <a
                                  href={item.youtubeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-1.5 py-0.5 text-[10px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] rounded-[2px]"
                                >
                                  YT ↗
                                </a>
                                <a
                                  href={item.leetcodeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-1.5 py-0.5 text-[10px] border border-[var(--accent-teal)] bg-[var(--bg-paper)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal)] hover:text-[var(--ink-inverted)] rounded-[2px]"
                                >
                                  {item.questionTitle} ↗
                                </a>
                              </div>
                            </div>
                          );
                        })}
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
