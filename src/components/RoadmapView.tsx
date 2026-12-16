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
      <div className="px-4 py-3 bg-[#ECE7DC] border-b border-[#332722] flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex border border-[#332722] rounded-[2px] overflow-hidden bg-[#F4F1EA]">
              <button
                type="button"
                onClick={() => onChangeSubView('schedule')}
                className={`px-2.5 py-1 text-[10px] font-mono-tech uppercase tracking-[0.06em] cursor-pointer transition-colors duration-[120ms] ${
                  subView === 'schedule'
                    ? 'bg-[#332722] text-[#F4F1EA] font-semibold'
                    : 'bg-[#F4F1EA] text-[#332722] hover:bg-[#ECE7DC]'
                }`}
              >
                Schedule ({filteredDays.length} Days)
              </button>
              <button
                type="button"
                onClick={() => onChangeSubView('all_videos')}
                className={`px-2.5 py-1 text-[10px] font-mono-tech uppercase tracking-[0.06em] border-l border-[#332722] cursor-pointer transition-colors duration-[120ms] ${
                  subView === 'all_videos'
                    ? 'bg-[#332722] text-[#F4F1EA] font-semibold'
                    : 'bg-[#F4F1EA] text-[#332722] hover:bg-[#ECE7DC]'
                }`}
              >
                All Videos ({curriculum.totalVideos})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1">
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
                  className={`px-2 py-0.5 text-[10px] font-mono-tech uppercase tracking-[0.05em] border rounded-[2px] cursor-pointer transition-colors duration-[120ms] ${
                    phaseFilter === f.id
                      ? 'border-[#332722] bg-[#332722] text-[#F4F1EA]'
                      : 'border-[#C8BFAF] bg-[#F4F1EA] text-[#332722] hover:border-[#332722]'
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
            className="px-2.5 py-1 text-[11px] font-mono-tech bg-[#F4F1EA] border border-[#332722] rounded-[2px] text-[#332722] placeholder:text-[#7A6C61] w-full sm:w-60 focus:outline-none"
          />
        </div>

        {/* Bulk Catch-Up Bar when viewing All Videos (#001-#230) */}
        {subView === 'all_videos' && (
          <div className="pt-2 border-t border-[#C8BFAF] flex flex-wrap items-center justify-between gap-2.5 font-mono-tech text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] uppercase tracking-[0.08em] text-[#7A6C61]">
                WATCHED EARLIER:
              </span>
              <label className="inline-flex items-center gap-1.5 text-[#332722]">
                <span>#001 to #</span>
                <input
                  type="number"
                  min={1}
                  max={curriculum.totalVideos}
                  value={catchUpUpTo}
                  onChange={(e) => setCatchUpUpTo(e.target.value)}
                  className="w-16 px-1.5 py-0.5 text-[11px] bg-[#F4F1EA] border border-[#332722] rounded-[2px] text-[#332722]"
                />
              </label>
              <button
                type="button"
                onClick={handleBulkMarkUpTo}
                className="px-2.5 py-1 text-[10px] uppercase tracking-[0.05em] border border-[#332722] bg-[#332722] text-[#F4F1EA] rounded-[2px] cursor-pointer hover:bg-[#3D2F29]"
              >
                Mark Watched
              </button>
              <button
                type="button"
                onClick={handleMarkWarmupDone}
                className="px-2.5 py-1 text-[10px] uppercase tracking-[0.05em] border border-[#332722] bg-[#F4F1EA] text-[#332722] rounded-[2px] cursor-pointer hover:bg-[#ECE7DC]"
              >
                Mark Warm-Up Days 1–3 Done
              </button>
            </div>

            <div className="inline-flex border border-[#C8BFAF] rounded-[2px] overflow-hidden bg-[#F4F1EA]">
              {(['all', 'unwatched', 'watched'] as const).map((wf, idx) => (
                <button
                  key={wf}
                  type="button"
                  onClick={() => setWatchFilter(wf)}
                  className={`px-2 py-0.5 text-[10px] uppercase cursor-pointer ${
                    idx > 0 ? 'border-l border-[#C8BFAF]' : ''
                  } ${
                    watchFilter === wf
                      ? 'bg-[#332722] text-[#F4F1EA] font-semibold'
                      : 'text-[#332722] hover:bg-[#ECE7DC]'
                  }`}
                >
                  {wf}
                </button>
              ))}
            </div>
          </div>
        )}
