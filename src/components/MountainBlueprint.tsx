import { useEffect, useMemo, useRef, useState } from 'react';
import type { MilestoneKey } from '../types/curriculum';
import type { ExpeditionSummary } from '../lib/gamification';
import type { ThemeMode } from '../hooks/useTheme';

interface MountainBlueprintProps {
  theme: ThemeMode;
  elevationPercent: number;
  completedVideos: number;
  totalVideos: number;
  completedUnits: number;
  totalUnits: number;
  activeMilestone?: MilestoneKey;
  expedition: ExpeditionSummary;
  expeditionLog: string[];
}

interface MilestoneNode {
  label: MilestoneKey;
  campTag?: string;
  pct: number;
  x: number;
  y: number;
  calloutDx: number;
  calloutDy: number;
}

const MILESTONES: MilestoneNode[] = [
  { label: 'WARMUP', pct: 0, x: 74, y: 266, calloutDx: -14, calloutDy: -28 },
  { label: 'ARRAYS', pct: 14, x: 184, y: 238, calloutDx: -18, calloutDy: -34 },
  { label: 'STRINGS', campTag: 'CAMP I', pct: 28, x: 292, y: 204, calloutDx: -18, calloutDy: -34 },
  { label: 'HASHING', pct: 42, x: 404, y: 174, calloutDx: -18, calloutDy: -34 },
  { label: 'RECURSION', campTag: 'CAMP II', pct: 56, x: 518, y: 138, calloutDx: -24, calloutDy: -34 },
  { label: 'LINKED LISTS', pct: 70, x: 634, y: 112, calloutDx: -24, calloutDy: -34 },
  { label: 'TREES', campTag: 'CAMP III', pct: 84, x: 750, y: 78, calloutDx: -20, calloutDy: -34 },
  { label: 'GRAPHS', pct: 98, x: 868, y: 48, calloutDx: -56, calloutDy: -24 },
];

const TRAIL_PATH_D =
  'M 74 266 C 118 256, 146 248, 184 238 C 228 226, 255 216, 292 204 C 336 190, 368 184, 404 174 C 448 162, 480 150, 518 138 C 562 124, 596 120, 634 112 C 678 102, 712 90, 750 78 C 794 64, 832 56, 868 48 L 892 42';

