import { useState, type ChangeEvent } from 'react';
import type { UserProgressState } from '../types/curriculum';

interface JsonBackupModalProps {
  progress: UserProgressState;
  onImport: (raw: unknown) => boolean;
  onClose: () => void;
}

export function JsonBackupModal({
  progress,
  onImport,
  onClose,
}: JsonBackupModalProps) {
  const [pasteText, setPasteText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'grynd-progress.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Exported grynd-progress.json.');
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (onImport(parsed)) {
        setStatusMsg('Progress imported and applied.');
      } else {
        setStatusMsg('Invalid GRYND progress JSON format.');
      }
    } catch {
      setStatusMsg('Could not parse JSON file.');
    }
  };

  const handlePasteImport = () => {
    try {
      const parsed = JSON.parse(pasteText);
      if (onImport(parsed)) {
        setStatusMsg('Progress imported from JSON text.');
        setPasteText('');
      } else {
        setStatusMsg('Invalid GRYND progress JSON format.');
      }
    } catch {
      setStatusMsg('Invalid JSON syntax.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Export and Import JSON Progress"
    >
      <div className="w-full max-w-[520px] border border-[var(--border-strong)] rounded-[3px] bg-[var(--bg-paper)] overflow-hidden">
        <div className="px-4 py-3 bg-[var(--bg-panel)] border-b border-[var(--border-strong)] flex items-center justify-between">
          <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)]">
            BACKUP // EXPORT &amp; IMPORT JSON
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 font-mono-tech text-[11px] border border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)] rounded-[2px] cursor-pointer hover:bg-[var(--ink-primary)] hover:text-[var(--ink-inverted)]"
          >
            CLOSE [ESC]
          </button>
        </div>

        <div className="p-4 flex flex-col gap-4 font-mono-tech text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
            <div>
              <div className="font-semibold text-[var(--ink-primary)]">DOWNLOAD BACKUP</div>
              <div className="text-[var(--ink-secondary)] text-[10px]">
                Saves completed IDs, completion dates, focus logs, revision flags, skipped dates, and daily load.
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownload}
              className="px-3 py-1.5 bg-[var(--ink-primary)] text-[var(--ink-inverted)] uppercase tracking-[0.06em] rounded-[2px] cursor-pointer hover:opacity-90"
            >
              Export grynd-progress.json
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <div className="font-semibold text-[var(--ink-primary)]">IMPORT FROM FILE</div>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleFileUpload}
              className="text-[11px] text-[var(--ink-primary)] file:mr-3 file:py-1 file:px-2.5 file:border file:border-[var(--border-strong)] file:rounded-[2px] file:bg-[var(--bg-panel)] file:text-[var(--ink-primary)] file:cursor-pointer"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="font-semibold text-[var(--ink-primary)]">OR PASTE JSON PAYLOAD</div>
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder='{"completed_ids": ["v-001"], "daily_load": 3, ...}'
              className="w-full p-2 text-[11px] bg-[var(--bg-elevated)] border border-[var(--border-strong)] rounded-[2px] text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)] focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-[var(--accent-terracotta)]">
                {statusMsg ?? `${progress.completed_ids.length} items currently recorded.`}
              </span>
              <button
                type="button"
                onClick={handlePasteImport}
                disabled={!pasteText.trim()}
                className="px-3 py-1.5 border border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-primary)] uppercase tracking-[0.06em] rounded-[2px] cursor-pointer hover:bg-[var(--ink-primary)] hover:text-[var(--ink-inverted)] disabled:opacity-40"
              >
                Apply JSON
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
