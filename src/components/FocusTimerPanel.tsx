import type { FocusTimerController, LinkableTaskOption, TimerPreset } from '../hooks/useFocusTimer';

interface FocusTimerPanelProps {
  timer: FocusTimerController;
  linkableTasks: LinkableTaskOption[];
  todayFocusMinutes: number;
  todayFocusSessions: number;
  onClose?: () => void;
  compactHeader?: boolean;
}

const PRESET_OPTIONS: { id: TimerPreset; label: string }[] = [
  { id: 'pomodoro', label: '25/5' },
  { id: 'deep', label: '50/10' },
  { id: 'custom', label: 'Custom' },
  { id: 'stopwatch', label: 'Stopwatch' },
];

export function FocusTimerPanel({
  timer,
  linkableTasks,
  todayFocusMinutes,
  todayFocusSessions,
  onClose,
  compactHeader = false,
}: FocusTimerPanelProps) {
  const statusLabel =
    timer.status === 'running'
      ? timer.phase === 'break'
        ? 'BREAK ACTIVE'
        : timer.preset === 'stopwatch'
        ? 'STOPWATCH ACTIVE'
        : 'DEEP FOCUS ACTIVE'
      : timer.status === 'paused'
      ? 'PAUSED'
      : 'READY';

  return (
    <div
      className="border border-[var(--border-strong)] rounded-[3px] bg-[var(--bg-paper)] text-[var(--ink-primary)] overflow-hidden"
      role="region"
      aria-label="Focus Timer Controls"
    >
      {/* Header Bar */}
      <div className="px-3.5 py-2 bg-[var(--bg-panel)] border-b border-[var(--border-strong)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-tech text-[10px] font-bold uppercase tracking-[0.1em]">
          <span
            className={`w-2 h-2 rounded-full ${
              timer.status === 'running'
                ? 'bg-[var(--accent-terracotta)]'
                : timer.status === 'paused'
                ? 'bg-[var(--accent-amber)]'
                : 'bg-[var(--ink-secondary)]'
            }`}
          />
          <span>FOCUS TIMER // {statusLabel}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono-tech text-[10px] text-[var(--ink-secondary)] tabular-nums">
            TODAY: {todayFocusMinutes}m ({todayFocusSessions})
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-2 py-0.5 font-mono-tech text-[10px] font-semibold uppercase border border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--ink-primary)] hover:text-[var(--ink-inverted)] rounded-[2px] cursor-pointer"
            >
              {compactHeader ? 'HIDE' : 'CLOSE'}
            </button>
          )}
        </div>
      </div>

      <div className="p-3.5 flex flex-col gap-3">
        {/* Preset Selector + Phase Selector */}
        <div className="flex flex-col gap-2">
          <div
            className="grid grid-cols-4 border border-[var(--border-strong)] rounded-[2px] overflow-hidden bg-[var(--bg-paper)] w-full"
            role="group"
            aria-label="Timer Mode Presets"
          >
            {PRESET_OPTIONS.map((opt, idx) => {
              const active = timer.preset === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => timer.setPreset(opt.id)}
                  className={`min-h-[38px] md:min-h-[30px] px-1 text-[10px] font-mono-tech uppercase tracking-[0.03em] cursor-pointer transition-colors duration-[120ms] ${
                    idx > 0 ? 'border-l border-[var(--border-strong)]' : ''
                  } ${
                    active
                      ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)] font-bold'
                      : 'bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {timer.preset !== 'stopwatch' && (
            <div className="grid grid-cols-2 border border-[var(--border-strong)] rounded-[2px] overflow-hidden bg-[var(--bg-paper)] w-full">
              {(['focus', 'break'] as const).map((ph, idx) => {
                const active = timer.phase === ph;
                return (
                  <button
                    key={ph}
                    type="button"
                    onClick={() => timer.switchPhase(ph)}
                    className={`min-h-[34px] md:min-h-[26px] px-2.5 text-[10px] font-mono-tech uppercase tracking-[0.08em] cursor-pointer transition-colors duration-[120ms] ${
                      idx > 0 ? 'border-l border-[var(--border-strong)]' : ''
                    } ${
                      active
                        ? 'bg-[var(--accent-teal)] text-[#F2ECE0] font-bold'
                        : 'bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {ph === 'focus' ? 'Focus Block' : 'Break Block'}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Custom Minutes Setting */}
        {timer.preset === 'custom' && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border border-[var(--border-hairline)] bg-[var(--bg-panel)] rounded-[2px] font-mono-tech text-[11px]">
            <span className="text-[10px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
              CUSTOM DURATION (MIN):
            </span>
            <input
              type="number"
              min={1}
              max={180}
              value={timer.customMinutes}
              onChange={(e) => timer.setCustomMinutes(Number(e.target.value))}
              aria-label="Custom timer duration in minutes"
              className="w-20 px-2 py-1 text-[11px] font-bold tabular-nums bg-[var(--bg-paper)] border border-[var(--border-strong)] rounded-[2px] text-[var(--ink-primary)]"
            />
          </div>
        )}

        {/* Clock Display + Active Link Readout */}
        <div className="px-3.5 py-3 border border-[var(--border-hairline)] bg-[var(--bg-panel)] rounded-[2px] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-col">
            <span className="font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
              {timer.preset === 'stopwatch'
                ? 'ELAPSED DEEP WORK'
                : timer.phase === 'break'
                ? 'RECOVERY BREAK'
                : 'DEEP WORK COUNTDOWN'}
            </span>
            <div className="font-mono-tech text-[34px] md:text-[36px] leading-none font-bold tracking-[-0.03em] tabular-nums text-[var(--ink-primary)] mt-1">
              {timer.displayClock}
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-1 min-w-0">
            <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.06em] px-1.5 py-0.5 border border-[var(--accent-amber)] bg-[var(--bg-paper)] text-[var(--accent-amber)] rounded-[2px] w-fit">
              +25 XP ON SESSION LOG
            </span>
            {timer.linkedTaskTitle && (
              <span className="font-mono-tech text-[10px] text-[var(--accent-teal)] font-semibold truncate max-w-[230px]">
                Active: {timer.linkedTaskTitle}
              </span>
            )}
          </div>
        </div>

        {/* Optional Task Linking */}
        <label className="flex flex-col gap-1 font-mono-tech">
          <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-secondary)]">
            LINK TO TODAY&apos;S VIDEO / DRILL (OPTIONAL)
          </span>
          <select
            value={timer.linkedTaskId ?? ''}
            onChange={(e) => {
              const id = e.target.value;
              if (!id) {
                timer.setLinkedTask(null);
                return;
              }
              const found = linkableTasks.find((t) => t.id === id) ?? null;
              timer.setLinkedTask(found);
            }}
            aria-label="Link timer to a Today task"
            className="min-h-[40px] md:min-h-[32px] px-2.5 py-1 text-[11px] bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded-[2px] text-[var(--ink-primary)] focus:outline-none"
          >
            <option value="">None (General Python DSA Focus)</option>
            {linkableTasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.label}
              </option>
            ))}
          </select>
        </label>

        {/* Controls */}
        <div className="flex flex-col gap-2 font-mono-tech">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={timer.startPause}
              className={`min-h-[44px] md:min-h-[36px] px-3 text-[11px] font-bold uppercase tracking-[0.06em] border rounded-[2px] cursor-pointer transition-colors duration-[120ms] ${
                timer.status === 'running'
                  ? 'border-[var(--border-strong)] bg-[var(--ink-primary)] text-[var(--ink-inverted)]'
                  : 'border-[var(--border-strong)] bg-[var(--accent-terracotta)] text-[#F2ECE0] hover:opacity-90'
              }`}
            >
              {timer.status === 'running'
                ? 'Pause'
                : timer.status === 'paused'
                ? 'Resume'
                : 'Start'}
            </button>

            <button
              type="button"
              onClick={timer.reset}
              className="min-h-[44px] md:min-h-[36px] px-3 text-[11px] font-semibold uppercase tracking-[0.06em] border border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-panel)] rounded-[2px] cursor-pointer transition-colors duration-[120ms]"
            >
              Reset
            </button>
          </div>

          <button
            type="button"
            onClick={timer.finishAndLogEarly}
            disabled={!timer.canLogEarly}
            className="w-full min-h-[44px] md:min-h-[34px] px-2.5 text-[10px] font-bold uppercase tracking-[0.06em] border border-[var(--accent-teal)] bg-[var(--bg-paper)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal)] hover:text-[#F2ECE0] rounded-[2px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-[120ms]"
          >
            Log &amp; Finish Early (+25 XP)
          </button>
        </div>
      </div>
    </div>
  );
}
