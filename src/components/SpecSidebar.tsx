import { formatHoursMinutes, formatShortDate, type ScheduleSummary } from '../lib/scheduler';
import type { ExpeditionSummary } from '../lib/gamification';
import type { DailyLoad, ViewMode } from '../types/curriculum';

interface SpecSidebarProps {
  schedule: ScheduleSummary;
  expedition: ExpeditionSummary;
  isTodayGoalLocked: boolean;
  activeView: ViewMode;
  onSelectView: (view: ViewMode) => void;
  dailyLoad: DailyLoad;
  onChangeDailyLoad: (load: DailyLoad) => void;
  onToggleSkipToday: () => void;
}

export function SpecSidebar({
  schedule,
  expedition,
  isTodayGoalLocked,
  activeView,
  onSelectView,
  dailyLoad,
  onChangeDailyLoad,
  onToggleSkipToday,
}: SpecSidebarProps) {
  const remainingVideos = Math.max(
    0,
    schedule.totalVideoCount - schedule.completedVideoCount
  );

  return (
    <aside
      className="flex flex-col gap-3.5"
      aria-label="Technical Specification Sidebar"
    >
      {/* Top Dark Espresso Block */}
      <div className="bg-[#271F1B] text-[#F2ECE0] border border-[#1E1916] rounded-[3px] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-[#66594E]/50 pb-2">
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#CFC4AF]">
            {expedition.rankTitle}
          </span>
          <span
            className={`font-mono-tech text-[10px] font-bold uppercase tracking-[0.1em] px-1.5 py-0.5 rounded-[2px] ${
              schedule.todaySkipped
                ? 'bg-[#66594E] text-[#F2ECE0]'
                : isTodayGoalLocked
                ? 'bg-[#2B6E6E] text-[#F2ECE0] stamp-enter'
                : 'bg-[#C85A32] text-[#F2ECE0]'
            }`}
          >
            {schedule.todaySkipped
              ? 'PAUSED +1D'
              : isTodayGoalLocked
              ? 'GOAL LOCKED'
              : 'ON TRACK'}
          </span>
        </div>

        <p className="font-mono-tech text-[12px] leading-relaxed text-[#F2ECE0]">
          The daily DSA ascent tracker that adapts when you miss a day.
        </p>

        <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.1em] text-[#C2B59F]">
            ACTIVE TOPIC
          </span>
          <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.06em] px-2 py-0.5 bg-[#C85A32] text-[#F2ECE0] rounded-[2px]">
            {schedule.activeTopic}
          </span>
        </div>
      </div>

      {/* Segmented Control Groups */}
      <div className="border border-[#1E1916] rounded-[3px] bg-[#F2ECE0] p-3.5 flex flex-col gap-3.5">
        {/* VIEW */}
        <div className="flex flex-col gap-1.5">
          <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.12em] text-[#66594E]">
            VIEW
          </span>
          <div className="grid grid-cols-3 border border-[#1E1916] rounded-[3px] overflow-hidden">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'roadmap', label: 'Roadmap' },
                { id: 'revision', label: 'Revision' },
              ] as const
            ).map((opt, idx) => {
              const active = activeView === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectView(opt.id)}
                  className={`py-1.5 px-2 text-[11px] font-mono-tech transition-colors duration-[120ms] cursor-pointer ${
                    idx > 0 ? 'border-l border-[#1E1916]' : ''
                  } ${
                    active
                      ? 'bg-[#1E1916] text-[#F2ECE0] font-semibold'
                      : 'bg-[#F2ECE0] text-[#1E1916] hover:bg-[#EAE2D3]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* DAILY LOAD */}
        <div className="flex flex-col gap-1.5">
          <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.12em] text-[#66594E]">
            DAILY LOAD
          </span>
          <div className="grid grid-cols-3 border border-[#1E1916] rounded-[3px] overflow-hidden">
            {([2, 3, 4] as const).map((load, idx) => {
              const active = dailyLoad === load;
              return (
                <button
                  key={load}
                  type="button"
                  onClick={() => onChangeDailyLoad(load)}
                  className={`py-1.5 px-1.5 text-[11px] font-mono-tech transition-colors duration-[120ms] cursor-pointer ${
                    idx > 0 ? 'border-l border-[#1E1916]' : ''
                  } ${
                    active
                      ? 'bg-[#1E1916] text-[#F2ECE0] font-semibold'
                      : 'bg-[#F2ECE0] text-[#1E1916] hover:bg-[#EAE2D3]'
                  }`}
                >
                  {load} Videos
                </button>
              );
            })}
          </div>
        </div>

        {/* STATUS */}
        <div className="flex flex-col gap-1.5">
          <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.12em] text-[#66594E]">
            STATUS
          </span>
          <div className="grid grid-cols-2 border border-[#1E1916] rounded-[3px] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                if (schedule.todaySkipped) onToggleSkipToday();
              }}
              className={`py-1.5 px-2 text-[11px] font-mono-tech transition-colors duration-[120ms] cursor-pointer ${
                !schedule.todaySkipped
                  ? 'bg-[#1E1916] text-[#F2ECE0] font-semibold'
                  : 'bg-[#F2ECE0] text-[#1E1916] hover:bg-[#EAE2D3]'
              }`}
            >
              Active
            </button>
