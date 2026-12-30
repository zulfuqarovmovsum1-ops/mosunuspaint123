import { useState } from 'react';
import { Download, FileJson, X } from 'lucide-react';

interface ExportModalProps {
  projectName: string;
  width: number;
  height: number;
  onClose: () => void;
  onExportImage: (format: 'png' | 'jpeg' | 'webp', transparent: boolean, quality: number, fileName: string) => void;
  onExportProjectFile: (fileName: string) => void;
}

export function ExportModal({
  projectName,
  width,
  height,
  onClose,
  onExportImage,
  onExportProjectFile,
}: ExportModalProps) {
  const [fileName, setFileName] = useState(projectName);
  const [format, setFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [transparent, setTransparent] = useState(false);
  const [quality, setQuality] = useState(92);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="animate-modal-in w-full max-w-md max-h-[90dvh] flex flex-col rounded-2xl bg-[#121426] border border-[#272C4F] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[#272C4F] shrink-0">
          <h2 className="font-display text-base font-semibold text-[#F4F5FF]">Export Artwork</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto studio-scroll flex-1 min-h-0">
          <div className="text-xs text-[#A4A9CC] font-mono tabular-nums">
            Dimensions: {width} × {height} px
          </div>

          <label className="block">
            <span className="block text-xs font-medium text-[#A1AAB8] mb-1.5">File Name</span>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
            />
          </label>

          <div>
            <span className="block text-xs font-medium text-[#A1AAB8] mb-2">Image Format</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'png', label: 'PNG', desc: 'Lossless' },
                  { id: 'jpeg', label: 'JPG', desc: 'Compact' },
                  { id: 'webp', label: 'WEBP', desc: 'Modern' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFormat(item.id)}
                  className={`p-2.5 rounded-lg border text-left transition-colors ${
                    format === item.id
                      ? 'bg-[#1D2A42] border-[var(--accent)] text-white'
                      : 'bg-[#0F1122] border-[#272C4F] text-[#C6CDD8] hover:border-[#3A4354]'
                  }`}
                >
                  <div className="text-xs font-semibold">{item.label}</div>
                  <div className="text-[10px] text-[#6E7499]">{item.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {format === 'png' && (
            <label className="flex items-center justify-between text-xs text-[#C6CDD8] cursor-pointer">
              <span>Transparent background</span>
              <input
                type="checkbox"
                checked={transparent}
                onChange={(e) => setTransparent(e.target.checked)}
                className="w-4 h-4 accent-[#3B82F6]"
              />
            </label>
          )}

          {format !== 'png' && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#A1AAB8]">Quality</span>
                <span className="font-mono text-[#E2E8F0] tabular-nums">{quality}%</span>
              </div>
              <input
                type="range"
                min={30}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="studio-slider"
              />
            </div>
          )}

          <div className="pt-3 border-t border-[#272C4F]">
            <button
              type="button"
              onClick={() => {
                onExportProjectFile(fileName.trim() || projectName);
                onClose();
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium rounded-lg bg-[#1A1D36] border border-[#3B4170] text-[#E2E8F0] hover:bg-[#252B36]"
            >
              <FileJson className="w-4 h-4 text-[#93C5FD]" />
              Save Native Project (.mosunus with layers & frames)
            </button>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[#11141A] border-t border-[#272C4F] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-lg text-[#A1AAB8] hover:text-white hover:bg-[#222646]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onExportImage(format, format === 'png' && transparent, quality / 100, fileName.trim() || projectName);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
          >
            <Download className="w-3.5 h-3.5" />
            Export {format.toUpperCase()}
          </button>
        </div>
      </div>
    </div>
  );
}