export function MountainBlueprint({
  theme,
  elevationPercent,
  completedVideos,
  totalVideos,
  completedUnits,
  totalUnits,
  activeMilestone,
  expedition,
  expeditionLog,
}: MountainBlueprintProps) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const [pathMetrics, setPathMetrics] = useState<{
    totalLength: number;
    climberX: number;
    climberY: number;
    angleDeg: number;
  }>({
    totalLength: 880,
    climberX: 74,
    climberY: 266,
    angleDeg: -15,
  });

  const clampedPct = Math.max(0, Math.min(100, elevationPercent));

  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return;
    const totalLength = pathEl.getTotalLength();
    const targetLen = (clampedPct / 100) * totalLength;
    const pt = pathEl.getPointAtLength(targetLen);
    const ptAhead = pathEl.getPointAtLength(Math.min(totalLength, targetLen + 4));
    const ptBehind = pathEl.getPointAtLength(Math.max(0, targetLen - 4));
    const angleRad = Math.atan2(ptAhead.y - ptBehind.y, ptAhead.x - ptBehind.x);
    const angleDeg = (angleRad * 180) / Math.PI;

    setPathMetrics({
      totalLength,
      climberX: pt.x,
      climberY: pt.y,
      angleDeg,
    });
  }, [clampedPct]);

  const climberScale = useMemo(() => 0.56 + (clampedPct / 100) * 0.26, [clampedPct]);
  const completedDashLength = (clampedPct / 100) * pathMetrics.totalLength;
  const slopeGradeDeg = Math.round(Math.abs(pathMetrics.angleDeg)) || 16;
  const logoSrc = theme === 'noir' ? '/grynd-logo-light.png' : '/grynd-logo.png';

  return (
    <section
      className="relative border border-[var(--border-strong)] rounded-[3px] bg-[var(--bg-paper)] overflow-hidden"
      aria-label="DSA Ascent Profile Blueprint"
    >
      {/* Top Architectural Dimension Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-panel)]">
        <div className="flex items-center gap-2">
          <img
            src={logoSrc}
            alt="GRYND Emblem"
            width={16}
            height={16}
            className="w-4 h-4 object-contain shrink-0"
          />
          <h2 className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)]">
            DSA ASCENT PROFILE // SHEET A-01
          </h2>
          {expedition.latestClearedCheckpoint && (
            <span
              key={expedition.latestClearedCheckpoint.key}
              className="stamp-enter hidden sm:inline-block px-2 py-0.5 text-[9px] font-mono-tech font-bold uppercase tracking-[0.08em] border border-[var(--border-strong)] bg-[var(--accent-terracotta)] text-[#F2ECE0] rounded-[2px]"
            >
              CHECKPOINT CLEARED: {expedition.latestClearedCheckpoint.key}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5 font-mono-tech text-[11px] text-[var(--ink-primary)]">
          <span className="px-2 py-0.5 border border-[var(--accent-amber)] bg-[var(--bg-elevated)] rounded-[2px]">
            Elev: <strong className="text-[var(--accent-terracotta)]">{clampedPct.toFixed(1)}%</strong> ({completedVideos} / {totalVideos} videos · {completedUnits} / {totalUnits} units)
          </span>
          <span className="text-[var(--accent-teal)] font-semibold hidden sm:inline">
            SLOPE: ∠ {slopeGradeDeg}°
          </span>
        </div>
      </div>

      {/* Main SVG Blueprint Drawing */}
      <div className="relative w-full">
        <svg
          viewBox="0 0 960 320"
          className="w-full h-auto block select-none"
          role="img"
          aria-label={`Mountain ascent diagram at ${clampedPct.toFixed(1)} percent completion`}
        >
          {/* Corner Registration Crosshairs (+) */}
          {[
            [18, 18],
            [942, 18],
            [18, 302],
            [942, 302],
          ].map(([cx, cy], idx) => (
            <g key={idx} stroke="var(--ink-secondary)" strokeWidth="1">
              <line x1={cx - 6} y1={cy} x2={cx + 6} y2={cy} />
              <line x1={cx} y1={cy - 6} x2={cx} y2={cy + 6} />
              <circle cx={cx} cy={cy} r="2.2" fill="none" />
            </g>
          ))}

          {/* Horizontal Elevation Datum Lines */}
          {[
            { pct: '100%', y: 42 },
            { pct: '75%', y: 98 },
            { pct: '50%', y: 154 },
            { pct: '25%', y: 210 },
            { pct: '0%', y: 266 },
          ].map((line) => (
            <g key={line.pct}>
              <line
                x1="54"
                y1={line.y}
                x2="914"
                y2={line.y}
                stroke="var(--grid-major)"
                strokeWidth="0.9"
                strokeDasharray="3 4"
              />
              <text
                x="48"
                y={line.y + 3}
                textAnchor="end"
                fill="var(--ink-secondary)"
                fontSize="9"
                fontFamily="IBM Plex Mono, monospace"
              >
                {line.pct}
              </text>
            </g>
          ))}

          <line x1="54" y1="36" x2="54" y2="274" stroke="var(--ink-secondary)" strokeWidth="1" />
          <line x1="54" y1="274" x2="916" y2="274" stroke="var(--ink-secondary)" strokeWidth="1" />

          {/* Architectural Blueprint Emblem Seal (Logo untouched) */}
          <g opacity="0.24">
            <rect
              x="76"
              y="40"
              width="52"
              height="52"
              rx="2"
              fill="none"
              stroke="var(--ink-primary)"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <image href={logoSrc} x="82" y="46" width="40" height="40" />
          </g>

          {/* Expedition Permit / Elevation Callout Block */}
          <g transform="translate(142, 40)">
            <rect
              x="0"
              y="0"
              width="214"
              height="52"
              rx="2"
              fill="var(--bg-elevated)"
              stroke="var(--border-strong)"
              strokeWidth="1.1"
            />
            <rect x="0" y="0" width="214" height="15" fill="var(--bg-espresso)" />
            <text
              x="8"
              y="10.5"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="8.5"
              fontWeight="700"
              fill="var(--ink-espresso-text)"
              letterSpacing="0.8"
            >
              EXPEDITION PERMIT // GRYND-2026
            </text>
            <text
              x="8"
              y="30"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="9"
              fontWeight="700"
              fill="var(--accent-amber)"
            >
              XP: {expedition.totalXp}
            </text>
            <text
              x="82"
              y="30"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="9"
              fontWeight="700"
              fill="var(--accent-teal)"
            >
              SOLO: {expedition.soloMasteryCount}
            </text>
            <text
              x="148"
              y="30"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="9"
              fontWeight="700"
              fill="var(--accent-terracotta)"
            >
              REV: {expedition.reviseCount}
            </text>
            <text
              x="8"
              y="44"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="8.5"
              fill="var(--ink-secondary)"
            >
              RANK: {expedition.rankTitle}
            </text>
          </g>

          {/* Background Pen-and-Ink Mountain Silhouette */}
          <path
            d="M 54 274 L 74 266 L 144 242 L 184 238 L 246 196 L 292 204 L 356 164 L 404 174 L 478 122 L 518 138 L 584 96 L 634 112 L 708 62 L 750 78 L 832 34 L 892 42 L 914 274 Z"
            fill="var(--ridge-fill)"
            stroke="var(--ridge-stroke)"
            strokeWidth="1.35"
          />

          <path
            d="M 246 196 L 266 238 M 356 164 L 382 224 M 478 122 L 502 194 M 584 96 L 612 174 M 708 62 L 736 154 M 832 34 L 856 140"
            stroke="var(--ridge-hatch)"
            strokeWidth="1"
          />
          <path
            d="M 110 274 L 184 238 M 292 274 L 356 164 M 460 274 L 518 138 M 620 274 L 708 62 M 790 274 L 892 42"
            stroke="var(--grid-major)"
            strokeWidth="0.9"
            strokeDasharray="2 3"
          />

          <g fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="var(--ink-primary)">
            <text x="64" y="293" fontWeight="700">
              BASE: 0% / WARMUP
            </text>
            <text x="896" y="293" textAnchor="end" fontWeight="700" fill="var(--accent-terracotta)">
              SUMMIT: 100%
            </text>
            <line x1="176" y1="289" x2="808" y2="289" stroke="var(--ink-secondary)" strokeWidth="0.9" />
            <path d="M 181 286 L 176 289 L 181 292" fill="none" stroke="var(--ink-secondary)" strokeWidth="0.9" />
            <path d="M 803 286 L 808 289 L 803 292" fill="none" stroke="var(--ink-secondary)" strokeWidth="0.9" />
            <rect x="434" y="281" width="116" height="14" fill="var(--bg-paper)" />
            <text x="492" y="292" textAnchor="middle" fill="var(--ink-secondary)" fontSize="9">
              {totalUnits} ASCENT UNITS
            </text>
          </g>

          {/* Unclimbed Dashed Trail Ahead */}
          <path
            ref={pathRef}
            d={TRAIL_PATH_D}
            fill="none"
            stroke="var(--ink-secondary)"
            strokeWidth="1.75"
            strokeDasharray="5 5"
          />

          {/* Completed Active Climb Trail */}
          <path
            d={TRAIL_PATH_D}
            fill="none"
            stroke="var(--accent-terracotta)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray={`${completedDashLength} ${pathMetrics.totalLength + 20}`}
            style={{ transition: 'stroke-dasharray 260ms ease-out' }}
          />

          {/* Summit Beacon Flag */}
          <g transform="translate(892, 42)">
            <line x1="0" y1="0" x2="0" y2="-22" stroke="var(--ink-primary)" strokeWidth="1.5" />
            <polygon
              points="0,-22 15,-17 0,-12"
              fill="var(--accent-terracotta)"
              stroke="var(--ink-primary)"
              strokeWidth="1"
            />
          </g>

          {/* 8 Milestone Callout Leader Lines + Camp I/II/III Tags */}
          {MILESTONES.map((m) => {
            const reached = clampedPct >= m.pct && (m.pct > 0 || completedUnits > 0);
            const isCurrentTopic = activeMilestone === m.label;
            const lx = m.x + m.calloutDx;
            const ly = m.y + m.calloutDy;

            return (
              <g key={m.label}>
                <line
                  x1={m.x}
                  y1={m.y}
                  x2={lx}
                  y2={ly + 6}
                  stroke={isCurrentTopic ? 'var(--accent-terracotta)' : reached ? 'var(--ink-primary)' : 'var(--ink-secondary)'}
                  strokeWidth="0.95"
                />
                <circle
                  cx={m.x}
                  cy={m.y}
                  r={isCurrentTopic ? 4.2 : 3}
                  fill={isCurrentTopic ? 'var(--accent-terracotta)' : reached ? 'var(--accent-teal)' : 'var(--bg-paper)'}
                  stroke="var(--ink-primary)"
                  strokeWidth="1.3"
                />
                {m.campTag && (
                  <g transform={`translate(${lx}, ${ly - 15})`}>
                    <rect
                      x="-21"
                      y="-7"
                      width="42"
                      height="11"
                      rx="1.5"
                      fill={reached ? 'var(--accent-terracotta)' : 'var(--bg-panel)'}
                      stroke="var(--accent-terracotta)"
                      strokeWidth="0.85"
                    />
                    <text
                      x="0"
                      y="1"
                      textAnchor="middle"
                      fontSize="7"
                      fontWeight="700"
                      fontFamily="IBM Plex Mono, monospace"
                      fill={reached ? '#F2ECE0' : 'var(--accent-terracotta)'}
                    >
                      {m.campTag}
                    </text>
                  </g>
                )}
                <text
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight={isCurrentTopic || reached ? '700' : '500'}
                  fontFamily="IBM Plex Mono, monospace"
                  fill={isCurrentTopic ? 'var(--accent-terracotta)' : reached ? 'var(--ink-primary)' : 'var(--ink-secondary)'}
                >
                  {m.label}
                </text>
              </g>
            );
          })}

          {/* Small Scaling Line-Art Mountain Climber (zero glow / zero pulsing halo) */}
          <g
            transform={`translate(${pathMetrics.climberX}, ${pathMetrics.climberY}) scale(${climberScale})`}
            style={{ transition: 'transform 260ms ease-out' }}
            aria-label="Climber progress marker"
          >
            <circle
              cx="0"
              cy="-14"
              r="14"
              fill="var(--bg-paper)"
              stroke="var(--accent-terracotta)"
              strokeWidth={clampedPct > 50 ? '1.35' : '1'}
              strokeDasharray={clampedPct > 75 ? 'none' : '2 2'}
            />

            <line x1="7" y1="-15" x2="11" y2="1" stroke="var(--ink-primary)" strokeWidth="1.4" />
            <line x1="5" y1="-15" x2="10" y2="-16" stroke="var(--ink-primary)" strokeWidth="1.4" />
            <rect
              x="-8"
              y="-19"
              width="5.5"
              height="9"
              rx="1"
              fill="var(--accent-terracotta)"
              stroke="var(--ink-primary)"
              strokeWidth="1.2"
            />
            <path
              d="M -2 -9 L -6 -1 L -8 1 M -1 -9 L 4 -3 L 5 1"
              fill="none"
              stroke="var(--ink-primary)"
              strokeWidth="1.7"
              strokeLinecap="square"
            />
            <path
              d="M -2 -9 L 1 -18"
              fill="none"
              stroke="var(--ink-primary)"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d="M 0 -16 L 7 -14"
              fill="none"
              stroke="var(--ink-primary)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle
              cx="2"
              cy="-22.5"
              r="3"
              fill="var(--bg-paper)"
              stroke="var(--ink-primary)"
              strokeWidth="1.5"
            />
            <path d="M -1 -23.5 L 5 -23.5" stroke="var(--accent-terracotta)" strokeWidth="1.5" />

            <g transform="translate(0, -34)">
              <rect x="-21" y="-9" width="42" height="12" rx="1.5" fill="var(--ink-primary)" />
              <text
                x="0"
                y="-0.5"
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
                fill="var(--ink-inverted)"
              >
                {clampedPct.toFixed(1)}%
              </text>
            </g>
          </g>
        </svg>
      </div>

      {/* Ridge Checkpoints Seal Strip & Compact Expedition Log */}
      <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-panel)] px-3.5 py-2 flex flex-col gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto md:flex-wrap font-mono-tech text-[9px] uppercase tracking-[0.07em] pb-0.5 md:pb-0">
          <span className="text-[var(--ink-secondary)] font-semibold mr-1 shrink-0">RIDGES:</span>
          {expedition.checkpoints.map((cp) => (
            <span
              key={cp.key}
              className={`px-1.5 py-0.5 border rounded-[2px] whitespace-nowrap shrink-0 transition-colors duration-[140ms] ${
                cp.cleared
                  ? cp.key === 'SUMMIT'
                    ? 'border-[var(--border-strong)] bg-[var(--accent-terracotta)] text-[#F2ECE0] font-bold'
                    : 'border-[var(--border-strong)] bg-[var(--accent-teal)] text-[#F2ECE0] font-bold'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--ink-secondary)]'
              }`}
            >
              {cp.cleared ? '✓ ' : ''}
              {cp.key}
            </span>
          ))}
        </div>

        {expeditionLog.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--border-hairline)] font-mono-tech text-[10px] text-[var(--ink-primary)]">
            <span className="text-[var(--accent-terracotta)] font-bold uppercase tracking-[0.08em]">
              EXPEDITION LOG:
            </span>
            {expeditionLog.slice(0, 3).map((entry, idx) => (
              <span
                key={`${entry}-${idx}`}
                className={`px-1.5 py-0.5 rounded-[2px] border ${
                  idx === 0
                    ? 'border-[var(--accent-amber)] bg-[var(--bg-elevated)] font-semibold text-[var(--ink-primary)] stamp-enter'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--ink-secondary)]'
                }`}
              >
                {entry}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
