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
