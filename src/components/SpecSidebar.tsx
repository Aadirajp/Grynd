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
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  onOpenBackup: () => void;
  isSignedIn: boolean;
  isSupabaseEnabled: boolean;
  onSignOut: () => void;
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
  sfxEnabled,
  onToggleSfx,
  onOpenBackup,
  isSignedIn,
  isSupabaseEnabled,
  onSignOut,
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
        {/* VIEW (Desktop only — mobile uses bottom navigation bar) */}
        <div className="hidden md:flex flex-col gap-1.5">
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
            <button
              type="button"
              onClick={() => {
                if (!schedule.todaySkipped) onToggleSkipToday();
              }}
              className={`py-1.5 px-2 text-[11px] font-mono-tech border-l border-[#1E1916] transition-colors duration-[120ms] cursor-pointer ${
                schedule.todaySkipped
                  ? 'bg-[#C85A32] text-[#F2ECE0] font-semibold'
                  : 'bg-[#F2ECE0] text-[#1E1916] hover:bg-[#EAE2D3]'
              }`}
            >
              Skip Today (+1 Day)
            </button>
          </div>
        </div>
      </div>

      {/* Giant Elevation & XP Readout */}
      <div className="border border-[#1E1916] rounded-[3px] bg-[#EAE2D3] p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.14em] text-[#66594E]">
            ELEVATION READOUT
          </span>
          <div className="flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase tracking-[0.06em] border border-[#C9821E] bg-[#F2ECE0] text-[#C9821E] rounded-[2px]">
              {schedule.streakDays}D STREAK
            </span>
            {isTodayGoalLocked && (
              <span className="stamp-enter px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase tracking-[0.08em] bg-[#C85A32] text-[#F2ECE0] rounded-[2px]">
                STREAK +1
              </span>
            )}
          </div>
        </div>

        <div className="font-mono-tech text-[44px] leading-none font-bold tracking-[-0.03em] text-[#1E1916]">
          {schedule.elevationPercent.toFixed(1)}
          <span className="text-[#C85A32]">%</span>
        </div>

        <p className="font-mono-tech text-[11px] leading-snug text-[#1E1916]">
          {schedule.completedVideoCount} of {schedule.totalVideoCount} videos completed.{' '}
          {remainingVideos} remaining. {schedule.completedTotalUnits} / {schedule.totalAscentUnits} total units.
        </p>

        {/* XP / Solo Mastery / Comeback Strip */}
        <div className="grid grid-cols-3 border border-[#1E1916] rounded-[2px] bg-[#F2ECE0] font-mono-tech text-center mt-1">
          <div className="py-1.5 px-1 border-r border-[#C2B59F]">
            <div className="text-[9px] uppercase text-[#66594E]">EXPEDITION XP</div>
            <div className="text-[12px] font-bold text-[#C9821E]">{expedition.totalXp}</div>
          </div>
          <div className="py-1.5 px-1 border-r border-[#C2B59F]">
            <div className="text-[9px] uppercase text-[#66594E]">SOLO LOCKS</div>
            <div className="text-[12px] font-bold text-[#2B6E6E]">
              {expedition.soloMasteryCount}
            </div>
          </div>
          <div className="py-1.5 px-1">
            <div className="text-[9px] uppercase text-[#66594E]">REVISION</div>
            <div className="text-[12px] font-bold text-[#C85A32]">
              {expedition.reviseCount} / {expedition.comebackCount}
            </div>
          </div>
        </div>
      </div>

      {/* Engineering Title Block (Logo Seal untouched) */}
      <div className="border border-[#1E1916] rounded-[3px] bg-[#F2ECE0] overflow-hidden">
        <div className="px-3 py-1.5 bg-[#EAE2D3] border-b border-[#1E1916] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <img
              src="/grynd-logo.png"
              alt="GRYND Seal"
              width={14}
              height={14}
              className="w-3.5 h-3.5 object-contain shrink-0"
            />
            <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em] text-[#1E1916]">
              ENGINEERING TITLE BLOCK
            </span>
          </div>
          <span className="font-mono-tech text-[10px] text-[#66594E]">REV 2.0</span>
        </div>
        <div className="grid grid-cols-2 font-mono-tech text-[11px]">
          <div className="p-2.5 border-b border-r border-[#C2B59F]">
            <div className="text-[9px] uppercase tracking-[0.12em] text-[#66594E]">PART</div>
            <div className="font-semibold text-[#1E1916] mt-0.5">GRYND Python DSA</div>
          </div>
          <div className="p-2.5 border-b border-[#C2B59F]">
            <div className="text-[9px] uppercase tracking-[0.12em] text-[#66594E]">METHOD</div>
            <div className="font-semibold text-[#1E1916] mt-0.5">5 Days + 2 Revision</div>
          </div>
          <div className="p-2.5 border-b border-r border-[#C2B59F]">
            <div className="text-[9px] uppercase tracking-[0.12em] text-[#66594E]">EST. FINISH</div>
            <div className="font-bold text-[#2B6E6E] mt-0.5">
              {formatShortDate(schedule.estimatedFinishDate)}
            </div>
          </div>
          <div className="p-2.5 border-b border-[#C2B59F]">
            <div className="text-[9px] uppercase tracking-[0.12em] text-[#66594E]">WATCH TIME</div>
            <div className="font-semibold text-[#1E1916] mt-0.5">
              {formatHoursMinutes(schedule.watchTimeDoneSeconds)} /{' '}
              {formatHoursMinutes(schedule.watchTimeLeftSeconds)}
            </div>
          </div>
          <div className="p-2.5 border-r border-[#C2B59F]">
            <div className="text-[9px] uppercase tracking-[0.12em] text-[#66594E]">SCALE</div>
            <div className="font-semibold text-[#1E1916] mt-0.5">
              1:{schedule.totalAscentUnits}
            </div>
          </div>
          <div className="p-2.5">
            <div className="text-[9px] uppercase tracking-[0.12em] text-[#66594E]">SHEET</div>
            <div className="font-semibold text-[#1E1916] mt-0.5">1 of 1</div>
          </div>
        </div>
      </div>

      {/* Mobile Utilities & Account Strip (keeps TopBar uncluttered on phones) */}
      <div className="md:hidden border border-[#1E1916] rounded-[3px] bg-[#EAE2D3] p-3 flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11px]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSfx}
            className={`px-2.5 py-1.5 text-[10px] font-semibold uppercase rounded-[2px] border cursor-pointer ${
              sfxEnabled
                ? 'border-[#1E1916] bg-[#1E1916] text-[#F2ECE0]'
                : 'border-[#C2B59F] bg-[#F2ECE0] text-[#66594E]'
            }`}
          >
            SFX: {sfxEnabled ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={onOpenBackup}
            className="px-2.5 py-1.5 text-[10px] font-semibold uppercase rounded-[2px] border border-[#1E1916] bg-[#F2ECE0] text-[#1E1916] cursor-pointer"
          >
            Backup JSON
          </button>
        </div>

        {isSupabaseEnabled && isSignedIn && (
          <button
            type="button"
            onClick={onSignOut}
            className="px-2.5 py-1.5 text-[10px] font-semibold uppercase rounded-[2px] border border-[#C85A32] bg-[#C85A32] text-[#F2ECE0] cursor-pointer"
          >
            Sign Out
          </button>
        )}
      </div>
    </aside>
  );
}
