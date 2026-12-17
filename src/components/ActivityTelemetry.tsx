import { useMemo, useState } from 'react';
import { addDays, formatBadgeDate, getISTDateString } from '../lib/scheduler';
import type { UserProgressState } from '../types/curriculum';

interface ActivityTelemetryProps {
  progress: UserProgressState;
  todayStr: string;
}

interface DayTelemetryPoint {
  date: string;
  label: string;
  minutes: number;
  sessions: number;
  completedCount: number;
}

export function ActivityTelemetry({ progress, todayStr }: ActivityTelemetryProps) {
  const [windowDays, setWindowDays] = useState<14 | 30>(14);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const effectiveToday = todayStr || getISTDateString();

  // Count completed tasks/videos per IST date using completed_dates
  const completedCountByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    const datesMap = progress.completed_dates ?? {};
    for (const id of progress.completed_ids) {
      const dt = datesMap[id];
      if (typeof dt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dt)) {
        counts[dt] = (counts[dt] ?? 0) + 1;
      }
    }
    return counts;
  }, [progress.completed_ids, progress.completed_dates]);

  const points: DayTelemetryPoint[] = useMemo(() => {
    const focusLogs = progress.focus_logs ?? {};
    const list: DayTelemetryPoint[] = [];
    for (let offset = -(windowDays - 1); offset <= 0; offset++) {
      const dt = addDays(effectiveToday, offset);
      const log = focusLogs[dt];
      list.push({
        date: dt,
        label: formatBadgeDate(dt),
        minutes: log?.minutes ?? 0,
        sessions: log?.sessions ?? 0,
        completedCount: completedCountByDate[dt] ?? 0,
      });
    }
    return list;
  }, [windowDays, effectiveToday, progress.focus_logs, completedCountByDate]);

  const stats = useMemo(() => {
    const focusLogs = progress.focus_logs ?? {};
    const todayMinutes = focusLogs[effectiveToday]?.minutes ?? 0;

    let sum7 = 0;
    for (let offset = -6; offset <= 0; offset++) {
      const dt = addDays(effectiveToday, offset);
      sum7 += focusLogs[dt]?.minutes ?? 0;
    }
    const avg7 = Math.round(sum7 / 7);

    let bestDay = 0;
    for (const log of Object.values(focusLogs)) {
      if ((log?.minutes ?? 0) > bestDay) {
        bestDay = log.minutes;
      }
    }

    return { todayMinutes, avg7, bestDay };
  }, [progress.focus_logs, effectiveToday]);

  const activePoint =
    points.find((p) => p.date === selectedDate) ?? points[points.length - 1];

  // SVG Layout Constants
  const svgW = 680;
  const svgH = 166;
  const padLeft = 38;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 26;
  const plotW = svgW - padLeft - padRight;
  const plotH = svgH - padTop - padBottom;

  const maxMinutesInWindow = Math.max(120, ...points.map((p) => p.minutes));
  const yCeiling = Math.ceil(maxMinutesInWindow / 30) * 30;
  const refLines = [30, 60, 120];
  if (yCeiling > 120) {
    refLines.push(yCeiling);
  }

  const slotW = plotW / points.length;
  const barW = Math.max(6, Math.min(26, slotW * 0.62));

  return (
    <section
      className="border border-[var(--border-strong)] rounded-[3px] bg-[var(--bg-paper)] overflow-hidden"
      aria-label="Daily Active Time Graph"
    >
      {/* Drafting Sheet Header */}
      <div className="px-3.5 md:px-4 py-2.5 bg-[var(--bg-panel)] border-b border-[var(--border-strong)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)]">
            DAILY ACTIVE TIME // LOGGED MINUTES
          </span>
          <span className="font-mono-tech text-[9px] uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
            ACTIVITY TELEMETRY · IST CALENDAR
          </span>
        </div>

        <div
          className="inline-flex border border-[var(--border-strong)] rounded-[2px] overflow-hidden bg-[var(--bg-paper)]"
          role="group"
          aria-label="Telemetry Window"
        >
          {([14, 30] as const).map((days, idx) => {
            const active = windowDays === days;
            return (
              <button
                key={days}
                type="button"
                onClick={() => setWindowDays(days)}
                className={`px-2.5 py-1 text-[10px] font-mono-tech font-semibold uppercase tracking-[0.06em] cursor-pointer transition-colors duration-[120ms] ${
                  idx > 0 ? 'border-l border-[var(--border-strong)]' : ''
                } ${
                  active
                    ? 'bg-[var(--ink-primary)] text-[var(--ink-inverted)]'
                    : 'bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {days}D
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Metric Summary Strip */}
      <div className="grid grid-cols-3 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] font-mono-tech">
        <div className="px-3 py-2 border-r border-[var(--border-hairline)] flex flex-col">
          <span className="text-[9px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
            TODAY
          </span>
          <span className="text-[13px] font-bold tabular-nums text-[var(--accent-terracotta)]">
            {stats.todayMinutes}m
          </span>
        </div>
        <div className="px-3 py-2 border-r border-[var(--border-hairline)] flex flex-col">
          <span className="text-[9px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
            7D AVG
          </span>
          <span className="text-[13px] font-bold tabular-nums text-[var(--ink-primary)]">
            {stats.avg7}m/day
          </span>
        </div>
        <div className="px-3 py-2 flex flex-col">
          <span className="text-[9px] uppercase tracking-[0.1em] text-[var(--ink-secondary)]">
            BEST DAY
          </span>
          <span className="text-[13px] font-bold tabular-nums text-[var(--accent-amber)]">
            {stats.bestDay}m
          </span>
        </div>
      </div>

      {/* Razor-Sharp SVG Bar Graph */}
      <div className="px-3 pt-3 pb-2 bg-[var(--bg-paper)]">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label={`Logged focus minutes over the last ${windowDays} days`}
        >
          {/* Baseline Axis */}
          <line
            x1={padLeft}
            y1={padTop + plotH}
            x2={svgW - padRight}
            y2={padTop + plotH}
            stroke="var(--border-strong)"
            strokeWidth="1"
          />

          {/* Dashed Horizontal Reference Lines (30m, 60m, 120m...) */}
          {refLines.map((mins) => {
            const y = padTop + plotH - (mins / yCeiling) * plotH;
            return (
              <g key={mins}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgW - padRight}
                  y2={y}
                  stroke="var(--border-hairline)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  fill="var(--ink-secondary)"
                  fontSize="9"
                  fontFamily="'IBM Plex Mono', monospace"
                >
                  {mins}m
                </text>
              </g>
            );
          })}

          {/* Daily Bars */}
          {points.map((pt, idx) => {
            const cx = padLeft + idx * slotW + slotW / 2;
            const bx = cx - barW / 2;
            const rawH = pt.minutes > 0 ? Math.max(4, (pt.minutes / yCeiling) * plotH) : 2;
            const by = padTop + plotH - rawH;
            const isSelected = activePoint?.date === pt.date;
            const barFill =
              pt.minutes >= 60
                ? 'var(--accent-terracotta)'
                : pt.minutes > 0
                ? 'var(--accent-amber)'
                : 'var(--border-hairline)';

            const showLabel =
              windowDays === 14
                ? idx % 2 === 0 || idx === points.length - 1
                : idx === 0 || idx === 9 || idx === 19 || idx === points.length - 1;

            return (
              <g
                key={pt.date}
                className="cursor-pointer"
                onMouseEnter={() => setSelectedDate(pt.date)}
                onClick={() => setSelectedDate(pt.date)}
              >
                {/* Generous tap/hover hitbox */}
                <rect
                  x={padLeft + idx * slotW}
                  y={padTop}
                  width={slotW}
                  height={plotH + padBottom}
                  fill="transparent"
                />

                {/* Highlight column hairline when selected */}
                {isSelected && (
                  <line
                    x1={cx}
                    y1={padTop}
                    x2={cx}
                    y2={padTop + plotH}
                    stroke="var(--border-strong)"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                )}

                <rect
                  x={bx}
                  y={by}
                  width={barW}
                  height={rawH}
                  rx="1"
                  fill={barFill}
                  stroke={isSelected ? 'var(--border-strong)' : 'none'}
                  strokeWidth={isSelected ? '1.2' : '0'}
                />

                {showLabel && (
                  <text
                    x={cx}
                    y={padTop + plotH + 15}
                    textAnchor="middle"
                    fill={
                      pt.date === effectiveToday
                        ? 'var(--accent-terracotta)'
                        : 'var(--ink-secondary)'
                    }
                    fontWeight={pt.date === effectiveToday ? '700' : '500'}
                    fontSize="8.5"
                    fontFamily="'IBM Plex Mono', monospace"
                  >
                    {pt.date === effectiveToday ? 'TODAY' : pt.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Day Callout / Legend Bar */}
      <div className="px-3.5 py-2 bg-[var(--bg-panel)] border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[10px]">
        <div className="flex flex-wrap items-center gap-2 text-[var(--ink-primary)] tabular-nums">
          <span className="font-bold text-[var(--accent-terracotta)]">
            {activePoint.label} // {activePoint.minutes}m
          </span>
          <span className="text-[var(--ink-secondary)]">•</span>
          <span>
            {activePoint.sessions} session{activePoint.sessions === 1 ? '' : 's'}
          </span>
          <span className="text-[var(--ink-secondary)]">•</span>
          <span>
            {activePoint.completedCount} item{activePoint.completedCount === 1 ? '' : 's'} completed
          </span>
        </div>

        <div className="flex items-center gap-3 text-[9px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-[1px] bg-[var(--accent-terracotta)]" />
            &gt;=60m
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-[1px] bg-[var(--accent-amber)]" />
            &lt;60m
          </span>
        </div>
      </div>
    </section>
  );
}
