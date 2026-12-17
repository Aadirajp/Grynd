import { formatHoursMinutes, formatShortDate, type ScheduleSummary } from '../lib/scheduler';
import type { ExpeditionSummary } from '../lib/gamification';
import type { ThemeMode } from '../hooks/useTheme';
import type { FocusTimerController, LinkableTaskOption } from '../hooks/useFocusTimer';
import type { DailyLoad, ViewMode } from '../types/curriculum';
import { FocusTimerPanel } from './FocusTimerPanel';

interface SpecSidebarProps {
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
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
  focusTimer: FocusTimerController;
  linkableTasks: LinkableTaskOption[];
  todayFocusMinutes: number;
  todayFocusSessions: number;
}

export function SpecSidebar({
  theme,
  onChangeTheme,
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
  focusTimer,
  linkableTasks,
  todayFocusMinutes,
  todayFocusSessions,
}: SpecSidebarProps) {
  const remainingVideos = Math.max(
    0,
    schedule.totalVideoCount - schedule.completedVideoCount
  );
  const logoSrc = theme === 'noir' ? '/grynd-logo-light.png' : '/grynd-logo.png';

  return (
    <aside
      className="flex flex-col gap-3.5"
      aria-label="Technical Specification Sidebar"
    >
      {/* Top Dark Espresso / Obsidian Recessed Block */}
      <div className="bg-[var(--bg-espresso)] text-[var(--ink-espresso-text)] border border-[var(--border-strong)] rounded-[3px] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--ink-espresso-muted)]">
            {expedition.rankTitle}
          </span>
          <span
            className={`font-mono-tech text-[10px] font-bold uppercase tracking-[0.1em] px-1.5 py-0.5 rounded-[2px] ${
              schedule.todaySkipped
                ? 'bg-[var(--ink-secondary)] text-[#F2ECE0]'
                : isTodayGoalLocked
                ? 'bg-[var(--accent-teal)] text-[#F2ECE0] stamp-enter'
                : 'bg-[var(--accent-terracotta)] text-[#F2ECE0]'
            }`}
          >
            {schedule.todaySkipped
              ? 'PAUSED +1D'
              : isTodayGoalLocked
              ? 'GOAL LOCKED'
              : 'ON TRACK'}
          </span>
        </div>

        <p className="font-mono-tech text-[12px] leading-relaxed text-[var(--ink-espresso-text)]">
          The daily DSA ascent tracker that adapts when you miss a day.
        </p>

        <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.1em] text-[var(--ink-espresso-muted)]">
            ACTIVE TOPIC
          </span>
          <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.06em] px-2 py-0.5 bg-[var(--accent-terracotta)] text-[#F2ECE0] rounded-[2px]">
            {schedule.activeTopic}
          </span>
        </div>
      </div>

      {/* Dedicated Focus Timer Block in Right Column */}
      <FocusTimerPanel
        timer={focusTimer}
        linkableTasks={linkableTasks}
        todayFocusMinutes={todayFocusMinutes}
        todayFocusSessions={todayFocusSessions}
      />

      {/* Segmented Control Groups */}
      <div className="border border-[var(--border-strong)] rounded-[3px] bg-[var(--bg-elevated)] p-3.5 flex flex-col gap-3.5">
        {/* VIEW (Desktop only — mobile uses bottom navigation bar) */}
        <div className="hidden md:flex flex-col gap-1.5">
          <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            VIEW
          </span>
          <div className="grid grid-cols-3 border border-[var(--border-strong)] rounded-[3px] overflow-hidden">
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
                    idx > 0 ? 'border-l border-[var(--border-strong)]' : ''
                  } ${
                    active
                      ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)] font-semibold'
                      : 'bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]'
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
          <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            DAILY LOAD
          </span>
          <div className="grid grid-cols-3 border border-[var(--border-strong)] rounded-[3px] overflow-hidden">
            {([2, 3, 4] as const).map((load, idx) => {
              const active = dailyLoad === load;
              return (
                <button
                  key={load}
                  type="button"
                  onClick={() => onChangeDailyLoad(load)}
                  className={`py-1.5 px-1.5 text-[11px] font-mono-tech transition-colors duration-[120ms] cursor-pointer ${
                    idx > 0 ? 'border-l border-[var(--border-strong)]' : ''
                  } ${
                    active
                      ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)] font-semibold'
                      : 'bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]'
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
          <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            STATUS
          </span>
          <div className="grid grid-cols-2 border border-[var(--border-strong)] rounded-[3px] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                if (schedule.todaySkipped) onToggleSkipToday();
              }}
              className={`py-1.5 px-2 text-[11px] font-mono-tech transition-colors duration-[120ms] cursor-pointer ${
                !schedule.todaySkipped
                  ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)] font-semibold'
                  : 'bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => {
                if (!schedule.todaySkipped) onToggleSkipToday();
              }}
              className={`py-1.5 px-2 text-[11px] font-mono-tech border-l border-[var(--border-strong)] transition-colors duration-[120ms] cursor-pointer ${
                schedule.todaySkipped
                  ? 'bg-[var(--accent-terracotta)] text-[#F2ECE0] font-semibold'
                  : 'bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              Skip Today (+1 Day)
            </button>
          </div>
        </div>
      </div>

      {/* Giant Elevation & XP Readout */}
      <div className="border border-[var(--border-strong)] rounded-[3px] bg-[var(--bg-elevated)] p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
            ELEVATION READOUT
          </span>
          <div className="flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase tracking-[0.06em] border border-[var(--accent-amber)] bg-[var(--bg-paper)] text-[var(--accent-amber)] rounded-[2px]">
              {schedule.streakDays}D STREAK
            </span>
            {isTodayGoalLocked && (
              <span className="stamp-enter px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase tracking-[0.08em] bg-[var(--accent-terracotta)] text-[#F2ECE0] rounded-[2px]">
                STREAK +1
              </span>
            )}
          </div>
        </div>

        <div className="font-mono-tech text-[44px] leading-none font-bold tracking-[-0.03em] text-[var(--ink-primary)]">
          {schedule.elevationPercent.toFixed(1)}
          <span className="text-[var(--accent-terracotta)]">%</span>
        </div>

        <p className="font-mono-tech text-[11px] leading-snug text-[var(--ink-primary)]">
          {schedule.completedVideoCount} of {schedule.totalVideoCount} videos completed.{' '}
          {remainingVideos} remaining. {schedule.completedTotalUnits} / {schedule.totalAscentUnits} total units.
        </p>

        {/* XP / Solo Mastery / Revision Strip */}
        <div className="grid grid-cols-3 border border-[var(--border-strong)] rounded-[2px] bg-[var(--bg-panel)] font-mono-tech text-center mt-1">
          <div className="py-1.5 px-1 border-r border-[var(--border-hairline)]">
            <div className="text-[9px] uppercase text-[var(--ink-secondary)]">EXPEDITION XP</div>
            <div className="text-[12px] font-bold text-[var(--accent-amber)]">{expedition.totalXp}</div>
          </div>
          <div className="py-1.5 px-1 border-r border-[var(--border-hairline)]">
            <div className="text-[9px] uppercase text-[var(--ink-secondary)]">SOLO LOCKS</div>
            <div className="text-[12px] font-bold text-[var(--accent-teal)]">
              {expedition.soloMasteryCount}
            </div>
          </div>
          <div className="py-1.5 px-1">
            <div className="text-[9px] uppercase text-[var(--ink-secondary)]">REVISION</div>
            <div className="text-[12px] font-bold text-[var(--accent-terracotta)]">
              {expedition.reviseCount} / {expedition.comebackCount}
            </div>
          </div>
        </div>
      </div>

      {/* Engineering Title Block (Logo Seal untouched) */}
      <div className="border border-[var(--border-strong)] rounded-[3px] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="px-3 py-1.5 bg-[var(--bg-panel)] border-b border-[var(--border-strong)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <img
              src={logoSrc}
              alt="GRYND Seal"
              width={14}
              height={14}
              className="w-3.5 h-3.5 object-contain shrink-0"
            />
            <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--ink-primary)]">
              ENGINEERING TITLE BLOCK
            </span>
          </div>
          <span className="font-mono-tech text-[10px] text-[var(--ink-secondary)]">REV 2.0</span>
        </div>
        <div className="grid grid-cols-2 font-mono-tech text-[11px]">
          <div className="p-2.5 border-b border-r border-[var(--border-hairline)] bg-[var(--bg-panel)]">
            <div className="text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">PART</div>
            <div className="font-semibold text-[var(--ink-primary)] mt-0.5">GRYND Python DSA</div>
          </div>
          <div className="p-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-panel)]">
            <div className="text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">METHOD</div>
            <div className="font-semibold text-[var(--ink-primary)] mt-0.5">5 Days + 2 Revision</div>
          </div>
          <div className="p-2.5 border-b border-r border-[var(--border-hairline)] bg-[var(--bg-panel)]">
            <div className="text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">EST. FINISH</div>
            <div className="font-bold text-[var(--accent-teal)] mt-0.5">
              {formatShortDate(schedule.estimatedFinishDate)}
            </div>
            {schedule.daysAhead > 0 && (
              <div className="text-[9px] font-bold uppercase tracking-[0.06em] text-[var(--accent-amber)] mt-0.5">
                -{schedule.daysAhead} DAY{schedule.daysAhead > 1 ? 'S' : ''} AHEAD
              </div>
            )}
          </div>
          <div className="p-2.5 border-b border-[var(--border-hairline)] bg-[var(--bg-panel)]">
            <div className="text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">WATCH TIME</div>
            <div className="font-semibold text-[var(--ink-primary)] mt-0.5">
              {formatHoursMinutes(schedule.watchTimeDoneSeconds)} /{' '}
              {formatHoursMinutes(schedule.watchTimeLeftSeconds)}
            </div>
          </div>
          <div className="p-2.5 border-r border-[var(--border-hairline)] bg-[var(--bg-panel)]">
            <div className="text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">SCALE</div>
            <div className="font-semibold text-[var(--ink-primary)] mt-0.5">
              1:{schedule.totalAscentUnits}
            </div>
          </div>
          <div className="p-2.5 bg-[var(--bg-panel)]">
            <div className="text-[9px] uppercase tracking-[0.12em] text-[var(--ink-secondary)]">SHEET</div>
            <div className="font-semibold text-[var(--ink-primary)] mt-0.5">1 of 1</div>
          </div>
        </div>
      </div>

      {/* Mobile Settings / Spec Drawer Strip (includes PAPER | NOIR toggle) */}
      <div className="md:hidden border border-[var(--border-strong)] rounded-[3px] bg-[var(--bg-panel)] p-3 flex flex-col gap-2.5 font-mono-tech text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
            THEME
          </span>
          <div
            className="inline-flex border border-[var(--border-strong)] rounded-[2px] overflow-hidden bg-[var(--bg-paper)]"
            role="group"
            aria-label="Mobile Theme Switcher"
          >
            {(['paper', 'noir'] as const).map((mode, idx) => {
              const active = theme === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeTheme(mode)}
                  className={`px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.06em] cursor-pointer ${
                    idx > 0 ? 'border-l border-[var(--border-strong)]' : ''
                  } ${
                    active
                      ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)]'
                      : 'bg-[var(--bg-paper)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleSfx}
              className={`px-2.5 py-1.5 text-[10px] font-semibold uppercase rounded-[2px] border cursor-pointer ${
                sfxEnabled
                  ? 'border-[var(--border-strong)] bg-[var(--ink-primary)] text-[var(--ink-inverted)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--ink-secondary)]'
              }`}
            >
              SFX: {sfxEnabled ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={onOpenBackup}
              className="px-2.5 py-1.5 text-[10px] font-semibold uppercase rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)] cursor-pointer"
            >
              Backup JSON
            </button>
          </div>

          {isSupabaseEnabled && isSignedIn && (
            <button
              type="button"
              onClick={onSignOut}
              className="px-2.5 py-1.5 text-[10px] font-semibold uppercase rounded-[2px] border border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)] text-[#F2ECE0] cursor-pointer"
            >
              Sign Out
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
