import type { PhaseId, SyncStatus, ViewMode } from '../types/curriculum';

interface TopBarProps {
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
  return (
    <header className="w-full bg-[#EAE2D3] border-b border-[#1E1916]">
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
              src="/grynd-logo.png"
              alt="GRYND Logo"
              width={32}
              height={32}
              className="w-8 h-8 object-contain shrink-0"
            />
            <div className="flex flex-col leading-none">
              <span className="font-wordmark text-[21px] md:text-[23px] tracking-[-0.04em] text-[#1E1916]">
                GRYND
              </span>
              <span className="font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[#66594E]">
                PYTHON DSA // SPEC
              </span>
            </div>
          </button>

          <div
            className="inline-flex border border-[#1E1916] rounded-[3px] overflow-hidden bg-[#F2ECE0]"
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
                    i > 0 ? 'border-l border-[#1E1916]' : ''
                  } ${
                    isActive
                      ? 'bg-[#1E1916] text-[#F2ECE0] font-semibold'
                      : 'bg-[#F2ECE0] text-[#1E1916] hover:bg-[#EAE2D3]'
                  }`}
                >
                  <span className="font-bold mr-1">{phase.short}</span>
                  <span className="hidden sm:inline">{phase.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Nav Links + Live IST Date + XP + SFX + Install + Sync Pill + Sign Out */}
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
