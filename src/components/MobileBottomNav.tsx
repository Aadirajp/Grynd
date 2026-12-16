import type { MobileTab } from '../types/curriculum';

interface MobileBottomNavProps {
  activeTab: MobileTab;
  onSelectTab: (tab: MobileTab) => void;
  elevationPercent: number;
  revisionCount: number;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  elevationPercent,
  revisionCount,
}: MobileBottomNavProps) {
  const tabs: { id: MobileTab; label: string; meta?: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'ascent', label: 'Ascent', meta: `${elevationPercent.toFixed(0)}%` },
    { id: 'roadmap', label: 'Roadmap' },
    {
      id: 'revision',
      label: 'Revision',
      meta: revisionCount > 0 ? String(revisionCount) : undefined,
    },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-panel)] border-t border-[var(--border-strong)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Mobile Navigation"
    >
      <div className="grid grid-cols-4">
        {tabs.map((tab, idx) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`py-2.5 px-1 flex flex-col items-center justify-center gap-0.5 font-mono-tech transition-colors duration-[120ms] cursor-pointer ${
                idx > 0 ? 'border-l border-[var(--border-strong)]' : ''
              } ${
                active
                  ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)] font-bold'
                  : 'bg-[var(--bg-panel)] text-[var(--ink-primary)] active:bg-[var(--bg-hover)]'
              }`}
            >
              <span className="text-[11px] uppercase tracking-[0.06em] leading-none">
                {tab.label}
              </span>
              {tab.meta && (
                <span
                  className={`text-[9px] leading-none ${
                    active ? 'text-[var(--accent-terracotta)]' : 'text-[var(--accent-teal)] font-semibold'
                  }`}
                >
                  {tab.meta}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
