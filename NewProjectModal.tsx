import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { BackgroundType } from '../types/studio';
import { CANVAS_SIZE_PRESETS } from '../lib/templates';

interface NewProjectModalProps {
  defaultWidth: number;
  defaultHeight: number;
  onClose: () => void;
  onCreate: (opts: {
    name: string;
    width: number;
    height: number;
    backgroundType: BackgroundType;
    backgroundColor: string;
  }) => void;
}

export function NewProjectModal({
  defaultWidth,
  defaultHeight,
  onClose,
  onCreate,
}: NewProjectModalProps) {
  const [name, setName] = useState('Untitled Artwork');
  const [width, setWidth] = useState(defaultWidth);
  const [height, setHeight] = useState(defaultHeight);
  const [backgroundType, setBackgroundType] = useState<BackgroundType>('white');
  const [backgroundColor, setBackgroundColor] = useState('#1E222A');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Math.max(64, Math.min(4096, Math.round(width) || 1024));
    const h = Math.max(64, Math.min(4096, Math.round(height) || 1024));
    onCreate({
      name: name.trim() || 'Untitled Artwork',
      width: w,
      height: h,
      backgroundType,
      backgroundColor:
        backgroundType === 'white'
          ? '#FFFFFF'
          : backgroundType === 'dark'
          ? '#15181E'
          : backgroundColor,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="animate-modal-in w-full max-w-lg max-h-[90dvh] flex flex-col rounded-2xl bg-[#121426] border border-[#272C4F] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[#272C4F] shrink-0">
          <h2 className="font-display text-lg font-semibold text-[#F4F5FF]">New Canvas</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto studio-scroll flex-1 min-h-0">
          <label className="block">
            <span className="block text-xs font-medium text-[#A1AAB8] mb-1.5">Project Name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
            />
          </label>

          <div>
            <span className="block text-xs font-medium text-[#A1AAB8] mb-2">Canvas Presets</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CANVAS_SIZE_PRESETS.map((preset) => {
                const selected = width === preset.width && height === preset.height;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setWidth(preset.width);
                      setHeight(preset.height);
                    }}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      selected
                        ? 'bg-[#1D2A42] border-[var(--accent)] text-white'
                        : 'bg-[#0F1122] border-[#272C4F] text-[#C6CDD8] hover:border-[#3A4354]'
                    }`}
                  >
                    <div className="text-xs font-mono font-medium tabular-nums">{preset.label}</div>
                    <div className="text-[10px] text-[#6E7499] mt-0.5">{preset.note}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-[#A1AAB8] mb-1.5">Width (px)</span>
              <input
                type="number"
                min={64}
                max={4096}
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#A1AAB8] mb-1.5">Height (px)</span>
              <input
                type="number"
                min={64}
                max={4096}
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
              />
            </label>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#A1AAB8] mb-2">Background</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'white', label: 'White', swatch: '#FFFFFF' },
                  { id: 'dark', label: 'Dark', swatch: '#15181E' },
                  { id: 'transparent', label: 'Transparent', swatch: '' },
                  { id: 'custom', label: 'Custom', swatch: backgroundColor },
                ] as const
              ).map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setBackgroundType(bg.id)}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs transition-colors ${
                    backgroundType === bg.id
                      ? 'bg-[#1D2A42] border-[var(--accent)] text-white'
                      : 'bg-[#0F1122] border-[#272C4F] text-[#C6CDD8] hover:border-[#3A4354]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded border border-white/20 shrink-0 ${
                      bg.id === 'transparent' ? 'checkerboard-sm' : ''
                    }`}
                    style={bg.swatch ? { backgroundColor: bg.swatch } : undefined}
                  />
                  <span className="truncate">{bg.label}</span>
                </button>
              ))}
            </div>
            {backgroundType === 'custom' && (
              <div className="mt-2.5 flex items-center gap-2">
                <input
                  type="color"
                  value={backgroundColor}
                  onChange={(e) => setBackgroundColor(e.target.value)}
                  className="w-8 h-8 rounded border border-[#3B4170] bg-transparent cursor-pointer"
                />
                <span className="text-xs font-mono text-[#C6CDD8] uppercase">{backgroundColor}</span>
              </div>
            )}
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
            type="submit"
            className="px-5 py-2 text-xs font-semibold rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
          >
            Create Canvas
          </button>
        </div>
      </form>
    </div>
  );
}
