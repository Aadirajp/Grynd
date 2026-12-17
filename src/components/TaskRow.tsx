import type { CurriculumVideo } from '../types/curriculum';

interface TaskRowProps {
  video: CurriculumVideo;
  isCompleted: boolean;
  needsRevision: boolean;
  onToggleComplete: () => void;
  onToggleRevision: () => void;
  compact?: boolean;
  revisionMode?: boolean;
  completedEarlyLabel?: string;
}

export function TaskRow({
  video,
  isCompleted,
  needsRevision,
  onToggleComplete,
  onToggleRevision,
  compact = false,
  revisionMode = false,
  completedEarlyLabel,
}: TaskRowProps) {
  const pl = video.practiceLink;

  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-[28px_64px_1fr_auto] items-start md:items-center gap-2.5 md:gap-3 px-3.5 py-3 border-b border-[var(--border-hairline)] last:border-b-0 transition-colors duration-[120ms] ${
        isCompleted
          ? 'bg-[var(--bg-done)]'
          : 'bg-[var(--bg-paper)] hover:bg-[var(--bg-hover)]'
      }`}
    >
      {/* Completion Checkbox (kept strictly independent of links) */}
      <div className="flex items-center gap-2 md:block pt-0.5 md:pt-0">
        <input
          type="checkbox"
          checked={isCompleted}
          onChange={onToggleComplete}
          aria-label={`Mark ${video.title} complete`}
          className="draft-checkbox"
        />
        <span className="md:hidden font-mono-tech text-[11px] font-semibold text-[var(--ink-secondary)]">
          #{String(video.index).padStart(3, '0')} // {video.durationFormatted}
        </span>
      </div>

      {/* Index + Duration Badge (Desktop) */}
      <div className="hidden md:flex flex-col leading-tight font-mono-tech">
        <span className="text-[11px] font-bold text-[var(--ink-primary)]">
          #{String(video.index).padStart(3, '0')}
        </span>
        <span className="text-[10px] text-[var(--ink-secondary)]">{video.durationFormatted}</span>
      </div>

      {/* Title + External YouTube & LeetCode Links */}
      <div className="flex flex-col gap-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={video.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`font-heading text-[13px] md:text-[14px] font-semibold leading-snug underline decoration-[var(--border-hairline)] underline-offset-2 hover:decoration-[var(--ink-primary)] transition-colors ${
              isCompleted ? 'line-through text-[var(--ink-secondary)]' : 'text-[var(--ink-primary)]'
            }`}
          >
            {video.title}
          </a>
          <a
            href={video.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-block font-mono-tech text-[10px] px-1.5 py-0.5 border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--ink-primary)] hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)] rounded-[2px] transition-colors duration-[120ms]"
          >
            YT {video.durationFormatted} ↗
          </a>
          {completedEarlyLabel && (
            <span className="font-mono-tech text-[9px] font-bold uppercase tracking-[0.06em] px-1.5 py-0.5 border border-[var(--accent-teal)] bg-[var(--bg-panel)] text-[var(--accent-teal)] rounded-[2px]">
              {completedEarlyLabel}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px]">
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-secondary)]">
            {video.topic}
          </span>
          <span className="text-[var(--border-hairline)]">|</span>

          {pl ? (
            <div className="inline-flex items-center gap-1.5 flex-wrap">
              <a
                href={pl.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 border border-[var(--accent-teal)] bg-[var(--bg-paper)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal)] hover:text-[var(--ink-inverted)] rounded-[2px] font-semibold transition-colors duration-[120ms]"
              >
                <span>
                  {pl.platform === 'leetcode'
                    ? `LC ${pl.number ? `#${pl.number}` : ''}: ${pl.title}`
                    : `GFG: ${pl.title}`}
                </span>
                <span aria-hidden="true">↗</span>
              </a>
              <span
                className={`px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] rounded-[2px] border ${
                  pl.difficulty === 'Easy'
                    ? 'border-[var(--accent-teal)] text-[var(--accent-teal)] bg-[var(--bg-panel)]'
                    : pl.difficulty === 'Medium'
                    ? 'border-[var(--accent-amber)] text-[var(--accent-amber)] bg-[var(--bg-paper)]'
                    : 'border-[var(--border-strong)] bg-[var(--accent-terracotta)] text-[#F2ECE0]'
                }`}
              >
                {pl.difficulty}
              </span>
              {pl.platform !== 'leetcode' && (
                <a
                  href={video.leetcodeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 border border-[var(--accent-teal)] bg-[var(--bg-panel)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal)] hover:text-[var(--ink-inverted)] rounded-[2px] font-medium transition-colors duration-[120ms]"
                >
                  <span>{video.questionTitle} ↗</span>
                </a>
              )}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 flex-wrap">
              <span className="px-1.5 py-0.5 text-[10px] uppercase tracking-[0.06em] border border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[var(--ink-secondary)] rounded-[2px]">
                Concept
              </span>
              <a
                href={video.leetcodeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 border border-[var(--accent-teal)] bg-[var(--bg-paper)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal)] hover:text-[var(--ink-inverted)] rounded-[2px] font-semibold transition-colors duration-[120ms]"
              >
                <span>{video.questionTitle} ↗</span>
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Solved Alone / Revise Toggle */}
      {!compact && video.kind === 'problem' && (
        <div className="flex items-center md:justify-end pt-0.5 md:pt-0">
          <button
            type="button"
            onClick={onToggleRevision}
            className={`px-2.5 py-1.5 md:py-1 text-[10px] font-mono-tech uppercase tracking-[0.06em] border rounded-[2px] transition-colors duration-[140ms] cursor-pointer whitespace-nowrap font-semibold ${
              needsRevision
                ? 'border-[var(--border-strong)] bg-[var(--accent-terracotta)] text-[#F2ECE0]'
                : 'border-[var(--accent-amber)] bg-[var(--bg-paper)] text-[var(--accent-amber)] hover:bg-[var(--accent-amber)] hover:text-[var(--ink-inverted)]'
            }`}
          >
            {revisionMode && needsRevision
              ? 'Mark Solved Alone (+35 XP)'
              : needsRevision
              ? 'Revise (+15 XP)'
              : 'Solved Alone (+50 XP)'}
          </button>
        </div>
      )}
    </div>
  );
}
