import type { PhaseId, SyncStatus, ViewMode } from '../types/curriculum';
import type { ThemeMode } from '../hooks/useTheme';

interface TopBarProps {
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  activePhase: PhaseId | 'all';
  onSelectPhase: (phase: PhaseId) => void;
  activeView: ViewMode;
  onSelectView: (view: ViewMode) => void;
  todayHeaderLabel: string;
  totalXp: number;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  canInstall: boolean;
  onInstall: () => void;
  onOpenBackup: () => void;
  syncStatus: SyncStatus;
  isSignedIn: boolean;
  isSupabaseEnabled: boolean;
  onSignOut: () => void;
}

const PHASES: { id: PhaseId; short: string; label: string }[] = [
  { id: 'basics', short: 'S', label: 'Basics' },
  { id: 'foundations', short: 'M', label: 'DSA Foundations' },
  { id: 'advanced', short: 'L', label: 'Advanced Climb' },
];

export function TopBar({
  theme,
  onChangeTheme,
  activePhase,
  onSelectPhase,
  activeView,
  onSelectView,
  todayHeaderLabel,
  totalXp,
  sfxEnabled,
  onToggleSfx,
  canInstall,
  onInstall,
  onOpenBackup,
  syncStatus,
  isSignedIn,
  isSupabaseEnabled,
  onSignOut,
}: TopBarProps) {
  const logoSrc = theme === 'noir' ? '/grynd-logo-light.png' : '/grynd-logo.png';

  return (
    <header className="w-full bg-[var(--bg-panel)] border-b border-[var(--border-strong)]">
      <div className="max-w-[1480px] mx-auto px-4 md:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left: GRYND Brand + Untouched Emblem + Segmented Phase Pills */}
        <div className="flex flex-wrap items-center gap-3 md:gap-4">
          <button
            type="button"
            onClick={() => onSelectView('today')}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
            aria-label="GRYND Home"
          >
            <img
              src={logoSrc}
              alt="GRYND Logo"
              width={32}
              height={32}
              className="w-8 h-8 object-contain shrink-0"
            />
            <div className="flex flex-col leading-none">
              <span className="font-wordmark text-[21px] md:text-[23px] tracking-[-0.04em] text-[var(--ink-primary)]">
                GRYND
              </span>
              <span className="font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                PYTHON DSA // SPEC
              </span>
            </div>
          </button>

          <div
            className="hidden md:inline-flex border border-[var(--border-strong)] rounded-[3px] overflow-hidden bg-[var(--bg-paper)]"
            role="group"
            aria-label="Curriculum Phases"
          >
            {PHASES.map((phase, i) => {
              const isActive = activePhase === phase.id;
              return (
                <button
                  key={phase.id}
                  type="button"
                  onClick={() => onSelectPhase(phase.id)}
                  className={`px-2.5 py-1 text-[11px] font-mono-tech uppercase tracking-[0.04em] transition-colors duration-[120ms] cursor-pointer ${
                    i > 0 ? 'border-l border-[var(--border-strong)]' : ''
                  } ${
                    isActive
                      ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)] font-semibold'
                      : 'bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <span className="font-bold mr-1">{phase.short}</span>
                  <span className="hidden sm:inline">{phase.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Nav Links + Theme + IST Date + XP + SFX + Install + Sync Pill + Sign Out */}
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'roadmap', label: 'Roadmap' },
                { id: 'revision', label: 'Revision Queue' },
              ] as const
            ).map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  className={`px-2.5 py-1 text-[11px] font-mono-tech uppercase tracking-[0.05em] rounded-[2px] transition-colors duration-[120ms] cursor-pointer ${
                    active
                      ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)] font-semibold'
                      : 'text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Compact PAPER | NOIR Theme Switcher (Desktop) */}
            <div
              className="hidden md:inline-flex border border-[var(--border-strong)] rounded-[2px] overflow-hidden bg-[var(--bg-paper)]"
              role="group"
              aria-label="Drafting Sheet Theme"
            >
              {(['paper', 'noir'] as const).map((mode, idx) => {
                const active = theme === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeTheme(mode)}
                    className={`px-2 py-0.5 text-[10px] font-mono-tech font-semibold uppercase tracking-[0.06em] cursor-pointer transition-colors duration-[120ms] ${
                      idx > 0 ? 'border-l border-[var(--border-strong)]' : ''
                    } ${
                      active
                        ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)]'
                        : 'bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onOpenBackup}
              className="hidden md:inline-flex px-2 py-0.5 text-[10px] font-mono-tech uppercase tracking-[0.05em] rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors duration-[120ms] cursor-pointer"
            >
              JSON
            </button>

            {canInstall && (
              <button
                type="button"
                onClick={onInstall}
                className="px-2 py-0.5 text-[10px] font-mono-tech font-bold uppercase tracking-[0.05em] rounded-[2px] border border-[var(--border-strong)] bg-[var(--accent-terracotta)] text-[#F2ECE0] hover:opacity-90 transition-opacity duration-[120ms] cursor-pointer"
              >
                Install
              </button>
            )}

            {/* Live IST Date & Day Pill */}
            <span
              className="hidden lg:inline-flex items-center px-2 py-0.5 text-[10px] font-mono-tech font-semibold uppercase tracking-[0.06em] rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-espresso)] text-[var(--ink-espresso-text)]"
              title="Live current date in IST (Asia/Kolkata)"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-terracotta)] mr-1.5" />
              {todayHeaderLabel}
            </span>

            {/* Live XP Pill */}
            <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono-tech font-bold uppercase tracking-[0.06em] rounded-[2px] border border-[var(--accent-amber)] bg-[var(--bg-paper)] text-[var(--accent-amber)]">
              {totalXp} XP
            </span>

            {/* SFX Mechanical Audio Toggle */}
            <button
              type="button"
              onClick={onToggleSfx}
              aria-pressed={sfxEnabled}
              title="Toggle mechanical drafting sound effects"
              className={`hidden md:inline-flex px-2 py-0.5 text-[10px] font-mono-tech font-semibold uppercase tracking-[0.06em] rounded-[2px] border transition-colors duration-[120ms] cursor-pointer ${
                sfxEnabled
                  ? 'border-[var(--border-strong)] bg-[var(--ink-primary)] text-[var(--ink-inverted)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              SFX: {sfxEnabled ? 'ON' : 'OFF'}
            </button>

            {/* Live Sync Status Pill */}
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-mono-tech font-semibold uppercase tracking-[0.08em] rounded-[2px] border ${
                syncStatus === 'SYNCED'
                  ? 'border-[var(--accent-teal)] bg-[var(--bg-paper)] text-[var(--accent-teal)]'
                  : syncStatus === 'SAVING...'
                  ? 'border-[var(--accent-amber)] bg-[var(--bg-paper)] text-[var(--accent-amber)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
              }`}
              title={
                syncStatus === 'LOCAL'
                  ? 'Saved locally in browser (Supabase env vars not set)'
                  : `Cloud sync status: ${syncStatus}`
              }
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  syncStatus === 'SYNCED'
                    ? 'bg-[var(--accent-teal)]'
                    : syncStatus === 'SAVING...'
                    ? 'bg-[var(--accent-amber)]'
                    : 'bg-[var(--ink-secondary)]'
                }`}
              />
              {syncStatus}
            </span>

            {isSupabaseEnabled && isSignedIn && (
              <button
                type="button"
                onClick={onSignOut}
                className="hidden md:inline-flex px-2.5 py-0.5 text-[10px] font-mono-tech uppercase tracking-[0.05em] rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--ink-primary)] hover:text-[var(--ink-inverted)] transition-colors duration-[120ms] cursor-pointer"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
