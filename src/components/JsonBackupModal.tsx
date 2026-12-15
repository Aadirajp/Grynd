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
      className="fixed inset-0 z-50 bg-[#332722]/55 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Export and Import JSON Progress"
    >
      <div className="w-full max-w-[520px] border border-[#332722] rounded-[3px] bg-[#F4F1EA] overflow-hidden">
        <div className="px-4 py-3 bg-[#ECE7DC] border-b border-[#332722] flex items-center justify-between">
          <span className="font-mono-tech text-[11px] font-bold uppercase tracking-[0.12em] text-[#332722]">
            BACKUP // EXPORT &amp; IMPORT JSON
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 font-mono-tech text-[11px] border border-[#332722] bg-[#F4F1EA] text-[#332722] rounded-[2px] cursor-pointer hover:bg-[#332722] hover:text-[#F4F1EA]"
          >
            CLOSE [ESC]
          </button>
        </div>

        <div className="p-4 flex flex-col gap-4 font-mono-tech text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#C8BFAF]">
            <div>
              <div className="font-semibold text-[#332722]">DOWNLOAD BACKUP</div>
              <div className="text-[#7A6C61] text-[10px]">
                Saves completed IDs, revision flags, skipped dates, and daily load.
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownload}
              className="px-3 py-1.5 bg-[#332722] text-[#F4F1EA] uppercase tracking-[0.06em] rounded-[2px] cursor-pointer hover:bg-[#3D2F29]"
            >
              Export grynd-progress.json
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <div className="font-semibold text-[#332722]">IMPORT FROM FILE</div>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleFileUpload}
              className="text-[11px] file:mr-3 file:py-1 file:px-2.5 file:border file:border-[#332722] file:rounded-[2px] file:bg-[#ECE7DC] file:text-[#332722] file:cursor-pointer"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="font-semibold text-[#332722]">OR PASTE JSON PAYLOAD</div>
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder='{"completed_ids": ["v-001"], "daily_load": 3, ...}'
              className="w-full p-2 text-[11px] bg-[#ECE7DC]/45 border border-[#332722] rounded-[2px] text-[#332722] focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#8C6239]">
                {statusMsg ?? `${progress.completed_ids.length} items currently recorded.`}
              </span>
              <button
                type="button"
                onClick={handlePasteImport}
                disabled={!pasteText.trim()}
                className="px-3 py-1.5 border border-[#332722] bg-[#F4F1EA] text-[#332722] uppercase tracking-[0.06em] rounded-[2px] cursor-pointer hover:bg-[#332722] hover:text-[#F4F1EA] disabled:opacity-40"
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
