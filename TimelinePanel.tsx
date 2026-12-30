import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Film,
  Layers,
  Pause,
  Play,
  Plus,
  Repeat,
  SkipBack,
  SkipForward,
  Trash2,
} from 'lucide-react';
import type { AnimationFrame } from '../types/studio';

interface TimelinePanelProps {
  frames: AnimationFrame[];
  activeFrameId: string;
  isPlaying: boolean;
  fps: number;
  loop: boolean;
  onionSkin: boolean;
  onSelectFrame: (id: string) => void;
  onAddFrame: () => void;
  onDuplicateFrame: (id: string) => void;
  onDeleteFrame: (id: string) => void;
  onReorderFrames: (fromIndex: number, toIndex: number) => void;
  onTogglePlay: () => void;
  onChangeFps: (fps: number) => void;
  onToggleLoop: () => void;
  onToggleOnionSkin: () => void;
  onExportFrames: () => void;
  onExportGif: () => Promise<void> | void;
}

export function TimelinePanel({
  frames,
  activeFrameId,
  isPlaying,
  fps,
  loop,
  onionSkin,
  onSelectFrame,
  onAddFrame,
  onDuplicateFrame,
  onDeleteFrame,
  onReorderFrames,
  onTogglePlay,
  onChangeFps,
  onToggleLoop,
  onToggleOnionSkin,
  onExportFrames,
  onExportGif,
}: TimelinePanelProps) {
  const [timelineZoom, setTimelineZoom] = useState(1);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [exportingGif, setExportingGif] = useState(false);
  const stripRef = useRef<HTMLDivElement | null>(null);

  const activeIdx = Math.max(0, frames.findIndex((f) => f.id === activeFrameId));
  const thumbW = Math.round(92 * timelineZoom);

  // Smoothly scroll the active frame into view when navigating or playing
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const el = strip.querySelector(`[data-frame-id="${activeFrameId}"]`) as HTMLElement | null;
    if (el) {
      el.scrollIntoView({ behavior: isPlaying ? 'auto' : 'smooth', inline: 'nearest', block: 'nearest' });
    }
  }, [activeFrameId, isPlaying]);

  const goFirst = () => frames[0] && onSelectFrame(frames[0].id);
  const goPrev = () => {
    if (frames.length === 0) return;
    const idx = Math.max(0, activeIdx - 1);
    onSelectFrame(frames[idx].id);
  };
  const goNext = () => {
    if (frames.length === 0) return;
    const idx = Math.min(frames.length - 1, activeIdx + 1);
    onSelectFrame(frames[idx].id);
  };
  const goLast = () => {
    const last = frames[frames.length - 1];
    if (last) onSelectFrame(last.id);
  };

  const handleGifClick = async () => {
    if (exportingGif) return;
    setExportingGif(true);
    try {
      await onExportGif();
    } finally {
      setExportingGif(false);
    }
  };

  return (
    <div className="animate-page-in h-[136px] sm:h-[152px] bg-[#121426] border-t border-[#272C4F] flex flex-col shrink-0 select-none">
      {/* Controls Bar */}
      <div className="px-2.5 sm:px-3 py-1.5 border-b border-[#272C4F] flex items-center justify-between gap-2 overflow-x-auto studio-scroll shrink-0">
        {/* Playback & Navigation */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={goFirst}
            disabled={activeIdx === 0}
            title="İlk kadr"
            className="p-1.5 rounded-md text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36] disabled:opacity-30 transition-colors"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={goPrev}
            disabled={activeIdx === 0}
            title="Əvvəlki kadr"
            className="p-1.5 rounded-md text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36] disabled:opacity-30 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            title={isPlaying ? 'Dayandır' : 'Oxut'}
            className="btn-cosmic inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg text-white whitespace-nowrap"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={goNext}
            disabled={activeIdx >= frames.length - 1}
            title="Növbəti kadr"
            className="p-1.5 rounded-md text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36] disabled:opacity-30 transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={goLast}
            disabled={activeIdx >= frames.length - 1}
            title="Sonuncu kadr"
            className="p-1.5 rounded-md text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36] disabled:opacity-30 transition-colors"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <span className="font-mono text-[10.5px] text-[#A4A9CC] tabular-nums px-1.5">
            {activeIdx + 1}/{frames.length}
          </span>

          <div className="h-4 w-px bg-[#272C4F] mx-0.5" />

          <button
            type="button"
            onClick={onToggleLoop}
            title="Təkrar oxut (Loop)"
            className={`p-1.5 rounded-md transition-colors ${
              loop ? 'bg-[#2A2156] text-[#C4B5FD]' : 'text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36]'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleOnionSkin}
            title="Onion Skin (əvvəlki/növbəti kadr kölgəsi)"
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
              onionSkin
                ? 'bg-[#2A2156] text-[#C4B5FD] ring-1 ring-[var(--accent)]/60'
                : 'text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Onion Skin</span>
          </button>

          <div className="flex items-center gap-1.5 pl-2 border-l border-[#272C4F]">
            <span className="text-[10.5px] text-[#A4A9CC]">FPS</span>
            <input
              type="range"
              min={1}
              max={24}
              value={fps}
              onChange={(e) => onChangeFps(Number(e.target.value))}
              className="studio-slider w-16 sm:w-20"
            />
            <span className="text-[11px] font-mono text-[#F4F5FF] tabular-nums w-5">{fps}</span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 pl-2 border-l border-[#272C4F]">
            <span className="text-[10.5px] text-[#6E7499]">Miqyas</span>
            <input
              type="range"
              min={0.65}
              max={1.6}
              step={0.05}
              value={timelineZoom}
              onChange={(e) => setTimelineZoom(Number(e.target.value))}
              className="studio-slider w-14"
            />
          </div>
        </div>

        {/* Frame Editing & Export */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onAddFrame}
            title="Yeni kadr əlavə et"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-[#1A1D36] border border-[#272C4F] text-[#F4F5FF] hover:border-[var(--accent)] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Kadr +</span>
          </button>
          <button
            type="button"
            onClick={() => onDuplicateFrame(activeFrameId)}
            title="Aktiv kadrı kopyala"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-[#1A1D36] border border-[#272C4F] text-[#F4F5FF] hover:border-[var(--accent)] transition-colors whitespace-nowrap"
          >
            <Copy className="w-3 h-3" />
            <span className="hidden md:inline">Kopyala</span>
          </button>
          <button
            type="button"
            onClick={() => onExportFrames()}
            title="Bütün kadrları PNG strip kimi yüklə"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-[#1A1D36] border border-[#272C4F] text-[#F4F5FF] hover:border-[#3B4170] transition-colors whitespace-nowrap"
          >
            <Download className="w-3 h-3" />
            <span className="hidden sm:inline">Strip</span>
          </button>
          <button
            type="button"
            onClick={handleGifClick}
            disabled={exportingGif}
            title="Animasiyanı GIF formatında ixrac et"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[#2A2156] border border-[var(--accent)]/60 text-[#E9D5FF] hover:bg-[var(--accent)] hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <Film className="w-3 h-3" />
            {exportingGif ? 'Hazırlanır...' : 'GIF'}
          </button>
        </div>
      </div>

      {/* Scrollable & Reorderable Frames Strip */}
      <div
        ref={stripRef}
        className="flex-1 min-h-0 overflow-x-auto studio-scroll px-3 py-2 flex items-center gap-2"
      >
        {frames.map((frame, index) => {
          const active = frame.id === activeFrameId;
          return (
            <div
              key={frame.id}
              data-frame-id={frame.id}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== index) {
                  onReorderFrames(dragIndex, index);
                }
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              onClick={() => onSelectFrame(frame.id)}
              style={{ width: thumbW }}
              className={`group relative h-full rounded-xl border overflow-hidden cursor-pointer shrink-0 transition-colors ${
                active
                  ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/45 shadow-[0_0_12px_rgba(124,58,237,0.38)]'
                  : 'border-[#272C4F] hover:border-[#4B5282]'
              }`}
            >
              <div className="w-full h-full checkerboard-sm flex items-center justify-center">
                {frame.thumbnailDataUrl ? (
                  <img
                    src={frame.thumbnailDataUrl}
                    alt={frame.name}
                    draggable={false}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-[10px] text-[#6E7499]">Boş</span>
                )}
              </div>

              {/* Top Reorder Arrows */}
              {frames.length > 1 && (
                <div className="opacity-0 group-hover:opacity-100 absolute top-1 left-1 right-1 flex items-center justify-between transition-opacity">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      onReorderFrames(index, index - 1);
                    }}
                    title="Sola daşı"
                    className="p-0.5 rounded bg-[#0A0B14]/85 text-[#F4F5FF] disabled:opacity-25 hover:bg-[var(--accent)]"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={index === frames.length - 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      onReorderFrames(index, index + 1);
                    }}
                    title="Sağa daşı"
                    className="p-0.5 rounded bg-[#0A0B14]/85 text-[#F4F5FF] disabled:opacity-25 hover:bg-[var(--accent)]"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              )}

              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 to-transparent px-1.5 py-0.5 flex items-center justify-between">
                <span className="text-[10px] font-mono text-[#F4F5FF] tabular-nums">
                  #{index + 1}
                </span>
                {frames.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteFrame(frame.id);
                    }}
                    title="Kadrı sil"
                    className="opacity-0 group-hover:opacity-100 text-[#FCA5A5] hover:text-white transition-opacity"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* Quick Add Frame Tile */}
        <button
          type="button"
          onClick={onAddFrame}
          title="Yeni kadr əlavə et"
          className="h-full w-12 rounded-xl border border-dashed border-[#3B4170] hover:border-[var(--accent)] hover:bg-[#1A1D36] text-[#A4A9CC] hover:text-white flex items-center justify-center shrink-0 transition-colors"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
