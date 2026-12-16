import type { CurriculumVideo } from '../types/curriculum';

interface TaskRowProps {
  video: CurriculumVideo;
  isCompleted: boolean;
  needsRevision: boolean;
  onToggleComplete: () => void;
  onToggleRevision: () => void;
  compact?: boolean;
  revisionMode?: boolean;
}

export function TaskRow({
  video,
  isCompleted,
  needsRevision,
  onToggleComplete,
  onToggleRevision,
  compact = false,
  revisionMode = false,
}: TaskRowProps) {
  const pl = video.practiceLink;

  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-[28px_64px_1fr_auto] items-start md:items-center gap-2.5 md:gap-3 px-3.5 py-3 border-b border-[#C2B59F] last:border-b-0 transition-colors duration-[120ms] ${
        isCompleted ? 'bg-[#EAE2D3]/75' : 'bg-[#F2ECE0] hover:bg-[#EAE2D3]/45'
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
        <span className="md:hidden font-mono-tech text-[11px] font-semibold text-[#66594E]">
          #{String(video.index).padStart(3, '0')} // {video.durationFormatted}
        </span>
      </div>

      {/* Index + Duration Badge (Desktop) */}
      <div className="hidden md:flex flex-col leading-tight font-mono-tech">
        <span className="text-[11px] font-bold text-[#1E1916]">
          #{String(video.index).padStart(3, '0')}
        </span>
        <span className="text-[10px] text-[#66594E]">{video.durationFormatted}</span>
      </div>

      {/* Title + External YouTube & LeetCode Links */}
      <div className="flex flex-col gap-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={video.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`font-heading text-[13px] md:text-[14px] font-semibold leading-snug underline decoration-[#C2B59F] underline-offset-2 hover:decoration-[#1E1916] transition-colors ${
              isCompleted ? 'line-through text-[#66594E]' : 'text-[#1E1916]'
            }`}
          >
            {video.title}
          </a>
          <a
            href={video.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-block font-mono-tech text-[10px] px-1.5 py-0.5 border border-[#C2B59F] bg-[#EAE2D3] text-[#1E1916] hover:border-[#C85A32] hover:text-[#C85A32] rounded-[2px] transition-colors duration-[120ms]"
          >
            YT {video.durationFormatted} ↗
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px]">
          <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#66594E]">
            {video.topic}
          </span>
          <span className="text-[#C2B59F]">|</span>

          {pl ? (
            <div className="inline-flex items-center gap-1.5 flex-wrap">
              <a
                href={pl.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#2B6E6E] bg-[#F2ECE0] text-[#2B6E6E] hover:bg-[#2B6E6E] hover:text-[#F2ECE0] rounded-[2px] font-semibold transition-colors duration-[120ms]"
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
                    ? 'border-[#2B6E6E] text-[#2B6E6E] bg-[#EAE2D3]'
                    : pl.difficulty === 'Medium'
                    ? 'border-[#C9821E] text-[#C9821E] bg-[#F2ECE0]'
                    : 'border-[#1E1916] bg-[#C85A32] text-[#F2ECE0]'
                }`}
              >
                {pl.difficulty}
              </span>
              {pl.platform !== 'leetcode' && (
                <a
                  href={video.leetcodeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#2B6E6E] bg-[#EAE2D3] text-[#2B6E6E] hover:bg-[#2B6E6E] hover:text-[#F2ECE0] rounded-[2px] font-medium transition-colors duration-[120ms]"
                >
                  <span>{video.questionTitle} ↗</span>
                </a>
              )}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 flex-wrap">
              <span className="px-1.5 py-0.5 text-[10px] uppercase tracking-[0.06em] border border-[#C2B59F] bg-[#EAE2D3] text-[#66594E] rounded-[2px]">
                Concept
              </span>
              <a
                href={video.leetcodeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#2B6E6E] bg-[#F2ECE0] text-[#2B6E6E] hover:bg-[#2B6E6E] hover:text-[#F2ECE0] rounded-[2px] font-semibold transition-colors duration-[120ms]"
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
                ? 'border-[#1E1916] bg-[#C85A32] text-[#F2ECE0]'
                : 'border-[#C9821E] bg-[#F2ECE0] text-[#C9821E] hover:bg-[#C9821E] hover:text-[#F2ECE0]'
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
